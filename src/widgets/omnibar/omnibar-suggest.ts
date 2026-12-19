import {
  isSafeHttpUrl,
  type OmniBarSuggestProvider,
  type SearchEngineId,
} from '@/schemas/dotfiles-defaults';
import { useDebugStore } from '@/stores/use-debug-store';
import { hasOptionalOriginPermission } from '@/utils/browser-permissions';

export type ResolvedSuggestProvider = 'google' | 'bing' | 'duckduckgo' | 'baidu';

export interface SuggestDiagnosticInfo {
  provider: ResolvedSuggestProvider;
  ok: boolean;
  source: 'network' | 'cache' | 'fallback' | 'skipped' | 'error';
  count: number;
  elapsedMs: number;
  needsPermission?: boolean;
  originPattern?: string;
  error?: string;
  timestamp: number;
}

let lastSuggestDiagnostic: SuggestDiagnosticInfo | null = null;

export function getLastSuggestDiagnostic(): SuggestDiagnosticInfo | null {
  return lastSuggestDiagnostic;
}

function logSuggestDebug(
  level: 'info' | 'warn' | 'error',
  message: string,
  detail?: string,
): void {
  try {
    useDebugStore.getState().log(level, 'omnibar:suggest', message, detail);
  } catch {
    // Never break search completion due to debug store issues
  }
}

const SENSITIVE_QUERY_RE =
  /\b(?:sk-[a-z0-9]{16,}|ghp_[a-z0-9]{20,}|gho_[a-z0-9]{20,}|xox[baprs]-[a-z0-9-]{10,}|AIza[0-9A-Za-z_-]{20,}|Bearer\s+\S{12,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})\b/i;

const BARE_DOMAIN_RE =
  /^(?:localhost(?::\d{1,5})?|(?:(?:\d{1,3}\.){3}\d{1,3})(?::\d{1,5})?|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}(?::\d{1,5})?)(?:\/[^\s]*)?$/i;

const INLINE_MATH_ALLOWED_RE = /^[0-9+\-*/%^().\s]+$/;
const INLINE_MATH_OPERATOR_RE = /[+\-*/%^]/;
const INLINE_MATH_DIGIT_RE = /\d/;

export function isSensitiveQuery(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 120) return true;
  return SENSITIVE_QUERY_RE.test(trimmed);
}

export function resolveDirectUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  if (isSafeHttpUrl(trimmed)) return trimmed;
  if (!BARE_DOMAIN_RE.test(trimmed)) return null;
  const isLocalHostOrIp =
    /^localhost(?::|\/|$)/i.test(trimmed) ||
    /^(?:\d{1,3}\.){3}\d{1,3}(?::|\/|$)/.test(trimmed);
  const candidate = `${isLocalHostOrIp ? 'http' : 'https'}://${trimmed}`;
  return isSafeHttpUrl(candidate) ? candidate : null;
}

export function looksLikeInlineMath(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.length < 3 || trimmed.length > 80) return false;
  if (!INLINE_MATH_ALLOWED_RE.test(trimmed)) return false;
  if (!INLINE_MATH_DIGIT_RE.test(trimmed) || !INLINE_MATH_OPERATOR_RE.test(trimmed)) {
    return false;
  }
  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) return false;
  if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(trimmed)) return false;
  return true;
}

export function splitSuggestionHighlight(
  suggestion: string,
  query: string,
): { prefix: string; rest: string } {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) return { prefix: '', rest: suggestion };
  if (suggestion.toLowerCase().startsWith(trimmedQuery.toLowerCase())) {
    return {
      prefix: suggestion.slice(0, trimmedQuery.length),
      rest: suggestion.slice(trimmedQuery.length),
    };
  }
  return { prefix: '', rest: suggestion };
}

const MAX_SUGGESTIONS = 6;
const SUGGEST_CACHE_LIMIT = 64;
const SUGGEST_CACHE_TTL_MS = 5 * 60 * 1000;
const SUGGEST_TIMEOUT_MS = 3500;
const PROVIDER_COOLDOWN_MS = 60 * 1000;

interface CacheEntry {
  items: string[];
  expiresAt: number;
}

const suggestionCache = new Map<string, CacheEntry>();
const failedProviders = new Map<ResolvedSuggestProvider, number>();

export function clearSuggestionCache(): void {
  suggestionCache.clear();
  failedProviders.clear();
  lastSuggestDiagnostic = null;
}

export function resolveSuggestProvider(
  preference: OmniBarSuggestProvider,
  activeEngineId: SearchEngineId,
): ResolvedSuggestProvider {
  if (preference !== 'auto') {
    return preference;
  }
  const normalized = activeEngineId.toLowerCase();
  if (normalized.includes('bing')) return 'bing';
  if (normalized.includes('duck') || normalized === 'ddg') return 'duckduckgo';
  if (normalized.includes('baidu')) return 'baidu';
  if (normalized.includes('google')) return 'google';
  return 'bing';
}

