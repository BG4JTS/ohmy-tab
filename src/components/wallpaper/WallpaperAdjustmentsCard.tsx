import { ArrowCounterClockwise } from '@phosphor-icons/react';
import { useI18n } from '@/i18n/use-i18n';
import type {
  WallpaperDarkModeOverride,
  WallpaperFitMode,
} from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Button, SegmentedControl, Surface } from '@/ui';

const FIT_MODES: readonly WallpaperFitMode[] = ['cover', 'contain', 'fill', 'center'];
const DARK_OVERRIDES: readonly WallpaperDarkModeOverride[] = [
  'auto',
  'force-light',
  'force-dark',
];

export function WallpaperAdjustmentsCard() {
  const { t } = useI18n('wallpaper');
  const wallpaper = useSettingsStore((s) => s.wallpaper);
  const updateWallpaper = useSettingsStore((s) => s.updateWallpaper);
  const setWallpaperFocalPoint = useSettingsStore((s) => s.setWallpaperFocalPoint);
  const resetWallpaperAdjustments = useSettingsStore(
    (s) => s.resetWallpaperAdjustments,
  );

  if (wallpaper.source === 'none') return null;

  const focal = wallpaper.focalPoint ?? { x: 50, y: 50 };
  const brightness = wallpaper.brightness ?? 1;
  const contrast = wallpaper.contrast ?? 1;
  const saturate = wallpaper.saturate ?? 1;
  const vignette = wallpaper.vignette ?? 0;
  const playbackRate = wallpaper.videoPlaybackRate ?? 1;
  const fitMode = wallpaper.fitMode ?? 'cover';
  const darkOverride = wallpaper.darkModeOverride ?? 'auto';

  const fitOptions = FIT_MODES.map((mode) => ({
    value: mode,
    label: t(`studio.wallpaper.fit.${mode}`),
  }));

  const darkOptions = DARK_OVERRIDES.map((mode) => ({
    value: mode,
    label: t(`studio.wallpaper.tone.${mode}`),
  }));

  const isVideoCapable =
    wallpaper.source === 'local' ||
    (wallpaper.source === 'online' &&
      /\.(mp4|webm)(\?|$)/i.test(wallpaper.customUrl ?? ''));

  return (
    <Surface variant="low" rounded="control" className="flex flex-col gap-3 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider opacity-75">
          {t('studio.wallpaper.adjustments')}
        </span>
        <Button
          size="sm"
          pill
          variant="ghost"
          onClick={resetWallpaperAdjustments}
          className="h-6 px-2 text-[11px]"
        >
          <ArrowCounterClockwise size={12} aria-hidden="true" />
          <span>{t('studio.wallpaper.resetAdjustments')}</span>
        </Button>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] opacity-80">{t('studio.wallpaper.fitMode')}</span>
        <SegmentedControl
          ariaLabel={t('studio.wallpaper.fitMode')}
          options={fitOptions}
          value={fitMode}
          onChange={(next) => updateWallpaper({ fitMode: next })}
          size="sm"
          fullWidth
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-xs">
          <span className="flex justify-between">
            <span>{t('studio.wallpaper.focalX')}</span>
            <span className="tabular-nums">{focal.x}%</span>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={focal.x}
            onChange={(e) => setWallpaperFocalPoint(Number(e.target.value), focal.y)}
            className="accent-[var(--omt-primary)]"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs">
          <span className="flex justify-between">
            <span>{t('studio.wallpaper.focalY')}</span>
            <span className="tabular-nums">{focal.y}%</span>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={focal.y}
            onChange={(e) => setWallpaperFocalPoint(focal.x, Number(e.target.value))}
            className="accent-[var(--omt-primary)]"
          />
        </label>
      </div>

      <label className="flex flex-col gap-1 text-xs">
        <span className="flex justify-between">
          <span>{t('studio.wallpaper.brightness')}</span>
          <span className="tabular-nums">{Math.round(brightness * 100)}%</span>
        </span>
        <input
          type="range"
          min={0.4}
          max={1.6}
          step={0.05}
          value={brightness}
          onChange={(e) => updateWallpaper({ brightness: Number(e.target.value) })}
          className="accent-[var(--omt-primary)]"
        />
      </label>

      <label className="flex flex-col gap-1 text-xs">
        <span className="flex justify-between">
          <span>{t('studio.wallpaper.contrast')}</span>
          <span className="tabular-nums">{Math.round(contrast * 100)}%</span>
        </span>
        <input
          type="range"
          min={0.5}
          max={1.6}
          step={0.05}
          value={contrast}
          onChange={(e) => updateWallpaper({ contrast: Number(e.target.value) })}
          className="accent-[var(--omt-primary)]"
        />
      </label>

      <label className="flex flex-col gap-1 text-xs">
        <span className="flex justify-between">
          <span>{t('studio.wallpaper.saturate')}</span>
          <span className="tabular-nums">{Math.round(saturate * 100)}%</span>
        </span>
        <input
          type="range"
          min={0}
          max={2}
          step={0.05}
          value={saturate}
          onChange={(e) => updateWallpaper({ saturate: Number(e.target.value) })}
          className="accent-[var(--omt-primary)]"
        />
      </label>

      <label className="flex flex-col gap-1 text-xs">
        <span className="flex justify-between">
          <span>{t('studio.wallpaper.vignette')}</span>
          <span className="tabular-nums">{Math.round(vignette * 100)}%</span>
        </span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={vignette}
          onChange={(e) => updateWallpaper({ vignette: Number(e.target.value) })}
          className="accent-[var(--omt-primary)]"
        />
      </label>

      {isVideoCapable ? (
        <label className="flex flex-col gap-1 text-xs">
          <span className="flex justify-between">
            <span>{t('studio.wallpaper.videoPlaybackRate')}</span>
            <span className="tabular-nums">{playbackRate.toFixed(2)}×</span>
          </span>
          <input
            type="range"
            min={0.25}
            max={2}
            step={0.25}
            value={playbackRate}
            onChange={(e) =>
              updateWallpaper({ videoPlaybackRate: Number(e.target.value) })
            }
            className="accent-[var(--omt-primary)]"
          />
        </label>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] opacity-80">
          {t('studio.wallpaper.dayNightTone')}
        </span>
        <SegmentedControl
          ariaLabel={t('studio.wallpaper.dayNightTone')}
          options={darkOptions}
          value={darkOverride}
          onChange={(next) => updateWallpaper({ darkModeOverride: next })}
          size="sm"
          fullWidth
        />
      </div>
    </Surface>
  );
}
