import { useI18n } from '@/i18n/use-i18n';
import type { LiveWallpaperId, WallpaperConfig } from '@/schemas/dotfiles-defaults';
import {
  type LocalWallpaperMeta,
  loadLibraryWallpaperBlob,
  loadLibraryWallpaperThumb,
  saveLibraryWallpaper,
} from '@/storage/wallpaper-db';
import { useSettingsStore } from '@/stores/use-settings-store';
import { useWallpaperPreviewStore } from '@/stores/use-wallpaper-preview-store';
import { resolveColorMode } from '@/themes/apply-theme';
import { LIVE_WALLPAPER_SEEDS } from '@/themes/live-wallpapers';
import type { ResolvedColorMode } from '@/themes/types';
import type { WallpaperItem } from '@/wallpapers';
import { extractSceneBinding } from '@/wallpapers/mode-link';

interface ApplyOpts {
  extractM3?: boolean;
  blur?: number;
  dim?: number;
  surfaceOpacity?: number;
}

export function useWallpaperActions(
  onClose: () => void,
  setStatusBanner: (msg: string | null) => void,
  targetMode?: ResolvedColorMode,
) {
  const { t, resolvedLocale } = useI18n('wallpaper');
  const isZh = resolvedLocale === 'zh-CN';
  const wallpaper = useSettingsStore((s) => s.wallpaper);
  const colorMode = useSettingsStore((s) => s.theme.mode);
  const updateWallpaper = useSettingsStore((s) => s.updateWallpaper);
  const setWallpaperModeLinkEnabled = useSettingsStore(
    (s) => s.setWallpaperModeLinkEnabled,
  );
  const bindWallpaperModeScene = useSettingsStore((s) => s.bindWallpaperModeScene);
  const setSeedColor = useSettingsStore((s) => s.setSeedColor);
  const setParadigm = useSettingsStore((s) => s.setParadigm);
  const startPreview = useWallpaperPreviewStore((s) => s.startPreview);

  const commitWallpaperPatch = (patch: Partial<WallpaperConfig>) => {
    const current = useSettingsStore.getState().wallpaper;
    const activeResolved = resolveColorMode(colorMode);
    const merged: WallpaperConfig = { ...current, ...patch };

    if (targetMode) {
      if (!current.modeLink?.enabled) {
        setWallpaperModeLinkEnabled(true, activeResolved);
      }
      bindWallpaperModeScene(targetMode, extractSceneBinding(merged));
      if (targetMode === activeResolved) {
        updateWallpaper(patch);
      }
      setStatusBanner(
        targetMode === 'light'
          ? t('wallpaper.gallery.targetModeBanner.light')
          : t('wallpaper.gallery.targetModeBanner.dark'),
      );
      return;
    }

    updateWallpaper(patch);
    if (current.modeLink?.enabled) {
      bindWallpaperModeScene(activeResolved, extractSceneBinding(merged));
    }
  };

  const applyOnlineItem = async (item: WallpaperItem, opts: ApplyOpts = {}) => {
    const shouldExtract = opts.extractM3 ?? wallpaper.autoExtractM3;
    const sharedPatch = {
      onlineTitle: item.title,
      onlineAuthor: item.author,
      onlineDominantColor: item.dominantColor,
      ...(opts.blur !== undefined ? { blur: opts.blur } : {}),
      ...(opts.dim !== undefined ? { dim: opts.dim } : {}),
      ...(opts.surfaceOpacity !== undefined
        ? { surfaceOpacity: opts.surfaceOpacity }
        : {}),
    };
    if (item.provider === 'bing' && typeof item.bingIndex === 'number') {
      commitWallpaperPatch({
        source: 'bing',
        bingIndex: item.bingIndex,
        customUrl: item.fullUrl,
        ...sharedPatch,
      });
    } else {
      commitWallpaperPatch({
        source: 'online',
        onlineCategory: 'custom',
        customUrl: item.fullUrl,
        ...sharedPatch,
      });
    }

    if (shouldExtract) {
      const { extractSeedColorFromUrl } = await import('@/themes/wallpaper-quantizer');
      const hex = await extractSeedColorFromUrl(item.fullUrl, item.dominantColor);
      if (hex) {
        setSeedColor(hex);
        if (opts.extractM3) setParadigm('material-you-m3');
        setStatusBanner(t('studio.wallpaper.extracted', { hex }));
      }
    }
  };

  const saveOnlineItemToLocal = async (item: WallpaperItem) => {
    try {
      const res = await fetch(item.fullUrl);
      if (!res.ok) return;
      const blob = await res.blob();
      await saveLibraryWallpaper({
        title: item.title,
        blob,
        dominantColor: item.dominantColor,
        sourceUrl: item.fullUrl,
      });
      window.dispatchEvent(new Event('omt:wallpaper-library-updated'));
      setStatusBanner(
        isZh ? `已收藏「${item.title}」到本地库` : `Saved "${item.title}" locally`,
      );
    } catch {
      setStatusBanner(
        isZh
          ? '该图床限制跨域下载，可直接在线应用。'
          : 'Host blocked direct download; you can apply it online.',
      );
    }
  };

  const handlePreviewOnline = (item: WallpaperItem) => {
    startPreview({
      source: item.provider === 'bing' ? 'bing' : 'online',
      url: item.fullUrl,
      mediaKind: item.mediaKind,
      title: item.title,
      author: item.author,
      attributionUrl: item.attributionUrl,
      dominantColor: item.dominantColor,
      provider: item.provider,
      bingIndex: item.bingIndex,
      blur: wallpaper.blur,
      dim: wallpaper.dim,
      surfaceOpacity: wallpaper.surfaceOpacity ?? 1,
      onApply: (opts) => {
        void applyOnlineItem(item, opts);
      },
      onSaveLocal: () => saveOnlineItemToLocal(item),
    });
    onClose();
  };

  const applyLiveEngine = (liveId: LiveWallpaperId, opts: ApplyOpts = {}) => {
    const title = t(`studio.wallpaper.live.${liveId}`);
    commitWallpaperPatch({
      source: 'live',
      liveId,
      onlineTitle: title,
      onlineDominantColor: LIVE_WALLPAPER_SEEDS[liveId],
      ...(opts.blur !== undefined ? { blur: opts.blur } : {}),
      ...(opts.dim !== undefined ? { dim: opts.dim } : {}),
      ...(opts.surfaceOpacity !== undefined
        ? { surfaceOpacity: opts.surfaceOpacity }
        : {}),
    });
    const shouldExtract = opts.extractM3 ?? wallpaper.autoExtractM3;
    if (shouldExtract && liveId !== 'mesh-flow') {
      const hex = LIVE_WALLPAPER_SEEDS[liveId];
      setSeedColor(hex);
      if (opts.extractM3) setParadigm('material-you-m3');
      setStatusBanner(t('studio.wallpaper.extracted', { hex }));
    }
  };

  const handlePreviewLive = (liveId: LiveWallpaperId) => {
    startPreview({
      source: 'live',
      liveId,
      title: t(`studio.wallpaper.live.${liveId}`),
      author: isZh ? '内置动态壁纸引擎' : 'Built-in Live Motion',
      dominantColor: LIVE_WALLPAPER_SEEDS[liveId],
      blur: wallpaper.blur,
      dim: wallpaper.dim,
      surfaceOpacity: wallpaper.surfaceOpacity ?? 1,
      onApply: (opts) => applyLiveEngine(liveId, opts),
    });
    onClose();
  };

  const handleApplyLocal = async (meta: LocalWallpaperMeta) => {
    const isDynamicPack =
      meta.mediaKind === 'pack-web' ||
      (meta.mediaKind === 'pack-scene' && Boolean(meta.pkgOpfsId));

    if (isDynamicPack) {
      const propDefaults = Object.fromEntries(
        (meta.packProperties ?? [])
          .filter((p) => p.type !== 'section')
          .map((p) => [p.key, p.value]),
      );
      commitWallpaperPatch({
        source: 'pack',
        packId: meta.id,
        packProperties: propDefaults,
        onlineTitle: meta.title,
        ...(meta.dominantColor ? { onlineDominantColor: meta.dominantColor } : {}),
      });
      window.dispatchEvent(new Event('omt:wallpaper-updated'));

      if (wallpaper.autoExtractM3) {
        let hex = meta.dominantColor ?? null;
        if (!hex) {
          const thumb = await loadLibraryWallpaperThumb(meta.id);
          if (thumb) {
            const { extractSeedColorFromBlob } = await import(
              '@/themes/wallpaper-quantizer'
            );
            hex = await extractSeedColorFromBlob(thumb);
          }
        }
        if (hex) {
          setSeedColor(hex);
          setStatusBanner(t('studio.wallpaper.extracted', { hex }));
        }
      }
      return;
    }

    commitWallpaperPatch({
      source: 'local',
      activeLocalId: meta.id,
      onlineTitle: meta.title,
      ...(meta.dominantColor ? { onlineDominantColor: meta.dominantColor } : {}),
    });
    window.dispatchEvent(new Event('omt:wallpaper-updated'));

    if (wallpaper.autoExtractM3) {
      let hex = meta.dominantColor ?? null;
      if (!hex) {
        const blob = await loadLibraryWallpaperBlob(meta.id);
        if (blob) {
          const quant = await import('@/themes/wallpaper-quantizer');
          hex =
            meta.mediaKind === 'video'
              ? await quant.extractSeedColorFromVideoBlob(blob)
              : await quant.extractSeedColorFromBlob(blob);
        }
      }
      if (hex) {
        setSeedColor(hex);
        setStatusBanner(t('studio.wallpaper.extracted', { hex }));
      }
    }
  };

  return {
    commitWallpaperPatch,
    applyOnlineItem,
    saveOnlineItemToLocal,
    handlePreviewOnline,
    applyLiveEngine,
    handlePreviewLive,
    handleApplyLocal,
  };
}