const SUGGEST_ORIGIN_PATTERNS: Record<ResolvedSuggestProvider, string> = {
  google: 'https://suggestqueries.google.com/*',
  bing: 'https://api.bing.com/*',
  duckduckgo: 'https://duckduckgo.com/*',
  baidu: 'https://www.baidu.com/*',
};

export function getSuggestOriginPattern(provider: ResolvedSuggestProvider): string {
  return SUGGEST_ORIGIN_PATTERNS[provider];
}

export function buildSuggestEndpointUrl(
  provider: ResolvedSuggestProvider,
  query: string,
): string {
  const encoded = encodeURIComponent(query);
  switch (provider) {
    case 'google':
      return `https://suggestqueries.google.com/complete/search?client=firefox&q=${encoded}`;
    case 'bing':
      return `https://api.bing.com/qsonhs.aspx?q=${encoded}`;
    case 'duckduckgo':
      return `https://duckduckgo.com/ac/?q=${encoded}&type=list`;
    case 'baidu':
      return `https://www.baidu.com/sugrec?prod=pc&wd=${encoded}`;
  }
}

export function parseSuggestPayload(
  provider: ResolvedSuggestProvider,
  payload: unknown,
  originalQuery: string,
  limit = MAX_SUGGESTIONS,
): string[] {
  let rawList: unknown[] = [];

  if (provider === 'baidu') {
    if (
      payload &&
      typeof payload === 'object' &&
      Array.isArray((payload as { g?: unknown[] }).g)
    ) {
      rawList = (payload as { g: unknown[] }).g.map((item) =>
        item && typeof item === 'object' ? (item as { q?: unknown }).q : null,
      );
    }
  } else if (
    provider === 'bing' &&
    payload &&
    typeof payload === 'object' &&
    'AS' in payload
  ) {
    const results = (
      payload as { AS?: { Results?: Array<{ Suggests?: Array<{ Txt?: unknown }> }> } }
    ).AS?.Results;
    if (Array.isArray(results)) {
      rawList = results.flatMap((group) =>
        Array.isArray(group?.Suggests)
          ? group.Suggests.map((item) => item?.Txt ?? null)
          : [],
      );
    }
  } else if (Array.isArray(payload) && Array.isArray(payload[1])) {
    // OpenSearch JSON format: [query, [suggestion1, suggestion2, ...]]
    rawList = payload[1];
  } else if (Array.isArray(payload)) {
    // DuckDuckGo object-array fallback: [{ phrase: "..." }]
    rawList = payload.map((item) =>
      item && typeof item === 'object' ? (item as { phrase?: unknown }).phrase : item,
    );
  }

  const normalizedQuery = originalQuery.trim().toLowerCase();
  const seen = new Set<string>();
  const results: string[] = [];

  for (const entry of rawList) {
    if (typeof entry !== 'string') continue;
    const cleaned = entry.replace(/\s+/g, ' ').trim();
    if (!cleaned || cleaned.length > 140) continue;
    const lower = cleaned.toLowerCase();
    if (lower === normalizedQuery || seen.has(lower)) continue;
    seen.add(lower);
    results.push(cleaned);
    if (results.length >= limit) break;
  }

  return results;
}

export function shouldFetchOnlineSuggestions(rawQuery: string): boolean {
  const trimmed = rawQuery.trim();
  if (!trimmed || trimmed.length > 120) return false;
  if (trimmed.startsWith('=') || trimmed.startsWith('>')) return false;
  if (resolveDirectUrl(trimmed) !== null) return false;
  if (isSensitiveQuery(trimmed)) return false;
  return true;
}

function getCached(cacheKey: string, now: number): string[] | null {
  const hit = suggestionCache.get(cacheKey);
  if (!hit) return null;
  if (hit.expiresAt < now) {
    suggestionCache.delete(cacheKey);
    return null;
  }
  // Refresh LRU order
  suggestionCache.delete(cacheKey);
  suggestionCache.set(cacheKey, hit);
  return hit.items;
}

function setCached(cacheKey: string, items: string[], now: number): void {
  if (suggestionCache.size >= SUGGEST_CACHE_LIMIT) {
    const oldestKey = suggestionCache.keys().next().value;
    if (oldestKey !== undefined) {
      suggestionCache.delete(oldestKey);
    }
  }
  suggestionCache.set(cacheKey, { items, expiresAt: now + SUGGEST_CACHE_TTL_MS });
}

