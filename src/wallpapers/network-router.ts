import { isSafeHttpUrl } from '@/schemas/dotfiles-defaults';
import { hasOptionalOriginPermission } from '@/utils/browser-permissions';
import {
  type SafeFetchOptions,
  safeFetch,
  validateSafeFetchUrl,
} from '@/utils/safe-fetch';

export function isExtensionPermissionsAvailable(): boolean {
  return Boolean(
    (globalThis as unknown as { chrome?: { permissions?: unknown } }).chrome
      ?.permissions,
  );
}

export const NETWORK_PROBE_CACHE_KEY = 'omt:cache:network-profile:v1';
export const NETWORK_PROBE_TTL_MS = 30 * 60 * 1000; // 30 minutes
export const NETWORK_PROBE_TIMEOUT_MS = 3_500;

export type NetworkRegionTier = 'global' | 'cn-priority' | 'offline';

export interface NetworkConnectivityProfile {
  tier: NetworkRegionTier;
  cnReachable: boolean;
  globalReachable: boolean;
  probedAt: number;
  latencyMs: number;
}

export interface NetworkRouteConfig {
  imageProxyBaseUrl?: string;
  registryMirrorUrl?: string;
}

let memoryProfile: NetworkConnectivityProfile | null = null;

function readCachedProfile(now = Date.now()): NetworkConnectivityProfile | null {
  if (memoryProfile && now - memoryProfile.probedAt < NETWORK_PROBE_TTL_MS) {
    return memoryProfile;
  }
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(NETWORK_PROBE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<NetworkConnectivityProfile>;
    if (
      parsed &&
      typeof parsed.probedAt === 'number' &&
      now - parsed.probedAt < NETWORK_PROBE_TTL_MS &&
      (parsed.tier === 'global' ||
        parsed.tier === 'cn-priority' ||
        parsed.tier === 'offline')
    ) {
      memoryProfile = {
        tier: parsed.tier,
        cnReachable: Boolean(parsed.cnReachable),
        globalReachable: Boolean(parsed.globalReachable),
        probedAt: parsed.probedAt,
        latencyMs: typeof parsed.latencyMs === 'number' ? parsed.latencyMs : 0,
      };
      return memoryProfile;
    }
  } catch {
    // Ignore malformed cache
  }
  return null;
}

function writeCachedProfile(profile: NetworkConnectivityProfile): void {
  memoryProfile = profile;
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(NETWORK_PROBE_CACHE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore quota errors
  }
}

export function clearNetworkProbeCache(): void {
  memoryProfile = null;
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(NETWORK_PROBE_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function probeImageEndpoint(
  url: string,
  timeoutMs: number,
): Promise<{ ok: boolean; latencyMs: number }> {
  const started = Date.now();
  if (typeof Image === 'undefined') {
    return Promise.resolve({ ok: false, latencyMs: 0 });
  }
  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      resolve({ ok, latencyMs: Date.now() - started });
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    img.onload = () => finish(true);
    img.onerror = () => finish(false);
    img.referrerPolicy = 'no-referrer';
    img.src = url;
  });
}

async function probeEndpoint(
  url: string,
  fetchImpl?: typeof fetch,
  timeoutMs = NETWORK_PROBE_TIMEOUT_MS,
): Promise<{ ok: boolean; latencyMs: number }> {
  const started = Date.now();
  // Avoid triggering CORS console errors in extension contexts when host permission
  // has not been granted yet; use a CORS-free Image load probe instead.
  if (!fetchImpl && isExtensionPermissionsAvailable()) {
    try {
      const originPattern = `${new URL(url).origin}/*`;
      const hasPerm = await hasOptionalOriginPermission(originPattern);
      if (!hasPerm) {
        return probeImageEndpoint(url, timeoutMs);
      }
    } catch {
      return { ok: false, latencyMs: Date.now() - started };
    }
  }
  try {
    const res = await safeFetch(
      { url, method: 'HEAD', timeoutMs },
      { fetchImpl, maxTimeoutMs: timeoutMs, maxResponseBytes: 64 * 1024 },
    );
    return {
      ok: res.status >= 200 && res.status < 500,
      latencyMs: Date.now() - started,
    };
  } catch {
    return { ok: false, latencyMs: Date.now() - started };
  }
}

/**
 * Probes CN-accessible and global wallpaper endpoints with a 3.5s abort timeout
 * and caches the resulting routing profile for 30 minutes.
 */
