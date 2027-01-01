import { browser } from 'wxt/browser';
import type { EcosystemEndpoints } from '@/schemas/dotfiles-defaults';
import {
  buildDateContext,
  getContextSnapshot,
  type OmtCalendarContext,
  type OmtWeatherCondition,
  type OmtWeatherContext,
  registerCalendarContextProvider,
  registerWeatherContextProvider,
} from '@/services/context-bridge';
import { useSettingsStore } from '@/stores/use-settings-store';
import { safeFetch } from '@/utils/safe-fetch';
import { type ExprContext, interpolateTemplate, resolvePath } from './expr-engine';
import type {
  DeclarativeDataSource,
  DeclarativePermissions,
  DeclarativeWidgetSpec,
} from './schema';
import { buildDailySeedContext, buildHolidayCountdownContext } from './system-sources';

const DECL_KV_PREFIX = 'omt:l2:decl-kv:';
const DECL_KV_MAX_BYTES = 64 * 1024;
const MAX_PIPELINE_CACHE_ENTRIES = 64;
const DEFAULT_RSSHUB_BASE = 'https://rsshub.app';
const DEFAULT_DAILYHOT_BASE = 'https://api-hot.imsyy.top';
const DEFAULT_NEWSNOW_BASE = 'https://newsnow.busiyi.world';

export interface FeedItemNormalized {
  title: string;
  url: string;
  publishedAt?: string;
  source?: string;
  summary?: string;
}

export interface FeedResultNormalized {
  title: string;
  items: FeedItemNormalized[];
}

export interface IcalEventNormalized {
  title: string;
  startAt: string;
  endAt?: string;
  location?: string;
  minutesUntil: number;
}

export interface IcalResultNormalized {
  events: IcalEventNormalized[];
  todayCount: number;
  nextEvent: { title: string; startAt: string; minutesUntil: number } | null;
}

export interface PipelineFetchContext {
  instanceId: string;
  isUserAuthored: boolean;
  permissions: DeclarativePermissions;
  ecosystem: EcosystemEndpoints;
  config: Record<string, unknown>;
  fetchImpl?: typeof fetch;
  forceRefresh?: boolean;
}

interface CacheEntry {
  value: unknown;
  expiresAt: number;
}

type FetchSourceOutcome = { ok: true; value: unknown } | { ok: false; error: string };

const sourceResponseCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<FetchSourceOutcome>>();
const declKvCache = new Map<string, Record<string, unknown>>();
let kvStorageListenerRegistered = false;

function pruneExpiredPipelineCache(now: number): void {
  for (const [key, entry] of sourceResponseCache.entries()) {
    if (entry.expiresAt <= now) {
      sourceResponseCache.delete(key);
    }
  }
}

function getCachedSourceResponse(
  key: string,
): { hit: true; value: unknown } | { hit: false } {
  const entry = sourceResponseCache.get(key);
  if (!entry) return { hit: false };
  if (entry.expiresAt <= Date.now()) {
    sourceResponseCache.delete(key);
    return { hit: false };
  }
  // Refresh LRU recency on hit
  sourceResponseCache.delete(key);
  sourceResponseCache.set(key, entry);
  return { hit: true, value: entry.value };
}

function setCachedSourceResponse(key: string, value: unknown, ttlMs: number): void {
  sourceResponseCache.delete(key);
  if (ttlMs <= 0) return;
  const now = Date.now();
  if (sourceResponseCache.size >= MAX_PIPELINE_CACHE_ENTRIES) {
    pruneExpiredPipelineCache(now);
  }
  while (sourceResponseCache.size >= MAX_PIPELINE_CACHE_ENTRIES) {
    const oldestKey = sourceResponseCache.keys().next().value;
    if (oldestKey === undefined) break;
    sourceResponseCache.delete(oldestKey);
  }
  sourceResponseCache.set(key, { value, expiresAt: now + ttlMs });
}

function ensureKvStorageListener(): void {
  if (
    kvStorageListenerRegistered ||
    typeof window === 'undefined' ||
    typeof window.addEventListener !== 'function'
  ) {
    return;
  }
  kvStorageListenerRegistered = true;
  window.addEventListener('storage', (event) => {
    if (event.key === null) {
      declKvCache.clear();
    } else if (event.key.startsWith(DECL_KV_PREFIX)) {
      declKvCache.delete(event.key.slice(DECL_KV_PREFIX.length));
    }
  });
}

