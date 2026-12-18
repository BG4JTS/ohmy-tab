import {
  Bug,
  Plus,
  Power,
  ShieldCheck,
  ShieldWarning,
  Terminal,
  Trash,
} from '@phosphor-icons/react';
import { type FormEvent, useEffect, useState } from 'react';
import {
  type DeveloperSecurityLevel,
  syncWidgetBoundsDebugAttribute,
} from '@/developer/schema';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Badge, Button, IconButton, Input, Surface } from '@/ui';

export interface DeveloperOptionsTabProps {
  onOpenSandboxDrawer?: () => void;
}

const LEVELS: DeveloperSecurityLevel[] = [
  'disabled',
  'strict-local',
  'allowlisted',
  'experimental',
];

export function DeveloperOptionsTab({ onOpenSandboxDrawer }: DeveloperOptionsTabProps) {
  const { t } = useI18n('debug');
  const developer = useSettingsStore((s) => s.developer);
  const ecosystem = useSettingsStore((s) => s.ecosystem);
  const setDeveloperEnabled = useSettingsStore((s) => s.setDeveloperEnabled);
  const setDeveloperSecurityLevel = useSettingsStore(
    (s) => s.setDeveloperSecurityLevel,
  );
  const updateDeveloperOptions = useSettingsStore((s) => s.updateDeveloperOptions);
  const resetDeveloperOptions = useSettingsStore((s) => s.resetDeveloperOptions);
  const updateEcosystemEndpoints = useSettingsStore((s) => s.updateEcosystemEndpoints);
  const addLanAllowlistEntry = useSettingsStore((s) => s.addLanAllowlistEntry);
  const removeLanAllowlistEntry = useSettingsStore((s) => s.removeLanAllowlistEntry);

  const [lanDraft, setLanDraft] = useState('');
  const [lanError, setLanError] = useState<string | null>(null);

  useEffect(() => {
    syncWidgetBoundsDebugAttribute(developer.showWidgetBoundsDebug);
  }, [developer.showWidgetBoundsDebug]);

  const handleAddLan = (e: FormEvent) => {
    e.preventDefault();
    const res = addLanAllowlistEntry(lanDraft);
    if (!res.ok) {
      setLanError(res.error ?? 'Invalid entry');
      return;
    }
    setLanDraft('');
    setLanError(null);
  };

  const toggles: Array<{
    key:
      | 'allowStorageRpc'
      | 'allowNetworkProxy'
      | 'suspendOnBackground'
      | 'enableRpcInspector'
      | 'showWidgetBoundsDebug'
      | 'showSandboxSecurityBadge';
    label: string;
    disabled?: boolean;
  }> = [
    {
      key: 'allowStorageRpc',
      label: t('dev.toggle.storageRpc'),
      disabled: !developer.enabled,
    },
    {
      key: 'allowNetworkProxy',
      label: t('dev.toggle.networkProxy'),
      disabled:
        !developer.enabled ||
        developer.securityLevel === 'strict-local' ||
        developer.securityLevel === 'disabled',
    },
    {
      key: 'suspendOnBackground',
      label: t('dev.toggle.suspendBg'),
    },
    {
      key: 'enableRpcInspector',
      label: t('dev.toggle.rpcInspector'),
      disabled: !developer.enabled,
    },
    {
      key: 'showWidgetBoundsDebug',
      label: t('dev.toggle.widgetBounds'),
    },
    {
      key: 'showSandboxSecurityBadge',
      label: t('dev.toggle.securityBadge'),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <Surface
        variant="default"
        rounded="control"
        className="flex flex-col gap-3 p-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {developer.enabled ? (
              <ShieldWarning
                size={18}
                weight="duotone"
                style={{ color: 'var(--omt-danger)' }}
              />
            ) : (
              <ShieldCheck
                size={18}
                weight="duotone"
                style={{ color: 'var(--omt-primary)' }}
              />
            )}
            <span className="text-sm font-semibold">{t('dev.title')}</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={developer.enabled}
            aria-label={t('dev.title')}
            onClick={() => setDeveloperEnabled(!developer.enabled)}
            className="omt-focus-ring relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors"
            style={{
              backgroundColor: developer.enabled
                ? 'var(--omt-primary)'
                : 'var(--omt-outline-variant)',
            }}
          >
            <span
              aria-hidden="true"
              className="block h-4 w-4 rounded-full transition-transform"
              style={{
                backgroundColor: developer.enabled
                  ? 'var(--omt-on-primary)'
                  : 'var(--omt-on-surface)',
                transform: developer.enabled ? 'translateX(24px)' : 'translateX(4px)',
              }}
            />
          </button>
        </div>

        <p
          className="text-xs leading-relaxed"
          style={{ color: 'var(--omt-on-surface-variant)' }}
        >
          {t('dev.subtitle')}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="danger"
            pill
            onClick={() => {
              resetDeveloperOptions();
              syncWidgetBoundsDebugAttribute(false);
            }}
          >
            <Power size={13} weight="bold" aria-hidden="true" />
            {t('dev.killSwitch')}
          </Button>
          {onOpenSandboxDrawer ? (
            <Button size="sm" variant="tonal" pill onClick={onOpenSandboxDrawer}>
              <Terminal size={13} aria-hidden="true" />
              {t('dev.openDrawer')}
            </Button>
          ) : null}
        </div>
      </Surface>

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('dev.securityLevel')}
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {LEVELS.map((level) => {
            const active = developer.securityLevel === level;
            return (
              <button
                key={level}
                type="button"
                aria-pressed={active}
                onClick={() => setDeveloperSecurityLevel(level)}
                className={`omt-btn flex-col items-start gap-1 p-2.5 text-left text-xs ${
                  active ? 'omt-btn-tonal' : 'omt-btn-secondary'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="font-semibold">{t(`dev.level.${level}`)}</span>
                  {active ? <Badge tone="primary">ON</Badge> : null}
                </div>
                <span className="text-[11px] font-normal opacity-80">
                  {t(`dev.level.${level}.desc`)}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('dev.switches')}
        </h3>
        <div className="flex flex-col gap-1.5">
          {toggles.map((item) => {
            const checked = developer[item.key];
            return (
              <Surface
                key={item.key}
                variant="default"
                rounded="control"
                className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
              >
                <span className={item.disabled ? 'opacity-50' : ''}>{item.label}</span>
                <button
                  type="button"
                  role="switch"
                  disabled={item.disabled}
                  aria-checked={checked}
                  aria-label={item.label}
                  onClick={() => updateDeveloperOptions({ [item.key]: !checked })}
                  className="omt-focus-ring relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                  style={{
                    backgroundColor: checked
                      ? 'var(--omt-primary)'
                      : 'var(--omt-outline-variant)',
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="block h-3.5 w-3.5 rounded-full transition-transform"
                    style={{
                      backgroundColor: checked
                        ? 'var(--omt-on-primary)'
                        : 'var(--omt-on-surface)',
                      transform: checked ? 'translateX(19px)' : 'translateX(3px)',
                    }}
                  />
                </button>
              </Surface>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <div className="flex items-center gap-1.5">
          <Bug size={14} aria-hidden="true" style={{ color: 'var(--omt-primary)' }} />
          <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
            {t('dev.ecosystem')}
          </h3>
        </div>
        <div className="flex flex-col gap-2">
          <Input
            size="sm"
            value={ecosystem.rsshubBaseUrl}
            onChange={(e) =>
              updateEcosystemEndpoints({ rsshubBaseUrl: e.target.value })
            }
            placeholder="RSSHub Base URL (https://rsshub.app)"
          />
          <Input
            size="sm"
            value={ecosystem.dailyHotBaseUrl}
            onChange={(e) =>
              updateEcosystemEndpoints({ dailyHotBaseUrl: e.target.value })
            }
            placeholder="DailyHot Base URL (https://api-hot.imsyy.top)"
          />
          <Input
            size="sm"
            value={ecosystem.iconCdnBaseUrl}
            onChange={(e) =>
              updateEcosystemEndpoints({ iconCdnBaseUrl: e.target.value })
            }
            placeholder="Icon CDN Mirror (https://cdn.jsdelivr.net)"
          />
        </div>

        <form onSubmit={handleAddLan} className="mt-1 flex items-center gap-1.5">
          <Input
            size="sm"
            value={lanDraft}
            onChange={(e) => setLanDraft(e.target.value)}
            placeholder={t('dev.lanPlaceholder')}
            className="min-w-0 flex-1"
          />
          <IconButton
            type="submit"
            size="sm"
            variant="tonal"
            aria-label={t('dev.lanAdd')}
          >
            <Plus size={14} weight="bold" aria-hidden="true" />
          </IconButton>
        </form>
        {lanError ? (
          <p className="text-[11px]" style={{ color: 'var(--omt-danger)' }}>
            {lanError}
          </p>
        ) : null}
        {ecosystem.lanAllowlist.length > 0 ? (
          <ul className="flex flex-col gap-1">
            {ecosystem.lanAllowlist.map((entry) => (
              <li
                key={entry}
                className="flex items-center justify-between rounded-lg px-2.5 py-1 text-xs"
                style={{ backgroundColor: 'var(--omt-surface-low)' }}
              >
                <span className="font-mono">{entry}</span>
                <IconButton
                  size="sm"
                  aria-label={`Remove ${entry}`}
                  onClick={() => removeLanAllowlistEntry(entry)}
                >
                  <Trash size={12} aria-hidden="true" />
                </IconButton>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}

export default DeveloperOptionsTab;
