import { Check, Image as ImageIcon, Sparkle } from '@phosphor-icons/react';
import { lazy, Suspense, useState } from 'react';
import { ForegroundOpacityCard } from '@/components/studio/ForegroundOpacityCard';
import { WallpaperAdjustmentsCard } from '@/components/wallpaper/WallpaperAdjustmentsCard';
import { WallpaperModeLinkCard } from '@/components/wallpaper/WallpaperModeLinkCard';
import { useI18n } from '@/i18n/use-i18n';
import type {
  LiveWallpaperId,
  WallpaperRotation,
  WallpaperSource,
} from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';
import { resolveColorMode } from '@/themes/apply-theme';
import {
  getLiveWallpaperPreviewCss,
  LIVE_WALLPAPER_SEEDS,
} from '@/themes/live-wallpapers';
import { WALLPAPER_PRESETS } from '@/themes/presets';
import type { ResolvedColorMode } from '@/themes/types';
import { Badge, Button, SegmentedControl, Surface } from '@/ui';

const LazyPackPropertiesEditor = lazy(
  () => import('@/components/wallpaper/PackPropertiesEditor'),
);

interface WallpaperTabProps {
  onOpenWallpaperCenter?: (targetMode?: ResolvedColorMode) => void;
}

const QUICK_SOURCES: readonly WallpaperSource[] = [
  'none',
  'preset',
  'bing',
  'online',
  'live',
  'local',
];

const QUICK_LIVE: readonly LiveWallpaperId[] = [
  'aurora',
  'starfield',
  'constellation',
  'mesh-flow',
  'matrix',
  'rain',
  'waves',
];

const ROTATION_MODES: readonly WallpaperRotation[] = ['off', 'tab', 'hourly', 'daily'];

