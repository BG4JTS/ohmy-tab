import type { OnlineWallpaperCategory } from '@/schemas/dotfiles';

export interface BingWallpaperData {
  url: string;
  copyright: string;
  fetchedAt: number;
}

const BING_CACHE_PREFIX = 'omt:cache:bing-wp:';
const BING_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export const ONLINE_WALLPAPER_URLS: Record<
  Exclude<OnlineWallpaperCategory, 'custom'>,
  string
> = {
  nature:
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1920&q=80',
  minimal:
    'https://images.unsplash.com/photo-1507608616759-54f48f0af0ee?auto=format&fit=crop&w=1920&q=80',
  architecture:
    'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1920&q=80',
  space:
    'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1920&q=80',
  dark: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1920&q=80',
};

export async function fetchBingWallpaper(
  index = 0,
  mkt = 'zh-CN',
): Promise<BingWallpaperData | null> {
  const safeIdx = Math.max(0, Math.min(7, Math.round(index)));
  const cacheKey = `${BING_CACHE_PREFIX}${safeIdx}`;

  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(cacheKey);
      if (raw) {
        const cached = JSON.parse(raw) as BingWallpaperData;
        if (cached.url && Date.now() - cached.fetchedAt < BING_TTL_MS) {
          return cached;
        }
      }
    } catch {
      // Ignore corrupt cache
    }
  }

  try {
    const res = await fetch(
      `https://bing.biturl.top/?resolution=1920&format=json&index=${safeIdx}&mkt=${encodeURIComponent(mkt)}`,
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { url?: string; copyright?: string };
    if (!json.url || !/^https?:\/\//i.test(json.url)) return null;

    const data: BingWallpaperData = {
      url: json.url,
      copyright: json.copyright ?? 'Bing Daily Wallpaper',
      fetchedAt: Date.now(),
    };
    try {
      localStorage.setItem(cacheKey, JSON.stringify(data));
    } catch {
      // Ignore storage quota
    }
    return data;
  } catch {
    return null;
  }
}
