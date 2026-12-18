import { CalendarCheck, GlobeHemisphereEast, Plus, Trash } from '@phosphor-icons/react';
import { type FormEvent, useEffect, useId, useMemo, useState } from 'react';
import { WidgetShell } from '@/components/WidgetShell';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Badge, Button, IconButton, Input, SegmentedControl } from '@/ui';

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
  const { t, resolvedLocale } = useI18n('widgets');
  const headingId = useId();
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

  const tabOptions = useMemo(
    () =>
      [
        {
          value: 'world',
          label: <span className="truncate">{t('countdown.worldTab')}</span>,
          ariaLabel: t('countdown.worldTab'),
        },
        {
          value: 'events',
          label: <span className="truncate">{t('countdown.eventsTab')}</span>,
          ariaLabel: t('countdown.eventsTab'),
        },
      ] as const,
    [t],
  );

  const handleAddCountdown = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!eventTitle.trim() || !eventDate) return;
    addCountdown(eventTitle, eventDate);
    setEventTitle('');
    setEventDate('');
  };

  return (
    <WidgetShell
      ariaLabelledBy={headingId}
      header={
        <div className="flex min-w-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            {tab === 'world' ? (
              <GlobeHemisphereEast
                size={18}
                weight="duotone"
                aria-hidden="true"
                className="shrink-0"
                style={{ color: 'var(--omt-primary)' }}
              />
            ) : (
              <CalendarCheck
                size={18}
                weight="duotone"
                aria-hidden="true"
                className="shrink-0"
                style={{ color: 'var(--omt-primary)' }}
              />
            )}
            <h2
              id={headingId}
              className="min-w-0 truncate text-base font-semibold tracking-tight"
            >
              {t('countdown.title')}
            </h2>
          </div>
        </div>
      }
    >
      <SegmentedControl
        ariaLabel={t('countdown.title')}
        options={tabOptions}
        value={tab}
        onChange={setTab}
        size="sm"
        fullWidth
      />

      {tab === 'world' ? (
        <div className="flex min-w-0 flex-col gap-2">
          <ul className="flex min-w-0 flex-col gap-1.5">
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
                  className="group flex min-w-0 items-center justify-between gap-2 px-2.5 py-2"
                  style={{
                    backgroundColor: 'var(--omt-surface)',
                    borderRadius: 'var(--omt-radius-control)',
                  }}
                >
                  <span className="min-w-0 truncate text-sm font-medium">
                    {zone.label}
                  </span>
                  <div className="flex shrink-0 items-center gap-1">
                    <span className="tabular-nums text-sm font-semibold">
                      {timeStr}
                    </span>
                    <IconButton
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove ${zone.label}`}
                      onClick={() => removeWorldClock(zone.id)}
                      className="opacity-0 focus:opacity-100 group-hover:opacity-100"
                    >
                      <Trash size={12} aria-hidden="true" />
                    </IconButton>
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
            className="omt-input w-full min-w-0 px-2.5 py-1.5 text-xs"
            style={{ color: 'var(--omt-on-surface-variant)' }}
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
        <div className="flex min-w-0 flex-col gap-2">
          <form
            onSubmit={handleAddCountdown}
            className="flex min-w-0 flex-wrap gap-1.5"
          >
            <Input
              type="text"
              size="sm"
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              placeholder={t('countdown.eventTitle')}
              aria-label={t('countdown.eventTitle')}
              className="min-w-[110px] flex-1"
            />
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              <Input
                type="date"
                size="sm"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                aria-label={t('countdown.eventDate')}
                className="min-w-0 flex-1"
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                aria-label={t('countdown.addEvent')}
                className="h-8 w-8 shrink-0 px-0 py-0"
              >
                <Plus size={14} weight="bold" aria-hidden="true" />
              </Button>
            </div>
          </form>

          {countdowns.length === 0 ? (
            <p
              className="py-2 text-xs"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {t('countdown.emptyEvents')}
            </p>
          ) : (
            <ul className="flex min-w-0 flex-col gap-1.5">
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
                    className="group flex min-w-0 items-center justify-between gap-2 px-2.5 py-2"
                    style={{
                      backgroundColor: 'var(--omt-surface)',
                      borderRadius: 'var(--omt-radius-control)',
                    }}
                  >
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-medium">{item.title}</span>
                      <span
                        className="truncate text-[11px]"
                        style={{ color: 'var(--omt-on-surface-variant)' }}
                      >
                        {item.targetDate}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Badge tone="primary" size="sm" className="tabular-nums">
                        {badge}
                      </Badge>
                      <IconButton
                        variant="ghost"
                        size="sm"
                        aria-label={`Remove ${item.title}`}
                        onClick={() => removeCountdown(item.id)}
                        className="opacity-0 focus:opacity-100 group-hover:opacity-100"
                      >
                        <Trash size={12} aria-hidden="true" />
                      </IconButton>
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
