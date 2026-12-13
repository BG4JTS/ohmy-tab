import { hasOptionalOriginPermission } from '@/utils/browser-permissions';
import type { WallpaperItem, WallpaperProviderResult, WallpaperQuery } from '../types';

export const WALLHAVEN_ORIGIN_PATTERN = 'https://wallhaven.cc/*';

const CURATED_WALLHAVEN_WALLPAPERS: WallpaperItem[] = [
  {
    id: 'wallhaven-curated-1',
    provider: 'wallhaven',
    title: 'Twilight Ridge 4K',
    author: 'Wallhaven Curated',
    attributionUrl: 'https://wallhaven.cc',
    thumbUrl:
      'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=640&q=75',
    fullUrl:
      'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=2560&q=85',
    resolution: '3840×2160',
    dominantColor: '#2c4c5b',
    mediaKind: 'image',
    category: 'nature',
  },
  {
    id: 'wallhaven-curated-2',
    provider: 'wallhaven',
    title: 'Neon Rain Metropolis',
    author: 'Wallhaven Curated',
    attributionUrl: 'https://wallhaven.cc',
    thumbUrl:
      'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=640&q=75',
    fullUrl:
      'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=2560&q=85',
    resolution: '3840×2160',
    dominantColor: '#1e3a5f',
    mediaKind: 'image',
    category: 'dark',
  },
  {
    id: 'wallhaven-curated-3',
    provider: 'wallhaven',
    title: 'Orbital Horizon 4K',
    author: 'Wallhaven Curated',
    attributionUrl: 'https://wallhaven.cc',
    thumbUrl:
      'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=640&q=75',
    fullUrl:
      'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=2560&q=85',
    resolution: '3840×2160',
    dominantColor: '#1a365d',
    mediaKind: 'image',
    category: 'space',
  },
  {
    id: 'wallhaven-curated-4',
    provider: 'wallhaven',
    title: 'Minimal Slate Waves',
    author: 'Wallhaven Curated',
    attributionUrl: 'https://wallhaven.cc',
    thumbUrl:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=640&q=75',
    fullUrl:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2560&q=85',
    resolution: '3840×2160',
    dominantColor: '#2b6cb0',
    mediaKind: 'image',
    category: 'minimal',
  },
];

interface WallhavenApiItem {
  id: string;
  url?: string;
  path?: string;
  resolution?: string;
  colors?: string[];
  thumbs?: { large?: string; small?: string };
}

export async function fetchWallhavenWallpapers(
  query: WallpaperQuery = {},
): Promise<WallpaperProviderResult> {
  const search = query.query?.trim() ?? '';
  const apiKey = query.apiKey?.trim();
  const hasOriginPerm = await hasOptionalOriginPermission(WALLHAVEN_ORIGIN_PATTERN);

  const hasChromeRuntime = Boolean((globalThis as { chrome?: unknown }).chrome);
  // Wallhaven API lacks CORS headers in browser context unless optional host permission is granted
  if (hasOriginPerm || !hasChromeRuntime) {
    try {
      const params = new URLSearchParams({
        purity: '100', // SFW enforced by default
        sorting: search ? 'relevance' : 'toplist',
        atleast: '1920x1080',
        page: String(query.page ?? 1),
      });
      if (search) params.set('q', search);
      if (apiKey) params.set('apikey', apiKey);

      const res = await fetch(
        `https://wallhaven.cc/api/v1/search?${params.toString()}`,
      );
      if (res.ok) {
        const json = (await res.json()) as { data?: WallhavenApiItem[] };
        const items: WallpaperItem[] = (json.data ?? [])
          .filter((item) => item.path && item.thumbs?.large)
          .map((item) => ({
            id: `wallhaven-${item.id}`,
            provider: 'wallhaven',
            title: `Wallhaven #${item.id}`,
            author: 'Wallhaven Community',
            attributionUrl: item.url || `https://wallhaven.cc/w/${item.id}`,
            thumbUrl: item.thumbs?.large ?? '',
            fullUrl: item.path ?? '',
            resolution: item.resolution || '3840×2160',
            dominantColor:
              item.colors?.[0] && /^#[0-9a-fA-F]{6}$/.test(item.colors[0])
                ? item.colors[0]
                : '#2c4c5b',
            mediaKind: 'image',
          }));
        if (items.length > 0) {
          return { items };
        }
      }
    } catch {
      // Fallback to curated set
    }
  }

  const needle = search.toLowerCase();
  const filtered = CURATED_WALLHAVEN_WALLPAPERS.filter((item) => {
    if (!needle) return true;
    return (
      item.title.toLowerCase().includes(needle) ||
      (item.category ?? '').toLowerCase().includes(needle)
    );
  });

  return {
    items: filtered.length > 0 ? filtered : CURATED_WALLHAVEN_WALLPAPERS,
    requiresPermissionOrigin: hasOriginPerm ? undefined : WALLHAVEN_ORIGIN_PATTERN,
    usedFallback: true,
  };
}
