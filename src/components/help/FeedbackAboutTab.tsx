import {
  ArrowSquareOut,
  Check,
  Copy,
  DownloadSimple,
  MagnifyingGlass,
} from '@phosphor-icons/react';
import { useEffect, useMemo, useState } from 'react';
import {
  buildSanitizedDiagnosticsReport,
  collectStorageAndPermissionsReport,
  getExtensionVersion,
  type StorageAndPermissionsReport,
} from '@/components/debug/debug-diagnostics';
import { useI18n } from '@/i18n/use-i18n';
import { checkForExtensionUpdate } from '@/marketplace/update-checker';
import { useDebugStore } from '@/stores/use-debug-store';
import { Badge, Button, Surface } from '@/ui';
import {
  buildBugReportIssueUrl,
  buildCompactDiagnosticsSummary,
  downloadSanitizedDiagnosticsJson,
  PRIVACY_URL,
  RELEASES_URL,
  REPO_URL,
} from '@/utils/feedback-builder';
import {
  setUpdatePreferences,
  shouldAutoCheckUpdates,
  shouldAutoShowWhatsNew,
} from '@/utils/onboarding-storage';
import { AiFeedbackCard } from './AiFeedbackCard';
import { GitHubFeedbackCard } from './GitHubFeedbackCard';

type UpdateState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'up-to-date' }
  | {
      status: 'available';
      version: string;
      url: string;
      edgeReviewing: boolean;
      chromeStoreUrl?: string | null;
    }
  | { status: 'error' };

