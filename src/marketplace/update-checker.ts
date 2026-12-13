import * as v from 'valibot';
import { DEFAULT_REGISTRY_CDNS } from './registry-client';
import {
  hasPrototypePollutionKey,
  isSafeHttpsUrl,
  LocaleTextSchema,
  SafeHttpsUrlSchema,
} from './registry-schema';

const UPDATE_CACHE_KEY = 'omt:cache:version-check:v1';
const UPDATE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

export const RemoteVersionManifestSchema = v.object({
  schemaVersion: v.literal(1),
  version: v.pipe(
    v.string(),
    v.trim(),
    v.regex(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/, 'Expected semver version'),
  ),
  releasedAt: v.string(),
  releaseUrl: SafeHttpsUrlSchema,
  minRegistrySchemaVersion: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1))),
  changelog: v.optional(LocaleTextSchema),
});

export type RemoteVersionManifest = v.InferOutput<typeof RemoteVersionManifestSchema>;

interface CachedVersionRecord {
  fetchedAt: number;
  etag?: string;
  sourceUrl: string;
  manifest: RemoteVersionManifest;
}

export interface UpdateCheckResult {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  manifest?: RemoteVersionManifest;
  source: 'remote' | 'cache' | 'error';
  sourceUrl?: string;
}

/**
 * Compares two semver strings (`a` vs `b`).
 * Returns 1 if `a > b`, -1 if `a < b`, 0 if equal.
 */
export function compareSemver(a: string, b: string): number {
  const parse = (raw: string) => {
    const [core, pre = ''] = raw.trim().replace(/^v/, '').split('-');
    const parts = (core ?? '0.0.0').split('.').map((n) => Number.parseInt(n, 10) || 0);
    return {
      major: parts[0] ?? 0,
      minor: parts[1] ?? 0,
      patch: parts[2] ?? 0,
      pre,
    };
  };

  const pa = parse(a);
  const pb = parse(b);

  if (pa.major !== pb.major) return pa.major > pb.major ? 1 : -1;
  if (pa.minor !== pb.minor) return pa.minor > pb.minor ? 1 : -1;
  if (pa.patch !== pb.patch) return pa.patch > pb.patch ? 1 : -1;

  if (pa.pre === pb.pre) return 0;
  if (!pa.pre) return 1;
  if (!pb.pre) return -1;
  return pa.pre > pb.pre ? 1 : -1;
}

function readCachedVersion(): CachedVersionRecord | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(UPDATE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedVersionRecord;
    if (hasPrototypePollutionKey(parsed.manifest)) return null;
    const validated = v.safeParse(RemoteVersionManifestSchema, parsed.manifest);
    if (!validated.success) return null;
    return { ...parsed, manifest: validated.output };
  } catch {
    return null;
  }
}

function writeCachedVersion(record: CachedVersionRecord): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(UPDATE_CACHE_KEY, JSON.stringify(record));
  } catch {
    // Ignore quota errors
  }
}

/**
 * Checks for extension updates against the static GitHub Pages / jsDelivr
 * `registry/version.json` endpoint with 12h TTL & ETag caching.
 */
export async function checkForExtensionUpdate(
  currentVersion: string,
  options: { registryBaseUrl?: string; forceRefresh?: boolean } = {},
): Promise<UpdateCheckResult> {
  const cached = readCachedVersion();
  if (
    cached &&
    !options.forceRefresh &&
    Date.now() - cached.fetchedAt < UPDATE_TTL_MS
  ) {
    return {
      hasUpdate: compareSemver(cached.manifest.version, currentVersion) > 0,
      currentVersion,
      latestVersion: cached.manifest.version,
      manifest: cached.manifest,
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
    const url = `${base}/version.json`;
    try {
      const headers: Record<string, string> = {};
      if (cached?.etag && cached.sourceUrl === url) {
        headers['If-None-Match'] = cached.etag;
      }
      const res = await fetch(url, { headers });
      if (res.status === 304 && cached) {
        writeCachedVersion({ ...cached, fetchedAt: Date.now() });
        return {
          hasUpdate: compareSemver(cached.manifest.version, currentVersion) > 0,
          currentVersion,
          latestVersion: cached.manifest.version,
          manifest: cached.manifest,
          source: 'cache',
          sourceUrl: url,
        };
      }
      if (!res.ok) continue;

      const json: unknown = await res.json();
      if (hasPrototypePollutionKey(json)) continue;
      const validated = v.safeParse(RemoteVersionManifestSchema, json);
      if (!validated.success) continue;

      const etag = res.headers.get('etag') ?? undefined;
      writeCachedVersion({
        fetchedAt: Date.now(),
        etag,
        sourceUrl: url,
        manifest: validated.output,
      });

      return {
        hasUpdate: compareSemver(validated.output.version, currentVersion) > 0,
        currentVersion,
        latestVersion: validated.output.version,
        manifest: validated.output,
        source: 'remote',
        sourceUrl: url,
      };
    } catch {
      // Fail over to next CDN
    }
  }

  if (cached) {
    return {
      hasUpdate: compareSemver(cached.manifest.version, currentVersion) > 0,
      currentVersion,
      latestVersion: cached.manifest.version,
      manifest: cached.manifest,
      source: 'cache',
      sourceUrl: cached.sourceUrl,
    };
  }

  return {
    hasUpdate: false,
    currentVersion,
    latestVersion: currentVersion,
    source: 'error',
  };
}
