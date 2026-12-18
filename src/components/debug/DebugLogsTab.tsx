import { Trash } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import { type DebugLogLevel, useDebugStore } from '@/stores/use-debug-store';
import { Badge, Button, SegmentedControl, Surface } from '@/ui';

type LogFilter = 'all' | DebugLogLevel;

function formatLogTime(ts: number): string {
  const date = new Date(ts);
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  const ms = String(date.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
}

export function DebugLogsTab() {
  const { t } = useI18n('debug');
  const logs = useDebugStore((s) => s.logs);
  const clearLogs = useDebugStore((s) => s.clearLogs);
  const log = useDebugStore((s) => s.log);
  const [filter, setFilter] = useState<LogFilter>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return logs;
    return logs.filter((entry) => entry.level === filter);
  }, [filter, logs]);

  const filterOptions: readonly { value: LogFilter; label: string }[] = [
    { value: 'all', label: t('debug.logs.all') },
    { value: 'info', label: 'INFO' },
    { value: 'warn', label: 'WARN' },
    { value: 'error', label: 'ERR' },
  ];

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <SegmentedControl
          options={filterOptions}
          value={filter}
          onChange={setFilter}
          ariaLabel={t('debug.tab.logs')}
          size="sm"
        />
        <div className="flex items-center gap-1">
          <Button
            variant="secondary"
            size="sm"
            pill
            onClick={() => log('info', 'ping', 'Manual diagnostic ping')}
          >
            {t('debug.logs.ping')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            pill
            onClick={clearLogs}
            disabled={logs.length === 0}
          >
            <Trash size={12} aria-hidden="true" />
            {t('debug.logs.clear')}
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p
          className="py-6 text-center text-xs"
          style={{ color: 'var(--omt-on-surface-variant)' }}
        >
          {t('debug.logs.empty')}
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {filtered.map((entry) => (
            <li key={entry.id}>
              <Surface
                variant="default"
                rounded="control"
                className="flex flex-col gap-1 px-2.5 py-2 text-[11px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Badge
                      tone={
                        entry.level === 'error'
                          ? 'danger'
                          : entry.level === 'warn'
                            ? 'secondary'
                            : 'primary'
                      }
                    >
                      {entry.level.toUpperCase()}
                    </Badge>
                    <code
                      className="font-mono text-[10px] font-semibold"
                      style={{ color: 'var(--omt-on-surface-variant)' }}
                    >
                      {entry.scope}
                    </code>
                  </div>
                  <time
                    className="tabular-nums font-mono text-[10px]"
                    style={{ color: 'var(--omt-on-surface-variant)' }}
                  >
                    {formatLogTime(entry.timestamp)}
                  </time>
                </div>
                <p className="break-words font-mono text-[11px]">{entry.message}</p>
                {entry.detail ? (
                  <code
                    className="break-all font-mono text-[10px]"
                    style={{ color: 'var(--omt-on-surface-variant)' }}
                  >
                    {entry.detail}
                  </code>
                ) : null}
              </Surface>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
