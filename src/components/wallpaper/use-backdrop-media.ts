import { useEffect, useState } from 'react';
import { resolveOnlineBackdropUrl } from '@/components/wallpaper/backdrop-utils';
import type {
  BingMarket,
  OnlineWallpaperCategory,
  WallpaperSource,
} from '@/schemas/dotfiles-defaults';
import { resolveColorMode } from '@/themes/apply-theme';
import type { ColorMode, ResolvedColorMode } from '@/themes/types';

export function useResolvedSystemMode(colorMode: ColorMode): ResolvedColorMode {
  const [resolved, setResolved] = useState<ResolvedColorMode>(() =>
    resolveColorMode(colorMode),
  );

  useEffect(() => {
    setResolved(resolveColorMode(colorMode));
    if (
      colorMode !== 'system' ||
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setResolved(resolveColorMode('system'));
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [colorMode]);

  return resolved;
}

export function useBackdropMediaLoaders(params: {
  source: WallpaperSource;
  effectiveLocalId?: string;
  bingIndex: number;
  bingMarket: BingMarket;
  onlineCategory: OnlineWallpaperCategory;
  customUrl: string;
  imageProxyBaseUrl: string;
}) {
  const {
    source,
    effectiveLocalId,
    bingIndex,
    bingMarket,
    onlineCategory,
    customUrl,
    imageProxyBaseUrl,
  } = params;

  const [localMedia, setLocalMedia] = useState<{
    url: string;
    isVideo: boolean;
  } | null>(null);
  const [bingUrl, setBingUrl] = useState<string | null>(null);

  useEffect(() => {
    if (source !== 'local') {
      setLocalMedia(null);
      return;
    }
    let cancelled = false;
    let loadSeq = 0;
    let createdUrl: string | null = null;

    const refresh = async () => {
      const seq = ++loadSeq;
      const { getLibraryWallpaperMeta, loadLibraryWallpaperBlob, loadLocalWallpaper } =
        await import('@/storage/wallpaper-db');
      const [meta, blob] = effectiveLocalId
        ? await Promise.all([
            getLibraryWallpaperMeta(effectiveLocalId),
            loadLibraryWallpaperBlob(effectiveLocalId),
          ])
        : [null, await loadLocalWallpaper()];
      if (cancelled || seq !== loadSeq) return;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
        createdUrl = null;
      }
      if (
        blob &&
        typeof URL !== 'undefined' &&
        typeof URL.createObjectURL === 'function'
      ) {
        createdUrl = URL.createObjectURL(blob);
        const isVideo =
          meta?.mediaKind === 'video' ||
          blob.type.startsWith('video/') ||
          Boolean(meta?.mimeType?.startsWith('video/'));
        setLocalMedia({ url: createdUrl, isVideo });
      } else {
        setLocalMedia(null);
      }
    };

    void refresh();
    const onWallpaperUpdated = () => {
      void refresh();
    };
    window.addEventListener('omt:wallpaper-updated', onWallpaperUpdated);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel('omt:wallpaper-sync');
        channel.addEventListener('message', (event: MessageEvent) => {
          const data = event.data as { type?: string; id?: string } | null;
          if (data?.type === 'deleted' && data.id && data.id === effectiveLocalId) {
            void refresh();
          }
        });
      } catch {
        channel = null;
      }
    }

    return () => {
      cancelled = true;
      window.removeEventListener('omt:wallpaper-updated', onWallpaperUpdated);
      channel?.close();
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [source, effectiveLocalId]);

  useEffect(() => {
    if (source !== 'bing' && source !== 'online') {
      setBingUrl(null);
      return;
    }
    let cancelled = false;
    let blobUrlToRevoke: string | null = null;

    void resolveOnlineBackdropUrl({
      source,
      bingIndex,
      bingMarket,
      onlineCategory,
      customUrl,
      imageProxyBaseUrl,
    }).then((res) => {
      if (cancelled) {
        if (res.blobUrlToRevoke) URL.revokeObjectURL(res.blobUrlToRevoke);
        return;
      }
      blobUrlToRevoke = res.blobUrlToRevoke;
      setBingUrl(res.url);
    });

    return () => {
      cancelled = true;
      if (blobUrlToRevoke) URL.revokeObjectURL(blobUrlToRevoke);
    };
  }, [source, bingIndex, bingMarket, onlineCategory, customUrl, imageProxyBaseUrl]);

  return { localMedia, bingUrl };
}