let cachedWeatherContext: OmtWeatherContext | null = null;
let cachedCalendarContext: OmtCalendarContext | null = null;
let contextProvidersRegistered = false;

export function mapWmoCodeToCondition(code: number): OmtWeatherCondition {
  if (code === 0 || code === 1) return 'clear';
  if (code === 2 || code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 71 && code <= 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'rain';
}

export function initDeclarativeContextProviders(): void {
  if (contextProvidersRegistered) return;
  contextProvidersRegistered = true;
  registerWeatherContextProvider(() => cachedWeatherContext);
  registerCalendarContextProvider(() => cachedCalendarContext);
}

export function updateCachedWeatherContext(weather: OmtWeatherContext | null): void {
  cachedWeatherContext = weather;
  initDeclarativeContextProviders();
}

export function updateCachedCalendarContext(calendar: OmtCalendarContext | null): void {
  cachedCalendarContext = calendar;
  initDeclarativeContextProviders();
}

export function clearPipelineCache(): void {
  sourceResponseCache.clear();
  inFlightRequests.clear();
  declKvCache.clear();
}

/* ── Virtual Protocol Resolution ────────────────────────────────────────── */

export function resolveVirtualProtocolUrl(
  rawUrl: string,
  ecosystem: EcosystemEndpoints,
): string {
  const trimmed = rawUrl.trim();
  const lower = trimmed.toLowerCase();

  if (lower.startsWith('rsshub://')) {
    const base = (ecosystem.rsshubBaseUrl || DEFAULT_RSSHUB_BASE).replace(/\/+$/, '');
    const path = trimmed.slice('rsshub://'.length).replace(/^\/+/, '');
    return `${base}/${path}`;
  }
  if (lower.startsWith('dailyhot://')) {
    const base = (ecosystem.dailyHotBaseUrl || DEFAULT_DAILYHOT_BASE).replace(
      /\/+$/,
      '',
    );
    const path = trimmed.slice('dailyhot://'.length).replace(/^\/+/, '');
    return `${base}/${path}`;
  }
  if (lower.startsWith('newsnow://')) {
    const base = (ecosystem.newsNowBaseUrl || DEFAULT_NEWSNOW_BASE).replace(/\/+$/, '');
    const path = trimmed.slice('newsnow://'.length).replace(/^\/+/, '');
    return `${base}/${path}`;
  }
  return trimmed;
}

/* ── Isolated Local KV (Per Instance ID with 64 KB Quota) ───────────────── */

export function readDeclarativeKv(instanceId: string): Record<string, unknown> {
  try {
    if (typeof localStorage === 'undefined') return {};
    ensureKvStorageListener();
    const cached = declKvCache.get(instanceId);
    if (cached !== undefined) {
      return { ...cached };
    }
    const raw = localStorage.getItem(`${DECL_KV_PREFIX}${instanceId}`);
    if (!raw) {
      declKvCache.set(instanceId, {});
      return {};
    }
    const parsed = JSON.parse(raw) as unknown;
    const record =
      parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    declKvCache.set(instanceId, record);
    return { ...record };
  } catch {
    return {};
  }
}

export function writeDeclarativeKv(
  instanceId: string,
  nextData: Record<string, unknown>,
): { ok: boolean; error?: string } {
  try {
    if (typeof localStorage === 'undefined') {
      return { ok: false, error: 'localStorage unavailable' };
    }
    ensureKvStorageListener();
    const serialized = JSON.stringify(nextData);
    if (serialized.length > DECL_KV_MAX_BYTES) {
      return { ok: false, error: 'Widget KV quota exceeded (64 KB max).' };
    }
    localStorage.setItem(`${DECL_KV_PREFIX}${instanceId}`, serialized);
    declKvCache.set(instanceId, JSON.parse(serialized) as Record<string, unknown>);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to persist widget KV',
    };
  }
}

export function clearDeclarativeKv(instanceId: string): void {
  declKvCache.delete(instanceId);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(`${DECL_KV_PREFIX}${instanceId}`);
    }
  } catch {
    // ignore storage errors
  }
}

/* ── RSS 2.0 / Atom / JSON Feed v1.1 / OPML Parser ──────────────────────── */

function isSafeLinkUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getChildText(parent: Element, tags: string[]): string {
  for (const tag of tags) {
    const el = parent.getElementsByTagName(tag)[0];
    const text = el?.textContent?.trim();
    if (text) return text;
  }
  return '';
}

export function parseFeedDocument(rawBody: string, limit = 12): FeedResultNormalized {
  const trimmed = rawBody.trim();
  const cap = Math.max(1, Math.min(limit, 50));

  // 1. JSON Feed v1.1 (or DailyHot / NewsNow JSON array)
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown> | unknown[];
      const rawItems = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.items)
          ? parsed.items
          : Array.isArray(parsed.data)
            ? parsed.data
            : [];
      const feedTitle =
        !Array.isArray(parsed) && typeof parsed.title === 'string'
          ? parsed.title
          : 'Feed';
      const items: FeedItemNormalized[] = [];
      for (const entry of rawItems) {
        if (!entry || typeof entry !== 'object') continue;
        const rec = entry as Record<string, unknown>;
        const title = String(rec.title ?? rec.name ?? '').trim();
        const url = String(rec.url ?? rec.mobileUrl ?? rec.link ?? '').trim();
        if (!title || !isSafeLinkUrl(url)) continue;
        items.push({
          title,
          url,
          publishedAt:
            typeof rec.date_published === 'string'
              ? rec.date_published
              : typeof rec.pubDate === 'string'
                ? rec.pubDate
                : undefined,
          source: typeof rec.source === 'string' ? rec.source : feedTitle,
          summary:
            typeof rec.summary === 'string'
              ? rec.summary.slice(0, 200)
              : typeof rec.desc === 'string'
                ? rec.desc.slice(0, 200)
                : undefined,
        });
        if (items.length >= cap) break;
      }
      return { title: feedTitle, items };
    } catch {
      // fall through to XML
    }
  }

  // 2. XML: RSS 2.0, Atom, or OPML via DOMParser
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(trimmed, 'application/xml');
    const opmlOutlines = Array.from(doc.getElementsByTagName('outline')).filter((el) =>
      el.hasAttribute('xmlUrl'),
    );
    if (opmlOutlines.length > 0) {
      const items: FeedItemNormalized[] = [];
      for (const el of opmlOutlines) {
        const title = (
          el.getAttribute('title') ??
          el.getAttribute('text') ??
          'Feed'
        ).trim();
        const url = (
          el.getAttribute('htmlUrl') ??
          el.getAttribute('xmlUrl') ??
          ''
        ).trim();
        if (!title || !isSafeLinkUrl(url)) continue;
        items.push({ title, url, source: el.getAttribute('xmlUrl') ?? undefined });
        if (items.length >= cap) break;
      }
      return { title: 'OPML Feeds', items };
    }

    const rssItems = Array.from(doc.getElementsByTagName('item'));
    if (rssItems.length > 0) {
      const channelTitle =
        doc
          .getElementsByTagName('channel')[0]
          ?.getElementsByTagName('title')[0]
          ?.textContent?.trim() || 'RSS';
      const items: FeedItemNormalized[] = [];
      for (const item of rssItems) {
        const title = getChildText(item, ['title']);
        const url = getChildText(item, ['link', 'guid']);
        if (!title || !isSafeLinkUrl(url)) continue;
        items.push({
          title,
          url,
          publishedAt: getChildText(item, ['pubDate', 'dc:date']) || undefined,
          source: channelTitle,
          summary:
            getChildText(item, ['description'])
              .replace(/<[^>]+>/g, '')
              .slice(0, 200) || undefined,
        });
        if (items.length >= cap) break;
      }
      return { title: channelTitle, items };
    }

    const atomEntries = Array.from(doc.getElementsByTagName('entry'));
    if (atomEntries.length > 0) {
      const feedTitle =
        doc
          .getElementsByTagName('feed')[0]
          ?.getElementsByTagName('title')[0]
          ?.textContent?.trim() || 'Atom';
      const items: FeedItemNormalized[] = [];
      for (const entry of atomEntries) {
        const title = getChildText(entry, ['title']);
        const linkEl = entry.getElementsByTagName('link')[0];
        const url = (linkEl?.getAttribute('href') ?? linkEl?.textContent ?? '').trim();
        if (!title || !isSafeLinkUrl(url)) continue;
        items.push({
          title,
          url,
          publishedAt: getChildText(entry, ['updated', 'published']) || undefined,
          source: feedTitle,
          summary:
            getChildText(entry, ['summary'])
              .replace(/<[^>]+>/g, '')
              .slice(0, 200) || undefined,
        });
        if (items.length >= cap) break;
      }
      return { title: feedTitle, items };
    }
  }

  return { title: 'Feed', items: [] };
}

