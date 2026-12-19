import type { BingMarket, BingResolution } from '@/schemas/dotfiles-defaults';
import { hasOptionalOriginPermission } from '@/utils/browser-permissions';
import {
  fetchSafeJson,
  isExtensionPermissionsAvailable,
  probeConnectivity,
  resolveMirrorUrl,
  resolvePreferredBingHost,
  resolveProxiedImageUrl,
} from '../network-router';
import type { WallpaperItem, WallpaperProviderResult, WallpaperQuery } from '../types';

const BING_GALLERY_CACHE_PREFIX = 'omt:cache:bing-gallery:';
const BING_ARCHIVE_CACHE_PREFIX = 'omt:cache:bing-archive:';
const BING_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const BING_ARCHIVE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

interface CachedBingGallery {
  fetchedAt: number;
  items: WallpaperItem[];
}

interface RegistryBingMirror {
  updatedAt?: string;
  items?: Array<{
    index: number;
    date?: string;
    title: string;
    copyright?: string;
    url1920: string;
    urlUhd?: string;
    thumbUrl?: string;
    dominantColor?: string;
  }>;
}

interface BingOfficialResponse {
  images?: Array<{
    startdate?: string;
    fullstartdate?: string;
    url?: string;
    urlbase?: string;
    copyright?: string;
    copyrightlink?: string;
    title?: string;
  }>;
}

export interface BingArchiveRecord {
  date: string; // YYYYMMDD
  title: string;
  copyright?: string;
  urlbase?: string;
  url1920?: string;
  urlUhd?: string;
  dominantColor?: string;
}

/**
 * CN-accessible curated Bing fallback items (zero broken Unsplash dependencies).
 */
export const FALLBACK_BING_ITEMS: WallpaperItem[] = [
  {
    id: 'bing-fallback-0',
    provider: 'bing',
    title: 'Misty Alpine Valley',
    author: 'Bing Official Archive (CN CDN)',
    attributionUrl: 'https://cn.bing.com',
    thumbUrl: 'https://cn.bing.com/th?id=OHR.DolomitesAutumn_ZH-CN0001_640x360.jpg',
    fullUrl: 'https://cn.bing.com/th?id=OHR.DolomitesAutumn_ZH-CN0001_1920x1080.jpg',
    resolution: '1920×1080',
    dominantColor: '#3b6e8c',
    mediaKind: 'image',
    category: 'nature',
    tags: ['nature', 'mountain', 'alpine'],
    aspectRatio: '16:9',
    bingIndex: 0,
    bingDate: '20250101',
  },
  {
    id: 'bing-fallback-1',
    provider: 'bing',
    title: 'Starlit Polar Ridge',
    author: 'Bing Official Archive (CN CDN)',
    attributionUrl: 'https://cn.bing.com',
    thumbUrl: 'https://cn.bing.com/th?id=OHR.PolarAurora_ZH-CN0002_640x360.jpg',
    fullUrl: 'https://cn.bing.com/th?id=OHR.PolarAurora_ZH-CN0002_1920x1080.jpg',
    resolution: '1920×1080',
    dominantColor: '#1e293b',
    mediaKind: 'image',
    category: 'dark',
    tags: ['dark', 'aurora', 'night'],
    aspectRatio: '16:9',
    bingIndex: 1,
    bingDate: '20250102',
  },
  {
    id: 'bing-fallback-2',
    provider: 'bing',
    title: 'Golden Horizon Dunes',
    author: 'Bing Official Archive (CN CDN)',
    attributionUrl: 'https://cn.bing.com',
    thumbUrl: 'https://cn.bing.com/th?id=OHR.GoldenDunes_ZH-CN0003_640x360.jpg',
    fullUrl: 'https://cn.bing.com/th?id=OHR.GoldenDunes_ZH-CN0003_1920x1080.jpg',
    resolution: '1920×1080',
    dominantColor: '#b45309',
    mediaKind: 'image',
    category: 'minimal',
    tags: ['minimal', 'desert', 'warm'],
    aspectRatio: '16:9',
    bingIndex: 2,
    bingDate: '20250103',
  },
];

function isSafeHttps(url: unknown): url is string {
  return typeof url === 'string' && /^https:\/\//i.test(url);
}

export function normalizeBingDate(input?: string): string | null {
  if (!input) return null;
  const digits = input.replace(/-/g, '').trim();
  if (!/^\d{8}$/.test(digits)) return null;
  return digits;
}

