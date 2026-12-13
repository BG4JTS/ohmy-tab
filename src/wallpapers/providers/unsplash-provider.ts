import type { WallpaperItem, WallpaperProviderResult, WallpaperQuery } from '../types';

export const CURATED_UNSPLASH_WALLPAPERS: WallpaperItem[] = [
  {
    id: 'unsplash-yosemite-valley',
    provider: 'unsplash',
    title: 'Yosemite Valley Dawn',
    author: 'Bailey Zindel',
    attributionUrl: 'https://unsplash.com/photos/NRQV-hBF10M',
    thumbUrl:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=640&q=75',
    fullUrl:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=2560&q=85',
    resolution: '2560×1440',
    dominantColor: '#35607a',
    mediaKind: 'image',
    category: 'nature',
  },
  {
    id: 'unsplash-alpine-stars',
    provider: 'unsplash',
    title: 'Starlit Alpine Peaks',
    author: 'Benjamin Voros',
    attributionUrl: 'https://unsplash.com/photos/phIFdC6lA4E',
    thumbUrl:
      'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=640&q=75',
    fullUrl:
      'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2560&q=85',
    resolution: '2560×1440',
    dominantColor: '#1f2d47',
    mediaKind: 'image',
    category: 'dark',
  },
  {
    id: 'unsplash-pastel-balloons',
    provider: 'unsplash',
    title: 'Pastel Sky Drift',
    author: 'Ian Dooley',
    attributionUrl: 'https://unsplash.com/photos/DuBNA1QMpPA',
    thumbUrl:
      'https://images.unsplash.com/photo-1507608616759-54f48f0af0ee?auto=format&fit=crop&w=640&q=75',
    fullUrl:
      'https://images.unsplash.com/photo-1507608616759-54f48f0af0ee?auto=format&fit=crop&w=2560&q=85',
    resolution: '2560×1440',
    dominantColor: '#5a8ea8',
    mediaKind: 'image',
    category: 'minimal',
  },
  {
    id: 'unsplash-glass-facade',
    provider: 'unsplash',
    title: 'Monolith Glass Geometry',
    author: 'Sean Pollock',
    attributionUrl: 'https://unsplash.com/photos/PhYq704ffdA',
    thumbUrl:
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=640&q=75',
    fullUrl:
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=2560&q=85',
    resolution: '2560×1440',
    dominantColor: '#3f5870',
    mediaKind: 'image',
    category: 'architecture',
  },
  {
    id: 'unsplash-deep-nebula',
    provider: 'unsplash',
    title: 'Deep Space Nebula',
    author: 'Jeremy Thomas',
    attributionUrl: 'https://unsplash.com/photos/4dpAqfTbvKA',
    thumbUrl:
      'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=640&q=75',
    fullUrl:
      'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=2560&q=85',
    resolution: '2560×1440',
    dominantColor: '#3a346e',
    mediaKind: 'image',
    category: 'space',
  },
  {
    id: 'unsplash-nordic-forest',
    provider: 'unsplash',
    title: 'Misty Nordic Pines',
    author: 'Lukasz Szmigiel',
    attributionUrl: 'https://unsplash.com/photos/jFCViYFYcus',
    thumbUrl:
      'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=640&q=75',
    fullUrl:
      'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=2560&q=85',
    resolution: '2560×1440',
    dominantColor: '#2d5a3c',
    mediaKind: 'image',
    category: 'nature',
  },
  {
    id: 'unsplash-minimal-dunes',
    provider: 'unsplash',
    title: 'Calm Desert Ridges',
    author: 'Wolfgang Hasselmann',
    attributionUrl: 'https://unsplash.com/photos/bR_-gllg7Bs',
    thumbUrl:
      'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=640&q=75',
    fullUrl:
      'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=2560&q=85',
    resolution: '2560×1440',
    dominantColor: '#9a5b32',
    mediaKind: 'image',
    category: 'minimal',
  },
  {
    id: 'unsplash-kyoto-arch',
    provider: 'unsplash',
    title: 'Brutalist Concrete Light',
    author: 'Simone Hutsch',
    attributionUrl: 'https://unsplash.com/photos/l8fyK9RS-Zo',
    thumbUrl:
      'https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=640&q=75',
    fullUrl:
      'https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=2560&q=85',
    resolution: '2560×1440',
    dominantColor: '#5c6b7a',
    mediaKind: 'image',
    category: 'architecture',
  },
];

interface UnsplashApiPhoto {
  id: string;
  alt_description?: string | null;
  description?: string | null;
  color?: string | null;
  width?: number;
  height?: number;
  urls?: { small?: string; regular?: string; full?: string };
  links?: { html?: string };
  user?: { name?: string };
}

export async function fetchUnsplashWallpapers(
  query: WallpaperQuery = {},
): Promise<WallpaperProviderResult> {
  const search = query.query?.trim() ?? '';
  const apiKey = query.apiKey?.trim();

  if (apiKey) {
    try {
      const q =
        search ||
        (query.category && query.category !== 'all'
          ? query.category
          : 'landscape minimal');
      const page = query.page ?? 1;
      const endpoint = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(q)}&orientation=landscape&per_page=18&page=${page}`;
      const res = await fetch(endpoint, {
        headers: {
          Authorization: `Client-ID ${apiKey}`,
          'Accept-Version': 'v1',
        },
      });
      if (res.ok) {
        const data = (await res.json()) as { results?: UnsplashApiPhoto[] };
        const items: WallpaperItem[] = (data.results ?? [])
          .filter((p) => p.urls?.regular && p.urls?.small)
          .map((p) => ({
            id: `unsplash-${p.id}`,
            provider: 'unsplash',
            title: (p.alt_description || p.description || 'Unsplash Photo').slice(
              0,
              80,
            ),
            author: p.user?.name || 'Unsplash Creator',
            attributionUrl: p.links?.html || 'https://unsplash.com',
            thumbUrl: p.urls?.small ?? '',
            fullUrl: p.urls?.full ?? p.urls?.regular ?? '',
            resolution: p.width && p.height ? `${p.width}×${p.height}` : '2560×1440',
            dominantColor:
              p.color && /^#[0-9a-fA-F]{6}$/.test(p.color) ? p.color : '#35607a',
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
  const filtered = CURATED_UNSPLASH_WALLPAPERS.filter((item) => {
    if (
      query.category &&
      query.category !== 'all' &&
      item.category !== query.category
    ) {
      return false;
    }
    if (!needle) return true;
    return (
      item.title.toLowerCase().includes(needle) ||
      item.author.toLowerCase().includes(needle) ||
      (item.category ?? '').toLowerCase().includes(needle)
    );
  });

  return {
    items: filtered.length > 0 ? filtered : CURATED_UNSPLASH_WALLPAPERS,
    usedFallback: Boolean(apiKey),
  };
}
