import { Clock } from '@phosphor-icons/react';
import { useEffect, useId, useState } from 'react';
import { WidgetShell } from '@/components/WidgetShell';
import type { NoParamMessageKey } from '@/i18n/types';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Button } from '@/ui';
import type { WidgetRuntimeProps } from '@/widgets/registry';

function getGreetingKey(hour: number): NoParamMessageKey<'core'> {
  if (hour >= 5 && hour < 12) return 'clock.greeting.morning';
  if (hour >= 12 && hour < 18) return 'clock.greeting.afternoon';
  if (hour >= 18 && hour < 23) return 'clock.greeting.evening';
  return 'clock.greeting.night';
}

function formatClockParts(
  now: Date,
  use24Hour: boolean,
  showSeconds: boolean,
  locale: string,
) {
  const timeFormatter = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    ...(showSeconds ? { second: '2-digit' } : {}),
    hour12: !use24Hour,
  });

  const dateFormatter = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return {
    timeText: timeFormatter.format(now),
    dateText: dateFormatter.format(now),
  };
}

/**
 * Draggable, resizable Desktop Bento Clock widget (2x1 / 2x2 / 4x2 / 4x3).
 * Uses an isolated leaf timer so sibling widgets incur zero re-renders.
 */
export default function ClockDesktopWidget({
  itemId,
  instanceConfig,
}: WidgetRuntimeProps = {}) {
  const { t, resolvedLocale } = useI18n('widgets');
  const uid = useId();
  const headingId = `${uid}-heading`;

  const globalUse24Hour = useSettingsStore((s) => s.clock.use24Hour);
  const globalShowSeconds = useSettingsStore((s) => s.clock.showSeconds);
  const updateClock = useSettingsStore((s) => s.updateClock);
  const updateDesktopWidgetConfig = useSettingsStore(
    (s) => s.updateDesktopWidgetConfig,
  );

  const use24Hour =
    typeof instanceConfig?.use24Hour === 'boolean'
      ? instanceConfig.use24Hour
      : globalUse24Hour;
  const showSeconds =
    typeof instanceConfig?.showSeconds === 'boolean'
      ? instanceConfig.showSeconds
      : globalShowSeconds;

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const intervalMs = showSeconds ? 1000 : 15_000;
    const timer = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(timer);
  }, [showSeconds]);

  const toggle24h = () => {
    const next = !use24Hour;
    if (itemId) {
      updateDesktopWidgetConfig(itemId, { use24Hour: next });
    } else {
      updateClock({ use24Hour: next });
    }
  };

  const toggleSeconds = () => {
    const next = !showSeconds;
    if (itemId) {
      updateDesktopWidgetConfig(itemId, { showSeconds: next });
    } else {
      updateClock({ showSeconds: next });
    }
  };

  const { timeText, dateText } = formatClockParts(
    now,
    use24Hour,
    showSeconds,
    resolvedLocale,
  );
  const greeting = t(getGreetingKey(now.getHours()));

  return (
    <WidgetShell
      ariaLabelledBy={headingId}
      hideHeaderInCompact
      bodyClassName="justify-center"
      header={
        <div className="flex min-w-0 items-center justify-between gap-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <Clock
              size={16}
              weight="duotone"
              aria-hidden="true"
              className="shrink-0"
              style={{ color: 'var(--omt-primary)' }}
            />
            <h2
              id={headingId}
              className="min-w-0 truncate text-sm font-semibold tracking-tight"
            >
              {t('clock.title')}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <Button
              size="sm"
              pill
              variant={use24Hour ? 'tonal' : 'secondary'}
              onClick={toggle24h}
              className="px-2 py-0.5 text-[11px]"
            >
              {use24Hour ? '24H' : '12H'}
            </Button>
            <Button
              size="sm"
              pill
              variant={showSeconds ? 'tonal' : 'secondary'}
              onClick={toggleSeconds}
              className="px-2 py-0.5 text-[11px]"
            >
              :ss
            </Button>
          </div>
        </div>
      }
    >
      {/* 2x1 Compact horizontal layout */}
      <div className="omt-show-compact min-w-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Clock
            size={20}
            weight="duotone"
            aria-hidden="true"
            className="shrink-0"
            style={{ color: 'var(--omt-primary)' }}
          />
          <time
            dateTime={now.toISOString()}
            className="tabular-nums truncate text-2xl font-semibold tracking-tight"
            style={{ color: 'var(--omt-on-surface)' }}
          >
            {timeText}
          </time>
        </div>
        <span
          className="shrink-0 truncate text-xs font-medium"
          style={{ color: 'var(--omt-on-surface-variant)' }}
        >
          {dateText}
        </span>
      </div>

      {/* 2x2 / 4x2 / 4x3 Standard layout */}
      <div className="omt-hide-compact flex min-w-0 flex-1 flex-col items-center justify-center gap-1.5 text-center select-none">
        <time
          dateTime={now.toISOString()}
          className="tabular-nums text-4xl font-light tracking-tight sm:text-5xl"
          style={{ color: 'var(--omt-on-surface)', lineHeight: 1.05 }}
        >
          {timeText}
        </time>
        <p
          className="flex flex-wrap items-center justify-center gap-1.5 text-xs font-medium"
          style={{ color: 'var(--omt-on-surface-variant)' }}
        >
          <span>{dateText}</span>
          <span aria-hidden="true">·</span>
          <span>{greeting}</span>
        </p>
      </div>
    </WidgetShell>
  );
}