export function formatBingDateDisplay(yyyymmdd: string): string {
  if (!/^\d{8}$/.test(yyyymmdd)) return yyyymmdd;
  return `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
}

function readCache(key: string, ttlMs = BING_CACHE_TTL_MS): WallpaperItem[] | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedBingGallery;
    if (
      Array.isArray(parsed.items) &&
      parsed.items.length > 0 &&
      Date.now() - parsed.fetchedAt < ttlMs
    ) {
      return parsed.items;
    }
  } catch {
    // Ignore corrupt cache
  }
  return null;
}

function writeCache(key: string, items: WallpaperItem[]): void {
  if (typeof localStorage === 'undefined' || items.length === 0) return;
  try {
    localStorage.setItem(key, JSON.stringify({ fetchedAt: Date.now(), items }));
  } catch {
    // Ignore quota errors
  }
}

export function clearBingGalleryCache(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k?.startsWith(BING_GALLERY_CACHE_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      localStorage.removeItem(k);
    }
  } catch {
    // Ignore storage errors
  }
}

function buildBingImageUrls(
  host: string,
  urlbase: string,
  resolution: BingResolution,
  imageProxyBaseUrl?: string,
): { fullUrl: string; thumbUrl: string } {
  const suffix = resolution === 'UHD' ? '_UHD.jpg' : '_1920x1080.jpg';
  const rawFull = urlbase.startsWith('http')
    ? `${urlbase}${suffix}`
    : `${host}${urlbase}${suffix}`;
  const rawThumb = urlbase.startsWith('http')
    ? `${urlbase}_640x360.jpg`
    : `${host}${urlbase}_640x360.jpg`;
  return {
    fullUrl: resolveProxiedImageUrl(rawFull, imageProxyBaseUrl),
    thumbUrl: resolveProxiedImageUrl(rawThumb, imageProxyBaseUrl),
  };
}

async function fetchOfficialBingArchive(
  host: 'https://cn.bing.com' | 'https://www.bing.com',
  market: BingMarket,
  resolution: BingResolution,
  imageProxyBaseUrl?: string,
  fetchImpl?: typeof fetch,
): Promise<WallpaperItem[] | null> {
  const endpoint = `${host}/HPImageArchive.aspx?format=js&idx=0&n=8&mkt=${encodeURIComponent(market)}`;
  const json = await fetchSafeJson<BingOfficialResponse>(endpoint, {
    fetchImpl,
    timeoutMs: 3_500,
  });
  if (!json?.images?.length) return null;

  const items: WallpaperItem[] = [];
  for (let idx = 0; idx < json.images.length; idx += 1) {
    const img = json.images[idx];
    if (!img) continue;
    let fullUrl = '';
    let thumbUrl = '';
    if (img.urlbase) {
      const built = buildBingImageUrls(
        host,
        img.urlbase,
        resolution,
        imageProxyBaseUrl,
      );
      fullUrl = built.fullUrl;
      thumbUrl = built.thumbUrl;
    } else if (img.url) {
      const abs = img.url.startsWith('http') ? img.url : `${host}${img.url}`;
      fullUrl = resolveProxiedImageUrl(abs, imageProxyBaseUrl);
      thumbUrl = fullUrl;
    }
    if (!isSafeHttps(fullUrl)) continue;
    const copyright = img.copyright?.trim() || `Bing Daily #${idx + 1}`;
    const titlePart = img.title?.trim() || copyright.split('(')[0]?.trim() || copyright;
    items.push({
      id: `bing-${market}-${resolution}-${img.startdate || idx}`,
      provider: 'bing',
      title: titlePart,
      author: copyright,
      attributionUrl: isSafeHttps(img.copyrightlink) ? img.copyrightlink : host,
      thumbUrl,
      fullUrl,
      resolution: resolution === 'UHD' ? '3840×2160' : '1920×1080',
      dominantColor: '#3b6e8c',
      mediaKind: 'image',
      aspectRatio: '16:9',
      bingIndex: idx,
      bingDate: normalizeBingDate(img.startdate) ?? undefined,
    });
  }
  return items.length > 0 ? items : null;
}

