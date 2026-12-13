import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { isSafeHttpUrl } from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { useWallpaperPreviewStore } from '@/stores/use-wallpaper-preview-store';
import { resolveColorMode } from '@/themes/apply-theme';
import {
  getWallpaperDimColor,
  LIVE_WALLPAPER_BACKGROUNDS,
  TERMINAL_MONO_GRID_CSS,
} from '@/themes/live-wallpapers';
import { WALLPAPER_PRESETS } from '@/themes/presets';

const LazyLiveCanvasBackdrop = lazy(() => import('./LiveCanvasBackdrop'));
const LazyPackSandboxBackdrop = lazy(() => import('./wallpaper/PackSandboxBackdrop'));

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function ManagedBackdropVideo({
  src,
  className,
  style,
}: {
  src: string;
  className: string;
  style?: React.CSSProperties;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const reducedMotion = prefersReducedMotion();

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const syncPlayback = () => {
      if (prefersReducedMotion() || document.hidden) {
        video.pause();
      } else {
        void video.play().catch(() => {});
      }
    };

    syncPlayback();
    document.addEventListener('visibilitychange', syncPlayback);
    return () => {
      document.removeEventListener('visibilitychange', syncPlayback);
    };
  }, []);

  return (
    <video
      ref={videoRef}
      src={src}
      autoPlay={!reducedMotion}
      loop
      muted
      playsInline
      className={className}
      style={style}
    />
  );
}

