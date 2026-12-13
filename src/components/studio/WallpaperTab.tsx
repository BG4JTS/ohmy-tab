import { Image as ImageIcon, Sparkle } from '@phosphor-icons/react';
import { useI18n } from '@/i18n/use-i18n';
import type {
  LiveWallpaperId,
  WallpaperRotation,
  WallpaperSource,
} from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Badge, Button, SegmentedControl, Surface } from '@/ui';

interface WallpaperTabProps {
  onOpenWallpaperCenter?: () => void;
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
  const { t, resolvedLocale } = useI18n();
  const isZh = resolvedLocale === 'zh-CN';
  const wallpaper = useSettingsStore((s) => s.wallpaper);
  const updateWallpaper = useSettingsStore((s) => s.updateWallpaper);

  const rotationOptions = ROTATION_MODES.map((mode) => ({
    value: mode,
    label: t(`studio.wallpaper.rotation.${mode}`),
  }));

  return (
    <div className="flex flex-col gap-5">
      <Surface variant="low" rounded="control" className="flex flex-col gap-3 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-xs font-semibold">
              {wallpaper.onlineTitle || t(`studio.wallpaper.${wallpaper.source}`)}
            </span>
            <span
              className="truncate text-[11px]"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {wallpaper.onlineAuthor ||
                (isZh
                  ? '全源画廊 · 实时桌面预览 · OPFS 多壁纸库与动态包'
                  : 'All-source gallery · Live preview · OPFS library & local packs')}
            </span>
          </div>
          <Badge tone="primary">{t(`studio.wallpaper.${wallpaper.source}`)}</Badge>
        </div>

        {onOpenWallpaperCenter ? (
          <Button
            variant="primary"
            size="sm"
            pill
            onClick={onOpenWallpaperCenter}
            className="w-full"
          >
            <ImageIcon size={15} weight="duotone" aria-hidden="true" />
            <span>{t('studio.wallpaper.openCenter')}</span>
          </Button>
        ) : null}
      </Surface>

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('studio.wallpaper.source')}
        </h3>
        <div className="grid grid-cols-3 gap-2">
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
        <section className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-1.5">
            {QUICK_LIVE.map((liveId) => {
              const active = wallpaper.liveId === liveId;
              return (
                <Button
                  key={liveId}
                  variant={active ? 'tonal' : 'secondary'}
                  size="sm"
                  aria-pressed={active}
                  onClick={() => updateWallpaper({ liveId })}
                >
                  {t(`studio.wallpaper.live.${liveId}`)}
                </Button>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('studio.wallpaper.rotation')}
        </h3>
        <SegmentedControl
          ariaLabel={t('studio.wallpaper.rotation')}
          options={rotationOptions}
          value={wallpaper.rotation ?? 'off'}
          onChange={(next) => updateWallpaper({ rotation: next })}
          size="sm"
          fullWidth
        />
      </section>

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
        <div className="flex flex-col gap-3">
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
        </div>
      ) : null}
    </div>
  );
}
