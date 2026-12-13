import type { WallpaperConfig, WallpaperRotation } from '@/schemas/dotfiles-defaults';
import { fetchBingGallery } from './providers/bing-provider';
import { fetchNasaWikimediaWallpapers } from './providers/nasa-wikimedia-provider';
import { fetchPexelsWallpapers } from './providers/pexels-provider';
import {
  CURATED_UNSPLASH_WALLPAPERS,
  fetchUnsplashWallpapers,
} from './providers/unsplash-provider';
import { fetchWallhavenWallpapers } from './providers/wallhaven-provider';
import type {
  WallpaperApiKeys,
  WallpaperItem,
  WallpaperProviderId,
  WallpaperProviderResult,
  WallpaperQuery,
} from './types';

export * from './api-keys';
export { WALLHAVEN_ORIGIN_PATTERN } from './providers/wallhaven-provider';
export * from './types';
export { CURATED_UNSPLASH_WALLPAPERS };

export async function fetchWallpapersByProvider(
  provider: WallpaperProviderId,
  query: WallpaperQuery = {},
  keys: WallpaperApiKeys = {},
): Promise<WallpaperProviderResult> {
  switch (provider) {
    case 'bing':
      return fetchBingGallery(query);
    case 'unsplash':
      return fetchUnsplashWallpapers({
        ...query,
        apiKey: query.apiKey ?? keys.unsplash,
      });
    case 'wallhaven':
      return fetchWallhavenWallpapers({
        ...query,
        apiKey: query.apiKey ?? keys.wallhaven,
      });
    case 'nasa-wikimedia':
      return fetchNasaWikimediaWallpapers(query);
    case 'pexels':
      return fetchPexelsWallpapers({ ...query, apiKey: query.apiKey ?? keys.pexels });
  }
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