export function WallpaperBackdrop() {
  const paradigm = useSettingsStore((s) => s.theme.paradigm);
  const persistedSource = useSettingsStore((s) => s.wallpaper.source);
  const persistedPresetId = useSettingsStore((s) => s.wallpaper.presetId);
  const persistedBingIndex = useSettingsStore((s) => s.wallpaper.bingIndex);
  const bingMarket = useSettingsStore((s) => s.wallpaper.bingMarket ?? 'zh-CN');
  const onlineCategory = useSettingsStore((s) => s.wallpaper.onlineCategory);
  const customUrl = useSettingsStore((s) => s.wallpaper.customUrl);
  const persistedLiveId = useSettingsStore((s) => s.wallpaper.liveId);
  const activeLocalId = useSettingsStore((s) => s.wallpaper.activeLocalId);
  const packId = useSettingsStore((s) => s.wallpaper.packId);
  const packProperties = useSettingsStore((s) => s.wallpaper.packProperties);
  const rotation = useSettingsStore((s) => s.wallpaper.rotation ?? 'off');
  const persistedBlur = useSettingsStore((s) => s.wallpaper.blur);
  const persistedDim = useSettingsStore((s) => s.wallpaper.dim);
  const colorMode = useSettingsStore((s) => s.theme.mode);
  const updateWallpaper = useSettingsStore((s) => s.updateWallpaper);
  const preview = useWallpaperPreviewStore((s) => s.preview);

  const source = preview ? preview.source : persistedSource;
  const presetId = preview?.presetId ?? persistedPresetId;
  const bingIndex = preview?.bingIndex ?? persistedBingIndex;
  const liveId = preview?.liveId ?? persistedLiveId;
  const effectiveLocalId = preview?.localId ?? activeLocalId;
  const blur = preview ? preview.blur : persistedBlur;
  const dim = preview ? preview.dim : persistedDim;

  // Auto-rotation check on New Tab mount
  useEffect(() => {
    if (rotation === 'off') return;
    let cancelled = false;
    void import('@/wallpapers').then((mod) => {
      if (cancelled) return;
      const wp = useSettingsStore.getState().wallpaper;
      const patch = mod.computeNextRotationPatch(wp);
      if (patch) {
        updateWallpaper(patch);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [rotation, updateWallpaper]);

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
    let createdUrl: string | null = null;

    const refresh = async () => {
      const { loadLibraryWallpaperBlob, loadLocalWallpaper } = await import(
        '@/storage/wallpaper-db'
      );
      const blob = effectiveLocalId
        ? ((await loadLibraryWallpaperBlob(effectiveLocalId)) ??
          (await loadLocalWallpaper()))
        : await loadLocalWallpaper();
      if (cancelled) return;
      if (
        blob &&
        typeof URL !== 'undefined' &&
        typeof URL.createObjectURL === 'function'
      ) {
        createdUrl = URL.createObjectURL(blob);
        setLocalMedia({
          url: createdUrl,
          isVideo: blob.type.startsWith('video/'),
        });
      } else {
        setLocalMedia(null);
      }
    };

    void refresh();

    const onWallpaperUpdated = () => {
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
        createdUrl = null;
      }
      void refresh();
    };
    window.addEventListener('omt:wallpaper-updated', onWallpaperUpdated);

    return () => {
      cancelled = true;
      window.removeEventListener('omt:wallpaper-updated', onWallpaperUpdated);
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [source, effectiveLocalId]);

  useEffect(() => {
    if (source !== 'bing' && source !== 'online') {
      setBingUrl(null);
      return;
    }
    let cancelled = false;
    void import('@/utils/wallpaper-services').then(async (mod) => {
      if (cancelled) return;
      if (source === 'bing') {
        const data = await mod.fetchBingWallpaper(bingIndex, bingMarket);
        if (cancelled) return;
        if (data?.url) {
          setBingUrl(data.url);
        } else if (isSafeHttpUrl(customUrl.trim())) {
          setBingUrl(customUrl.trim());
        } else {
          setBingUrl(mod.ONLINE_WALLPAPER_URLS.nature);
        }
      } else if (onlineCategory !== 'custom') {
        setBingUrl(mod.ONLINE_WALLPAPER_URLS[onlineCategory]);
      } else {
        setBingUrl(isSafeHttpUrl(customUrl.trim()) ? customUrl.trim() : null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [source, bingIndex, bingMarket, onlineCategory, customUrl]);

  if (source === 'none') {
    return null;
  }

  const resolvedMode = resolveColorMode(colorMode);
  const isLight = resolvedMode === 'light';

  // Paradigm Visual Cohesion (V023-P3-01):
  // - Material You M3: HCT tonal surfaces are the primary visual hero; default preset
  //   gradients yield to the pure HCT tonal canvas, while user-selected image/video/live/pack
  //   wallpapers and Live Previews render clearly behind the opaque M3 cards.
  // - Terminal Mono: suppress default preset gradient in favor of the subtle mono grid,
  //   while user-selected live/image/video/pack wallpapers render normally.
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
  const filterStyle = blur > 0 ? { filter: `blur(${blur}px)` } : undefined;
  const m3RecedeClass = '';

  const renderLayer = () => {
    if (preview?.url && preview.mediaKind === 'video') {
      return (
        <ManagedBackdropVideo
          key={preview.url}
          src={preview.url}
          className={`absolute inset-0 h-full w-full scale-105 object-cover ${m3RecedeClass}`.trim()}
          style={filterStyle}
        />
      );
    }

    if (preview?.url && preview.mediaKind !== 'pack') {
      return (
        <div
          className={`absolute inset-0 scale-105 bg-cover bg-center transition-opacity duration-300 ${m3RecedeClass}`.trim()}
          style={{
            backgroundImage: `url("${preview.url}")`,
            ...filterStyle,
          }}
        />
      );
    }

    if (source === 'pack' && packId) {
      return (
        <Suspense fallback={null}>
          <LazyPackSandboxBackdrop
            packId={packId}
            properties={packProperties ?? {}}
            className={m3RecedeClass}
            style={filterStyle}
          />
        </Suspense>
      );
    }

    if (source === 'local' && localMedia?.isVideo) {
      return (
        <ManagedBackdropVideo
          key={localMedia.url}
          src={localMedia.url}
          className={`absolute inset-0 h-full w-full scale-105 object-cover ${m3RecedeClass}`.trim()}
          style={filterStyle}
        />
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
            className={`absolute inset-0 ${m3RecedeClass}`.trim()}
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

      if (liveId === 'waves') {
        return (
          <div
            className={`omt-live-waves absolute inset-0 scale-105 ${m3RecedeClass}`.trim()}
            style={{
              backgroundImage: isLight
                ? LIVE_WALLPAPER_BACKGROUNDS.waves.light
                : LIVE_WALLPAPER_BACKGROUNDS.waves.dark,
              ...filterStyle,
            }}
          />
        );
      }

      return (
        <div
          className={`omt-live-aurora absolute -inset-12 ${m3RecedeClass}`.trim()}
          style={{
            backgroundImage: isLight
              ? LIVE_WALLPAPER_BACKGROUNDS.aurora.light
              : LIVE_WALLPAPER_BACKGROUNDS.aurora.dark,
            ...filterStyle,
          }}
        />
      );
    }

    if (source === 'online' && bingUrl && /\.(mp4|webm)(\?|$)/i.test(bingUrl)) {
      return (
        <ManagedBackdropVideo
          key={bingUrl}
          src={bingUrl}
          className={`absolute inset-0 h-full w-full scale-105 object-cover ${m3RecedeClass}`.trim()}
          style={filterStyle}
        />
      );
    }

    let backgroundImage = isLight
      ? (preset?.lightCss ?? 'none')
      : (preset?.darkCss ?? 'none');

    if (source === 'local' && localMedia) {
      backgroundImage = `url("${localMedia.url}")`;
    } else if ((source === 'bing' || source === 'online') && bingUrl) {
      backgroundImage = `url("${bingUrl}")`;
    }

    const isGridPreset = source === 'preset' && preset?.id === 'topo-grid';

    return (
      <div
        className={`absolute inset-0 scale-105 bg-cover bg-center transition-opacity duration-300 ${m3RecedeClass}`.trim()}
        style={{
          backgroundImage,
          backgroundSize: isGridPreset ? '36px 36px, 36px 36px, 100% 100%' : 'cover',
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
      {dim > 0 ? (
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            backgroundColor: getWallpaperDimColor(isLight, dim),
          }}
        />
      ) : null}
    </div>
  );
}
