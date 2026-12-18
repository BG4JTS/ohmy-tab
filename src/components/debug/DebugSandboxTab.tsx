import { ArrowClockwise, ShieldWarning, Trash } from '@phosphor-icons/react';
import { useEffect, useMemo, useState } from 'react';
import {
  clearSandboxEvents,
  getSandboxEvents,
  type SandboxAuditEvent,
  subscribeSandboxEvents,
} from '@/developer/schema';
import { useI18n } from '@/i18n/use-i18n';
import { getContextSnapshot } from '@/services/context-bridge';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Badge, Button, Surface } from '@/ui';
import { clearPipelineCache } from '@/widgets/declarative/data-pipeline';
import { formatBytes, utf8ByteLength } from './debug-diagnostics';

const DECL_KV_PREFIX = 'omt:l2:decl-kv:';

function formatEventTime(ts: number): string {
  const date = new Date(ts);
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function readDeclarativeKvStats(): { count: number; bytes: number } {
  if (typeof localStorage === 'undefined') return { count: 0, bytes: 0 };
  let count = 0;
  let bytes = 0;
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key?.startsWith(DECL_KV_PREFIX)) continue;
      count += 1;
      bytes += utf8ByteLength(localStorage.getItem(key) ?? '');
    }
  } catch {
    return { count: 0, bytes: 0 };
  }
  return { count, bytes };
}

export function DebugSandboxTab() {
  const { t } = useI18n('debug');
  const desktopItems = useSettingsStore((s) => s.layout.desktopItems);
  const developer = useSettingsStore((s) => s.developer);

  const [events, setEvents] = useState<readonly SandboxAuditEvent[]>(() =>
    getSandboxEvents(),
  );
  const [cacheNotice, setCacheNotice] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    setEvents(getSandboxEvents());
    return subscribeSandboxEvents(() => setEvents(getSandboxEvents()));
  }, []);

  const declCount = useMemo(
    () => desktopItems.filter((item) => item.kind === 'declarative').length,
    [desktopItems],
  );
  const sandboxCount = useMemo(
    () => desktopItems.filter((item) => item.kind === 'sandbox-js').length,
    [desktopItems],
  );
  const kvStats = useMemo(() => {
    void refreshTick;
    return readDeclarativeKvStats();
  }, [refreshTick]);
  const ctxSnap = useMemo(() => {
    void refreshTick;
    return getContextSnapshot();
  }, [refreshTick]);

  const violationCount = useMemo(
    () => events.filter((ev) => ev.kind === 'violation').length,
    [events],
  );

  const handleFlushPipelineCache = () => {
    clearPipelineCache();
    setRefreshTick((n) => n + 1);
    setCacheNotice(t('debug.sandbox.cacheCleared'));
  };

  const bridgeSummary = [
    ctxSnap.weather ? 'weather' : null,
    ctxSnap.calendar ? 'calendar' : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="flex flex-col gap-3">
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {t('debug.sandbox.pipelineTitle')}
          </span>
          <Button variant="secondary" size="sm" pill onClick={handleFlushPipelineCache}>
            <ArrowClockwise size={12} aria-hidden="true" />
            {t('debug.sandbox.clearCache')}
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <Surface
            variant="default"
            rounded="control"
            className="flex flex-col gap-0.5 px-2.5 py-2"
          >
            <span
              className="text-[10px] uppercase"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {t('debug.sandbox.declWidgets')}
            </span>
            <span className="tabular-nums font-mono text-xs font-semibold">
              {declCount} · {sandboxCount} JS
            </span>
          </Surface>

          <Surface
            variant="default"
            rounded="control"
            className="flex flex-col gap-0.5 px-2.5 py-2"
          >
            <span
              className="text-[10px] uppercase"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {t('debug.sandbox.kvEntries')}
            </span>
            <span className="tabular-nums font-mono text-xs font-semibold">
              {kvStats.count} keys · {formatBytes(kvStats.bytes)}
            </span>
          </Surface>

          <Surface
            variant="default"
            rounded="control"
            className="col-span-2 flex items-center justify-between gap-2 px-2.5 py-1.5"
          >
            <span
              className="text-[10px] uppercase"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {t('debug.sandbox.contextBridge')}
            </span>
            <span className="truncate font-mono text-[11px] font-medium">
              {bridgeSummary || 'idle'} · {developer.securityLevel}
            </span>
          </Surface>
        </div>

        {cacheNotice ? (
          <div role="status">
            <Badge tone="primary" size="sm">
              {cacheNotice}
            </Badge>
          </div>
        ) : null}
      </section>

      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <ShieldWarning
              size={13}
              aria-hidden="true"
              style={{
                color: violationCount > 0 ? 'var(--omt-danger)' : 'var(--omt-primary)',
              }}
            />
            <span
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {t('dev.rpcLog')}
            </span>
            {violationCount > 0 ? (
              <Badge tone="danger" size="sm">
                {t('debug.sandbox.violations', { count: violationCount })}
              </Badge>
            ) : null}
          </div>
          <Button
            variant="secondary"
            size="sm"
            pill
            onClick={clearSandboxEvents}
            disabled={events.length === 0}
          >
            <Trash size={12} aria-hidden="true" />
            {t('dev.clearLogs')}
          </Button>
        </div>

        {events.length === 0 ? (
          <p
            className="py-4 text-center text-xs"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {t('dev.noRpcLogs')}
          </p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {events.slice(0, 40).map((ev) => (
              <li key={ev.id}>
                <Surface
                  variant="default"
                  rounded="control"
                  className="flex flex-col gap-1 px-2.5 py-1.5 text-[11px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <Badge
                        size="sm"
                        tone={
                          ev.kind === 'violation'
                            ? 'danger'
                            : ev.kind === 'rpc-error'
                              ? 'secondary'
                              : 'primary'
                        }
                      >
                        {ev.kind}
                      </Badge>
                      <code className="truncate font-mono text-[10px] font-semibold">
                        {ev.method}
                      </code>
                    </div>
                    <time
                      className="tabular-nums shrink-0 font-mono text-[10px]"
                      style={{ color: 'var(--omt-on-surface-variant)' }}
                    >
                      {formatEventTime(ev.timestamp)}
                    </time>
                  </div>
                  <p
                    className="break-words font-mono text-[10px]"
                    style={{ color: 'var(--omt-on-surface-variant)' }}
                  >
                    [{ev.instanceId}] {ev.detail}
                  </p>
                </Surface>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
