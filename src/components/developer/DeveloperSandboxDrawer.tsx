import {
  Power,
  ShieldCheck,
  ShieldWarning,
  Terminal,
  Trash,
  X,
} from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import {
  clearSandboxEvents,
  evaluateSandboxPolicy,
  getSandboxEvents,
  type SandboxAuditEvent,
  subscribeSandboxEvents,
} from '@/developer/schema';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Badge, Button, Drawer, IconButton, Surface } from '@/ui';

export interface DeveloperSandboxDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function DeveloperSandboxDrawer({ open, onClose }: DeveloperSandboxDrawerProps) {
  const { t, resolvedLocale } = useI18n('debug');
  const developer = useSettingsStore((s) => s.developer);
  const desktopItems = useSettingsStore((s) => s.layout.desktopItems);
  const resetDeveloperOptions = useSettingsStore((s) => s.resetDeveloperOptions);
  const removeDesktopItem = useSettingsStore((s) => s.removeDesktopItem);

  const [events, setEvents] = useState<readonly SandboxAuditEvent[]>(() =>
    getSandboxEvents(),
  );

  useEffect(() => {
    if (!open) return;
    setEvents(getSandboxEvents());
    return subscribeSandboxEvents(() => {
      setEvents(getSandboxEvents());
    });
  }, [open]);

  const sandboxItems = desktopItems.filter((item) => item.kind === 'sandbox-js');

  return (
    <Drawer
      open={open}
      onClose={onClose}
      side="right"
      ariaLabel={t('dev.drawerTitle')}
      className="gap-4 p-5"
    >
      <header className="flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Terminal
            size={18}
            weight="duotone"
            aria-hidden="true"
            style={{ color: 'var(--omt-primary)' }}
          />
          <h2 className="text-base font-semibold">{t('dev.drawerTitle')}</h2>
          <Badge tone={developer.enabled ? 'danger' : 'secondary'}>
            {developer.securityLevel}
          </Badge>
        </div>
        <IconButton size="sm" pill aria-label={t('dev.close')} onClick={onClose}>
          <X size={16} weight="bold" aria-hidden="true" />
        </IconButton>
      </header>

      <div className="flex shrink-0 items-center justify-between gap-2">
        <Button size="sm" variant="danger" pill onClick={resetDeveloperOptions}>
          <Power size={13} weight="bold" aria-hidden="true" />
          {t('dev.killSwitch')}
        </Button>
        <Button size="sm" variant="secondary" pill onClick={clearSandboxEvents}>
          {t('dev.clearLogs')}
        </Button>
      </div>

      <section className="flex shrink-0 flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('dev.activeSandboxes')} ({sandboxItems.length})
        </h3>
        {sandboxItems.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
            {t('dev.noSandboxes')}
          </p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {sandboxItems.map((item) => {
              const policy = evaluateSandboxPolicy(
                developer,
                item.manifest.source.kind,
              );
              const title =
                resolvedLocale === 'zh-CN'
                  ? item.manifest.name.zh
                  : item.manifest.name.en;
              return (
                <li key={item.id}>
                  <Surface
                    variant="default"
                    rounded="control"
                    className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {policy.allowed ? (
                        <ShieldCheck
                          size={14}
                          style={{ color: 'var(--omt-primary)' }}
                        />
                      ) : (
                        <ShieldWarning
                          size={14}
                          style={{ color: 'var(--omt-danger)' }}
                        />
                      )}
                      <span className="truncate font-medium">{title}</span>
                      <Badge tone={policy.allowed ? 'primary' : 'secondary'}>
                        {policy.allowed ? 'ACTIVE' : 'DORMANT'}
                      </Badge>
                    </div>
                    <IconButton
                      size="sm"
                      aria-label={`Remove ${title}`}
                      onClick={() => removeDesktopItem(item.id)}
                    >
                      <Trash size={12} aria-hidden="true" />
                    </IconButton>
                  </Surface>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="flex min-h-0 flex-1 flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('dev.rpcLog')} ({events.length})
        </h3>
        <div className="omt-scroll min-h-0 flex-1 overflow-y-auto">
          {events.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
              {t('dev.noRpcLogs')}
            </p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {events.map((ev) => (
                <li
                  key={ev.id}
                  className="rounded-lg p-2 text-[11px]"
                  style={{ backgroundColor: 'var(--omt-surface-low)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold">{ev.method}</span>
                    <Badge
                      tone={
                        ev.kind === 'violation'
                          ? 'danger'
                          : ev.kind === 'rpc-error'
                            ? 'tertiary'
                            : 'secondary'
                      }
                    >
                      {ev.kind}
                    </Badge>
                  </div>
                  <p
                    className="mt-0.5 truncate"
                    style={{ color: 'var(--omt-on-surface-variant)' }}
                  >
                    {ev.instanceId}: {ev.detail}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </Drawer>
  );
}

export default DeveloperSandboxDrawer;
