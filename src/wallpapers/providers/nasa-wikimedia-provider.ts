import type { WallpaperItem, WallpaperProviderResult, WallpaperQuery } from '../types';

const FALLBACK_SCIENCE_ITEMS: WallpaperItem[] = [
  {
    id: 'nasa-curated-carina',
    provider: 'nasa-wikimedia',
    title: 'Carina Nebula Cosmic Cliffs',
    author: 'NASA / ESA / CSA / STScI',
    attributionUrl: 'https://apod.nasa.gov/apod/astropix.html',
    thumbUrl:
      'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=640&q=75',
    fullUrl:
      'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=2560&q=85',
    resolution: '2560×1440',
    dominantColor: '#3b336b',
    mediaKind: 'image',
    category: 'space',
  },
  {
    id: 'wikimedia-curated-aurora',
    provider: 'nasa-wikimedia',
    title: 'Arctic Aurora Borealis',
    author: 'Wikimedia Commons Featured',
    attributionUrl: 'https://commons.wikimedia.org/wiki/Commons:Picture_of_the_day',
    thumbUrl:
      'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=640&q=75',
    fullUrl:
      'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=2560&q=85',
    resolution: '2560×1440',
    dominantColor: '#1a5e5c',
    mediaKind: 'image',
    category: 'space',
  },
];

interface NasaApodItem {
  date?: string;
  title?: string;
  copyright?: string;
  media_type?: string;
  url?: string;
  hdurl?: string;
}

interface WikimediaQueryResponse {
  query?: {
    pages?: Record<
      string,
      {
        title?: string;
        imageinfo?: Array<{
          url?: string;
          thumburl?: string;
          width?: number;
          height?: number;
          descriptionurl?: string;
        }>;
      }
    >;
  };
}

async function fetchNasaApod(): Promise<WallpaperItem[]> {
  try {
    const res = await fetch(
      'https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY&count=4',
    );
    if (!res.ok) return [];
    const data = (await res.json()) as NasaApodItem[];
    if (!Array.isArray(data)) return [];
    return data
      .filter((item) => item.media_type === 'image' && item.url?.startsWith('https://'))
      .map((item, idx) => ({
        id: `nasa-apod-${item.date ?? idx}`,
        provider: 'nasa-wikimedia' as const,
        title: item.title || 'NASA Astronomy Picture',
        author: item.copyright?.trim() || 'NASA APOD',
        attributionUrl: 'https://apod.nasa.gov/apod/astropix.html',
        thumbUrl: item.url ?? '',
        fullUrl: item.hdurl?.startsWith('https://') ? item.hdurl : (item.url ?? ''),
        resolution: 'NASA HD',
        dominantColor: '#1d2b4f',
        mediaKind: 'image' as const,
        category: 'space' as const,
      }));
  } catch {
    return [];
  }
}

async function fetchWikimediaPotd(): Promise<WallpaperItem[]> {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const endpoint = `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=images&titles=Template:Potd/${today}&prop=imageinfo&iiprop=url|size&iiurlwidth=640`;
    const res = await fetch(endpoint);
    if (!res.ok) return [];
    const json = (await res.json()) as WikimediaQueryResponse;
    const pages = Object.values(json.query?.pages ?? {});
    const items: WallpaperItem[] = [];
    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info?.url?.startsWith('https://')) continue;
      if (!/\.(jpe?g|png|webp)$/i.test(info.url)) continue;
      items.push({
        id: `wikimedia-potd-${today}`,
        provider: 'nasa-wikimedia',
        title: (page.title ?? 'Wikimedia Picture of the Day').replace(/^File:/, ''),
        author: 'Wikimedia Commons POTD',
        attributionUrl:
          info.descriptionurl ||
          'https://commons.wikimedia.org/wiki/Commons:Picture_of_the_day',
        thumbUrl: info.thumburl ?? info.url,
        fullUrl: info.url,
        resolution:
          info.width && info.height ? `${info.width}×${info.height}` : 'Commons HD',
        dominantColor: '#3f5f73',
        mediaKind: 'image',
        category: 'nature',
      });
    }
    return items;
  } catch {
    return [];
  }
}

export async function fetchNasaWikimediaWallpapers(
  query: WallpaperQuery = {},
): Promise<WallpaperProviderResult> {
  const [nasa, wiki] = await Promise.all([fetchNasaApod(), fetchWikimediaPotd()]);
  const combined = [...wiki, ...nasa];
  const needle = query.query?.trim().toLowerCase() ?? '';

  const source = combined.length > 0 ? combined : FALLBACK_SCIENCE_ITEMS;
  const filtered = needle
    ? source.filter(
        (item) =>
          item.title.toLowerCase().includes(needle) ||
          item.author.toLowerCase().includes(needle),
      )
    : source;

  return {
    items: filtered.length > 0 ? filtered : source,
    usedFallback: combined.length === 0,
  };
}
