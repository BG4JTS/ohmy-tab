import { CalendarCheck, GlobeHemisphereEast, Plus, Trash } from '@phosphor-icons/react';
import { type FormEvent, useEffect, useState } from 'react';
import { WidgetShell } from '@/components/WidgetShell';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';

const COMMON_ZONES = [
  { label: 'New York', timeZone: 'America/New_York' },
  { label: 'London', timeZone: 'Europe/London' },
  { label: 'Berlin', timeZone: 'Europe/Berlin' },
  { label: 'Shanghai', timeZone: 'Asia/Shanghai' },
  { label: 'Singapore', timeZone: 'Asia/Singapore' },
  { label: 'Sydney', timeZone: 'Australia/Sydney' },
];

function computeDayDelta(targetDate: string): number {
  const now = new Date();
  const todayMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const [y, m, d] = targetDate.split('-').map(Number);
  if (!y || !m || !d) return 0;
  const targetMidnight = new Date(y, m - 1, d).getTime();
  return Math.round((targetMidnight - todayMidnight) / 86_400_000);
}

export default function CountdownWidget() {
  const { t, resolvedLocale } = useI18n();
  const worldClocks = useSettingsStore((s) => s.worldClocks);
  const countdowns = useSettingsStore((s) => s.countdowns);
  const use24Hour = useSettingsStore((s) => s.clock.use24Hour);
  const addCountdown = useSettingsStore((s) => s.addCountdown);
  const removeCountdown = useSettingsStore((s) => s.removeCountdown);
  const addWorldClock = useSettingsStore((s) => s.addWorldClock);
  const removeWorldClock = useSettingsStore((s) => s.removeWorldClock);

  const [tab, setTab] = useState<'world' | 'events'>('world');
  const [now, setNow] = useState(() => new Date());
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const handleAddCountdown = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!eventTitle.trim() || !eventDate) return;
    addCountdown(eventTitle, eventDate);
    setEventTitle('');
    setEventDate('');
  };

  return (
    <WidgetShell
      ariaLabelledBy="omt-countdown-heading"
      header={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {tab === 'world' ? (
              <GlobeHemisphereEast
                size={18}
                weight="duotone"
                aria-hidden="true"
                style={{ color: 'var(--omt-primary)' }}
              />
            ) : (
              <CalendarCheck
                size={18}
                weight="duotone"
                aria-hidden="true"
                style={{ color: 'var(--omt-primary)' }}
              />
            )}
            <h2
              id="omt-countdown-heading"
              className="text-base font-semibold tracking-tight"
            >
              {t('countdown.title')}
            </h2>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setTab('world')}
              aria-pressed={tab === 'world'}
              className="cursor-pointer px-2.5 py-1 text-xs font-medium"
              style={{
                backgroundColor:
                  tab === 'world'
                    ? 'var(--omt-primary-container)'
                    : 'var(--omt-surface)',
                color:
                  tab === 'world'
                    ? 'var(--omt-on-primary-container)'
                    : 'var(--omt-on-surface-variant)',
                borderRadius: 'var(--omt-radius-pill)',
              }}
            >
              {t('countdown.worldTab')}
            </button>
            <button
              type="button"
              onClick={() => setTab('events')}
              aria-pressed={tab === 'events'}
              className="cursor-pointer px-2.5 py-1 text-xs font-medium"
              style={{
                backgroundColor:
                  tab === 'events'
                    ? 'var(--omt-primary-container)'
                    : 'var(--omt-surface)',
                color:
                  tab === 'events'
                    ? 'var(--omt-on-primary-container)'
                    : 'var(--omt-on-surface-variant)',
                borderRadius: 'var(--omt-radius-pill)',
              }}
            >
              {t('countdown.eventsTab')}
            </button>
          </div>
        </div>
      }
    >
      {tab === 'world' ? (
        <div className="flex flex-col gap-2">
          <ul className="flex flex-col gap-1.5">
            {worldClocks.map((zone) => {
              let timeStr = '--:--';
              try {
                timeStr = new Intl.DateTimeFormat(resolvedLocale, {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: !use24Hour,
                  timeZone: zone.timeZone,
                }).format(now);
              } catch {
                timeStr = '--:--';
              }
              return (
                <li
                  key={zone.id}
                  className="group flex items-center justify-between px-3 py-2"
                  style={{
                    backgroundColor: 'var(--omt-surface)',
                    borderRadius: 'var(--omt-radius-control)',
                  }}
                >
                  <span className="text-sm font-medium">{zone.label}</span>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums text-sm font-semibold">
                      {timeStr}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${zone.label}`}
                      onClick={() => removeWorldClock(zone.id)}
                      className="cursor-pointer opacity-0 group-hover:opacity-80"
                    >
                      <Trash size={12} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <select
            aria-label={t('countdown.addZone')}
            defaultValue=""
            onChange={(e) => {
              const chosen = COMMON_ZONES.find((z) => z.timeZone === e.target.value);
              if (chosen) {
                addWorldClock(chosen.label, chosen.timeZone);
                e.target.value = '';
              }
            }}
            className="px-2.5 py-1.5 text-xs outline-none"
            style={{
              backgroundColor: 'var(--omt-surface)',
              color: 'var(--omt-on-surface-variant)',
              borderRadius: 'var(--omt-radius-control)',
              border: '1px solid var(--omt-outline-variant)',
            }}
          >
            <option value="">+ {t('countdown.addZone')}</option>
            {COMMON_ZONES.map((z) => (
              <option key={z.timeZone} value={z.timeZone}>
                {z.label} ({z.timeZone})
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <form onSubmit={handleAddCountdown} className="flex flex-wrap gap-1.5">
            <input
              type="text"
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              placeholder={t('countdown.eventTitle')}
              aria-label={t('countdown.eventTitle')}
              className="min-w-0 flex-1 px-2.5 py-1.5 text-xs outline-none"
              style={{
                backgroundColor: 'var(--omt-surface)',
                color: 'var(--omt-on-surface)',
                borderRadius: 'var(--omt-radius-control)',
                border: '1px solid var(--omt-outline-variant)',
              }}
            />
            <input
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              aria-label={t('countdown.eventDate')}
              className="px-2 py-1.5 text-xs outline-none"
              style={{
                backgroundColor: 'var(--omt-surface)',
                color: 'var(--omt-on-surface)',
                borderRadius: 'var(--omt-radius-control)',
                border: '1px solid var(--omt-outline-variant)',
              }}
            />
            <button
              type="submit"
              aria-label={t('countdown.addEvent')}
              className="cursor-pointer px-2.5 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--omt-primary)',
                color: 'var(--omt-on-primary)',
                borderRadius: 'var(--omt-radius-control)',
              }}
            >
              <Plus size={13} weight="bold" aria-hidden="true" />
            </button>
          </form>

          {countdowns.length === 0 ? (
            <p
              className="py-2 text-xs"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {t('countdown.emptyEvents')}
            </p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {countdowns.map((item) => {
                const delta = computeDayDelta(item.targetDate);
                const badge =
                  delta > 0
                    ? t('countdown.daysLeft', { days: delta })
                    : delta === 0
                      ? t('countdown.today')
                      : t('countdown.passed', { days: Math.abs(delta) });
                return (
                  <li
                    key={item.id}
                    className="group flex items-center justify-between px-3 py-2"
                    style={{
                      backgroundColor: 'var(--omt-surface)',
                      borderRadius: 'var(--omt-radius-control)',
                    }}
                  >
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-medium">{item.title}</span>
                      <span
                        className="text-[11px]"
                        style={{ color: 'var(--omt-on-surface-variant)' }}
                      >
                        {item.targetDate}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className="tabular-nums px-2 py-0.5 text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--omt-primary-container)',
                          color: 'var(--omt-on-primary-container)',
                          borderRadius: 'var(--omt-radius-pill)',
                        }}
                      >
                        {badge}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove ${item.title}`}
                        onClick={() => removeCountdown(item.id)}
                        className="cursor-pointer opacity-0 group-hover:opacity-80"
                      >
                        <Trash size={12} aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </WidgetShell>
  );
}
