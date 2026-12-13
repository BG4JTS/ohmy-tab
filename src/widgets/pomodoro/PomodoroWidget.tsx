import { ArrowCounterClockwise, Pause, Play, Timer } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { WidgetShell } from '@/components/WidgetShell';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';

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
  const { t } = useI18n();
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

  const progressPct =
    totalSec > 0 ? Math.min(100, ((totalSec - remainingSec) / totalSec) * 100) : 0;

  const switchPhase = (next: PomodoroPhase) => {
    setRunning(false);
    setPhase(next);
    setRemainingSec((next === 'focus' ? focusMinutes : breakMinutes) * 60);
  };

  return (
    <WidgetShell
      ariaLabelledBy="omt-pomodoro-heading"
      bodyClassName="justify-center"
      header={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Timer
              size={18}
              weight="duotone"
              aria-hidden="true"
              style={{ color: 'var(--omt-primary)' }}
            />
            <h2
              id="omt-pomodoro-heading"
              className="text-base font-semibold tracking-tight"
            >
              {t('pomodoro.title')}
            </h2>
          </div>

          <div className="flex items-center gap-1">
            {(['focus', 'break'] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => switchPhase(item)}
                aria-pressed={phase === item}
                className="cursor-pointer px-2.5 py-1 text-xs font-medium"
                style={{
                  backgroundColor:
                    phase === item
                      ? 'var(--omt-primary-container)'
                      : 'var(--omt-surface)',
                  color:
                    phase === item
                      ? 'var(--omt-on-primary-container)'
                      : 'var(--omt-on-surface-variant)',
                  borderRadius: 'var(--omt-radius-pill)',
                }}
              >
                {item === 'focus'
                  ? `${t('pomodoro.focus')} ${focusMinutes}${t('pomodoro.minSuffix')}`
                  : `${t('pomodoro.break')} ${breakMinutes}${t('pomodoro.minSuffix')}`}
              </button>
            ))}
          </div>
        </div>
      }
      footer={
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="omt-m3-morph inline-flex cursor-pointer items-center gap-1.5 px-4 py-2 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--omt-primary)',
              color: 'var(--omt-on-primary)',
              borderRadius: 'var(--omt-radius-pill)',
            }}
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
          </button>

          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setRemainingSec(totalSec);
            }}
            aria-label={t('pomodoro.reset')}
            className="omt-m3-morph inline-flex cursor-pointer items-center gap-1 px-3 py-2 text-xs font-medium"
            style={{
              backgroundColor: 'var(--omt-secondary-container)',
              color: 'var(--omt-on-secondary-container)',
              borderRadius: 'var(--omt-radius-pill)',
            }}
          >
            <ArrowCounterClockwise size={14} aria-hidden="true" />
            {t('pomodoro.reset')}
          </button>
        </div>
      }
    >
      <div className="flex flex-col items-center gap-3 py-2">
        <span
          className="tabular-nums text-4xl font-semibold tracking-tight"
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
            className="h-full transition-all duration-300"
            style={{
              width: `${progressPct}%`,
              backgroundColor: 'var(--omt-primary)',
            }}
          />
        </div>
      </div>
    </WidgetShell>
  );
}
