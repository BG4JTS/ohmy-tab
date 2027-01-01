import * as v from 'valibot';
import {
  SAFE_FETCH_DEFAULT_TIMEOUT_MS,
  SAFE_FETCH_MAX_RESPONSE_BYTES,
  safeFetch,
} from '@/utils/safe-fetch';
import { DEFAULT_REGISTRY_CDNS } from './registry-client';
import {
  hasPrototypePollutionKey,
  isSafeHttpsUrl,
  LocaleTextSchema,
  SafeHttpsUrlSchema,
} from './registry-schema';

const UPDATE_CACHE_KEY = 'omt:cache:version-check:v1';
const UPDATE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

const ChannelStatusSchema = v.picklist([
  'live',
  'reviewing',
  'pending_developer',
  'unavailable',
]);

const ChannelReleaseInfoSchema = v.object({
  version: v.pipe(
    v.string(),
    v.trim(),
    v.regex(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/, 'Expected semver version'),
  ),
  status: ChannelStatusSchema,
  storeUrl: v.optional(v.nullable(SafeHttpsUrlSchema)),
  releaseUrl: v.optional(v.nullable(SafeHttpsUrlSchema)),
});

const SemverSchema = v.pipe(
  v.string(),
  v.trim(),
  v.regex(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/, 'Expected semver version'),
);

const RemoteAnnouncementSchema = v.object({
  id: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(80)),
  expiresAt: v.optional(v.string()),
  severity: v.optional(v.picklist(['info', 'warning', 'critical']), 'info'),
  maxAffectedVersion: v.optional(SemverSchema),
  actionUrl: v.optional(SafeHttpsUrlSchema),
  actionLabel: v.optional(LocaleTextSchema),
  text: LocaleTextSchema,
});

export type RemoteAnnouncement = v.InferOutput<typeof RemoteAnnouncementSchema>;
export type AnnouncementSeverity = 'info' | 'warning' | 'critical';

export const RemoteVersionManifestSchema = v.object({
  schemaVersion: v.union([v.literal(1), v.literal(2)]),
  version: v.pipe(
    v.string(),
    v.trim(),
    v.regex(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/, 'Expected semver version'),
  ),
  releasedAt: v.string(),
  releaseUrl: SafeHttpsUrlSchema,
  minRegistrySchemaVersion: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1))),
  channels: v.optional(
    v.object({
      edge: v.optional(ChannelReleaseInfoSchema),
      chrome: v.optional(ChannelReleaseInfoSchema),
      github: v.optional(ChannelReleaseInfoSchema),
    }),
  ),
  announcement: v.optional(RemoteAnnouncementSchema),
  changelog: v.optional(LocaleTextSchema),
});

export type RuntimeChannel = 'edge' | 'chrome' | 'github';
export type ChannelAdvice =
  | 'edge-reviewing'
  | 'github-release'
  | 'chrome-store'
  | 'up-to-date'
  | 'none';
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
  channel: RuntimeChannel;
  edgeReviewing: boolean;
  channelAdvice: ChannelAdvice;
  manifest?: RemoteVersionManifest;
  source: 'remote' | 'cache' | 'error';
  sourceUrl?: string;
}

/**
 * Best-effort detection of the active distribution channel.
 */
function detectRuntimeChannel(): RuntimeChannel {
  const isStore = typeof __OMT_STORE_BUILD__ !== 'undefined' && __OMT_STORE_BUILD__;
  if (!isStore) return 'github';
  if (typeof navigator !== 'undefined' && /\bEdg\//.test(navigator.userAgent)) {
    return 'edge';
  }
  return 'chrome';
}

function buildUpdateResult(
  manifest: RemoteVersionManifest,
  currentVersion: string,
  source: 'remote' | 'cache',
  sourceUrl: string,
  channel: RuntimeChannel,
): UpdateCheckResult {
  const hasUpdate = compareSemver(manifest.version, currentVersion) > 0;
  const edgeInfo = manifest.channels?.edge;
  const chromeInfo = manifest.channels?.chrome;
  const edgeReviewing = Boolean(
    hasUpdate && channel === 'edge' && edgeInfo?.status === 'reviewing',
  );
  let channelAdvice: ChannelAdvice = 'up-to-date';
  if (hasUpdate) {
    if (edgeReviewing) {
      channelAdvice = 'edge-reviewing';
    } else if (
      channel === 'edge' &&
      chromeInfo?.status === 'live' &&
      chromeInfo.storeUrl
    ) {
      channelAdvice = 'chrome-store';
    } else {
      channelAdvice = 'github-release';
    }
  }
  return {
    hasUpdate,
    currentVersion,
    latestVersion: manifest.version,
    channel,
    edgeReviewing,
    channelAdvice,
    manifest,
    source,
    sourceUrl,
  };
}

/**
 * Returns the active announcement from a remote version manifest if it has not
 * expired and applies to `currentVersion`.
 */
export function getActiveAnnouncement(
  manifest: RemoteVersionManifest | undefined,
  currentVersion: string,
  now = Date.now(),
): RemoteAnnouncement | null {
  const ann = manifest?.announcement;
  if (!ann) return null;
  if (ann.expiresAt) {
    const expiresMs = Date.parse(ann.expiresAt);
    if (Number.isFinite(expiresMs) && expiresMs <= now) return null;
  }
  if (
    ann.maxAffectedVersion &&
    compareSemver(currentVersion, ann.maxAffectedVersion) > 0
  ) {
    return null;
  }
  return ann;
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
  options: {
    registryBaseUrl?: string;
    forceRefresh?: boolean;
    channelOverride?: RuntimeChannel;
  } = {},
): Promise<UpdateCheckResult> {
  const channel = options.channelOverride ?? detectRuntimeChannel();
  const cached = readCachedVersion();
  if (
    cached &&
    !options.forceRefresh &&
    Date.now() - cached.fetchedAt < UPDATE_TTL_MS
  ) {
    return buildUpdateResult(
      cached.manifest,
      currentVersion,
      'cache',
      cached.sourceUrl,
      channel,
    );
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
        writeCachedVersion({ ...cached, fetchedAt: Date.now() });
        return buildUpdateResult(
          cached.manifest,
          currentVersion,
          'cache',
          url,
          channel,
        );
      }
      if (res.status < 200 || res.status >= 300) continue;

      const json: unknown = JSON.parse(res.body);
      if (hasPrototypePollutionKey(json)) continue;
      const validated = v.safeParse(RemoteVersionManifestSchema, json);
      if (!validated.success) continue;

      const etag = res.headers.etag ?? undefined;
      writeCachedVersion({
        fetchedAt: Date.now(),
        etag,
        sourceUrl: url,
        manifest: validated.output,
      });

      return buildUpdateResult(
        validated.output,
        currentVersion,
        'remote',
        url,
        channel,
      );
    } catch {
      // Fail over to next CDN
    }
  }

  if (cached) {
    return buildUpdateResult(
      cached.manifest,
      currentVersion,
      'cache',
      cached.sourceUrl,
      channel,
    );
  }

  return {
    hasUpdate: false,
    currentVersion,
    latestVersion: currentVersion,
    channel,
    edgeReviewing: false,
    channelAdvice: 'none',
    source: 'error',
  };
}