async function fetchSingleBiturl(
  index: number,
  market: BingMarket,
  resolution: BingResolution,
  imageProxyBaseUrl?: string,
  fetchImpl?: typeof fetch,
): Promise<WallpaperItem | null> {
  const json = await fetchSafeJson<{
    url?: string;
    copyright?: string;
    copyright_link?: string;
    start_date?: string;
  }>(
    `https://bing.biturl.top/?resolution=${encodeURIComponent(resolution)}&format=json&index=${index}&mkt=${encodeURIComponent(market)}`,
    { fetchImpl, timeoutMs: 3_500 },
  );
  if (!json || !isSafeHttps(json.url)) return null;

  const rawFull = json.url;
  const rawThumb = rawFull.includes('_UHD.jpg')
    ? rawFull.replace('_UHD.jpg', '_640x360.jpg')
    : rawFull.replace('_1920x1080.jpg', '_640x360.jpg');
  const copyright = json.copyright?.trim() || `Bing Daily #${index + 1}`;
  const titlePart = copyright.split('(')[0]?.trim() || copyright;

  return {
    id: `bing-${market}-${resolution}-${json.start_date || index}`,
    provider: 'bing',
    title: titlePart,
    author: copyright,
    attributionUrl: isSafeHttps(json.copyright_link)
      ? json.copyright_link
      : 'https://cn.bing.com',
    thumbUrl: resolveProxiedImageUrl(rawThumb, imageProxyBaseUrl),
    fullUrl: resolveProxiedImageUrl(rawFull, imageProxyBaseUrl),
    resolution: resolution === 'UHD' ? '3840×2160' : '1920×1080',
    dominantColor: '#3b6e8c',
    mediaKind: 'image',
    aspectRatio: '16:9',
    bingIndex: index,
    bingDate: normalizeBingDate(json.start_date) ?? undefined,
  };
}

async function fetchFromRegistryMirror(
  registryBaseUrl: string,
  resolution: BingResolution,
  imageProxyBaseUrl?: string,
  fetchImpl?: typeof fetch,
): Promise<WallpaperItem[] | null> {
  const base = registryBaseUrl.replace(/\/+$/, '');
  const json = await fetchSafeJson<RegistryBingMirror>(`${base}/bing-daily.json`, {
    fetchImpl,
    timeoutMs: 3_500,
  });
  if (!json || !Array.isArray(json.items) || json.items.length === 0) return null;

  const items: WallpaperItem[] = [];
  for (const entry of json.items) {
    const rawFull =
      resolution === 'UHD' && isSafeHttps(entry.urlUhd) ? entry.urlUhd : entry.url1920;
    if (!isSafeHttps(rawFull)) continue;
    const rawThumb = isSafeHttps(entry.thumbUrl) ? entry.thumbUrl : rawFull;
    items.push({
      id: `bing-mirror-${resolution}-${entry.date || entry.index}`,
      provider: 'bing',
      title: entry.title || `Bing Daily #${entry.index + 1}`,
      author: entry.copyright || 'Bing Daily Wallpaper',
      attributionUrl: 'https://cn.bing.com',
      thumbUrl: resolveProxiedImageUrl(rawThumb, imageProxyBaseUrl),
      fullUrl: resolveProxiedImageUrl(rawFull, imageProxyBaseUrl),
      resolution: resolution === 'UHD' ? '3840×2160' : '1920×1080',
      dominantColor:
        entry.dominantColor && /^#[0-9a-fA-F]{6}$/.test(entry.dominantColor)
          ? entry.dominantColor
          : '#3b6e8c',
      mediaKind: 'image',
      aspectRatio: '16:9',
      bingIndex: entry.index,
      bingDate: normalizeBingDate(entry.date) ?? undefined,
    });
  }
  return items.length > 0 ? items : null;
}

/**
 * Lazy yearly archive index loader for Bing historical wallpapers.
 * Loads `bing-archive-<year>.json` from configured registry/mirror and caches 24h.
 */