export async function probeConnectivity(options?: {
  force?: boolean;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<NetworkConnectivityProfile> {
  if (!options?.force) {
    const cached = readCachedProfile();
    if (cached) return cached;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const offlineProfile: NetworkConnectivityProfile = {
      tier: 'offline',
      cnReachable: false,
      globalReachable: false,
      probedAt: Date.now(),
      latencyMs: 0,
    };
    writeCachedProfile(offlineProfile);
    return offlineProfile;
  }

  const timeoutMs = options?.timeoutMs ?? NETWORK_PROBE_TIMEOUT_MS;
  const [cnProbe, globalProbe] = await Promise.all([
    probeEndpoint('https://cn.bing.com/favicon.ico', options?.fetchImpl, timeoutMs),
    probeEndpoint(
      'https://images.unsplash.com/favicon.ico',
      options?.fetchImpl,
      timeoutMs,
    ),
  ]);

  let tier: NetworkRegionTier = 'offline';
  if (
    globalProbe.ok &&
    (!cnProbe.ok || globalProbe.latencyMs <= cnProbe.latencyMs + 600)
  ) {
    tier = 'global';
  } else if (cnProbe.ok) {
    tier = 'cn-priority';
  } else if (globalProbe.ok) {
    tier = 'global';
  }

  const profile: NetworkConnectivityProfile = {
    tier,
    cnReachable: cnProbe.ok,
    globalReachable: globalProbe.ok,
    probedAt: Date.now(),
    latencyMs: Math.min(cnProbe.latencyMs, globalProbe.latencyMs),
  };
  writeCachedProfile(profile);
  return profile;
}

export function getCachedNetworkProfile(): NetworkConnectivityProfile | null {
  return readCachedProfile();
}

/**
 * Resolves a wallpaper image/API URL through an optional HTTPS proxy base URL.
 * Supports either `{url}` placeholder template or `?url=<encoded>` query forwarding.
 */
export function resolveProxiedImageUrl(
  targetUrl: string,
  imageProxyBaseUrl?: string,
): string {
  const trimmedTarget = targetUrl.trim();
  if (!trimmedTarget) return trimmedTarget;
  if (trimmedTarget.startsWith('data:') || trimmedTarget.startsWith('blob:')) {
    return trimmedTarget;
  }
  const proxy = imageProxyBaseUrl?.trim();
  if (!proxy || !isSafeHttpUrl(proxy)) return trimmedTarget;

  try {
    validateSafeFetchUrl(proxy);
  } catch {
    return trimmedTarget;
  }

  if (proxy.includes('{url}')) {
    return proxy.replace('{url}', encodeURIComponent(trimmedTarget));
  }
  const sep = proxy.includes('?') ? '&' : '?';
  return `${proxy.replace(/\/+$/, '')}${sep}url=${encodeURIComponent(trimmedTarget)}`;
}

/**
 * Resolves the preferred Bing API base host based on connectivity profile and locale.
 */
export function resolvePreferredBingHost(
  profile?: NetworkConnectivityProfile | null,
): 'https://cn.bing.com' | 'https://www.bing.com' {
  if (profile?.tier === 'cn-priority') return 'https://cn.bing.com';
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.language === 'string' &&
    navigator.language.toLowerCase().startsWith('zh')
  ) {
    return 'https://cn.bing.com';
  }
  return profile?.cnReachable ? 'https://cn.bing.com' : 'https://www.bing.com';
}

/**
 * Resolves a registry/archive URL using an optional user-configured mirror base URL.
 */
export function resolveMirrorUrl(
  pathOrUrl: string,
  registryMirrorUrl?: string,
): string | null {
  const mirror = registryMirrorUrl?.trim();
  if (!mirror || !isSafeHttpUrl(mirror)) return null;
  try {
    validateSafeFetchUrl(mirror);
  } catch {
    return null;
  }
  const cleanMirror = mirror.replace(/\/+$/, '');
  const cleanPath = pathOrUrl.replace(/^\/+/, '');
  return `${cleanMirror}/${cleanPath}`;
}

/**
 * Safe JSON fetch wrapper built on `src/utils/safe-fetch.ts` with 3.5s default timeout.
 */
export async function fetchSafeJson<T>(
  url: string,
  options?: SafeFetchOptions & {
    headers?: Record<string, string>;
    timeoutMs?: number;
  },
): Promise<T | null> {
  try {
    const res = await safeFetch(
      {
        url,
        method: 'GET',
        headers: options?.headers,
        timeoutMs: options?.timeoutMs ?? NETWORK_PROBE_TIMEOUT_MS,
      },
      options,
    );
    if (res.status < 200 || res.status >= 300) return null;
    return JSON.parse(res.body) as T;
  } catch {
    return null;
  }
}
