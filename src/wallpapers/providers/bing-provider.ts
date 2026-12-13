import type { BingMarket, BingResolution } from '@/schemas/dotfiles-defaults';
import type { WallpaperItem, WallpaperProviderResult, WallpaperQuery } from '../types';

const BING_GALLERY_CACHE_PREFIX = 'omt:cache:bing-gallery:';
const BING_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

interface CachedBingGallery {
  fetchedAt: number;
  items: WallpaperItem[];
}

interface RegistryBingMirror {
  updatedAt?: string;
  items?: Array<{
    index: number;
    title: string;
    copyright?: string;
    url1920: string;
    urlUhd?: string;
    thumbUrl?: string;
    dominantColor?: string;
  }>;
}

const FALLBACK_BING_ITEMS: WallpaperItem[] = [
  {
    id: 'bing-fallback-0',
    provider: 'bing',
    title: 'Alpine Lake Dawn',
    author: 'Bing Curated Fallback',
    attributionUrl: 'https://www.bing.com',
    thumbUrl:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=640&q=75',
    fullUrl:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1920&q=85',
    resolution: '1920×1080',
    dominantColor: '#3b6e8c',
    mediaKind: 'image',
    bingIndex: 0,
  },
  {
    id: 'bing-fallback-1',
    provider: 'bing',
    title: 'Misty Mountain Ridge',
    author: 'Bing Curated Fallback',
    attributionUrl: 'https://www.bing.com',
    thumbUrl:
      'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=640&q=75',
    fullUrl:
      'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1920&q=85',
    resolution: '1920×1080',
    dominantColor: '#1e293b',
    mediaKind: 'image',
    bingIndex: 1,
  },
  {
    id: 'bing-fallback-2',
    provider: 'bing',
    title: 'Golden Horizon Dunes',
    author: 'Bing Curated Fallback',
    attributionUrl: 'https://www.bing.com',
    thumbUrl:
      'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=640&q=75',
    fullUrl:
      'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=1920&q=85',
    resolution: '1920×1080',
    dominantColor: '#b45309',
    mediaKind: 'image',
    bingIndex: 2,
  },
];

function isSafeHttps(url: unknown): url is string {
  return typeof url === 'string' && /^https:\/\//i.test(url);
}

function readCache(key: string): WallpaperItem[] | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedBingGallery;
    if (
      Array.isArray(parsed.items) &&
      parsed.items.length > 0 &&
      Date.now() - parsed.fetchedAt < BING_CACHE_TTL_MS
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

async function fetchSingleBiturl(
  index: number,
  market: BingMarket,
  resolution: BingResolution,
): Promise<WallpaperItem | null> {
  const res = await fetch(
    `https://bing.biturl.top/?resolution=${encodeURIComponent(resolution)}&format=json&index=${index}&mkt=${encodeURIComponent(market)}`,
  );
  if (!res.ok) return null;
  const json = (await res.json()) as {
    url?: string;
    copyright?: string;
    copyright_link?: string;
  };
  if (!isSafeHttps(json.url)) return null;

  const fullUrl = json.url;
  const thumbUrl = fullUrl.includes('_UHD.jpg')
    ? fullUrl.replace('_UHD.jpg', '_640x360.jpg')
    : fullUrl.replace('_1920x1080.jpg', '_640x360.jpg');
  const copyright = json.copyright?.trim() || `Bing Daily #${index + 1}`;
  const titlePart = copyright.split('(')[0]?.trim() || copyright;

  return {
    id: `bing-${market}-${resolution}-${index}`,
    provider: 'bing',
    title: titlePart,
    author: copyright,
    attributionUrl: isSafeHttps(json.copyright_link)
      ? json.copyright_link
      : 'https://www.bing.com',
    thumbUrl,
    fullUrl,
    resolution: resolution === 'UHD' ? '3840×2160' : '1920×1080',
    dominantColor: '#3b6e8c',
    mediaKind: 'image',
    bingIndex: index,
  };
}

async function fetchFromRegistryMirror(
  registryBaseUrl: string,
  resolution: BingResolution,
): Promise<WallpaperItem[] | null> {
  const base = registryBaseUrl.replace(/\/+$/, '');
  const res = await fetch(`${base}/bing-daily.json`);
  if (!res.ok) return null;
  const json = (await res.json()) as RegistryBingMirror;
  if (!Array.isArray(json.items) || json.items.length === 0) return null;

  const items: WallpaperItem[] = [];
  for (const entry of json.items) {
    const fullUrl =
      resolution === 'UHD' && isSafeHttps(entry.urlUhd) ? entry.urlUhd : entry.url1920;
    if (!isSafeHttps(fullUrl)) continue;
    items.push({
      id: `bing-mirror-${resolution}-${entry.index}`,
      provider: 'bing',
      title: entry.title || `Bing Daily #${entry.index + 1}`,
      author: entry.copyright || 'Bing Daily Wallpaper',
      attributionUrl: 'https://www.bing.com',
      thumbUrl: isSafeHttps(entry.thumbUrl) ? entry.thumbUrl : fullUrl,
      fullUrl,
      resolution: resolution === 'UHD' ? '3840×2160' : '1920×1080',
      dominantColor:
        entry.dominantColor && /^#[0-9a-fA-F]{6}$/.test(entry.dominantColor)
          ? entry.dominantColor
          : '#3b6e8c',
      mediaKind: 'image',
      bingIndex: entry.index,
    });
  }
  return items.length > 0 ? items : null;
}

/**
 * Fetches the 8-day Bing wallpaper gallery with multi-region & 1080p/UHD support.
 * Tries Registry mirror (if configured) -> biturl live API -> graceful fallback.
 */
export async function fetchBingGallery(
  query: WallpaperQuery = {},
): Promise<WallpaperProviderResult> {
  const market: BingMarket = query.bingMarket ?? 'zh-CN';
  const resolution: BingResolution = query.bingResolution ?? '1920';
  const cacheKey = `${BING_GALLERY_CACHE_PREFIX}${market}:${resolution}`;

  const cached = readCache(cacheKey);
  if (cached) {
    return { items: cached, fromCache: true };
  }

  // Try optional registry mirror first when configured
  if (query.registryBaseUrl) {
    try {
      const mirrored = await fetchFromRegistryMirror(query.registryBaseUrl, resolution);
      if (mirrored) {
        writeCache(cacheKey, mirrored);
        return { items: mirrored };
      }
    } catch {
      // Fall through to live API
    }
  }

  try {
    const settled = await Promise.allSettled(
      Array.from({ length: 8 }, (_, idx) => fetchSingleBiturl(idx, market, resolution)),
    );
    const liveItems = settled
      .map((s) => (s.status === 'fulfilled' ? s.value : null))
      .filter((item): item is WallpaperItem => item !== null);

    if (liveItems.length > 0) {
      writeCache(cacheKey, liveItems);
      return { items: liveItems };
    }
  } catch {
    // Fall through to offline fallback
  }

  return { items: FALLBACK_BING_ITEMS, usedFallback: true };
}
