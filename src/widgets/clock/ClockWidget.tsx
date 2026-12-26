import { useEffect, useMemo, useState } from 'react';
import type { NoParamMessageKey } from '@/i18n/types';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';

function getGreetingKey(hour: number): NoParamMessageKey<'core'> {
  if (hour >= 5 && hour < 12) return 'clock.greeting.morning';
  if (hour >= 12 && hour < 18) return 'clock.greeting.afternoon';
  if (hour >= 18 && hour < 23) return 'clock.greeting.evening';
  return 'clock.greeting.night';
}

const MINUTE_ALIGN_BUFFER_MS = 50;

/**
 * Isolated leaf clock component.
 * Per-second state updates remain strictly inside this component so sibling
 * Bento cards and the root canvas incur zero re-renders.
 */
export function ClockWidget() {
  const { t, resolvedLocale } = useI18n();
  const use24Hour = useSettingsStore((s) => s.clock.use24Hour);
  const showSeconds = useSettingsStore((s) => s.clock.showSeconds);
  const [now, setNow] = useState(() => new Date());

  const timeFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(resolvedLocale, {
        hour: '2-digit',
        minute: '2-digit',
        ...(showSeconds ? { second: '2-digit' } : {}),
        hour12: !use24Hour,
      }),
    [resolvedLocale, use24Hour, showSeconds],
  );

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(resolvedLocale, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      }),
    [resolvedLocale],
  );

  useEffect(() => {
    let timeoutId: number | null = null;
    let intervalId: number | null = null;

    const clearTimers = () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    };

    const startTimers = () => {
      clearTimers();
      if (document.hidden) return;
      if (showSeconds) {
        intervalId = window.setInterval(() => setNow(new Date()), 1000);
      } else {
        const delay = 60_000 - (Date.now() % 60_000) + MINUTE_ALIGN_BUFFER_MS;
        timeoutId = window.setTimeout(() => {
          timeoutId = null;
          setNow(new Date());
          intervalId = window.setInterval(() => setNow(new Date()), 60_000);
        }, delay);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        clearTimers();
      } else {
        setNow(new Date());
        startTimers();
      }
    };

    startTimers();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearTimers();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [showSeconds]);

  const timeText = timeFormatter.format(now);
  const dateText = dateFormatter.format(now);
  const greeting = t(getGreetingKey(now.getHours()));

  return (
    <section
      data-omt-part="hero-clock"
      aria-label={t('clock.ariaLabel')}
      className="flex flex-col items-center gap-2 text-center select-none"
    >
      <time
        data-omt-part="hero-clock-time"
        dateTime={now.toISOString()}
        className="tabular-nums omt-clock-shadow text-6xl font-light tracking-tight md:text-7xl"
        style={{ color: 'var(--omt-on-bg)', lineHeight: 1.02 }}
      >
        {timeText}
      </time>
      <p
        data-omt-part="hero-clock-meta"
        className="omt-clock-shadow flex items-center gap-2 text-sm font-medium tracking-wide"
        style={{ color: 'var(--omt-on-surface-variant)' }}
      >
        <span>{dateText}</span>
        <span aria-hidden="true">·</span>
        <span>{greeting}</span>
      </p>
    </section>
  );
}