export async function fetchBingYearlyArchive(
  year: number,
  options: {
    resolution?: BingResolution;
    registryBaseUrl?: string;
    registryMirrorUrl?: string;
    imageProxyBaseUrl?: string;
    fetchImpl?: typeof fetch;
  } = {},
): Promise<WallpaperItem[]> {
  const resolution = options.resolution ?? '1920';
  const cacheKey = `${BING_ARCHIVE_CACHE_PREFIX}${year}:${resolution}`;
  const cached = readCache(cacheKey, BING_ARCHIVE_TTL_MS);
  if (cached) return cached;

  const candidateBases = [options.registryMirrorUrl, options.registryBaseUrl].filter(
    (v): v is string => Boolean(v?.trim()),
  );

  for (const base of candidateBases) {
    const archiveUrl =
      resolveMirrorUrl(`bing-archive-${year}.json`, base) ??
      `${base.replace(/\/+$/, '')}/bing-archive-${year}.json`;
    const payload = await fetchSafeJson<
      { items?: BingArchiveRecord[] } | BingArchiveRecord[]
    >(archiveUrl, { fetchImpl: options.fetchImpl, timeoutMs: 4_500 });
    if (!payload) continue;
    const records = Array.isArray(payload) ? payload : (payload.items ?? []);
    const items: WallpaperItem[] = [];
    for (const rec of records) {
      const normalizedDate = normalizeBingDate(rec.date);
      if (!normalizedDate) continue;
      let fullUrl = '';
      let thumbUrl = '';
      if (rec.urlbase) {
        const built = buildBingImageUrls(
          'https://cn.bing.com',
          rec.urlbase,
          resolution,
          options.imageProxyBaseUrl,
        );
        fullUrl = built.fullUrl;
        thumbUrl = built.thumbUrl;
      } else {
        const chosen =
          resolution === 'UHD' && isSafeHttps(rec.urlUhd)
            ? rec.urlUhd
            : isSafeHttps(rec.url1920)
              ? rec.url1920
              : '';
        if (!chosen) continue;
        fullUrl = resolveProxiedImageUrl(chosen, options.imageProxyBaseUrl);
        thumbUrl = fullUrl;
      }
      items.push({
        id: `bing-archive-${normalizedDate}-${resolution}`,
        provider: 'bing',
        title: rec.title || `Bing ${formatBingDateDisplay(normalizedDate)}`,
        author: rec.copyright || 'Bing Historical Archive',
        attributionUrl: 'https://cn.bing.com',
        thumbUrl,
        fullUrl,
        resolution: resolution === 'UHD' ? '3840×2160' : '1920×1080',
        dominantColor:
          rec.dominantColor && /^#[0-9a-fA-F]{6}$/.test(rec.dominantColor)
            ? rec.dominantColor
            : '#3b6e8c',
        mediaKind: 'image',
        aspectRatio: '16:9',
        bingDate: normalizedDate,
      });
    }
    if (items.length > 0) {
      writeCache(cacheKey, items);
      return items;
    }
  }

  return [];
}

/**
 * Selects wallpapers matching "On This Day" (MM-DD) from a pool of items.
 */
export function filterBingOnThisDay(
  items: readonly WallpaperItem[],
  referenceDate = new Date(),
): WallpaperItem[] {
  const mm = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const dd = String(referenceDate.getDate()).padStart(2, '0');
  const suffix = `${mm}${dd}`;
  return items.filter((item) => item.bingDate?.endsWith(suffix));
}

/**
 * Deterministic or random blind-box pick from Bing items.
 */
export function pickRandomBingItem(
  items: readonly WallpaperItem[],
  rng: () => number = Math.random,
): WallpaperItem | null {
  if (items.length === 0) return null;
  const idx = Math.floor(rng() * items.length) % items.length;
  return items[idx] ?? items[0] ?? null;
}

/**
 * Fetches Bing wallpaper gallery with CN-priority routing, 1080p/UHD support,
 * date archive lookup, "On This Day", and random blind-box modes.
 */
