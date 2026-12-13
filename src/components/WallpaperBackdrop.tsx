import { lazy, Suspense, useEffect, useState } from 'react';
import { isSafeHttpUrl } from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { resolveColorMode } from '@/themes/apply-theme';
import { WALLPAPER_PRESETS } from '@/themes/presets';

const LazyLiveCanvasBackdrop = lazy(() => import('./LiveCanvasBackdrop'));

export function WallpaperBackdrop() {
  const source = useSettingsStore((s) => s.wallpaper.source);
  const presetId = useSettingsStore((s) => s.wallpaper.presetId);
  const bingIndex = useSettingsStore((s) => s.wallpaper.bingIndex);
  const onlineCategory = useSettingsStore((s) => s.wallpaper.onlineCategory);
  const customUrl = useSettingsStore((s) => s.wallpaper.customUrl);
  const liveId = useSettingsStore((s) => s.wallpaper.liveId);
  const blur = useSettingsStore((s) => s.wallpaper.blur);
  const dim = useSettingsStore((s) => s.wallpaper.dim);
  const colorMode = useSettingsStore((s) => s.theme.mode);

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
      const { loadLocalWallpaper } = await import('@/storage/wallpaper-db');
      const blob = await loadLocalWallpaper();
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
  }, [source]);

  useEffect(() => {
    if (source !== 'bing' && source !== 'online') {
      setBingUrl(null);
      return;
    }
    let cancelled = false;
    void import('@/utils/wallpaper-services').then(async (mod) => {
      if (cancelled) return;
      if (source === 'bing') {
        const data = await mod.fetchBingWallpaper(bingIndex);
        if (!cancelled) setBingUrl(data?.url ?? null);
      } else if (onlineCategory !== 'custom') {
        setBingUrl(mod.ONLINE_WALLPAPER_URLS[onlineCategory]);
      } else {
        setBingUrl(isSafeHttpUrl(customUrl.trim()) ? customUrl.trim() : null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [source, bingIndex, onlineCategory, customUrl]);

  if (source === 'none') {
    return null;
  }

  const resolvedMode = resolveColorMode(colorMode);
  const isLight = resolvedMode === 'light';
  const preset =
    WALLPAPER_PRESETS.find((item) => item.id === presetId) ?? WALLPAPER_PRESETS[0];

  const filterStyle = blur > 0 ? { filter: `blur(${blur}px)` } : undefined;

  const renderLayer = () => {
    if (source === 'local' && localMedia?.isVideo) {
      return (
        <video
          src={localMedia.url}
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 h-full w-full scale-105 object-cover"
          style={filterStyle}
        />
      );
    }

    if (source === 'live') {
      if (liveId === 'starfield' || liveId === 'rain') {
        return (
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: isLight
                ? 'linear-gradient(160deg, #e2e8f0 0%, #f1f5f9 100%)'
                : 'radial-gradient(circle at 30% 20%, #1e293b 0%, #090d16 70%)',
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
            className="omt-live-waves absolute inset-0 scale-105"
            style={{
              backgroundImage: isLight
                ? 'linear-gradient(120deg, #dbeafe, #ccfbf1, #fef3c7, #e0e7ff)'
                : 'linear-gradient(120deg, #0f172a, #134e4a, #1e1b4b, #0c4a6e)',
              ...filterStyle,
            }}
          />
        );
      }

      // Default live: aurora
      return (
        <div
          className="omt-live-aurora absolute -inset-12"
          style={{
            backgroundImage: isLight
              ? 'radial-gradient(circle at 20% 25%, rgba(45, 212, 191, 0.34), transparent 50%), radial-gradient(circle at 80% 30%, rgba(56, 189, 248, 0.32), transparent 52%), radial-gradient(circle at 50% 80%, rgba(167, 139, 250, 0.25), transparent 52%)'
              : 'radial-gradient(circle at 20% 25%, rgba(45, 212, 191, 0.28), transparent 48%), radial-gradient(circle at 80% 30%, rgba(56, 189, 248, 0.25), transparent 50%), radial-gradient(circle at 50% 80%, rgba(52, 211, 153, 0.22), transparent 50%)',
            ...filterStyle,
          }}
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
        className="absolute inset-0 scale-105 bg-cover bg-center transition-all duration-300"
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
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {renderLayer()}
      {dim > 0 ? (
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            backgroundColor: isLight
              ? `rgba(255, 255, 255, ${dim * 0.55})`
              : `rgba(0, 0, 0, ${dim})`,
          }}
        />
      ) : null}
    </div>
  );
}