/* ── Lightweight iCal (.ics) VEVENT Parser (< 2 KB) ─────────────────────── */

function parseIcalDate(raw: string): Date | null {
  const cleaned = raw.trim().replace(/^.*:/, '');
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(cleaned);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  const hh = Number(m[4] ?? 0);
  const mm = Number(m[5] ?? 0);
  const ss = Number(m[6] ?? 0);
  return m[7] === 'Z'
    ? new Date(Date.UTC(year, month, day, hh, mm, ss))
    : new Date(year, month, day, hh, mm, ss);
}

export function parseIcalDocument(
  rawIcs: string,
  daysAhead = 14,
  limit = 10,
  now: Date = new Date(),
): IcalResultNormalized {
  const unfolded = rawIcs.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '');
  const lines = unfolded.split('\n');
  const events: IcalEventNormalized[] = [];
  const horizonMs = now.getTime() + daysAhead * 86_400_000;
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const todayEnd = todayStart + 86_400_000;

  let inEvent = false;
  let summary = '';
  let dtStart: Date | null = null;
  let dtEnd: Date | null = null;
  let location = '';

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      inEvent = true;
      summary = '';
      dtStart = null;
      dtEnd = null;
      location = '';
      continue;
    }
    if (line === 'END:VEVENT' && inEvent) {
      inEvent = false;
      if (summary && dtStart) {
        const ts = dtStart.getTime();
        if (ts >= now.getTime() - 3_600_000 && ts <= horizonMs) {
          events.push({
            title: summary,
            startAt: dtStart.toISOString(),
            ...(dtEnd ? { endAt: dtEnd.toISOString() } : {}),
            ...(location ? { location } : {}),
            minutesUntil: Math.round((ts - now.getTime()) / 60_000),
          });
        }
      }
      continue;
    }
    if (!inEvent) continue;
    if (line.startsWith('SUMMARY')) {
      summary = line
        .slice(line.indexOf(':') + 1)
        .replace(/\\,/g, ',')
        .replace(/\\n/g, ' ')
        .trim();
    } else if (line.startsWith('DTSTART')) {
      dtStart = parseIcalDate(line);
    } else if (line.startsWith('DTEND')) {
      dtEnd = parseIcalDate(line);
    } else if (line.startsWith('LOCATION')) {
      location = line.slice(line.indexOf(':') + 1).trim();
    }
  }

  events.sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
  const todayCount = events.filter((ev) => {
    const ts = Date.parse(ev.startAt);
    return ts >= todayStart && ts < todayEnd;
  }).length;
  const upcoming = events.find((ev) => ev.minutesUntil >= 0) ?? null;
  const nextEvent = upcoming
    ? {
        title: upcoming.title,
        startAt: upcoming.startAt,
        minutesUntil: upcoming.minutesUntil,
      }
    : null;

  updateCachedCalendarContext({ todayCount, nextEvent });
  return { events: events.slice(0, limit), todayCount, nextEvent };
}

/* ── System & Browser Sources ───────────────────────────────────────────── */

function buildSystemSourceData(
  kind: Extract<DeclarativeDataSource, { type: 'system' }>['kind'],
  config: Record<string, unknown> = {},
): unknown {
  const now = new Date();
  if (kind === 'time') {
    return buildDateContext(now);
  }
  if (kind === 'daily-seed') {
    return buildDailySeedContext(now);
  }
  if (kind === 'holiday-countdown') {
    const offWorkHour =
      typeof config.offWorkHour === 'number' ? config.offWorkHour : 18;
    const paydayDay = typeof config.paydayDay === 'number' ? config.paydayDay : 25;
    return buildHolidayCountdownContext(now, offWorkHour, paydayDay);
  }
  if (kind === 'year-progress') {
    const year = now.getFullYear();
    const start = new Date(year, 0, 1).getTime();
    const end = new Date(year + 1, 0, 1).getTime();
    const totalDays = Math.round((end - start) / 86_400_000);
    const dayOfYear = Math.floor((now.getTime() - start) / 86_400_000) + 1;
    const percent = Math.round(((now.getTime() - start) / (end - start)) * 1000) / 10;
    return {
      year,
      dayOfYear,
      totalDays,
      daysRemaining: Math.max(0, totalDays - dayOfYear),
      percent,
    };
  }
  const snap = getContextSnapshot(now);
  if (kind === 'weather-context') return snap.weather;
  if (kind === 'calendar-context') return snap.calendar;
  return snap;
}

