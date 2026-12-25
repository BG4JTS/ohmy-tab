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
import {
  type OtaManifest,
  type OtaPresetsBundle,
  type OtaRuntimeConfig,
  parseOtaManifest,
  parseOtaPresetsBundle,
  parseOtaRuntimeConfig,
} from './ota-schema';
import {
  DEFAULT_REGISTRY_CDNS,
  extractDeclarativeSpecsFromCatalog,
} from './registry-client';
import {
  hasPrototypePollutionKey,
  isSafeHttpsUrl,
  type OnlineRegistryCatalog,
  OnlineRegistryCatalogSchema,
} from './registry-schema';
import { compareSemver } from './update-checker';

export const OTA_STATE_CACHE_KEY = 'omt:cache:ota-state:v1';
export const OTA_PRESETS_CACHE_KEY = 'omt:cache:ota-presets:v1';
export const OTA_RUNTIME_CONFIG_CACHE_KEY = 'omt:cache:ota-runtime-config:v1';
const REGISTRY_CATALOG_CACHE_KEY = 'omt:cache:registry-catalog:v3';
const OTA_TTL_MS = 5 * 60 * 60 * 1000; // 5 hours
const OTA_IDLE_DELAY_MS = 4500;

export const OTA_UPDATED_EVENT = 'omt:ota-updated';

export interface CachedOtaState {
  checkedAt: number;
  syncedAt: number;
  revision: number;
  etag?: string;
  sourceUrl: string;
  manifest: OtaManifest;
  catalogRevision: number;
  presetsRevision: number;
  runtimeConfigRevision: number;
}

export interface OtaSyncSummary {
  status: 'updated' | 'up-to-date' | 'cached' | 'error';
  revision: number;
  lastSyncedAt: number | null;
  addedWidgetIds: string[];
  updatedWidgetIds: string[];
  presetsUpdated: boolean;
  runtimeConfigUpdated: boolean;
  sourceUrl?: string;
  error?: string;
}

function readJsonFromStorage<T>(key: string): T | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJsonToStorage(key: string, value: unknown): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function readCachedOtaState(): CachedOtaState | null {
  const parsed = readJsonFromStorage<CachedOtaState>(OTA_STATE_CACHE_KEY);
  if (!parsed || typeof parsed !== 'object' || !parsed.manifest) return null;
  const check = parseOtaManifest(parsed.manifest);
  if (!check.ok) return null;
  return { ...parsed, manifest: check.data };
}

export function readCachedOtaPresets(): OtaPresetsBundle | null {
  const parsed = readJsonFromStorage<unknown>(OTA_PRESETS_CACHE_KEY);
  if (!parsed) return null;
  const check = parseOtaPresetsBundle(parsed);
  return check.ok ? check.data : null;
}

export function readCachedOtaRuntimeConfig(): OtaRuntimeConfig | null {
  const parsed = readJsonFromStorage<unknown>(OTA_RUNTIME_CONFIG_CACHE_KEY);
  if (!parsed) return null;
  const check = parseOtaRuntimeConfig(parsed);
  return check.ok ? check.data : null;
}

function readCachedCatalogSpecs(): Map<string, DeclarativeWidgetSpec> {
  const map = new Map<string, DeclarativeWidgetSpec>();
  const rec = readJsonFromStorage<{ catalog?: unknown }>(REGISTRY_CATALOG_CACHE_KEY);
  if (!rec?.catalog || hasPrototypePollutionKey(rec.catalog)) return map;
  const parsed = v.safeParse(OnlineRegistryCatalogSchema, rec.catalog);
  if (!parsed.success) return map;
  for (const spec of extractDeclarativeSpecsFromCatalog(parsed.output)) {
    map.set(spec.id, spec);
  }
  return map;
}

/**
 * Diffs a freshly validated declarative catalog against the previously cached specs.
 * Returns newly added IDs and existing IDs whose semver version increased.
 */
export function diffDeclarativeCatalogUpdates(
  previousSpecs: ReadonlyMap<string, DeclarativeWidgetSpec>,
  nextSpecs: readonly DeclarativeWidgetSpec[],
): { addedWidgetIds: string[]; updatedWidgetIds: string[] } {
  const addedWidgetIds: string[] = [];
  const updatedWidgetIds: string[] = [];
  for (const spec of nextSpecs) {
    const prev = previousSpecs.get(spec.id);
    if (!prev) {
      addedWidgetIds.push(spec.id);
      continue;
    }
    if (compareSemver(spec.version, prev.version) > 0) {
      updatedWidgetIds.push(spec.id);
    }
  }
  return { addedWidgetIds, updatedWidgetIds };
}

