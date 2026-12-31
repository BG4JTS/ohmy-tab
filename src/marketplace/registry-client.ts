import * as v from 'valibot';
import {
  SAFE_FETCH_DEFAULT_TIMEOUT_MS,
  SAFE_FETCH_MAX_RESPONSE_BYTES,
  safeFetch,
} from '@/utils/safe-fetch';
import { registerRegistryDeclarativeSpecs } from '@/widgets/declarative/core-blueprints';
import {
  type DeclarativeWidgetSpec,
  validateDeclarativeWidgetSpec,
} from '@/widgets/declarative/schema';
import { OFFICIAL_DECLARATIVE_BLUEPRINTS } from './official-blueprints';
import {
  hasPrototypePollutionKey,
  isSafeHttpsUrl,
  type OnlineRegistryCatalog,
  OnlineRegistryCatalogSchema,
} from './registry-schema';

export const DEFAULT_REGISTRY_CDNS = [
  'https://bg4jts.github.io/ohmy-tab/registry',
  'https://cdn.jsdelivr.net/gh/BG4JTS/ohmy-tab@main/registry',
] as const;

const REGISTRY_CACHE_KEY = 'omt:cache:registry-catalog:v3';
const REGISTRY_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

interface CachedCatalogRecord {
  fetchedAt: number;
  etag?: string;
  sourceUrl: string;
  catalog: OnlineRegistryCatalog;
}

export const OFFLINE_FALLBACK_CATALOG: OnlineRegistryCatalog = {
  schemaVersion: 3,
  updatedAt: '2026-12-18T00:00:00.000Z',
  declarativeWidgets: [...OFFICIAL_DECLARATIVE_BLUEPRINTS],
  widgets: [
    {
      schemaVersion: 2,
      id: 'pixel-pomodoro',
      version: '1.0.0',
      name: { en: 'Pixel Pomodoro', zh: '像素番茄钟' },
      description: {
        en: 'Retro CRT pixel-art focus timer (Developer Sandbox example).',
        zh: '复古像素终端风专注计时器（开发者沙箱示例）。',
      },
      author: 'OhMyTab Official',
      category: 'productivity',
      defaultSize: '2x2',
      supportedSizes: ['2x1', '2x2', '4x2'],
      surfaceStyle: 'frameless',
      themeMode: 'custom',
      source: {
        kind: 'remote',
        entryUrl:
          'https://bg4jts.github.io/ohmy-tab/examples/developer-sandbox/pixel-pomodoro/index.html',
      },
      permissions: { storage: true, domains: [] },
      configSchema: [],
    },
    {
      schemaVersion: 2,
      id: 'particle-clock',
      version: '1.0.0',
      name: { en: 'Particle Orbital Clock', zh: '粒子轨道时钟' },
      description: {
        en: 'Frameless interactive Canvas orbital clock (Developer Sandbox example).',
        zh: '无边框交互式 Canvas 粒子轨道时钟（开发者沙箱示例）。',
      },
      author: 'OhMyTab Official',
      category: 'creative',
      defaultSize: '2x2',
      supportedSizes: ['2x1', '2x2', '4x2', '4x3'],
      surfaceStyle: 'frameless',
      themeMode: 'custom',
      source: {
        kind: 'remote',
        entryUrl:
          'https://bg4jts.github.io/ohmy-tab/examples/developer-sandbox/particle-clock/index.html',
      },
      permissions: { storage: false, domains: [] },
      configSchema: [],
    },
  ],
  curatedApps: [],
};

export function extractDeclarativeSpecsFromCatalog(
  catalog: OnlineRegistryCatalog,
): DeclarativeWidgetSpec[] {
  const rawList = catalog.declarativeWidgets ?? [];
  const valid: DeclarativeWidgetSpec[] = [];
  for (const item of rawList) {
    const parsed = validateDeclarativeWidgetSpec(item);
    if (parsed.ok) valid.push(parsed.data);
  }
  return valid;
}

function readCachedCatalog(): CachedCatalogRecord | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(REGISTRY_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedCatalogRecord;
    if (hasPrototypePollutionKey(parsed.catalog)) return null;
    const validated = v.safeParse(OnlineRegistryCatalogSchema, parsed.catalog);
    if (!validated.success) return null;
    return { ...parsed, catalog: validated.output };
  } catch {
    return null;
  }
}

function writeCachedCatalog(record: CachedCatalogRecord): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(REGISTRY_CACHE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage quota errors
  }
}

export interface RegistryFetchResult {
  catalog: OnlineRegistryCatalog;
  declarativeWidgets: DeclarativeWidgetSpec[];
  source: 'remote' | 'cache' | 'offline-fallback';
  sourceUrl?: string;
}