async function resolveBrowserSource(
  api: 'bookmarks' | 'topSites',
  limit: number,
): Promise<{
  granted: boolean;
  items: Array<{ id: string; title: string; url: string }>;
}> {
  try {
    const hasPerm = await browser.permissions?.contains?.({ permissions: [api] });
    if (!hasPerm) return { granted: false, items: [] };

    if (api === 'topSites' && browser.topSites?.get) {
      const sites = await browser.topSites.get();
      return {
        granted: true,
        items: sites
          .filter((s) => s.url && isSafeLinkUrl(s.url))
          .slice(0, limit)
          .map((s, idx) => ({
            id: `ts-${idx}`,
            title: s.title || s.url,
            url: s.url,
          })),
      };
    }

    if (api === 'bookmarks' && browser.bookmarks?.getRecent) {
      const nodes = await browser.bookmarks.getRecent(limit);
      return {
        granted: true,
        items: nodes
          .filter((n) => n.url && isSafeLinkUrl(n.url))
          .slice(0, limit)
          .map((n) => ({
            id: n.id,
            title: n.title || n.url || 'Bookmark',
            url: n.url ?? '',
          })),
      };
    }
  } catch {
    // Permission denied or API unavailable in test env
  }
  return { granted: false, items: [] };
}

function readBuiltinBinding(
  binding: NonNullable<
    Extract<DeclarativeDataSource, { type: 'local-kv' }>['builtinBinding']
  >,
): unknown {
  const state = useSettingsStore.getState();
  switch (binding) {
    case 'quickLinks':
      return state.quickLinks;
    case 'todos':
      return state.todos;
    case 'notes':
      return state.notes;
    case 'countdowns':
      return state.countdowns;
    case 'pomodoro':
      return state.pomodoro;
    case 'worldClocks':
      return state.worldClocks;
    case 'weather':
      return state.weather;
  }
}

/* ── Main Source Executor ───────────────────────────────────────────────── */

