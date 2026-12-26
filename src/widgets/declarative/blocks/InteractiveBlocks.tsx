import { ArrowCounterClockwise, Pause, Play, Plus, Trash } from '@phosphor-icons/react';
import { type FormEvent, useEffect, useId, useMemo, useState } from 'react';
import { buildDateContext } from '@/services/context-bridge';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Button, IconButton, Input } from '@/ui';
import type {
  CountdownViewBlockNode,
  LiveClockBlockNode,
  PomodoroTimerBlockNode,
} from '../schema';
import type { BlockRenderProps } from './types';

export {
  BreathingGuideBlock,
  ChecklistEditorBlock,
  NotePadBlock,
} from './ProductivityBlocks';

function usePageVisible(): boolean {
  const [visible, setVisible] = useState(
    () => typeof document === 'undefined' || document.visibilityState !== 'hidden',
  );
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onChange = () => setVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  return visible;
}

export function LiveClockBlock({ node }: BlockRenderProps<LiveClockBlockNode>) {
  const storeUse24 = useSettingsStore((s) => s.clock.use24Hour);
  const storeShowSec = useSettingsStore((s) => s.clock.showSeconds);
  const worldClocks = useSettingsStore((s) => s.worldClocks);
  const visible = usePageVisible();
  const [now, setNow] = useState(() => new Date());

  const use24 = node.use24Hour ?? storeUse24;
  const showSec = node.showSeconds ?? storeShowSec;

  const timeFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(undefined, {
        hour: '2-digit',
        minute: '2-digit',
        ...(showSec ? { second: '2-digit' } : {}),
        hour12: !use24,
      }),
    [use24, showSec],
  );

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }),
    [],
  );

  const worldClockFormatters = useMemo(
    () =>
      worldClocks.slice(0, 3).map((wc) => {
        try {
          return {
            id: wc.id,
            label: wc.label,
            formatter: new Intl.DateTimeFormat(undefined, {
              timeZone: wc.timeZone,
              hour: '2-digit',
              minute: '2-digit',
              hour12: !use24,
            }),
          };
        } catch {
          return { id: wc.id, label: wc.label, formatter: null };
        }
      }),
    [worldClocks, use24],
  );

  useEffect(() => {
    if (!visible) return;
    setNow(new Date());
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let intervalId: ReturnType<typeof setInterval> | null = null;
    if (showSec) {
      intervalId = setInterval(() => setNow(new Date()), 1000);
    } else {
      const delay = 60_000 - (Date.now() % 60_000) + 50;
      timeoutId = setTimeout(() => {
        timeoutId = null;
        setNow(new Date());
        intervalId = setInterval(() => setNow(new Date()), 60_000);
      }, delay);
    }
    return () => {
      if (timeoutId !== null) clearTimeout(timeoutId);
      if (intervalId !== null) clearInterval(intervalId);
    };
  }, [visible, showSec]);

  const timeStr = timeFormatter.format(now);
  const dateCtx = buildDateContext(now);
  const dateStr = dateFormatter.format(now);

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between gap-2">
      <div className="flex flex-col gap-0.5">
        <span
          className="tabular-nums text-2xl font-bold tracking-tight"
          style={{ color: 'var(--omt-on-surface)' }}
        >
          {timeStr}
        </span>
        {node.showDate !== false ? (
          <span className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
            {dateStr}
            {node.showLunar && dateCtx.lunarDate ? ` · ${dateCtx.lunarDate}` : ''}
          </span>
        ) : null}
      </div>

      {worldClockFormatters.length > 0 ? (
        <div className="omt-decl-world-clocks flex flex-wrap gap-2">
          {worldClockFormatters.map((wc) => {
            const formatted = wc.formatter ? wc.formatter.format(now) : '--:--';
            return (
              <div
                key={wc.id}
                className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px]"
                style={{ backgroundColor: 'var(--omt-surface-low)' }}
              >
                <span style={{ color: 'var(--omt-on-surface-variant)' }}>
                  {wc.label}
                </span>
                <span className="tabular-nums font-semibold">{formatted}</span>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export function CountdownViewBlock({ node }: BlockRenderProps<CountdownViewBlockNode>) {
  const countdowns = useSettingsStore((s) => s.countdowns);
  const addCountdown = useSettingsStore((s) => s.addCountdown);
  const removeCountdown = useSettingsStore((s) => s.removeCountdown);
  const [title, setTitle] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const inputId = useId();

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !targetDate) return;
    addCountdown(title, targetDate);
    setTitle('');
    setTargetDate('');
  };

  const todayMs = new Date().setHours(0, 0, 0, 0);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <ul className="omt-scroll flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto">
        {countdowns.length === 0 ? (
          <li className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
            {node.emptyText ?? 'No countdowns yet.'}
          </li>
        ) : (
          countdowns.map((cd) => {
            const targetMs = Date.parse(`${cd.targetDate}T00:00:00`);
            const days = Number.isFinite(targetMs)
              ? Math.ceil((targetMs - todayMs) / 86_400_000)
              : 0;
            return (
              <li
                key={cd.id}
                className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs"
                style={{ backgroundColor: 'var(--omt-surface-low)' }}
              >
                <span className="truncate font-medium">{cd.title}</span>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span
                    className="tabular-nums font-bold"
                    style={{ color: 'var(--omt-primary)' }}
                  >
                    {days >= 0 ? `${days}d` : `${Math.abs(days)}d ago`}
                  </span>
                  <IconButton
                    size="sm"
                    aria-label={`Remove ${cd.title}`}
                    onClick={() => removeCountdown(cd.id)}
                  >
                    <Trash size={12} aria-hidden="true" />
                  </IconButton>
                </div>
              </li>
            );
          })
        )}
      </ul>
      <form
        onSubmit={handleAdd}
        className="omt-decl-compact-hide flex items-center gap-1.5"
      >
        <Input
          id={inputId}
          size="sm"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Event..."
          aria-label="Countdown event title"
          className="min-w-0 flex-1"
        />
        <Input
          size="sm"
          type="date"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
          aria-label="Countdown target date"
          className="w-28 shrink-0"
        />
        <IconButton type="submit" size="sm" variant="tonal" aria-label="Add countdown">
          <Plus size={14} weight="bold" aria-hidden="true" />
        </IconButton>
      </form>
    </div>
  );
}

export function PomodoroTimerBlock({ node }: BlockRenderProps<PomodoroTimerBlockNode>) {
  const storePomodoro = useSettingsStore((s) => s.pomodoro);
  const focusMin =
    typeof node.focusMinutes === 'number'
      ? node.focusMinutes
      : storePomodoro.focusMinutes;
  const breakMin =
    typeof node.breakMinutes === 'number'
      ? node.breakMinutes
      : storePomodoro.breakMinutes;

  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(focusMin * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          const nextPhase = phase === 'focus' ? 'break' : 'focus';
          setPhase(nextPhase);
          setRunning(false);
          return (nextPhase === 'focus' ? focusMin : breakMin) * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, phase, focusMin, breakMin]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2">
      <span
        className="text-[11px] font-semibold uppercase tracking-wider"
        style={{ color: 'var(--omt-on-surface-variant)' }}
      >
        {phase === 'focus' ? 'Focus' : 'Break'}
      </span>
      <span
        className="tabular-nums text-3xl font-bold tracking-tight"
        style={{ color: 'var(--omt-on-surface)' }}
      >
        {mm}:{ss}
      </span>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="primary" pill onClick={() => setRunning((r) => !r)}>
          {running ? (
            <Pause size={14} weight="fill" aria-hidden="true" />
          ) : (
            <Play size={14} weight="fill" aria-hidden="true" />
          )}
          {running ? 'Pause' : 'Start'}
        </Button>
        <IconButton
          size="sm"
          pill
          aria-label="Reset timer"
          onClick={() => {
            setRunning(false);
            setSecondsLeft((phase === 'focus' ? focusMin : breakMin) * 60);
          }}
        >
          <ArrowCounterClockwise size={14} aria-hidden="true" />
        </IconButton>
      </div>
    </div>
  );
}