export async function fetchRegistryCatalog(
  options: { registryBaseUrl?: string; forceRefresh?: boolean } = {},
): Promise<RegistryFetchResult> {
  const cached = readCachedCatalog();
  if (
    cached &&
    !options.forceRefresh &&
    Date.now() - cached.fetchedAt < REGISTRY_TTL_MS
  ) {
    const specs = extractDeclarativeSpecsFromCatalog(cached.catalog);
    registerRegistryDeclarativeSpecs(specs);
    return {
      catalog: cached.catalog,
      declarativeWidgets: specs,
      source: 'cache',
      sourceUrl: cached.sourceUrl,
    };
  }

  const candidateBases: string[] = [];
  if (options.registryBaseUrl && isSafeHttpsUrl(options.registryBaseUrl)) {
    candidateBases.push(options.registryBaseUrl.replace(/\/+$/, ''));
  }
  for (const cdn of DEFAULT_REGISTRY_CDNS) {
    if (!candidateBases.includes(cdn)) {
      candidateBases.push(cdn);
    }
  }

  for (const base of candidateBases) {
    const url = `${base}/catalog.json`;
    try {
      const headers: Record<string, string> = {};
      if (cached?.etag && cached.sourceUrl === url) {
        headers['If-None-Match'] = cached.etag;
      }
      const res = await safeFetch(
        {
          url,
          headers,
          timeoutMs: SAFE_FETCH_DEFAULT_TIMEOUT_MS,
          cache: 'no-cache',
        },
        { maxResponseBytes: SAFE_FETCH_MAX_RESPONSE_BYTES },
      );
      if (res.status === 304 && cached) {
        writeCachedCatalog({ ...cached, fetchedAt: Date.now() });
        const specs = extractDeclarativeSpecsFromCatalog(cached.catalog);
        registerRegistryDeclarativeSpecs(specs);
        return {
          catalog: cached.catalog,
          declarativeWidgets: specs,
          source: 'cache',
          sourceUrl: url,
        };
      }
      if (res.status < 200 || res.status >= 300) continue;

      const json: unknown = JSON.parse(res.body);
      if (hasPrototypePollutionKey(json)) continue;
      const validated = v.safeParse(OnlineRegistryCatalogSchema, json);
      if (!validated.success) continue;

      const etag = res.headers.etag ?? undefined;
      writeCachedCatalog({
        fetchedAt: Date.now(),
        etag,
        sourceUrl: url,
        catalog: validated.output,
      });
      const specs = extractDeclarativeSpecsFromCatalog(validated.output);
      registerRegistryDeclarativeSpecs(specs);
      return {
        catalog: validated.output,
        declarativeWidgets: specs,
        source: 'remote',
        sourceUrl: url,
      };
    } catch {
      // Fail over to next CDN
    }
  }

  if (cached) {
    const specs = extractDeclarativeSpecsFromCatalog(cached.catalog);
    registerRegistryDeclarativeSpecs(specs);
    return {
      catalog: cached.catalog,
      declarativeWidgets: specs,
      source: 'cache',
      sourceUrl: cached.sourceUrl,
    };
  }

  registerRegistryDeclarativeSpecs(OFFICIAL_DECLARATIVE_BLUEPRINTS);
  return {
    catalog: OFFLINE_FALLBACK_CATALOG,
    declarativeWidgets: [...OFFICIAL_DECLARATIVE_BLUEPRINTS],
    source: 'offline-fallback',
  };
}

/**
 * Fetches additional user-subscribed federated catalog JSON URLs (HTTPS only).
 */
export async function fetchFederatedCatalogs(
  urls: readonly string[],
): Promise<DeclarativeWidgetSpec[]> {
  const merged: DeclarativeWidgetSpec[] = [];
  const seen = new Set<string>();

  await Promise.all(
    urls
      .filter((u) => isSafeHttpsUrl(u))
      .slice(0, 16)
      .map(async (url) => {
        try {
          const res = await safeFetch(
            { url, timeoutMs: SAFE_FETCH_DEFAULT_TIMEOUT_MS },
            { maxResponseBytes: SAFE_FETCH_MAX_RESPONSE_BYTES },
          );
          if (res.status < 200 || res.status >= 300) return;
          const json: unknown = JSON.parse(res.body);
          if (hasPrototypePollutionKey(json)) return;
          const validated = v.safeParse(OnlineRegistryCatalogSchema, json);
          if (!validated.success) return;
          for (const spec of extractDeclarativeSpecsFromCatalog(validated.output)) {
            if (!seen.has(spec.id)) {
              seen.add(spec.id);
              merged.push(spec);
            }
          }
        } catch {
          // Isolate per-catalog fetch failures
        }
      }),
  );

  if (merged.length > 0) {
    registerRegistryDeclarativeSpecs(merged);
  }
  return merged;
}
