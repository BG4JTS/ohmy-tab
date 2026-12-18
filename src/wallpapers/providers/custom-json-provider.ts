import { isSafeHttpUrl } from '@/schemas/dotfiles-defaults';
import { fetchSafeJson, resolveProxiedImageUrl } from '../network-router';
import type { WallpaperItem, WallpaperProviderResult, WallpaperQuery } from '../types';

interface CustomFeedEntry {
  id?: string;
  title?: string;
  author?: string;
  attributionUrl?: string;
  thumbUrl?: string;
  fullUrl?: string;
  url?: string;
  resolution?: string;
  dominantColor?: string;
  mediaKind?: 'image' | 'video';
  tags?: string[];
}

interface CustomFeedPayload {
  items?: CustomFeedEntry[];
  wallpapers?: CustomFeedEntry[];
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

/**
 * Fetches a user-configured custom JSON wallpaper source safely via `safeFetch`
 * (HTTPS-only, SSRF-blocked, 1 MB response cap).
 */
export async function fetchCustomJsonWallpapers(
  query: WallpaperQuery = {},
): Promise<WallpaperProviderResult> {
  const sourceUrl = query.customSourceUrl?.trim();
  if (!sourceUrl || !isSafeHttpUrl(sourceUrl)) {
    return {
      items: [],
      notice: 'Provide a valid HTTPS JSON feed URL to load custom wallpapers.',
    };
  }

  const payload = await fetchSafeJson<CustomFeedPayload | CustomFeedEntry[]>(
    sourceUrl,
    {
      timeoutMs: 6_000,
    },
  );
  if (!payload) {
    return {
      items: [],
      usedFallback: true,
      notice: 'Unable to load custom JSON wallpaper feed.',
    };
  }

  const rawEntries = Array.isArray(payload)
    ? payload
    : Array.isArray(payload.items)
      ? payload.items
      : Array.isArray(payload.wallpapers)
        ? payload.wallpapers
        : [];

  const items: WallpaperItem[] = [];
  for (let i = 0; i < rawEntries.length && items.length < 60; i += 1) {
    const entry = rawEntries[i];
    const rawFull = entry?.fullUrl ?? entry?.url;
    if (!rawFull || !isSafeHttpUrl(rawFull)) continue;
    const rawThumb =
      entry?.thumbUrl && isSafeHttpUrl(entry.thumbUrl) ? entry.thumbUrl : rawFull;

    items.push({
      id: entry?.id?.trim() || `custom-json-${i}`,
      provider: 'custom-json',
      title: entry?.title?.trim() || `Custom Wallpaper #${i + 1}`,
      author: entry?.author?.trim() || 'Custom JSON Feed',
      attributionUrl:
        entry?.attributionUrl && isSafeHttpUrl(entry.attributionUrl)
          ? entry.attributionUrl
          : sourceUrl,
      thumbUrl: resolveProxiedImageUrl(rawThumb, query.imageProxyBaseUrl),
      fullUrl: resolveProxiedImageUrl(rawFull, query.imageProxyBaseUrl),
      resolution: entry?.resolution?.trim() || '1920×1080',
      dominantColor:
        entry?.dominantColor && HEX_COLOR_RE.test(entry.dominantColor)
          ? entry.dominantColor
          : '#3b6e8c',
      mediaKind: entry?.mediaKind === 'video' ? 'video' : 'image',
      tags: Array.isArray(entry?.tags)
        ? entry.tags.filter((t): t is string => typeof t === 'string').slice(0, 8)
        : undefined,
    });
  }

  return { items };
}
