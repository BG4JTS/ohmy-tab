import type { WallpaperConfig, WallpaperRotation } from '@/schemas/dotfiles-defaults';
import { resolveProxiedImageUrl } from './network-router';
import { fetchBingGallery } from './providers/bing-provider';
import { fetchCustomJsonWallpapers } from './providers/custom-json-provider';
import { fetchNasaWikimediaWallpapers } from './providers/nasa-wikimedia-provider';
import { fetchPexelsWallpapers } from './providers/pexels-provider';
import {
  CURATED_UNSPLASH_WALLPAPERS,
  fetchUnsplashWallpapers,
} from './providers/unsplash-provider';
import { fetchWallhavenWallpapers } from './providers/wallhaven-provider';
import type {
  WallpaperApiKeys,
  WallpaperAspectRatioFilter,
  WallpaperItem,
  WallpaperProviderId,
  WallpaperProviderResult,
  WallpaperQuery,
} from './types';

export * from './api-keys';
export * from './network-router';
export {
  clearBingGalleryCache,
  FALLBACK_BING_ITEMS,
  fetchBingGallery,
  fetchBingYearlyArchive,
  filterBingOnThisDay,
  formatBingDateDisplay,
  normalizeBingDate,
  pickRandomBingItem,
} from './providers/bing-provider';
export { fetchCustomJsonWallpapers } from './providers/custom-json-provider';
export { WALLHAVEN_ORIGIN_PATTERN } from './providers/wallhaven-provider';
export * from './types';
export { CURATED_UNSPLASH_WALLPAPERS };

function parseHexToHue(hex: string): number | null {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  if (!m) return null;
  const r = Number.parseInt(m[1] ?? '0', 16) / 255;
  const g = Number.parseInt(m[2] ?? '0', 16) / 255;
  const b = Number.parseInt(m[3] ?? '0', 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  let h = 0;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return (Math.round(h * 60) + 360) % 360;
}

function circularHueDistance(h1: number, h2: number): number {
  const diff = Math.abs(h1 - h2) % 360;
  return diff > 180 ? 360 - diff : diff;
}

export function inferAspectRatio(
  resolution: string,
): Exclude<WallpaperAspectRatioFilter, 'all'> {
  const match = /(\d+)\s*[×xX]\s*(\d+)/.exec(resolution);
  if (!match) return '16:9';
  const w = Number(match[1]);
  const h = Number(match[2]);
  if (!w || !h) return '16:9';
  const ratio = w / h;
  if (ratio < 0.95) return 'portrait';
  if (ratio >= 2.05) return '21:9';
  if (ratio <= 1.45) return '4:3';
  return '16:9';
}

/**
 * Applies WallpaperQuery v2 filters: tags, keyword, aspect ratio match,
 * and M3 seedColor harmony ranking.
 */
export function filterAndRankWallpapers(
  items: readonly WallpaperItem[],
  query: WallpaperQuery = {},
): WallpaperItem[] {
  let result = items.map((item) =>
    query.imageProxyBaseUrl
      ? {
          ...item,
          thumbUrl: resolveProxiedImageUrl(item.thumbUrl, query.imageProxyBaseUrl),
          fullUrl: resolveProxiedImageUrl(item.fullUrl, query.imageProxyBaseUrl),
        }
      : item,
  );

  if (query.tags && query.tags.length > 0) {
    const normalizedTags = query.tags
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    if (normalizedTags.length > 0) {
      const tagFiltered = result.filter((item) => {
        const haystack = [
          item.title,
          item.author,
          item.category ?? '',
          ...(item.tags ?? []),
        ]
          .join(' ')
          .toLowerCase();
        return normalizedTags.some((tag) => haystack.includes(tag));
      });
      if (tagFiltered.length > 0) result = tagFiltered;
    }
  }

  if (query.aspectRatio && query.aspectRatio !== 'all') {
    const targetRatio = query.aspectRatio;
    const ratioFiltered = result.filter(
      (item) => (item.aspectRatio ?? inferAspectRatio(item.resolution)) === targetRatio,
    );
    if (ratioFiltered.length > 0) result = ratioFiltered;
  }

  if (query.harmonySeedHex) {
    const targetHue = parseHexToHue(query.harmonySeedHex);
    if (targetHue !== null) {
      result = [...result].sort((a, b) => {
        const ha = parseHexToHue(a.dominantColor);
        const hb = parseHexToHue(b.dominantColor);
        const da = ha === null ? 180 : circularHueDistance(ha, targetHue);
        const db = hb === null ? 180 : circularHueDistance(hb, targetHue);
        return da - db;
      });
    }
  }

  return result;
}

export async function fetchWallpapersByProvider(
  provider: WallpaperProviderId,
  query: WallpaperQuery = {},
  keys: WallpaperApiKeys = {},
): Promise<WallpaperProviderResult> {
  let rawResult: WallpaperProviderResult;
  switch (provider) {
    case 'bing':
      rawResult = await fetchBingGallery(query);
      break;
    case 'unsplash':
      rawResult = await fetchUnsplashWallpapers({
        ...query,
        apiKey: query.apiKey ?? keys.unsplash,
      });
      break;
    case 'wallhaven':
      rawResult = await fetchWallhavenWallpapers({
        ...query,
        apiKey: query.apiKey ?? keys.wallhaven,
      });
      break;
    case 'nasa-wikimedia':
      rawResult = await fetchNasaWikimediaWallpapers(query);
      break;
    case 'pexels':
      rawResult = await fetchPexelsWallpapers({
        ...query,
        apiKey: query.apiKey ?? keys.pexels,
      });
      break;
    case 'custom-json':
      rawResult = await fetchCustomJsonWallpapers(query);
      break;
  }
  return {
    ...rawResult,
    items: filterAndRankWallpapers(rawResult.items, query),
  };
}

const ROTATION_INTERVAL_MS: Record<
  Exclude<WallpaperRotation, 'off' | 'tab'>,
  number
> = {
  hourly: 60 * 60 * 1000,
  daily: 24 * 60 * 60 * 1000,
};

export function shouldRotateWallpaper(
  rotation: WallpaperRotation | undefined,
  lastRotatedAt: number | undefined,
  now = Date.now(),
): boolean {
  if (!rotation || rotation === 'off') return false;
  if (rotation === 'tab') return true;
  const elapsed = now - (lastRotatedAt ?? 0);
  return elapsed >= ROTATION_INTERVAL_MS[rotation];
}

export function computeNextRotationPatch(
  wallpaper: WallpaperConfig,
  now = Date.now(),
): Partial<WallpaperConfig> | null {
  if (!shouldRotateWallpaper(wallpaper.rotation, wallpaper.lastRotatedAt, now)) {
    return null;
  }

  if (wallpaper.source === 'bing') {
    return {
      bingIndex: (wallpaper.bingIndex + 1) % 8,
      lastRotatedAt: now,
    };
  }

  if (wallpaper.source === 'online') {
    const pool = CURATED_UNSPLASH_WALLPAPERS;
    const currentIdx = pool.findIndex((item) => item.fullUrl === wallpaper.customUrl);
    const nextItem: WallpaperItem | undefined =
      pool[(currentIdx + 1 + pool.length) % pool.length];
    if (!nextItem) return null;
    return {
      onlineCategory: 'custom',
      customUrl: nextItem.fullUrl,
      onlineTitle: nextItem.title,
      onlineAuthor: nextItem.author,
      onlineDominantColor: nextItem.dominantColor,
      lastRotatedAt: now,
    };
  }

  return null;
}
