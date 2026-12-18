import { Clock, EyeSlash, LockSimple, Sparkle, X } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ShowcaseVisualMode } from '@/hooks/use-showcase-mode';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Button } from '@/ui';

interface ShowcaseOverlayProps {
  active: boolean;
  locked: boolean;
  visualMode: ShowcaseVisualMode;
  showWallpaperCaption?: boolean;
  onChangeVisualMode: (mode: ShowcaseVisualMode) => void;
  onExit: () => void;
}

function formatMinimalTime(date: Date, use24Hour: boolean): string {
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: !use24Hour,
  });
}

const VISUAL_MODES: ReadonlyArray<{
  id: ShowcaseVisualMode;
  icon: typeof Clock;
}> = [
  { id: 'minimal-clock', icon: Clock },
  { id: 'pure-canvas', icon: EyeSlash },
  { id: 'mist-fade', icon: Sparkle },
];

export function ShowcaseOverlay({
  active,
  locked,
  visualMode,
  showWallpaperCaption = true,
  onChangeVisualMode,
  onExit,
}: ShowcaseOverlayProps) {
  const { t } = useI18n('wallpaper');
  const use24Hour = useSettingsStore((s) => s.clock.use24Hour);
  const title = useSettingsStore((s) => s.wallpaper.onlineTitle);
  const author = useSettingsStore((s) => s.wallpaper.onlineAuthor);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!active || visualMode !== 'minimal-clock') return;
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [active, visualMode]);

  if (!active || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      data-omt-showcase-overlay="true"
      data-omt-showcase-visual={visualMode}
      className="omt-showcase-overlay omt-z-toast pointer-events-none fixed inset-0 flex flex-col justify-between p-6"
    >
      <div className="flex items-start justify-end">
        <div
          className="omt-showcase-controls pointer-events-auto flex items-center gap-1.5 px-2 py-1.5"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--omt-surface) 76%, transparent)',
            border: '1px solid var(--omt-outline-variant)',
            borderRadius: 'var(--omt-radius-pill)',
            backdropFilter: 'blur(12px)',
          }}
        >
          {VISUAL_MODES.map(({ id, icon: Icon }) => {
            const isCurrent = visualMode === id;
            return (
              <Button
                key={id}
                size="sm"
                pill
                variant={isCurrent ? 'tonal' : 'ghost'}
                aria-pressed={isCurrent}
                onClick={() => onChangeVisualMode(id)}
                className="h-7 px-2.5 text-[11px]"
              >
                <Icon size={12} aria-hidden="true" />
                <span>{t(`wallpaper.showcase.mode.${id}`)}</span>
              </Button>
            );
          })}

          {locked ? (
            <span
              className="flex items-center gap-1 px-2 text-[11px] font-medium"
              style={{ color: 'var(--omt-primary)' }}
            >
              <LockSimple size={12} weight="fill" aria-hidden="true" />
              <span>{t('wallpaper.showcase.locked')}</span>
            </span>
          ) : null}

          <Button
            size="sm"
            pill
            variant="secondary"
            onClick={onExit}
            className="h-7 px-2.5 text-[11px]"
          >
            <X size={12} weight="bold" aria-hidden="true" />
            <span>{t('wallpaper.showcase.exit')}</span>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        {visualMode === 'minimal-clock' ? (
          <div
            className="omt-showcase-clock flex flex-col gap-0.5 tabular-nums"
            style={{ color: 'var(--omt-on-surface)' }}
          >
            <span className="text-5xl font-light tracking-tight">
              {formatMinimalTime(now, use24Hour)}
            </span>
          </div>
        ) : (
          <span />
        )}

        {showWallpaperCaption && (title || author) ? (
          <div
            className="omt-showcase-caption flex max-w-md flex-col gap-0.5 px-3.5 py-2"
            style={{
              backgroundColor:
                'color-mix(in srgb, var(--omt-surface) 70%, transparent)',
              color: 'var(--omt-on-surface)',
              border: '1px solid var(--omt-outline-variant)',
              borderRadius: 'var(--omt-radius-control)',
              backdropFilter: 'blur(10px)',
            }}
          >
            {title ? (
              <span className="truncate text-xs font-semibold">{title}</span>
            ) : null}
            {author ? (
              <span
                className="truncate text-[11px]"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                {author}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
