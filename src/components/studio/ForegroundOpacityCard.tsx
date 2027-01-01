import { Clock, SlidersHorizontal, WarningCircle } from '@phosphor-icons/react';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Button, Surface } from '@/ui';

const OPACITY_PRESETS = [
  { value: 0.35, en: 'Glass 35%', zh: '通透 35%' },
  { value: 0.7, en: 'Soft 70%', zh: '柔和 70%' },
  { value: 1, en: 'Solid 100%', zh: '实体 100%' },
] as const;

export function ForegroundOpacityCard() {
  const { t, resolvedLocale } = useI18n(['wallpaper', 'studio']);
  const isZh = resolvedLocale === 'zh-CN';
  const surfaceOpacity = useSettingsStore((s) => s.wallpaper.surfaceOpacity ?? 1);
  const showHeroClock = useSettingsStore((s) => s.clock.showHeroClock ?? true);
  const updateWallpaper = useSettingsStore((s) => s.updateWallpaper);
  const updateClock = useSettingsStore((s) => s.updateClock);

  return (
    <Surface variant="low" rounded="control" className="flex flex-col gap-3 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold">
          <SlidersHorizontal
            size={14}
            aria-hidden="true"
            style={{ color: 'var(--omt-primary)' }}
          />
          {t('studio.wallpaper.surfaceOpacity')}
        </span>
        <span className="tabular-nums text-xs font-semibold">
          {Math.round(surfaceOpacity * 100)}%
        </span>
      </div>

      <input
        type="range"
        min={0.15}
        max={1}
        step={0.05}
        value={Math.max(surfaceOpacity, 0.15)}
        aria-label={t('studio.wallpaper.surfaceOpacity')}
        onChange={(e) => updateWallpaper({ surfaceOpacity: Number(e.target.value) })}
        className="accent-[var(--omt-primary)]"
      />

      {surfaceOpacity < 0.35 ? (
        <p
          role="status"
          className="flex items-start gap-1.5 text-[11px] leading-snug"
          style={{ color: 'var(--omt-danger)' }}
        >
          <WarningCircle
            size={13}
            weight="fill"
            aria-hidden="true"
            className="mt-0.5 shrink-0"
          />
          <span>
            {isZh
              ? '当前表面不透明度偏低，在明亮壁纸下文字可读性可能下降。'
              : 'Low surface opacity may reduce text legibility on bright wallpapers.'}
          </span>
        </p>
      ) : null}

      <div className="grid grid-cols-3 gap-1.5">
        {OPACITY_PRESETS.map((preset) => {
          const active = Math.abs(surfaceOpacity - preset.value) < 0.03;
          return (
            <Button
              key={preset.value}
              size="sm"
              pill
              variant={active ? 'tonal' : 'secondary'}
              onClick={() => updateWallpaper({ surfaceOpacity: preset.value })}
              className="px-1 text-[11px]"
            >
              {isZh ? preset.zh : preset.en}
            </Button>
          );
        })}
      </div>

      <div
        className="flex items-center justify-between gap-2 pt-2.5 text-xs"
        style={{ borderTop: '1px solid var(--omt-outline-variant)' }}
      >
        <span className="flex items-center gap-1.5">
          <Clock size={14} aria-hidden="true" style={{ color: 'var(--omt-primary)' }} />
          <span>{t('studio.clock.showHero')}</span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={showHeroClock}
          aria-label={t('studio.clock.showHero')}
          onClick={() => updateClock({ showHeroClock: !showHeroClock })}
          className="omt-focus-ring relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors"
          style={{
            backgroundColor: showHeroClock
              ? 'var(--omt-primary)'
              : 'var(--omt-outline-variant)',
          }}
        >
          <span
            aria-hidden="true"
            className="block h-3.5 w-3.5 rounded-full transition-transform"
            style={{
              backgroundColor: showHeroClock
                ? 'var(--omt-on-primary)'
                : 'var(--omt-on-surface)',
              transform: showHeroClock ? 'translateX(19px)' : 'translateX(3px)',
            }}
          />
        </button>
      </div>
    </Surface>
  );
}