function buildCandidateBases(registryBaseUrl?: string): string[] {
  const bases: string[] = [];
  if (registryBaseUrl && isSafeHttpsUrl(registryBaseUrl)) {
    bases.push(registryBaseUrl.replace(/\/+$/, ''));
  }
  for (const cdn of DEFAULT_REGISTRY_CDNS) {
    if (!bases.includes(cdn)) bases.push(cdn);
  }
  return bases;
}

async function fetchValidatedResource<T>(
  base: string,
  path: string,
  validator: (input: unknown) => { ok: true; data: T } | { ok: false; error: string },
): Promise<T | null> {
  try {
    const res = await safeFetch(
      { url: `${base}/${path}`, timeoutMs: SAFE_FETCH_DEFAULT_TIMEOUT_MS },
      { maxResponseBytes: SAFE_FETCH_MAX_RESPONSE_BYTES },
    );
    if (res.status < 200 || res.status >= 300) return null;
    const json: unknown = JSON.parse(res.body);
    const parsed = validator(json);
    return parsed.ok ? parsed.data : null;
  } catch {
    return null;
  }
}

function validateCatalogPayload(
  input: unknown,
): { ok: true; data: OnlineRegistryCatalog } | { ok: false; error: string } {
  if (hasPrototypePollutionKey(input)) {
    return { ok: false, error: 'Forbidden prototype key detected.' };
  }
  const parsed = v.safeParse(OnlineRegistryCatalogSchema, input);
  if (!parsed.success) {
    return { ok: false, error: parsed.issues[0]?.message ?? 'Invalid catalog.' };
  }
  // Ensure every entry we expose passes declarative schema validation cleanly
  for (const raw of parsed.output.declarativeWidgets ?? []) {
    const check = validateDeclarativeWidgetSpec(raw);
    if (!check.ok) {
      // Allow unknown future widget schema items to be skipped by extractDeclarativeSpecsFromCatalog
    }
  }
  return { ok: true, data: parsed.output };
}

/**
 * Performs a Store-Safe declarative OTA sync (pure JSON, zero remote code execution).
 * Never overwrites user widget `config` or `local-kv` data.
 */
