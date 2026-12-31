import { ArrowSquareOut, Sparkle, X } from '@phosphor-icons/react';
import { useI18n } from '@/i18n/use-i18n';
import type { UpdateCheckResult } from '@/marketplace/update-checker';
import { IconButton, Surface } from '@/ui';
import { RELEASES_URL } from '@/utils/feedback-builder';

export const DISMISSED_UPDATE_VERSION_KEY = 'omt:dismissed-update-version';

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

export function UpdateNoticeBanner({ update, onDismiss }: UpdateNoticeBannerProps) {
  const { t } = useI18n('help');
  const releaseUrl = update.manifest?.releaseUrl ?? RELEASES_URL;
  const chromeStoreUrl =
    update.channelAdvice === 'chrome-store'
      ? (update.manifest?.channels?.chrome?.storeUrl ?? null)
      : null;

  const handleDismiss = () => {
    dismissUpdateVersion(update.latestVersion);
    onDismiss();
  };

  return (
    <div
      role="status"
      data-omt-chrome="true"
      className="omt-z-inspector fixed top-4 right-4 w-[min(90vw,22rem)]"
    >
      <Surface
        variant="default"
        rounded="card"
        className="flex items-start gap-2.5 border p-3 shadow-lg"
      >
        <Sparkle
          size={18}
          weight="fill"
          className="mt-0.5 shrink-0"
          style={{ color: 'var(--omt-primary)' }}
          aria-hidden="true"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p
            className="text-xs font-semibold leading-tight"
            style={{ color: 'var(--omt-on-surface)' }}
          >
            {t('help.about.updateAvailable', { version: update.latestVersion })}
          </p>
          {update.edgeReviewing ? (
            <p
              className="text-[11px] leading-relaxed"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {t('help.about.edgeReviewing')}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px]">
            <a
              href={releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium underline"
              style={{ color: 'var(--omt-primary)' }}
            >
              {t('help.about.viewRelease')}
              <ArrowSquareOut size={11} aria-hidden="true" />
            </a>
            {chromeStoreUrl ? (
              <a
                href={chromeStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium underline"
                style={{ color: 'var(--omt-primary)' }}
              >
                {t('help.about.chromeStoreOption')}
                <ArrowSquareOut size={11} aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </div>
        <IconButton
          size="sm"
          variant="ghost"
          pill
          onClick={handleDismiss}
          aria-label={t('help.about.dismissUpdate')}
        >
          <X size={12} weight="bold" aria-hidden="true" />
        </IconButton>
      </Surface>
    </div>
  );
}
