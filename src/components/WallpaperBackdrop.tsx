import { lazy, Suspense, useEffect, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  buildBackdropFilterStyle,
  getBackdropFitStyles,
} from '@/components/wallpaper/backdrop-utils';
import {
  useBackdropMediaLoaders,
  useResolvedSystemMode,
} from '@/components/wallpaper/use-backdrop-media';
import { useSettingsStore } from '@/stores/use-settings-store';
import { useWallpaperPreviewStore } from '@/stores/use-wallpaper-preview-store';
import {
  getWallpaperDimColor,
  LIVE_WALLPAPER_BACKGROUNDS,
  TERMINAL_MONO_GRID_CSS,
} from '@/themes/live-wallpapers';
import { WALLPAPER_PRESETS } from '@/themes/presets';
import { resolveEffectiveWallpaper } from '@/wallpapers/mode-link';

const LazyLiveCanvasBackdrop = lazy(() => import('./LiveCanvasBackdrop'));
const LazyPackBackdropRouter = lazy(() => import('./wallpaper/PackBackdropRouter'));
const LazyManagedBackdropVideo = lazy(() =>
  import('./wallpaper/ManagedBackdropVideo').then((m) => ({
    default: m.ManagedBackdropVideo,
  })),
);

export function WallpaperBackdrop() {
  const paradigm = useSettingsStore((s) => s.theme.paradigm);
  const rawWallpaper = useSettingsStore(
    useShallow((s) => ({
      source: s.wallpaper.source,
      presetId: s.wallpaper.presetId,
      bingIndex: s.wallpaper.bingIndex,
      bingMarket: s.wallpaper.bingMarket,
      onlineCategory: s.wallpaper.onlineCategory,
      customUrl: s.wallpaper.customUrl,
      liveId: s.wallpaper.liveId,
      activeLocalId: s.wallpaper.activeLocalId,
      packId: s.wallpaper.packId,
      packProperties: s.wallpaper.packProperties,
      rotation: s.wallpaper.rotation,
      onlineTitle: s.wallpaper.onlineTitle,
      onlineAuthor: s.wallpaper.onlineAuthor,
      onlineDominantColor: s.wallpaper.onlineDominantColor,
      fitMode: s.wallpaper.fitMode,
      focalPoint: s.wallpaper.focalPoint,
      blur: s.wallpaper.blur,
      dim: s.wallpaper.dim,
      brightness: s.wallpaper.brightness,
      contrast: s.wallpaper.contrast,
      saturate: s.wallpaper.saturate,
      vignette: s.wallpaper.vignette,
      videoPlaybackRate: s.wallpaper.videoPlaybackRate,
      darkModeOverride: s.wallpaper.darkModeOverride,
      imageProxyBaseUrl: s.wallpaper.imageProxyBaseUrl,
      surfaceOpacity: s.wallpaper.surfaceOpacity,
      modeLink: s.wallpaper.modeLink,
    })),
  );
  const colorMode = useSettingsStore((s) => s.theme.mode);
  const updateWallpaper = useSettingsStore((s) => s.updateWallpaper);
  const setSeedColor = useSettingsStore((s) => s.setSeedColor);
  const preview = useWallpaperPreviewStore((s) => s.preview);

  const themeResolvedMode = useResolvedSystemMode(colorMode);
  const wallpaper = resolveEffectiveWallpaper(rawWallpaper, themeResolvedMode);

  const lastModeRef = useRef(themeResolvedMode);
  useEffect(() => {
    if (lastModeRef.current === themeResolvedMode) return;
    lastModeRef.current = themeResolvedMode;
    if (
      rawWallpaper.modeLink?.enabled &&
      rawWallpaper.modeLink.autoExtractM3OnSwitch &&
      wallpaper.onlineDominantColor
    ) {
      setSeedColor(wallpaper.onlineDominantColor);
    }
  }, [
    themeResolvedMode,
    rawWallpaper.modeLink?.enabled,
    rawWallpaper.modeLink?.autoExtractM3OnSwitch,
    wallpaper.onlineDominantColor,
    setSeedColor,
  ]);

  const source = preview ? preview.source : wallpaper.source;
  const presetId = preview?.presetId ?? wallpaper.presetId;
  const bingIndex = preview?.bingIndex ?? wallpaper.bingIndex;
  const bingMarket = wallpaper.bingMarket ?? 'zh-CN';
  const liveId = preview?.liveId ?? wallpaper.liveId;
  const effectiveLocalId = preview?.localId ?? wallpaper.activeLocalId;
  const blur = preview ? preview.blur : wallpaper.blur;
  const dim = preview ? preview.dim : wallpaper.dim;
  const surfaceOpacity =
    preview?.surfaceOpacity !== undefined
      ? preview.surfaceOpacity
      : (wallpaper.surfaceOpacity ?? 1);
  const brightness = wallpaper.brightness ?? 1;
  const contrast = wallpaper.contrast ?? 1;
  const saturate = wallpaper.saturate ?? 1;
  const vignette = wallpaper.vignette ?? 0;
  const fitMode = wallpaper.fitMode ?? 'cover';
  const focalPoint = wallpaper.focalPoint ?? { x: 50, y: 50 };
  const videoPlaybackRate = wallpaper.videoPlaybackRate ?? 1;
  const darkModeOverride = wallpaper.darkModeOverride ?? 'auto';
  const imageProxyBaseUrl = wallpaper.imageProxyBaseUrl ?? '';
  const rotation = wallpaper.rotation ?? 'off';

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const clamped = Math.max(0, Math.min(1, surfaceOpacity));
    const root = document.documentElement;
    root.style.setProperty('--omt-surface-alpha', `${Math.round(clamped * 100)}%`);
    if (clamped < 0.99) {
      root.dataset.translucentUi = 'true';
    } else {
      delete root.dataset.translucentUi;
    }
  }, [surfaceOpacity]);

  useEffect(() => {
    if (rotation === 'off') return;
    let cancelled = false;
    void import('@/wallpapers').then((mod) => {
      if (cancelled) return;
      const wp = useSettingsStore.getState().wallpaper;
      const patch = mod.computeNextRotationPatch(wp);
      if (patch) updateWallpaper(patch);
    });
    return () => {
      cancelled = true;
    };
  }, [rotation, updateWallpaper]);

  const { localMedia, bingUrl } = useBackdropMediaLoaders({
    source,
    effectiveLocalId,
    bingIndex,
    bingMarket,
    onlineCategory: wallpaper.onlineCategory,
    customUrl: wallpaper.customUrl,
    imageProxyBaseUrl,
  });

  if (source === 'none') return null;

  const resolvedMode = rawWallpaper.modeLink?.enabled
    ? themeResolvedMode
    : darkModeOverride === 'force-dark'
      ? 'dark'
      : darkModeOverride === 'force-light'
        ? 'light'
        : themeResolvedMode;
  const isLight = resolvedMode === 'light';

  if (!preview && paradigm === 'material-you-m3' && source === 'preset') {
    return null;
  }

  if (!preview && paradigm === 'terminal-mono' && source === 'preset') {
    return (
      <div
        aria-hidden="true"
        data-wallpaper-backdrop="true"
        data-wallpaper-source="terminal-grid"
        className="omt-z-backdrop pointer-events-none fixed inset-0 overflow-hidden"
        style={{
          backgroundImage: isLight
            ? TERMINAL_MONO_GRID_CSS.light
            : TERMINAL_MONO_GRID_CSS.dark,
          backgroundSize: '32px 32px',
        }}
      />
    );
  }

  const preset =
    WALLPAPER_PRESETS.find((item) => item.id === presetId) ?? WALLPAPER_PRESETS[0];
  const filterStyle = buildBackdropFilterStyle({
    blur,
    brightness,
    contrast,
    saturate,
  });
  const { bgStyle, videoObjectFit } = getBackdropFitStyles(fitMode, focalPoint);
  const objectPosition = `${focalPoint.x}% ${focalPoint.y}%`;
  const scaleClass = fitMode === 'cover' && blur > 0 ? 'scale-105' : '';

  const renderLayer = () => {
    if (preview?.url && preview.mediaKind === 'video') {
      return (
        <Suspense fallback={null}>
          <LazyManagedBackdropVideo
            key={preview.url}
            src={preview.url}
            playbackRate={videoPlaybackRate}
            className={`omt-backdrop-media absolute inset-0 h-full w-full ${scaleClass}`.trim()}
            style={{ objectFit: videoObjectFit, objectPosition, ...filterStyle }}
          />
        </Suspense>
      );
    }

    if (preview?.url && preview.mediaKind !== 'pack') {
      return (
        <div
          className={`omt-backdrop-media absolute inset-0 transition-opacity duration-300 ${scaleClass}`.trim()}
          style={{
            backgroundImage: `url("${preview.url}")`,
            ...bgStyle,
            ...filterStyle,
          }}
        />
      );
    }

    if (source === 'pack' && wallpaper.packId) {
      return (
        <Suspense fallback={null}>
          <LazyPackBackdropRouter
            key={wallpaper.packId}
            packId={wallpaper.packId}
            properties={wallpaper.packProperties ?? {}}
            style={filterStyle}
          />
        </Suspense>
      );
    }

    if (source === 'local' && localMedia?.isVideo) {
      return (
        <Suspense fallback={null}>
          <LazyManagedBackdropVideo
            key={localMedia.url}
            src={localMedia.url}
            playbackRate={videoPlaybackRate}
            className={`omt-backdrop-media absolute inset-0 h-full w-full ${scaleClass}`.trim()}
            style={{ objectFit: videoObjectFit, objectPosition, ...filterStyle }}
          />
        </Suspense>
      );
    }

    if (source === 'live') {
      if (
        liveId === 'starfield' ||
        liveId === 'rain' ||
        liveId === 'constellation' ||
        liveId === 'mesh-flow' ||
        liveId === 'matrix'
      ) {
        const bgKey = liveId === 'rain' ? 'starfield' : liveId;
        return (
          <div
            className="omt-backdrop-media absolute inset-0"
            style={{
              backgroundImage: isLight
                ? LIVE_WALLPAPER_BACKGROUNDS[bgKey].light
                : LIVE_WALLPAPER_BACKGROUNDS[bgKey].dark,
              ...filterStyle,
            }}
          >
            <Suspense fallback={null}>
              <LazyLiveCanvasBackdrop mode={liveId} isLight={isLight} />
            </Suspense>
          </div>
        );
      }
      const isWaves = liveId === 'waves';
      return (
        <div
          className={`${isWaves ? 'omt-live-waves inset-0 scale-105' : 'omt-live-aurora -inset-12'} omt-backdrop-media absolute`}
          style={{
            backgroundImage: isLight
              ? LIVE_WALLPAPER_BACKGROUNDS[isWaves ? 'waves' : 'aurora'].light
              : LIVE_WALLPAPER_BACKGROUNDS[isWaves ? 'waves' : 'aurora'].dark,
            ...filterStyle,
          }}
        />
      );
    }

    if (source === 'online' && bingUrl && /\.(mp4|webm)(\?|$)/i.test(bingUrl)) {
      return (
        <Suspense fallback={null}>
          <LazyManagedBackdropVideo
            key={bingUrl}
            src={bingUrl}
            playbackRate={videoPlaybackRate}
            className={`omt-backdrop-media absolute inset-0 h-full w-full ${scaleClass}`.trim()}
            style={{ objectFit: videoObjectFit, objectPosition, ...filterStyle }}
          />
        </Suspense>
      );
    }

    let backgroundImage = isLight
      ? (preset?.lightCss ?? 'none')
      : (preset?.darkCss ?? 'none');
    if (source === 'local' && localMedia) backgroundImage = `url("${localMedia.url}")`;
    else if ((source === 'bing' || source === 'online') && bingUrl) {
      backgroundImage = `url("${bingUrl}")`;
    }
    const isGridPreset = source === 'preset' && preset?.id === 'topo-grid';

    return (
      <div
        className={`omt-backdrop-media absolute inset-0 transition-opacity duration-300 ${scaleClass}`.trim()}
        style={{
          backgroundImage,
          ...bgStyle,
          ...(isGridPreset
            ? { backgroundSize: '36px 36px, 36px 36px, 100% 100%' }
            : {}),
          ...filterStyle,
        }}
      />
    );
  };

  return (
    <div
      aria-hidden="true"
      data-wallpaper-backdrop="true"
      data-wallpaper-source={source}
      className="omt-z-backdrop pointer-events-none fixed inset-0 overflow-hidden"
    >
      {renderLayer()}
      {vignette > 0 ? (
        <div
          data-wallpaper-vignette="true"
          className="omt-backdrop-vignette absolute inset-0 transition-opacity duration-300"
          style={{
            background: `radial-gradient(ellipse at center, transparent 42%, color-mix(in srgb, var(--omt-scrim) ${Math.round(vignette * 78)}%, transparent) 100%)`,
          }}
        />
      ) : null}
      {dim > 0 ? (
        <div
          data-wallpaper-dim="true"
          className="omt-backdrop-dim absolute inset-0 transition-opacity duration-300"
          style={{ backgroundColor: getWallpaperDimColor(isLight, dim) }}
        />
      ) : null}
    </div>
  );
}