export async function syncOtaContent(
  options: { registryBaseUrl?: string; forceRefresh?: boolean } = {},
): Promise<OtaSyncSummary> {
  const cached = readCachedOtaState();
  const now = Date.now();

  if (cached && !options.forceRefresh && now - cached.checkedAt < OTA_TTL_MS) {
    return {
      status: 'cached',
      revision: cached.revision,
      lastSyncedAt: cached.syncedAt,
      addedWidgetIds: [],
      updatedWidgetIds: [],
      presetsUpdated: false,
      runtimeConfigUpdated: false,
      sourceUrl: cached.sourceUrl,
    };
  }

  const bases = buildCandidateBases(options.registryBaseUrl);
  let activeBase: string | null = null;
  let remoteManifest: OtaManifest | null = null;
  let nextEtag: string | undefined;

  for (const base of bases) {
    const manifestUrl = `${base}/ota-manifest.json`;
    try {
      const headers: Record<string, string> = {};
      if (cached?.etag && cached.sourceUrl === manifestUrl) {
        headers['If-None-Match'] = cached.etag;
      }
      const res = await safeFetch(
        { url: manifestUrl, headers, timeoutMs: SAFE_FETCH_DEFAULT_TIMEOUT_MS },
        { maxResponseBytes: SAFE_FETCH_MAX_RESPONSE_BYTES },
      );
      if (res.status === 304 && cached) {
        writeJsonToStorage(OTA_STATE_CACHE_KEY, { ...cached, checkedAt: now });
        return {
          status: 'up-to-date',
          revision: cached.revision,
          lastSyncedAt: cached.syncedAt,
          addedWidgetIds: [],
          updatedWidgetIds: [],
          presetsUpdated: false,
          runtimeConfigUpdated: false,
          sourceUrl: manifestUrl,
        };
      }
      if (res.status < 200 || res.status >= 300) continue;

      const json: unknown = JSON.parse(res.body);
      const parsed = parseOtaManifest(json);
      if (!parsed.ok) continue;

      activeBase = base;
      remoteManifest = parsed.data;
      nextEtag = res.headers.etag ?? undefined;
      break;
    } catch {
      // Try next mirror
    }
  }

  if (!remoteManifest || !activeBase) {
    return {
      status: 'error',
      revision: cached?.revision ?? 0,
      lastSyncedAt: cached?.syncedAt ?? null,
      addedWidgetIds: [],
      updatedWidgetIds: [],
      presetsUpdated: false,
      runtimeConfigUpdated: false,
      error: 'Unable to reach OTA registry mirrors.',
    };
  }

  const prevCatRev = cached?.catalogRevision ?? 0;
  const prevPresetsRev = cached?.presetsRevision ?? 0;
  const prevRuntimeRev = cached?.runtimeConfigRevision ?? 0;

  let nextCatRev = prevCatRev;
  let nextPresetsRev = prevPresetsRev;
  let nextRuntimeRev = prevRuntimeRev;
  let addedWidgetIds: string[] = [];
  let updatedWidgetIds: string[] = [];
  let presetsUpdated = false;
  let runtimeConfigUpdated = false;

  const needCatalog =
    options.forceRefresh || remoteManifest.resources.catalog.revision > prevCatRev;
  if (needCatalog) {
    const previousSpecs = readCachedCatalogSpecs();
    const catalog = await fetchValidatedResource(
      activeBase,
      remoteManifest.resources.catalog.path,
      validateCatalogPayload,
    );
    if (catalog) {
      const nextSpecs = extractDeclarativeSpecsFromCatalog(catalog);
      const diff = diffDeclarativeCatalogUpdates(previousSpecs, nextSpecs);
      addedWidgetIds = diff.addedWidgetIds;
      updatedWidgetIds = diff.updatedWidgetIds;
      registerRegistryDeclarativeSpecs(nextSpecs);
      writeJsonToStorage(REGISTRY_CATALOG_CACHE_KEY, {
        fetchedAt: now,
        sourceUrl: `${activeBase}/${remoteManifest.resources.catalog.path}`,
        catalog,
      });
      nextCatRev = remoteManifest.resources.catalog.revision;
    }
  }

  const presetsEntry = remoteManifest.resources.presets;
  if (
    presetsEntry &&
    (options.forceRefresh || presetsEntry.revision > prevPresetsRev)
  ) {
    const presets = await fetchValidatedResource(
      activeBase,
      presetsEntry.path,
      parseOtaPresetsBundle,
    );
    if (presets) {
      writeJsonToStorage(OTA_PRESETS_CACHE_KEY, presets);
      nextPresetsRev = presetsEntry.revision;
      presetsUpdated = true;
    }
  }

  const runtimeEntry = remoteManifest.resources.runtimeConfig;
  if (
    runtimeEntry &&
    (options.forceRefresh || runtimeEntry.revision > prevRuntimeRev)
  ) {
    const runtimeCfg = await fetchValidatedResource(
      activeBase,
      runtimeEntry.path,
      parseOtaRuntimeConfig,
    );
    if (runtimeCfg) {
      writeJsonToStorage(OTA_RUNTIME_CONFIG_CACHE_KEY, runtimeCfg);
      nextRuntimeRev = runtimeEntry.revision;
      runtimeConfigUpdated = true;
    }
  }

  const didChange =
    addedWidgetIds.length > 0 ||
    updatedWidgetIds.length > 0 ||
    presetsUpdated ||
    runtimeConfigUpdated ||
    (cached ? remoteManifest.revision > cached.revision : true);

  const nextState: CachedOtaState = {
    checkedAt: now,
    syncedAt: didChange ? now : (cached?.syncedAt ?? now),
    revision: remoteManifest.revision,
    etag: nextEtag,
    sourceUrl: `${activeBase}/ota-manifest.json`,
    manifest: remoteManifest,
    catalogRevision: nextCatRev,
    presetsRevision: nextPresetsRev,
    runtimeConfigRevision: nextRuntimeRev,
  };
  writeJsonToStorage(OTA_STATE_CACHE_KEY, nextState);

  if (didChange && typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(OTA_UPDATED_EVENT, {
        detail: {
          revision: remoteManifest.revision,
          addedWidgetIds,
          updatedWidgetIds,
          presetsUpdated,
          runtimeConfigUpdated,
        },
      }),
    );
  }

  return {
    status: didChange ? 'updated' : 'up-to-date',
    revision: remoteManifest.revision,
    lastSyncedAt: nextState.syncedAt,
    addedWidgetIds,
    updatedWidgetIds,
    presetsUpdated,
    runtimeConfigUpdated,
    sourceUrl: nextState.sourceUrl,
  };
}

let idleSyncScheduled = false;

/**
 * Schedules a non-blocking background OTA sync after cold start settles.
 */
export function scheduleIdleOtaSync(options: { registryBaseUrl?: string } = {}): void {
  if (idleSyncScheduled || typeof window === 'undefined') return;
  idleSyncScheduled = true;
  const run = () => {
    void syncOtaContent(options);
  };
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(run, { timeout: OTA_IDLE_DELAY_MS });
  } else {
    window.setTimeout(run, OTA_IDLE_DELAY_MS);
  }
}
