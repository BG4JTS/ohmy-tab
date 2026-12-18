import type { CSSProperties } from 'react';
import {
  isSafeHttpUrl,
  type WallpaperFitMode,
  type WallpaperFocalPoint,
} from '@/schemas/dotfiles-defaults';

export function buildBackdropFilterStyle(opts: {
  blur: number;
  brightness: number;
  contrast: number;
  saturate: number;
}): CSSProperties | undefined {
  const parts: string[] = [];
  if (opts.blur > 0) parts.push(`blur(${opts.blur}px)`);
  if (Math.abs(opts.brightness - 1) > 0.01)
    parts.push(`brightness(${opts.brightness})`);
  if (Math.abs(opts.contrast - 1) > 0.01) parts.push(`contrast(${opts.contrast})`);
  if (Math.abs(opts.saturate - 1) > 0.01) parts.push(`saturate(${opts.saturate})`);
  return parts.length > 0 ? { filter: parts.join(' ') } : undefined;
}

export function getBackdropFitStyles(
  fitMode: WallpaperFitMode,
  focalPoint: WallpaperFocalPoint,
): { bgStyle: CSSProperties; videoObjectFit: CSSProperties['objectFit'] } {
  const pos = `${focalPoint.x}% ${focalPoint.y}%`;
  switch (fitMode) {
    case 'contain':
      return {
        bgStyle: {
          backgroundSize: 'contain',
          backgroundPosition: pos,
          backgroundRepeat: 'no-repeat',
        },
        videoObjectFit: 'contain',
      };
    case 'fill':
      return {
        bgStyle: {
          backgroundSize: '100% 100%',
          backgroundPosition: pos,
          backgroundRepeat: 'no-repeat',
        },
        videoObjectFit: 'fill',
      };
    case 'center':
      return {
        bgStyle: {
          backgroundSize: 'auto',
          backgroundPosition: pos,
          backgroundRepeat: 'no-repeat',
        },
        videoObjectFit: 'none',
      };
    default:
      return {
        bgStyle: {
          backgroundSize: 'cover',
          backgroundPosition: pos,
          backgroundRepeat: 'no-repeat',
        },
        videoObjectFit: 'cover',
      };
  }
}

export async function resolveOnlineBackdropUrl(params: {
  source: 'bing' | 'online';
  bingIndex: number;
  bingMarket: 'zh-CN' | 'en-US' | 'ja-JP';
  onlineCategory: string;
  customUrl: string;
  imageProxyBaseUrl: string;
}): Promise<{ url: string | null; blobUrlToRevoke: string | null }> {
  const mod = await import('@/utils/wallpaper-services');
  let targetUrl: string | null = null;
  if (params.source === 'bing') {
    if (isSafeHttpUrl(params.customUrl.trim())) {
      targetUrl = params.customUrl.trim();
    } else {
      const data = await mod.fetchBingWallpaper(params.bingIndex, params.bingMarket);
      targetUrl = data?.url ?? mod.ONLINE_WALLPAPER_URLS.nature;
    }
  } else if (params.onlineCategory !== 'custom') {
    const key = params.onlineCategory as keyof typeof mod.ONLINE_WALLPAPER_URLS;
    targetUrl = mod.ONLINE_WALLPAPER_URLS[key] ?? mod.ONLINE_WALLPAPER_URLS.nature;
  } else {
    targetUrl = isSafeHttpUrl(params.customUrl.trim()) ? params.customUrl.trim() : null;
  }

  if (!targetUrl) return { url: null, blobUrlToRevoke: null };

  const [
    { resolveProxiedImageUrl },
    { cacheOnlineWallpaperToOpfs, loadCachedOnlineWallpaper },
  ] = await Promise.all([
    import('@/wallpapers/network-router'),
    import('@/wallpapers/online-cache'),
  ]);
  const resolvedUrl = resolveProxiedImageUrl(targetUrl, params.imageProxyBaseUrl);
  if (!/\.(mp4|webm)(\?|$)/i.test(resolvedUrl)) {
    const cachedBlob = await loadCachedOnlineWallpaper(resolvedUrl);
    if (
      cachedBlob &&
      typeof URL !== 'undefined' &&
      typeof URL.createObjectURL === 'function'
    ) {
      const blobUrl = URL.createObjectURL(cachedBlob);
      return { url: blobUrl, blobUrlToRevoke: blobUrl };
    }
    void cacheOnlineWallpaperToOpfs(resolvedUrl);
  }
  return { url: resolvedUrl, blobUrlToRevoke: null };
}
