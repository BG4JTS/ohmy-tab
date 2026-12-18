import { ArrowCounterClockwise, Pause, Play, Timer } from '@phosphor-icons/react';
import { useEffect, useId, useMemo, useState } from 'react';
import { WidgetShell } from '@/components/WidgetShell';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Badge, Button, SegmentedControl } from '@/ui';

type PomodoroPhase = 'focus' | 'break';

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Isolated leaf Pomodoro timer widget.
 * Per-second countdown runs strictly inside this component with zero sibling re-renders.
 */
export default function PomodoroWidget() {
  const { t } = useI18n('widgets');
  const headingId = useId();
  const focusMinutes = useSettingsStore((s) => s.pomodoro.focusMinutes);
  const breakMinutes = useSettingsStore((s) => s.pomodoro.breakMinutes);

  const [phase, setPhase] = useState<PomodoroPhase>('focus');
  const [running, setRunning] = useState(false);
  const [remainingSec, setRemainingSec] = useState(focusMinutes * 60);

  const totalSec = (phase === 'focus' ? focusMinutes : breakMinutes) * 60;

  useEffect(() => {
    if (!running) {
      setRemainingSec((phase === 'focus' ? focusMinutes : breakMinutes) * 60);
    }
  }, [focusMinutes, breakMinutes, phase, running]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setRunning(false);
          const nextPhase: PomodoroPhase = phase === 'focus' ? 'break' : 'focus';
          setPhase(nextPhase);
          return (nextPhase === 'focus' ? focusMinutes : breakMinutes) * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, phase, focusMinutes, breakMinutes]);

  const progressRatio =
    totalSec > 0 ? Math.min(1, Math.max(0, (totalSec - remainingSec) / totalSec)) : 0;

  const switchPhase = (next: PomodoroPhase) => {
    setRunning(false);
    setPhase(next);
    setRemainingSec((next === 'focus' ? focusMinutes : breakMinutes) * 60);
  };

  const phaseOptions = useMemo(
    () =>
      [
        {
          value: 'focus',
          label: (
            <span className="inline-flex min-w-0 items-center gap-1 truncate">
              <span className="truncate">{t('pomodoro.focus')}</span>
              <span className="omt-hide-narrow tabular-nums opacity-80">
                {focusMinutes}
                {t('pomodoro.minSuffix')}
              </span>
            </span>
          ),
          ariaLabel: `${t('pomodoro.focus')} ${focusMinutes}${t('pomodoro.minSuffix')}`,
        },
        {
          value: 'break',
          label: (
            <span className="inline-flex min-w-0 items-center gap-1 truncate">
              <span className="truncate">{t('pomodoro.break')}</span>
              <span className="omt-hide-narrow tabular-nums opacity-80">
                {breakMinutes}
                {t('pomodoro.minSuffix')}
              </span>
            </span>
          ),
          ariaLabel: `${t('pomodoro.break')} ${breakMinutes}${t('pomodoro.minSuffix')}`,
        },
      ] as const,
    [t, focusMinutes, breakMinutes],
  );

  const activeMinutes = phase === 'focus' ? focusMinutes : breakMinutes;

  return (
    <WidgetShell
      ariaLabelledBy={headingId}
      bodyClassName="justify-center"
      header={
        <div className="flex min-w-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <Timer
              size={18}
              weight="duotone"
              aria-hidden="true"
              className="shrink-0"
              style={{ color: 'var(--omt-primary)' }}
            />
            <h2
              id={headingId}
              className="min-w-0 truncate text-base font-semibold tracking-tight"
            >
              {t('pomodoro.title')}
            </h2>
          </div>

          <Badge tone="primary" size="sm" className="tabular-nums">
            {activeMinutes}
            {t('pomodoro.minSuffix')}
          </Badge>
        </div>
      }
      footer={
        <div className="flex min-w-0 items-center justify-center gap-2">
          <Button
            variant="primary"
            size="sm"
            pill
            onClick={() => setRunning((r) => !r)}
            className="px-4 font-semibold"
          >
            {running ? (
              <>
                <Pause size={14} weight="fill" aria-hidden="true" />
                {t('pomodoro.pause')}
              </>
            ) : (
              <>
                <Play size={14} weight="fill" aria-hidden="true" />
                {t('pomodoro.start')}
              </>
            )}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            pill
            aria-label={t('pomodoro.reset')}
            onClick={() => {
              setRunning(false);
              setRemainingSec(totalSec);
            }}
          >
            <ArrowCounterClockwise size={14} aria-hidden="true" />
            <span className="omt-compact-label">{t('pomodoro.reset')}</span>
          </Button>
        </div>
      }
    >
      <div className="flex min-w-0 flex-col items-center gap-2.5">
        <SegmentedControl
          ariaLabel={t('pomodoro.title')}
          options={phaseOptions}
          value={phase}
          onChange={switchPhase}
          size="sm"
          fullWidth
        />

        <span
          className="tabular-nums text-4xl font-semibold leading-none tracking-tight"
          style={{ color: 'var(--omt-on-bg)' }}
        >
          {formatTimer(remainingSec)}
        </span>

        <div
          className="h-1.5 w-full overflow-hidden"
          style={{
            backgroundColor: 'var(--omt-surface)',
            borderRadius: 'var(--omt-radius-pill)',
          }}
        >
          <div
            className="h-full w-full origin-left transition-transform duration-300"
            style={{
              transform: `scaleX(${progressRatio})`,
              backgroundColor: 'var(--omt-primary)',
            }}
          />
        </div>
      </div>
    </WidgetShell>
  );
}
