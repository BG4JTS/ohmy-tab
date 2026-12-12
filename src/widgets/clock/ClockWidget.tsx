import { useEffect, useState } from 'react';
import { useSettingsStore } from '@/stores/use-settings-store';

function formatClockParts(now: Date, use24Hour: boolean, showSeconds: boolean) {
  const timeFormatter = new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    ...(showSeconds ? { second: '2-digit' } : {}),
    hour12: !use24Hour,
  });

  const dateFormatter = new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  return {
    timeText: timeFormatter.format(now),
    dateText: dateFormatter.format(now),
  };
}

/**
 * Isolated leaf clock component.
 * Per-second state updates remain strictly inside this component so sibling
 * Bento cards and the root canvas incur zero re-renders.
 */
export function ClockWidget() {
  const use24Hour = useSettingsStore((s) => s.clock.use24Hour);
  const showSeconds = useSettingsStore((s) => s.clock.showSeconds);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const intervalMs = showSeconds ? 1000 : 15_000;
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [showSeconds]);

  const { timeText, dateText } = formatClockParts(now, use24Hour, showSeconds);

  return (
    <section
      aria-label="Current time and date"
      className="flex flex-col items-start justify-between gap-2"
    >
      <p
        className="text-sm font-medium tracking-wide"
        style={{ color: 'var(--omt-on-surface-variant)' }}
      >
        {dateText}
      </p>
      <time
        dateTime={now.toISOString()}
        className="tabular-nums text-5xl font-semibold tracking-tight md:text-6xl"
        style={{ color: 'var(--omt-on-bg)', lineHeight: 1.05 }}
      >
        {timeText}
      </time>
    </section>
  );
}