export function WallpaperTab({ onOpenWallpaperCenter }: WallpaperTabProps) {
  const { t, resolvedLocale } = useI18n('wallpaper');
  const isZh = resolvedLocale === 'zh-CN';
  const wallpaper = useSettingsStore((s) => s.wallpaper);
  const colorMode = useSettingsStore((s) => s.theme.mode);
  const seedColor = useSettingsStore((s) => s.theme.seedColor);
  const updateWallpaper = useSettingsStore((s) => s.updateWallpaper);
  const setSeedColor = useSettingsStore((s) => s.setSeedColor);
  const setParadigm = useSettingsStore((s) => s.setParadigm);

  const [extracting, setExtracting] = useState(false);
  const [extractFeedback, setExtractFeedback] = useState<string | null>(null);

  const isLight = resolveColorMode(colorMode) === 'light';

  const rotationOptions = ROTATION_MODES.map((mode) => ({
    value: mode,
    label: t(`studio.wallpaper.rotation.${mode}`),
  }));

  const activePreset =
    WALLPAPER_PRESETS.find((p) => p.id === wallpaper.presetId) ?? WALLPAPER_PRESETS[0];

  const previewBackground =
    wallpaper.source === 'live'
      ? getLiveWallpaperPreviewCss(wallpaper.liveId, isLight)
      : wallpaper.source === 'preset'
        ? isLight
          ? activePreset?.lightCss
          : activePreset?.darkCss
        : wallpaper.customUrl &&
            (wallpaper.source === 'online' || wallpaper.source === 'bing')
          ? `url("${wallpaper.customUrl}")`
          : undefined;

  const handleSelectLive = (liveId: LiveWallpaperId) => {
    updateWallpaper({
      source: 'live',
      liveId,
      onlineTitle: t(`studio.wallpaper.live.${liveId}`),
    });
    if (wallpaper.autoExtractM3 && liveId !== 'mesh-flow') {
      const hex = LIVE_WALLPAPER_SEEDS[liveId];
      setSeedColor(hex);
      setExtractFeedback(t('studio.wallpaper.extracted', { hex }));
    }
  };

  const handleExtractM3Now = async () => {
    if (extracting) return;
    setExtracting(true);
    setExtractFeedback(t('studio.wallpaper.extracting'));
    try {
      const { extractSeedColorForWallpaper } = await import(
        '@/themes/wallpaper-quantizer'
      );
      const hex = await extractSeedColorForWallpaper(wallpaper, seedColor);
      if (hex) {
        setSeedColor(hex);
        setParadigm('material-you-m3');
        setExtractFeedback(t('studio.wallpaper.extracted', { hex }));
      } else {
        setExtractFeedback(
          isZh ? '当前壁纸暂无可提取色值' : 'No extractable color for current source',
        );
      }
    } finally {
      setExtracting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Surface variant="low" rounded="control" className="overflow-hidden">
        <div
          className="relative flex h-24 w-full items-end justify-between bg-cover bg-center p-3"
          style={{
            backgroundImage: previewBackground,
            backgroundColor: 'var(--omt-surface-high)',
          }}
        >
          <div className="flex min-w-0 flex-col">
            <Badge tone="primary" className="mb-1 w-fit">
              {t(`studio.wallpaper.${wallpaper.source}`)}
            </Badge>
            <span
              className="truncate text-xs font-semibold"
              style={{ color: 'var(--omt-on-surface)' }}
            >
              {wallpaper.onlineTitle || t(`studio.wallpaper.${wallpaper.source}`)}
            </span>
          </div>
          <span
            aria-hidden="true"
            className="h-5 w-5 shrink-0 rounded-full"
            style={{
              backgroundColor: 'var(--omt-primary)',
              border: '2px solid var(--omt-surface)',
            }}
          />
        </div>

        <div className="flex flex-col gap-2 p-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {onOpenWallpaperCenter ? (
              <Button
                variant="primary"
                size="sm"
                pill
                onClick={() => onOpenWallpaperCenter()}
                className="w-full"
              >
                <ImageIcon size={14} weight="duotone" aria-hidden="true" />
                <span>{t('studio.wallpaper.openCenter')}</span>
              </Button>
            ) : null}

            <Button
              variant="tonal"
              size="sm"
              pill
              disabled={extracting || wallpaper.source === 'none'}
              onClick={() => void handleExtractM3Now()}
              className="w-full"
            >
              <Sparkle size={14} weight="fill" aria-hidden="true" />
              <span>{t('studio.wallpaper.extractM3Now')}</span>
            </Button>
          </div>

          {extractFeedback ? (
            <p
              className="text-[11px] font-medium"
              style={{ color: 'var(--omt-primary)' }}
            >
              {extractFeedback}
            </p>
          ) : null}
        </div>
      </Surface>

      <ForegroundOpacityCard />

      {wallpaper.source === 'pack' && wallpaper.packId ? (
        <Suspense fallback={null}>
          <LazyPackPropertiesEditor isZh={isZh} compact />
        </Suspense>
      ) : null}

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('studio.wallpaper.source')}
        </h3>
        <div className="grid grid-cols-3 gap-1.5">
          {QUICK_SOURCES.map((src) => {
            const active = wallpaper.source === src;
            return (
              <Button
                key={src}
                variant={active ? 'primary' : 'secondary'}
                size="sm"
                pill
                aria-pressed={active}
                onClick={() => updateWallpaper({ source: src })}
                className="px-1.5 text-[11px]"
              >
                {t(`studio.wallpaper.${src}`)}
              </Button>
            );
          })}
        </div>
      </section>

      {wallpaper.source === 'live' ? (
        <section className="grid grid-cols-2 gap-2">
          {QUICK_LIVE.map((liveId) => {
            const active = wallpaper.liveId === liveId;
            return (
              <button
                key={liveId}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectLive(liveId)}
                className="omt-focus-ring flex h-14 cursor-pointer items-end justify-between p-2 text-left text-[11px] font-semibold transition-transform hover:scale-[1.01]"
                style={{
                  backgroundImage: getLiveWallpaperPreviewCss(liveId, isLight),
                  color: 'var(--omt-on-bg)',
                  borderRadius: 'var(--omt-radius-control)',
                  outline: active
                    ? '2px solid var(--omt-primary)'
                    : '1px solid var(--omt-outline-variant)',
                }}
              >
                <span className="truncate">{t(`studio.wallpaper.live.${liveId}`)}</span>
                {active ? <Check size={12} weight="bold" aria-hidden="true" /> : null}
              </button>
            );
          })}
        </section>
      ) : null}

      <Surface variant="low" rounded="control" className="flex flex-col gap-3 p-3.5">
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={wallpaper.autoExtractM3}
            onChange={(e) => updateWallpaper({ autoExtractM3: e.target.checked })}
            className="accent-[var(--omt-primary)]"
          />
          <Sparkle
            size={13}
            weight="fill"
            aria-hidden="true"
            style={{ color: 'var(--omt-primary)' }}
          />
          <span>{t('studio.wallpaper.autoExtract')}</span>
        </label>

        {wallpaper.source !== 'none' ? (
          <>
            <label className="flex flex-col gap-1 text-xs">
              <span className="flex justify-between">
                <span>{t('studio.wallpaper.blur')}</span>
                <span className="tabular-nums">{wallpaper.blur}px</span>
              </span>
              <input
                type="range"
                min={0}
                max={24}
                step={1}
                value={wallpaper.blur}
                onChange={(e) => updateWallpaper({ blur: Number(e.target.value) })}
                className="accent-[var(--omt-primary)]"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs">
              <span className="flex justify-between">
                <span>{t('studio.wallpaper.dim')}</span>
                <span className="tabular-nums">{Math.round(wallpaper.dim * 100)}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={0.8}
                step={0.05}
                value={wallpaper.dim}
                onChange={(e) => updateWallpaper({ dim: Number(e.target.value) })}
                className="accent-[var(--omt-primary)]"
              />
            </label>
          </>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider opacity-75">
            {t('studio.wallpaper.rotation')}
          </span>
          <SegmentedControl
            ariaLabel={t('studio.wallpaper.rotation')}
            options={rotationOptions}
            value={wallpaper.rotation ?? 'off'}
            onChange={(next) => updateWallpaper({ rotation: next })}
            size="sm"
            fullWidth
          />
        </div>
      </Surface>

      <WallpaperModeLinkCard onPickForMode={onOpenWallpaperCenter} />

      <WallpaperAdjustmentsCard />
    </div>
  );
}