export async function fetchBingGallery(
  query: WallpaperQuery = {},
  options?: { fetchImpl?: typeof fetch },
): Promise<WallpaperProviderResult> {
  const market: BingMarket = query.bingMarket ?? 'zh-CN';
  const resolution: BingResolution = query.bingResolution ?? '1920';
  const normalizedDate = normalizeBingDate(query.bingDate);
  const mode = query.bingMode ?? (normalizedDate ? 'date' : 'recent');

  // Historical date lookup via lazy yearly archive
  if (mode === 'date' && normalizedDate) {
    const year = Number(normalizedDate.slice(0, 4));
    const archiveItems = await fetchBingYearlyArchive(year, {
      resolution,
      registryBaseUrl: query.registryBaseUrl,
      registryMirrorUrl: query.registryMirrorUrl,
      imageProxyBaseUrl: query.imageProxyBaseUrl,
      fetchImpl: options?.fetchImpl,
    });
    const exact = archiveItems.filter((item) => item.bingDate === normalizedDate);
    if (exact.length > 0) {
      return { items: exact };
    }
  }

  const cacheKey = `${BING_GALLERY_CACHE_PREFIX}${market}:${resolution}`;
  let baseItems = readCache(cacheKey);
  let fromCache = Boolean(baseItems);
  let usedFallback = false;
  let requiresPermissionOrigin: string | undefined;

  const hasExtPermissions = isExtensionPermissionsAvailable();
  const preferredHost = resolvePreferredBingHost(null);
  const preferredOriginPattern = `${preferredHost}/*`;
  const hasOfficialOriginPerm = hasExtPermissions
    ? await hasOptionalOriginPermission(preferredOriginPattern)
    : true;
  if (hasExtPermissions && !hasOfficialOriginPerm) {
    requiresPermissionOrigin = preferredOriginPattern;
  }

  if (!baseItems) {
    // 1. Optional registry mirror (CN mirror preferred)
    const mirrorBase = query.registryMirrorUrl || query.registryBaseUrl;
    if (mirrorBase) {
      const mirrored = await fetchFromRegistryMirror(
        mirrorBase,
        resolution,
        query.imageProxyBaseUrl,
        options?.fetchImpl,
      );
      if (mirrored) {
        baseItems = mirrored;
        writeCache(cacheKey, mirrored);
      }
    }
  }

  if (!baseItems) {
    // 2. Official cn.bing.com / www.bing.com HPImageArchive (requires optional host permission in extension runtime)
    const profile = await probeConnectivity({ fetchImpl: options?.fetchImpl }).catch(
      () => null,
    );
    const primaryHost = resolvePreferredBingHost(profile);
    const primaryOriginPattern = `${primaryHost}/*`;
    const canFetchOfficial = hasExtPermissions
      ? primaryOriginPattern === preferredOriginPattern
        ? hasOfficialOriginPerm
        : await hasOptionalOriginPermission(primaryOriginPattern)
      : true;

    if (canFetchOfficial) {
      requiresPermissionOrigin = undefined;
      const official = await fetchOfficialBingArchive(
        primaryHost,
        market,
        resolution,
        query.imageProxyBaseUrl,
        options?.fetchImpl,
      );
      if (official) {
        baseItems = official;
        writeCache(cacheKey, official);
      }
    } else {
      requiresPermissionOrigin = primaryOriginPattern;
    }
  }

  if (!baseItems) {
    // 3. biturl live fallback
    const settled = await Promise.allSettled(
      Array.from({ length: 8 }, (_, idx) =>
        fetchSingleBiturl(
          idx,
          market,
          resolution,
          query.imageProxyBaseUrl,
          options?.fetchImpl,
        ),
      ),
    );
    const liveItems = settled
      .map((s) => (s.status === 'fulfilled' ? s.value : null))
      .filter((item): item is WallpaperItem => item !== null);
    if (liveItems.length > 0) {
      baseItems = liveItems;
      writeCache(cacheKey, liveItems);
    }
  }

  if (!baseItems) {
    baseItems = FALLBACK_BING_ITEMS.map((item) => ({
      ...item,
      thumbUrl: resolveProxiedImageUrl(item.thumbUrl, query.imageProxyBaseUrl),
      fullUrl: resolveProxiedImageUrl(item.fullUrl, query.imageProxyBaseUrl),
    }));
    usedFallback = true;
    fromCache = false;
  }

  if (mode === 'date' && normalizedDate) {
    const exactInRecent = baseItems.filter((item) => item.bingDate === normalizedDate);
    if (exactInRecent.length > 0) {
      return {
        items: exactInRecent,
        fromCache,
        usedFallback,
        requiresPermissionOrigin,
      };
    }
  }

  if (mode === 'on-this-day') {
    const currentYear = new Date().getFullYear();
    const prevYearItems = await fetchBingYearlyArchive(currentYear - 1, {
      resolution,
      registryBaseUrl: query.registryBaseUrl,
      registryMirrorUrl: query.registryMirrorUrl,
      imageProxyBaseUrl: query.imageProxyBaseUrl,
      fetchImpl: options?.fetchImpl,
    });
    const combined = [...prevYearItems, ...baseItems];
    const matched = filterBingOnThisDay(combined);
    if (matched.length > 0) {
      return { items: matched, fromCache, usedFallback, requiresPermissionOrigin };
    }
  }

  if (mode === 'random') {
    const picked = pickRandomBingItem(baseItems);
    if (picked) {
      return { items: [picked], fromCache, usedFallback, requiresPermissionOrigin };
    }
  }

  return { items: baseItems, fromCache, usedFallback, requiresPermissionOrigin };
}
