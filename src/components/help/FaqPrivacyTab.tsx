import { CheckCircle, Globe, ShieldCheck } from '@phosphor-icons/react';
import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import { Badge, Button, Surface } from '@/ui';
import {
  getAllGrantedPermissions,
  hasOptionalPermission,
  type OptionalPermissionName,
  removeOptionalOriginPermission,
  removeOptionalPermission,
} from '@/utils/browser-permissions';

const OPTIONAL_PERM_KEYS: readonly {
  name: OptionalPermissionName;
  labelKey:
    | 'help.privacy.perm.bookmarks'
    | 'help.privacy.perm.topSites'
    | 'help.privacy.perm.favicon';
}[] = [
  { name: 'bookmarks', labelKey: 'help.privacy.perm.bookmarks' },
  { name: 'topSites', labelKey: 'help.privacy.perm.topSites' },
  { name: 'favicon', labelKey: 'help.privacy.perm.favicon' },
];

const FAQ_ITEMS = [
  { q: 'help.faq.q1', a: 'help.faq.a1' },
  { q: 'help.faq.q2', a: 'help.faq.a2' },
  { q: 'help.faq.q3', a: 'help.faq.a3' },
  { q: 'help.faq.q4', a: 'help.faq.a4' },
  { q: 'help.faq.q5', a: 'help.faq.a5' },
  { q: 'help.faq.q6', a: 'help.faq.a6' },
] as const;

export function FaqPrivacyTab() {
  const { t } = useI18n('help');
  const [permStatus, setPermStatus] = useState<Record<OptionalPermissionName, boolean>>(
    {
      bookmarks: false,
      topSites: false,
      favicon: false,
    },
  );
  const [origins, setOrigins] = useState<string[]>([]);

  const refreshPermissions = useCallback(async () => {
    const [bookmarks, topSites, favicon, all] = await Promise.all([
      hasOptionalPermission('bookmarks'),
      hasOptionalPermission('topSites'),
      hasOptionalPermission('favicon'),
      getAllGrantedPermissions(),
    ]);
    setPermStatus({ bookmarks, topSites, favicon });
    setOrigins(all.origins);
  }, []);

  useEffect(() => {
    void refreshPermissions();
  }, [refreshPermissions]);

  const handleRevokePerm = async (name: OptionalPermissionName) => {
    await removeOptionalPermission(name);
    await refreshPermissions();
  };

  const handleRevokeOrigin = async (origin: string) => {
    await removeOptionalOriginPermission(origin);
    await refreshPermissions();
  };

  const handleRevokeAllOrigins = async () => {
    await Promise.all(origins.map((origin) => removeOptionalOriginPermission(origin)));
    await refreshPermissions();
  };

  return (
    <div className="omt-scroll flex max-h-[58dvh] flex-col gap-5 overflow-y-auto pr-1">
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center gap-2">
          <ShieldCheck
            size={16}
            weight="duotone"
            aria-hidden="true"
            style={{ color: 'var(--omt-primary)' }}
          />
          <h3 className="text-xs font-semibold uppercase tracking-wider opacity-80">
            {t('help.privacy.sectionTitle')}
          </h3>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Badge tone="primary" size="sm">
            <CheckCircle size={12} weight="fill" aria-hidden="true" />
            {t('help.privacy.badgeZeroTelemetry')}
          </Badge>
          <Badge tone="secondary" size="sm">
            {t('help.privacy.badgeNoBackground')}
          </Badge>
          <Badge tone="secondary" size="sm">
            {t('help.privacy.badgeMinimalPerms')}
          </Badge>
        </div>

        <div className="flex flex-col gap-1.5">
          <span
            className="text-xs font-medium"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {t('help.privacy.optionalPermsTitle')}
          </span>
          {OPTIONAL_PERM_KEYS.map((item) => {
            const granted = permStatus[item.name];
            return (
              <Surface
                key={item.name}
                variant="default"
                rounded="control"
                className="flex items-center justify-between gap-2 px-3 py-2"
              >
                <span className="text-xs">{t(item.labelKey)}</span>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge tone={granted ? 'primary' : 'secondary'} size="sm">
                    {granted ? t('help.privacy.granted') : t('help.privacy.notGranted')}
                  </Badge>
                  {granted ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      pill
                      onClick={() => void handleRevokePerm(item.name)}
                    >
                      {t('help.privacy.revoke')}
                    </Button>
                  ) : null}
                </div>
              </Surface>
            );
          })}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span
              className="flex items-center gap-1.5 text-xs font-medium"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              <Globe size={13} aria-hidden="true" />
              {t('help.privacy.originsTitle')}
            </span>
            {origins.length > 0 ? (
              <Button
                variant="ghost"
                size="sm"
                pill
                onClick={() => void handleRevokeAllOrigins()}
              >
                {t('help.privacy.revokeAllOrigins')}
              </Button>
            ) : null}
          </div>
          {origins.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
              {t('help.privacy.originsEmpty')}
            </p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {origins.map((origin) => (
                <Surface
                  key={origin}
                  variant="default"
                  rounded="control"
                  className="flex items-center justify-between gap-2 px-3 py-1.5"
                >
                  <code className="truncate font-mono text-[11px]">{origin}</code>
                  <Button
                    variant="ghost"
                    size="sm"
                    pill
                    onClick={() => void handleRevokeOrigin(origin)}
                  >
                    {t('help.privacy.revoke')}
                  </Button>
                </Surface>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-80">
          {t('help.faq.sectionTitle')}
        </h3>
        <div className="flex flex-col gap-1.5">
          {FAQ_ITEMS.map((item) => (
            <details
              key={item.q}
              className="rounded-xl px-3 py-2"
              style={{
                backgroundColor: 'var(--omt-surface-high)',
                border: '1px solid var(--omt-outline-variant)',
              }}
            >
              <summary className="cursor-pointer text-xs font-medium">
                {t(item.q)}
              </summary>
              <p
                className="mt-1.5 text-xs leading-relaxed"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                {t(item.a)}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
