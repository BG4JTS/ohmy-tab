import { Bug, ChatCircleText, Lightbulb } from '@phosphor-icons/react';
import { useI18n } from '@/i18n/use-i18n';
import { Badge, Button, Surface } from '@/ui';
import { buildFeatureRequestIssueUrl, DISCUSSIONS_URL } from '@/utils/feedback-builder';

export interface GitHubFeedbackCardProps {
  includeDiagnostics: boolean;
  onToggleDiagnostics: (next: boolean) => void;
  compactSummary: string;
  truncated: boolean;
  onReportBug: () => void;
}

export function GitHubFeedbackCard({
  includeDiagnostics,
  onToggleDiagnostics,
  compactSummary,
  truncated,
  onReportBug,
}: GitHubFeedbackCardProps) {
  const { t } = useI18n('help');

  return (
    <Surface
      variant="default"
      rounded="control"
      className="flex h-full flex-col gap-2.5 p-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Bug
            size={16}
            weight="duotone"
            aria-hidden="true"
            style={{ color: 'var(--omt-primary)' }}
          />
          <h4 className="text-xs font-semibold">{t('help.githubFeedback.title')}</h4>
        </div>
        <Badge tone="secondary" size="sm">
          {t('help.githubFeedback.badge')}
        </Badge>
      </div>

      <p
        className="text-[11px] leading-relaxed"
        style={{ color: 'var(--omt-on-surface-variant)' }}
      >
        {t('help.githubFeedback.bestFor')}
      </p>

      <label className="flex cursor-pointer items-center gap-2 text-[11px] font-medium">
        <input
          type="checkbox"
          checked={includeDiagnostics}
          onChange={(e) => onToggleDiagnostics(e.target.checked)}
          className="h-3.5 w-3.5 shrink-0 accent-[var(--omt-primary)]"
        />
        <span>{t('help.feedback.includeDiagnostics')}</span>
      </label>

      {includeDiagnostics ? (
        <details
          className="rounded-xl px-2.5 py-1.5"
          style={{
            backgroundColor: 'var(--omt-surface-high)',
            border: '1px solid var(--omt-outline-variant)',
          }}
        >
          <summary className="cursor-pointer text-[11px] font-medium">
            {t('help.feedback.previewToggle')}
          </summary>
          <pre
            className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap font-mono text-[10px] leading-relaxed"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {compactSummary}
          </pre>
          {truncated ? (
            <p className="mt-1 text-[10px]" style={{ color: 'var(--omt-primary)' }}>
              {t('help.feedback.previewTruncated')}
            </p>
          ) : null}
        </details>
      ) : null}

      <div className="mt-auto flex flex-wrap gap-2 pt-1">
        <Button variant="tonal" size="sm" pill onClick={onReportBug}>
          <Bug size={13} aria-hidden="true" />
          {t('help.feedback.submitBug')}
        </Button>
        <a
          href={buildFeatureRequestIssueUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="omt-focus-ring inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium no-underline"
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
          className="omt-focus-ring inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium no-underline"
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
    </Surface>
  );
}
