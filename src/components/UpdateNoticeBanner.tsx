import { ArrowSquareOut, ShieldWarning, Sparkle, X } from '@phosphor-icons/react';
import { useI18n } from '@/i18n/use-i18n';
import type {
  RemoteAnnouncement,
  UpdateCheckResult,
} from '@/marketplace/update-checker';
import { IconButton, Surface } from '@/ui';
import { RELEASES_URL } from '@/utils/feedback-builder';

export const DISMISSED_UPDATE_VERSION_KEY = 'omt:dismissed-update-version';
export const DISMISSED_ANNOUNCEMENT_KEY = 'omt:dismissed-announcement-ids';

export function isAnnouncementDismissed(id: string): boolean {
  try {
    const ids = JSON.parse(localStorage.getItem(DISMISSED_ANNOUNCEMENT_KEY) ?? '[]');
    return Array.isArray(ids) && ids.includes(id);
  } catch {
    return false;
  }
}

export function dismissAnnouncement(id: string): void {
  try {
    const raw = JSON.parse(localStorage.getItem(DISMISSED_ANNOUNCEMENT_KEY) ?? '[]');
    const list = Array.isArray(raw) ? raw.filter((v) => typeof v === 'string') : [];
    if (!list.includes(id)) list.push(id);
    localStorage.setItem(DISMISSED_ANNOUNCEMENT_KEY, JSON.stringify(list.slice(-20)));
  } catch {
    // Ignore storage quota errors
  }
}

export function isUpdateVersionDismissed(version: string): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    return localStorage.getItem(DISMISSED_UPDATE_VERSION_KEY) === version;
  } catch {
    return false;
  }
}

export function dismissUpdateVersion(version: string): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(DISMISSED_UPDATE_VERSION_KEY, version);
  } catch {
    // Ignore storage quota errors
  }
}

interface UpdateNoticeBannerProps {
  update: UpdateCheckResult;
  onDismiss: () => void;
}

function NoticeLink({
  href,
  label,
  color,
}: {
  href: string;
  label: string;
  color: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex w-fit items-center gap-1 font-medium underline"
      style={{ color }}
    >
      {label}
      <ArrowSquareOut size={11} aria-hidden="true" />
    </a>
  );
}

function NoticeBannerShell({
  role,
  positionClass,
  borderColor,
  icon,
  dismissLabel,
  onDismiss,
  children,
}: {
  role: 'status' | 'alert';
  positionClass: string;
  borderColor?: string;
  icon: React.ReactNode;
  dismissLabel: string;
  onDismiss: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      role={role}
      data-omt-chrome="true"
      className={`omt-z-inspector fixed top-4 ${positionClass}`}
    >
      <Surface
        variant="default"
        rounded="card"
        className="flex items-start gap-2.5 border p-3 shadow-lg"
        style={borderColor ? { borderColor } : undefined}
      >
        {icon}
        <div className="flex min-w-0 flex-1 flex-col gap-1 text-[11px]">{children}</div>
        <IconButton
          size="sm"
          variant="ghost"
          pill
          onClick={onDismiss}
          aria-label={dismissLabel}
        >
          <X size={12} weight="bold" aria-hidden="true" />
        </IconButton>
      </Surface>
    </div>
  );
}

export function UpdateNoticeBanner({ update, onDismiss }: UpdateNoticeBannerProps) {
  const { t } = useI18n('help');
  const releaseUrl = update.manifest?.releaseUrl ?? RELEASES_URL;
  const chromeStoreUrl =
    update.channelAdvice === 'chrome-store'
      ? (update.manifest?.channels?.chrome?.storeUrl ?? null)
      : null;

  return (
    <NoticeBannerShell
      role="status"
      positionClass="right-4 w-[min(90vw,22rem)]"
      icon={
        <Sparkle
          size={18}
          weight="fill"
          className="mt-0.5 shrink-0"
          style={{ color: 'var(--omt-primary)' }}
          aria-hidden="true"
        />
      }
      dismissLabel={t('help.about.dismissUpdate')}
      onDismiss={() => {
        dismissUpdateVersion(update.latestVersion);
        onDismiss();
      }}
    >
      <p
        className="text-xs font-semibold leading-tight"
        style={{ color: 'var(--omt-on-surface)' }}
      >
        {t('help.about.updateAvailable', { version: update.latestVersion })}
      </p>
      {update.edgeReviewing ? (
        <p
          className="leading-relaxed"
          style={{ color: 'var(--omt-on-surface-variant)' }}
        >
          {t('help.about.edgeReviewing')}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3 pt-0.5">
        <NoticeLink
          href={releaseUrl}
          label={t('help.about.viewRelease')}
          color="var(--omt-primary)"
        />
        {chromeStoreUrl ? (
          <NoticeLink
            href={chromeStoreUrl}
            label={t('help.about.chromeStoreOption')}
            color="var(--omt-primary)"
          />
        ) : null}
      </div>
    </NoticeBannerShell>
  );
}

interface EmergencyNoticeBannerProps {
  announcement: RemoteAnnouncement;
  onDismiss: () => void;
}

export function EmergencyNoticeBanner({
  announcement: ann,
  onDismiss,
}: EmergencyNoticeBannerProps) {
  const { t, resolvedLocale } = useI18n('help');
  const isZh = resolvedLocale.startsWith('zh');
  const isCritical = ann.severity === 'critical';
  const accent = isCritical
    ? 'var(--omt-danger)'
    : ann.severity === 'warning'
      ? 'var(--omt-tertiary)'
      : 'var(--omt-primary)';
  const titleKey = isCritical
    ? 'help.about.emergencyTitle'
    : ann.severity === 'warning'
      ? 'help.about.warningTitle'
      : 'help.about.noticeTitle';
  const actionLabel = ann.actionLabel
    ? isZh
      ? ann.actionLabel.zh
      : ann.actionLabel.en
    : t('help.about.viewDetails');

  return (
    <NoticeBannerShell
      role={isCritical ? 'alert' : 'status'}
      positionClass="left-4 w-[min(90vw,24rem)]"
      borderColor={isCritical ? accent : undefined}
      icon={
        <ShieldWarning
          size={18}
          weight="regular"
          className="mt-0.5 shrink-0"
          style={{ color: accent }}
          aria-hidden="true"
        />
      }
      dismissLabel={t('help.about.dismissNotice')}
      onDismiss={() => {
        dismissAnnouncement(ann.id);
        onDismiss();
      }}
    >
      <p className="text-xs font-semibold leading-tight" style={{ color: accent }}>
        {t(titleKey)}
      </p>
      <p className="leading-relaxed" style={{ color: 'var(--omt-on-surface)' }}>
        {isZh ? ann.text.zh : ann.text.en}
      </p>
      {ann.actionUrl ? (
        <NoticeLink href={ann.actionUrl} label={actionLabel} color={accent} />
      ) : null}
    </NoticeBannerShell>
  );
}
