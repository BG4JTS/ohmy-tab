import {
  ArrowSquareOut,
  Bug,
  ChatCircleText,
  Copy,
  DownloadSimple,
  Lightbulb,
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
  buildFeatureRequestIssueUrl,
  DISCUSSIONS_URL,
  downloadSanitizedDiagnosticsJson,
  PRIVACY_URL,
  RELEASES_URL,
  REPO_URL,
} from '@/utils/feedback-builder';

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

export function FeedbackAboutTab() {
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
      }),
    [compactSummary, includeDiagnostics],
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
    <div className="omt-scroll flex max-h-[58dvh] flex-col gap-5 overflow-y-auto pr-1">
      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h3 className="text-xs font-semibold uppercase tracking-wider opacity-80">
            {t('help.feedback.title')}
          </h3>
          <p
            className="text-xs leading-relaxed"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {t('help.feedback.desc')}
          </p>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
          <input
            type="checkbox"
            checked={includeDiagnostics}
            onChange={(e) => setIncludeDiagnostics(e.target.checked)}
            className="h-3.5 w-3.5 accent-[var(--omt-primary)]"
          />
          <span>{t('help.feedback.includeDiagnostics')}</span>
        </label>

        {includeDiagnostics ? (
          <details
            className="rounded-xl px-3 py-2"
            style={{
              backgroundColor: 'var(--omt-surface-high)',
              border: '1px solid var(--omt-outline-variant)',
            }}
          >
            <summary className="cursor-pointer text-xs font-medium">
              {t('help.feedback.previewToggle')}
            </summary>
            <pre
              className="mt-2 overflow-x-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {compactSummary}
            </pre>
            {bugPreview.truncated ? (
              <p className="mt-1.5 text-[11px]" style={{ color: 'var(--omt-primary)' }}>
                {t('help.feedback.previewTruncated')}
              </p>
            ) : null}
          </details>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            size="sm"
            pill
            onClick={() => void handleReportBug()}
          >
            <Bug size={14} aria-hidden="true" />
            {t('help.feedback.submitBug')}
          </Button>
          <a
            href={buildFeatureRequestIssueUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="omt-focus-ring inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium no-underline"
            style={{
              backgroundColor: 'var(--omt-surface-high)',
              color: 'var(--omt-on-surface)',
              border: '1px solid var(--omt-outline-variant)',
            }}
          >
            <Lightbulb size={13} aria-hidden="true" />
            {t('help.feedback.submitFeature')}
          </a>
          <a
            href={DISCUSSIONS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="omt-focus-ring inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium no-underline"
            style={{
              backgroundColor: 'var(--omt-surface-high)',
              color: 'var(--omt-on-surface)',
              border: '1px solid var(--omt-outline-variant)',
            }}
          >
            <ChatCircleText size={13} aria-hidden="true" />
            {t('help.feedback.discussions')}
          </a>
        </div>

        <div className="flex flex-wrap gap-2">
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
        </div>

        {feedbackNotice ? (
          <p
            role="status"
            className="text-xs font-medium"
            style={{ color: 'var(--omt-primary)' }}
          >
            {feedbackNotice}
          </p>
        ) : null}
      </section>

      <Surface
        variant="default"
        rounded="control"
        className="flex flex-col gap-3 p-3.5"
      >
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
          ) : null}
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