export function FeedbackAboutTab({
  hasWhatsNew = false,
}: {
  hasWhatsNew?: boolean;
} = {}) {
  const { t } = useI18n('help');
  const logs = useDebugStore((s) => s.logs);
  const version = getExtensionVersion();
  const isStoreBuild =
    typeof __OMT_STORE_BUILD__ !== 'undefined' && __OMT_STORE_BUILD__;

  const [includeDiagnostics, setIncludeDiagnostics] = useState(true);
  const [storageReport, setStorageReport] =
    useState<StorageAndPermissionsReport | null>(null);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [updateState, setUpdateState] = useState<UpdateState>({ status: 'idle' });
  const [autoShowWhatsNew, setAutoShowWhatsNew] = useState(() =>
    shouldAutoShowWhatsNew(),
  );
  const [autoCheckUpdates, setAutoCheckUpdates] = useState(() =>
    shouldAutoCheckUpdates(),
  );

  useEffect(() => {
    let active = true;
    void collectStorageAndPermissionsReport().then((report) => {
      if (active) setStorageReport(report);
    });
    return () => {
      active = false;
    };
  }, []);

  const compactSummary = useMemo(
    () => buildCompactDiagnosticsSummary(storageReport),
    [storageReport],
  );

  const bugPreview = useMemo(
    () =>
      buildBugReportIssueUrl({
        includeDiagnostics,
        summary: compactSummary,
        target: 'github',
      }),
    [compactSummary, includeDiagnostics],
  );

  const portalPreview = useMemo(
    () =>
      buildBugReportIssueUrl({
        includeDiagnostics: true,
        summary: compactSummary,
        target: 'portal',
      }),
    [compactSummary],
  );

  const handleReportBug = async () => {
    if (includeDiagnostics) {
      const fullJson = buildSanitizedDiagnosticsReport(storageReport, logs);
      try {
        await navigator.clipboard?.writeText(fullJson);
        setFeedbackNotice(t('help.feedback.copiedBug'));
      } catch {
        setFeedbackNotice(t('help.feedback.clipboardError'));
      }
    }
    window.open(bugPreview.url, '_blank', 'noopener,noreferrer');
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard?.writeText(compactSummary);
      setFeedbackNotice(t('help.feedback.copiedSummary'));
    } catch {
      setFeedbackNotice(t('help.feedback.clipboardError'));
    }
  };

  const handleDownloadJson = () => {
    downloadSanitizedDiagnosticsJson(storageReport, logs);
    setFeedbackNotice(t('help.feedback.downloaded'));
  };

  const handleCheckUpdate = async () => {
    setUpdateState({ status: 'checking' });
    const res = await checkForExtensionUpdate(version, { forceRefresh: true });
    if (res.source === 'error') {
      setUpdateState({ status: 'error' });
    } else if (res.hasUpdate) {
      setUpdateState({
        status: 'available',
        version: res.latestVersion,
        url: res.manifest?.releaseUrl ?? RELEASES_URL,
        edgeReviewing: res.edgeReviewing,
        chromeStoreUrl:
          res.channelAdvice === 'chrome-store'
            ? (res.manifest?.channels?.chrome?.storeUrl ?? null)
            : null,
      });
    } else {
      setUpdateState({ status: 'up-to-date' });
    }
  };

  return (
    <div className="omt-scroll flex max-h-[58dvh] flex-col gap-4 overflow-y-auto pr-1">
      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider opacity-80">
              {t('help.feedback.title')}
            </h3>
            <Badge tone="secondary" size="sm">
              <Check size={11} weight="bold" aria-hidden="true" />
              {t('help.feedback.equalBadge')}
            </Badge>
          </div>
          <p
            className="text-xs leading-relaxed"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {t('help.feedback.desc')}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <AiFeedbackCard
            storageReport={storageReport}
            compactSummary={compactSummary}
            submitUrl={portalPreview.url}
            onNotice={setFeedbackNotice}
          />
          <GitHubFeedbackCard
            includeDiagnostics={includeDiagnostics}
            onToggleDiagnostics={setIncludeDiagnostics}
            compactSummary={compactSummary}
            truncated={bugPreview.truncated}
            onReportBug={() => void handleReportBug()}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            pill
            onClick={() => void handleCopySummary()}
          >
            <Copy size={13} aria-hidden="true" />
            {t('help.feedback.copySummary')}
          </Button>
          <Button variant="ghost" size="sm" pill onClick={handleDownloadJson}>
            <DownloadSimple size={13} aria-hidden="true" />
            {t('help.feedback.downloadJson')}
          </Button>
          {feedbackNotice ? (
            <p
              role="status"
              className="text-xs font-medium"
              style={{ color: 'var(--omt-primary)' }}
            >
              {feedbackNotice}
            </p>
          ) : null}
        </div>
      </section>

      <Surface
        variant="default"
        rounded="control"
        className="flex flex-col gap-3 p-3.5"
      >
        {hasWhatsNew ? (
          <div
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs"
            style={{
              backgroundColor: 'var(--omt-primary-container)',
              color: 'var(--omt-on-primary-container)',
            }}
          >
            <span>{t('help.about.whatsNewNotice', { version })}</span>
            <a
              href={RELEASES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium underline"
            >
              {t('help.about.viewRelease')}
              <ArrowSquareOut size={11} aria-hidden="true" />
            </a>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold">{t('help.about.title')}</span>
              <Badge tone="secondary" size="sm">
                {t('help.about.version', { version })}
              </Badge>
            </div>
            <span
              className="text-[11px]"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {t('help.about.license')}
            </span>
          </div>

          {!isStoreBuild ? (
            <Button
              variant="secondary"
              size="sm"
              pill
              disabled={updateState.status === 'checking'}
              onClick={() => void handleCheckUpdate()}
            >
              <MagnifyingGlass size={13} aria-hidden="true" />
              {updateState.status === 'checking'
                ? t('help.about.checking')
                : t('help.about.checkUpdate')}
            </Button>
          ) : (
            <Badge tone="secondary" size="sm">
              {t('help.about.storeAutoUpdate')}
            </Badge>
          )}
        </div>

        <div className="flex flex-col gap-1.5 text-[11px]">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={autoShowWhatsNew}
              onChange={(e) => {
                const next = e.target.checked;
                setAutoShowWhatsNew(next);
                setUpdatePreferences({ autoShowWhatsNew: next });
              }}
            />
            <span>{t('help.about.autoShowWhatsNew')}</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={autoCheckUpdates}
              onChange={(e) => {
                const next = e.target.checked;
                setAutoCheckUpdates(next);
                setUpdatePreferences({ autoCheckUpdates: next });
              }}
            />
            <span>{t('help.about.autoCheckUpdates')}</span>
          </label>
        </div>

        {updateState.status === 'up-to-date' ? (
          <p className="text-xs" style={{ color: 'var(--omt-primary)' }}>
            {t('help.about.upToDate')}
          </p>
        ) : updateState.status === 'available' ? (
          <div className="flex flex-col gap-1.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span style={{ color: 'var(--omt-primary)' }}>
                {t('help.about.updateAvailable', { version: updateState.version })}
              </span>
              <a
                href={updateState.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium underline"
                style={{ color: 'var(--omt-primary)' }}
              >
                {t('help.about.viewRelease')}
                <ArrowSquareOut size={12} aria-hidden="true" />
              </a>
              {updateState.chromeStoreUrl ? (
                <a
                  href={updateState.chromeStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium underline"
                  style={{ color: 'var(--omt-primary)' }}
                >
                  {t('help.about.chromeStoreOption')}
                  <ArrowSquareOut size={12} aria-hidden="true" />
                </a>
              ) : null}
            </div>
            {updateState.edgeReviewing ? (
              <p
                className="text-[11px] leading-relaxed"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                {t('help.about.edgeReviewing')}
              </p>
            ) : null}
          </div>
        ) : updateState.status === 'error' ? (
          <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
            {t('help.about.updateCheckFailed')}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-3 text-xs">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:underline"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {t('help.about.repo')}
            <ArrowSquareOut size={11} aria-hidden="true" />
          </a>
          <a
            href={RELEASES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:underline"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {t('help.about.releases')}
            <ArrowSquareOut size={11} aria-hidden="true" />
          </a>
          <a
            href={PRIVACY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:underline"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {t('help.about.privacy')}
            <ArrowSquareOut size={11} aria-hidden="true" />
          </a>
        </div>
      </Surface>
    </div>
  );
}