export async function resolveDeclarativeSource(
  source: DeclarativeDataSource,
  ctx: PipelineFetchContext,
): Promise<{ ok: boolean; data: unknown; error?: string }> {
  const exprCtx: ExprContext = { config: ctx.config };

  switch (source.type) {
    case 'static':
      return { ok: true, data: source.data };

    case 'system':
      return { ok: true, data: buildSystemSourceData(source.kind, ctx.config) };

    case 'local-kv': {
      if (source.builtinBinding) {
        return { ok: true, data: readBuiltinBinding(source.builtinBinding) };
      }
      const kv = readDeclarativeKv(ctx.instanceId);
      const val = source.key ? (kv[source.key] ?? source.defaultValue) : kv;
      return { ok: true, data: val };
    }

    case 'browser': {
      const res = await resolveBrowserSource(source.api, source.limit);
      return { ok: true, data: res };
    }

    case 'http-json':
    case 'rss-atom':
    case 'ical': {
      const interpolated = interpolateTemplate(source.url, exprCtx);
      const finalUrl = resolveVirtualProtocolUrl(interpolated, ctx.ecosystem);
      const normalizedHeaders =
        source.type === 'http-json' && source.headers
          ? JSON.stringify(
              Object.entries(source.headers).sort(([a], [b]) => a.localeCompare(b)),
            )
          : '';
      const transformKey =
        source.type === 'http-json'
          ? (source.pick ?? '')
          : source.type === 'rss-atom'
            ? String(source.limit)
            : `${source.daysAhead}:${source.limit}`;
      const lanAllowlist =
        ctx.isUserAuthored && ctx.permissions.lan
          ? ctx.ecosystem.lanAllowlist
          : undefined;
      // Fail-closed: always pass the declared domains array (even when empty [])
      // so declarative widgets without declared domains cannot exfiltrate to arbitrary hosts.
      const allowedDomains = ctx.permissions.domains;
      const authScope = `${ctx.isUserAuthored ? 'u' : 'p'}|${lanAllowlist ? [...lanAllowlist].sort().join(',') : ''}|${[...allowedDomains].sort().join(',')}`;
      const cacheKey = `${source.type}:${finalUrl}|${transformKey}|${normalizedHeaders}|${authScope}`;

      if (!ctx.forceRefresh) {
        const cached = getCachedSourceResponse(cacheKey);
        if (cached.hit) {
          return { ok: true, data: cached.value };
        }
      }

      const executeRequest = async (): Promise<FetchSourceOutcome> => {
        try {
          const res = await safeFetch(
            {
              url: finalUrl,
              headers: source.type === 'http-json' ? source.headers : undefined,
            },
            {
              allowedDomains,
              lanAllowlist,
              fetchImpl: ctx.fetchImpl,
            },
          );
          if (res.status < 200 || res.status >= 300) {
            throw new Error(`HTTP ${res.status}`);
          }

          let value: unknown;
          if (source.type === 'http-json') {
            const json: unknown = JSON.parse(res.body);
            value =
              source.pick && json && typeof json === 'object'
                ? resolvePath(json as ExprContext, source.pick)
                : json;
            // Auto-populate weather context bridge when fetching Open-Meteo current weather
            if (
              finalUrl.includes('open-meteo.com') &&
              json &&
              typeof json === 'object' &&
              'current' in json
            ) {
              const curr = (json as { current?: Record<string, unknown> }).current;
              if (curr && typeof curr.temperature_2m === 'number') {
                const code = Number(curr.weather_code ?? 0);
                updateCachedWeatherContext({
                  tempC: curr.temperature_2m,
                  conditionCode: code,
                  condition: mapWmoCodeToCondition(code),
                  wind: Number(curr.wind_speed_10m ?? 0),
                  humidity:
                    typeof curr.relative_humidity_2m === 'number'
                      ? curr.relative_humidity_2m
                      : undefined,
                  location:
                    typeof ctx.config.city === 'string' ? ctx.config.city : undefined,
                  updatedAt: Date.now(),
                });
              }
            }
          } else if (source.type === 'rss-atom') {
            value = parseFeedDocument(res.body, source.limit);
          } else {
            value = parseIcalDocument(res.body, source.daysAhead, source.limit);
          }

          setCachedSourceResponse(cacheKey, value, source.refreshSeconds * 1000);
          return { ok: true, value };
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Fetch failed';
          return { ok: false, error: message };
        }
      };

      const existingInFlight = ctx.forceRefresh
        ? undefined
        : inFlightRequests.get(cacheKey);
      const pending = existingInFlight ?? executeRequest();
      if (!existingInFlight && !ctx.forceRefresh) {
        inFlightRequests.set(cacheKey, pending);
      }

      let outcome: FetchSourceOutcome;
      try {
        outcome = await pending;
      } finally {
        if (
          !existingInFlight &&
          !ctx.forceRefresh &&
          inFlightRequests.get(cacheKey) === pending
        ) {
          inFlightRequests.delete(cacheKey);
        }
      }

      if (outcome.ok) {
        return { ok: true, data: outcome.value };
      }
      if (source.type !== 'ical' && source.fallback !== undefined) {
        return { ok: false, data: source.fallback, error: outcome.error };
      }
      return { ok: false, data: null, error: outcome.error };
    }
  }
}

export async function resolveAllDeclarativeSources(
  spec: DeclarativeWidgetSpec,
  ctx: PipelineFetchContext,
): Promise<{ data: Record<string, unknown>; errors: Record<string, string> }> {
  const entries = Object.entries(spec.sources);
  const data: Record<string, unknown> = {};
  const errors: Record<string, string> = {};

  await Promise.all(
    entries.map(async ([name, source]) => {
      const result = await resolveDeclarativeSource(source, ctx);
      data[name] = result.data;
      if (!result.ok && result.error) {
        errors[name] = result.error;
      }
    }),
  );

  return { data, errors };
}
