import { ArrowClockwise, Trash } from '@phosphor-icons/react';
import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import { useDebugStore } from '@/stores/use-debug-store';
import { L1_SNAPSHOT_STORAGE_KEY } from '@/themes/types';
import { Badge, Button, Surface } from '@/ui';
import type { OptionalPermissionName } from '@/utils/browser-permissions';
import {
  collectStorageAndPermissionsReport,
  formatBytes,
  type StorageAndPermissionsReport,
} from './debug-diagnostics';

const OPTIONAL_PERMISSIONS: readonly OptionalPermissionName[] = [
  'bookmarks',
  'topSites',
  'favicon',
];

export function DebugStorageTab() {
  const { t } = useI18n('debug');
  const log = useDebugStore((s) => s.log);
  const [report, setReport] = useState<StorageAndPermissionsReport | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const next = await collectStorageAndPermissionsReport();
    setReport(next);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleClearL1Snapshot = () => {
    try {
      localStorage.removeItem(L1_SNAPSHOT_STORAGE_KEY);
      log('warn', 'storage', `Cleared L1 snapshot (${L1_SNAPSHOT_STORAGE_KEY})`);
      void refresh();
    } catch {
      // Ignore restricted storage contexts
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-[11px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--omt-on-surface-variant)' }}
        >
          {t('debug.storage.summary')}
        </span>
        <div className="flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            pill
            onClick={handleClearL1Snapshot}
            title={t('debug.storage.clearL1')}
          >
            <Trash size={12} aria-hidden="true" />
            {t('debug.storage.clearL1')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            pill
            onClick={() => void refresh()}
            disabled={loading}
          >
            <ArrowClockwise size={12} aria-hidden="true" />
            {t('debug.action.refresh')}
          </Button>
        </div>
      </div>

      {report ? (
        <>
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
                L1 localStorage
              </span>
              <span className="tabular-nums font-mono text-xs font-semibold">
                {report.localStorageEntries.length} keys ·{' '}
                {formatBytes(report.localStorageTotalBytes)}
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
                L2 Settings (
                {report.hasExtensionStorage ? 'chrome.storage' : 'fallback'})
              </span>
              <span className="tabular-nums font-mono text-xs font-semibold">
                {formatBytes(report.settingsPayloadBytes)}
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
                L3 Media ({report.library.opfsSupported ? 'OPFS+IDB' : 'IDB'})
              </span>
              <span className="tabular-nums font-mono text-xs font-semibold">
                {report.library.count} items · {formatBytes(report.library.totalBytes)}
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
                {t('debug.storage.quota')}
              </span>
              <span className="tabular-nums font-mono text-xs font-semibold">
                {report.quotaEstimate?.usage !== undefined
                  ? `${formatBytes(report.quotaEstimate.usage)} / ${formatBytes(report.quotaEstimate.quota ?? 0)}`
                  : 'N/A'}
              </span>
            </Surface>
          </div>

          <section className="flex flex-col gap-1.5">
            <h4
              className="text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {t('debug.storage.permissions')}
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {OPTIONAL_PERMISSIONS.map((perm) => (
                <Badge
                  key={perm}
                  tone={report.permissions[perm] ? 'primary' : 'secondary'}
                >
                  {perm}:{' '}
                  {report.permissions[perm]
                    ? t('debug.storage.granted')
                    : t('debug.storage.notGranted')}
                </Badge>
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-1.5">
            <h4
              className="text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {t('debug.storage.keys')}
            </h4>
            {report.localStorageEntries.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
                {t('debug.storage.empty')}
              </p>
            ) : (
              <ul className="flex flex-col gap-1">
                {report.localStorageEntries.map((entry) => (
                  <li key={entry.key}>
                    <Surface
                      variant="default"
                      rounded="control"
                      className="flex flex-col gap-0.5 px-2.5 py-1.5 text-[11px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <code className="truncate font-mono font-semibold">
                          {entry.key}
                        </code>
                        <span
                          className="tabular-nums shrink-0 font-mono text-[10px]"
                          style={{ color: 'var(--omt-on-surface-variant)' }}
                        >
                          {formatBytes(entry.bytes)}
                        </span>
                      </div>
                      <code
                        className="truncate font-mono text-[10px]"
                        style={{ color: 'var(--omt-on-surface-variant)' }}
                      >
                        {entry.preview}
                      </code>
                    </Surface>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