async function fetchFromProvider(
  provider: ResolvedSuggestProvider,
  query: string,
  fetchImpl: typeof fetch,
  signal?: AbortSignal,
): Promise<string[]> {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), SUGGEST_TIMEOUT_MS);

  try {
    const url = buildSuggestEndpointUrl(provider, query);
    const response = await fetchImpl(url, {
      method: 'GET',
      signal: controller.signal,
      credentials: 'omit',
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const payload: unknown = await response.json();
    return parseSuggestPayload(provider, payload, query);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

export interface FetchSuggestionsOptions {
  query: string;
  activeEngineId: SearchEngineId;
  providerPreference: OmniBarSuggestProvider;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
  now?: number;
}

/**
 * Fetches query completions with LRU caching, privacy filtering, and automatic
 * CORS/network fallback to Bing OpenSearch when a primary endpoint is blocked.
 */
export async function fetchSearchSuggestions({
  query,
  activeEngineId,
  providerPreference,
  signal,
  fetchImpl = globalThis.fetch,
  now = Date.now(),
}: FetchSuggestionsOptions): Promise<string[]> {
  const trimmed = query.trim();
  if (!shouldFetchOnlineSuggestions(trimmed) || typeof fetchImpl !== 'function') {
    return [];
  }

  const primary = resolveSuggestProvider(providerPreference, activeEngineId);
  const failedAt = failedProviders.get(primary);
  const isPrimaryCoolingDown =
    failedAt !== undefined && now - failedAt < PROVIDER_COOLDOWN_MS;
  const candidates: ResolvedSuggestProvider[] = [];
  if (!isPrimaryCoolingDown) {
    candidates.push(primary);
  }
  if (primary !== 'bing') {
    candidates.push('bing');
  }
  if (candidates.length === 0) {
    candidates.push(primary);
  }

  const cacheKey = `${primary}:${trimmed.toLowerCase()}`;
  const cached = getCached(cacheKey, now);
  if (cached) {
    lastSuggestDiagnostic = {
      provider: primary,
      ok: true,
      source: 'cache',
      count: cached.length,
      elapsedMs: 0,
      timestamp: now,
    };
    logSuggestDebug('info', `Cache hit (${primary}): ${cached.length} items`);
    return cached;
  }

  let lastError = 'Unknown error';
  const startedAt = now;
  for (let i = 0; i < candidates.length; i += 1) {
    const provider = candidates[i] as ResolvedSuggestProvider;
    if (signal?.aborted) return [];
    const reqStart = Date.now();
    try {
      const items = await fetchFromProvider(provider, trimmed, fetchImpl, signal);
      const elapsedMs = Math.max(0, Date.now() - reqStart);
      failedProviders.delete(provider);
      setCached(cacheKey, items, now);
      lastSuggestDiagnostic = {
        provider,
        ok: true,
        source: i > 0 ? 'fallback' : 'network',
        count: items.length,
        elapsedMs,
        timestamp: Date.now(),
      };
      logSuggestDebug(
        'info',
        `${i > 0 ? 'Fallback' : 'Fetched'} ${provider}: ${items.length} items (${elapsedMs}ms)`,
        buildSuggestEndpointUrl(provider, trimmed),
      );
      return items;
    } catch (err) {
      if (signal?.aborted) return [];
      const elapsedMs = Math.max(0, Date.now() - reqStart);
      const msg =
        err instanceof Error
          ? `${err.name === 'AbortError' ? 'Timeout' : err.name}: ${err.message}`
          : String(err);
      lastError = msg;
      if (provider !== 'bing') {
        failedProviders.set(provider, now);
      }
      logSuggestDebug(
        'warn',
        `Provider ${provider} failed (${elapsedMs}ms)`,
        `${msg} | ${buildSuggestEndpointUrl(provider, trimmed)}`,
      );
    }
  }

  const totalMs = Math.max(0, Date.now() - startedAt);
  const originPattern = getSuggestOriginPattern(primary);
  const hasPerm = await hasOptionalOriginPermission(originPattern);
  const needsPermission =
    !hasPerm &&
    typeof (globalThis as { chrome?: { permissions?: unknown } }).chrome
      ?.permissions !== 'undefined';
  lastSuggestDiagnostic = {
    provider: primary,
    ok: false,
    source: 'error',
    count: 0,
    elapsedMs: totalMs,
    needsPermission,
    originPattern: needsPermission ? originPattern : undefined,
    error: needsPermission
      ? `CORS / missing host permission (${originPattern})`
      : lastError,
    timestamp: Date.now(),
  };
  logSuggestDebug(
    'error',
    needsPermission
      ? `Missing optional host permission for ${originPattern}`
      : `All suggest providers failed (primary=${primary}, tried=${candidates.join(',')})`,
    lastSuggestDiagnostic.error,
  );
  return [];
}
