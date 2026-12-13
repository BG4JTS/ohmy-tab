import type { WallpaperItem, WallpaperProviderResult, WallpaperQuery } from '../types';

const CURATED_PEXELS_WALLPAPERS: WallpaperItem[] = [
  {
    id: 'pexels-curated-1',
    provider: 'pexels',
    title: 'Calm Emerald Lake',
    author: 'Pexels Curated',
    attributionUrl: 'https://www.pexels.com',
    thumbUrl:
      'https://images.pexels.com/photos/3225517/pexels-photo-3225517.jpeg?auto=compress&cs=tinysrgb&w=640',
    fullUrl:
      'https://images.pexels.com/photos/3225517/pexels-photo-3225517.jpeg?auto=compress&cs=tinysrgb&w=2560',
    resolution: '2560×1440',
    dominantColor: '#255c54',
    mediaKind: 'image',
    category: 'nature',
  },
  {
    id: 'pexels-curated-2',
    provider: 'pexels',
    title: 'Minimal Architectural Curve',
    author: 'Pexels Curated',
    attributionUrl: 'https://www.pexels.com',
    thumbUrl:
      'https://images.pexels.com/photos/262367/pexels-photo-262367.jpeg?auto=compress&cs=tinysrgb&w=640',
    fullUrl:
      'https://images.pexels.com/photos/262367/pexels-photo-262367.jpeg?auto=compress&cs=tinysrgb&w=2560',
    resolution: '2560×1440',
    dominantColor: '#4a5568',
    mediaKind: 'image',
    category: 'architecture',
  },
  {
    id: 'pexels-curated-3',
    provider: 'pexels',
    title: 'Midnight Ocean Horizon',
    author: 'Pexels Curated',
    attributionUrl: 'https://www.pexels.com',
    thumbUrl:
      'https://images.pexels.com/photos/1295138/pexels-photo-1295138.jpeg?auto=compress&cs=tinysrgb&w=640',
    fullUrl:
      'https://images.pexels.com/photos/1295138/pexels-photo-1295138.jpeg?auto=compress&cs=tinysrgb&w=2560',
    resolution: '2560×1440',
    dominantColor: '#1b3b52',
    mediaKind: 'image',
    category: 'dark',
  },
];

interface PexelsPhoto {
  id: number;
  alt?: string;
  photographer?: string;
  url?: string;
  avg_color?: string;
  width?: number;
  height?: number;
  src?: { medium?: string; large2x?: string; original?: string };
}

interface PexelsVideo {
  id: number;
  url?: string;
  image?: string;
  width?: number;
  height?: number;
  user?: { name?: string };
  video_files?: Array<{
    link?: string;
    file_type?: string;
    width?: number;
    quality?: string;
  }>;
}

export async function fetchPexelsWallpapers(
  query: WallpaperQuery = {},
): Promise<WallpaperProviderResult> {
  const search = query.query?.trim() ?? '';
  const apiKey = query.apiKey?.trim();
  const page = query.page ?? 1;

  if (apiKey) {
    try {
      if (query.mediaKind === 'video') {
        const q = search || 'nature calm loop';
        const res = await fetch(
          `https://api.pexels.com/videos/search?query=${encodeURIComponent(q)}&orientation=landscape&per_page=12&page=${page}`,
          { headers: { Authorization: apiKey } },
        );
        if (res.ok) {
          const json = (await res.json()) as { videos?: PexelsVideo[] };
          const items: WallpaperItem[] = [];
          for (const vid of json.videos ?? []) {
            const mp4 =
              vid.video_files?.find(
                (f) => f.file_type === 'video/mp4' && (f.width ?? 0) >= 1280,
              ) ?? vid.video_files?.find((f) => f.file_type === 'video/mp4');
            if (!mp4?.link || !vid.image) continue;
            items.push({
              id: `pexels-vid-${vid.id}`,
              provider: 'pexels',
              title: `Pexels Video #${vid.id}`,
              author: vid.user?.name || 'Pexels Creator',
              attributionUrl: vid.url || 'https://www.pexels.com',
              thumbUrl: vid.image,
              fullUrl: mp4.link,
              resolution:
                vid.width && vid.height ? `${vid.width}×${vid.height}` : '1920×1080',
              dominantColor: '#2c4c5b',
              mediaKind: 'video',
            });
          }
          if (items.length > 0) return { items };
        }
      } else {
        const endpoint = search
          ? `https://api.pexels.com/v1/search?query=${encodeURIComponent(search)}&orientation=landscape&per_page=18&page=${page}`
          : `https://api.pexels.com/v1/curated?per_page=18&page=${page}`;
        const res = await fetch(endpoint, { headers: { Authorization: apiKey } });
        if (res.ok) {
          const json = (await res.json()) as { photos?: PexelsPhoto[] };
          const items: WallpaperItem[] = (json.photos ?? [])
            .filter((p) => p.src?.medium && (p.src?.large2x || p.src?.original))
            .map((p) => ({
              id: `pexels-${p.id}`,
              provider: 'pexels',
              title: (p.alt || `Pexels Photo #${p.id}`).slice(0, 80),
              author: p.photographer || 'Pexels Creator',
              attributionUrl: p.url || 'https://www.pexels.com',
              thumbUrl: p.src?.medium ?? '',
              fullUrl: p.src?.large2x ?? p.src?.original ?? '',
              resolution: p.width && p.height ? `${p.width}×${p.height}` : '2560×1440',
              dominantColor:
                p.avg_color && /^#[0-9a-fA-F]{6}$/.test(p.avg_color)
                  ? p.avg_color
                  : '#255c54',
              mediaKind: 'image',
            }));
          if (items.length > 0) return { items };
        }
      }
    } catch {
      // Fallback to curated items
    }
  }

  const needle = search.toLowerCase();
  const filtered = CURATED_PEXELS_WALLPAPERS.filter((item) => {
    if (!needle) return true;
    return (
      item.title.toLowerCase().includes(needle) ||
      (item.category ?? '').toLowerCase().includes(needle)
    );
  });

  return {
    items: filtered.length > 0 ? filtered : CURATED_PEXELS_WALLPAPERS,
    usedFallback: Boolean(apiKey),
  };
}
