import { ArrowSquareOut, Check, Copy, Sparkle } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import type { StorageAndPermissionsReport } from '@/components/debug/debug-diagnostics';
import { useI18n } from '@/i18n/use-i18n';
import { Badge, Button, Surface } from '@/ui';
import { buildAiFeedbackPrompt } from '@/utils/ai-feedback-prompt';

export interface AiFeedbackCardProps {
  storageReport: StorageAndPermissionsReport | null;
  compactSummary: string;
  submitUrl: string;
  onNotice: (message: string) => void;
}

export function AiFeedbackCard({
  storageReport,
  compactSummary,
  submitUrl,
  onNotice,
}: AiFeedbackCardProps) {
  const { t, resolvedLocale } = useI18n('help');
  const [copied, setCopied] = useState(false);

  const aiPrompt = useMemo(
    () =>
      buildAiFeedbackPrompt({
        locale: resolvedLocale,
        storageReport,
        summary: compactSummary,
      }),
    [compactSummary, resolvedLocale, storageReport],
  );

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard?.writeText(aiPrompt);
      setCopied(true);
      onNotice(t('help.aiFeedback.copied'));
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotice(t('help.aiFeedback.clipboardError'));
    }
  };

  return (
    <Surface
      variant="default"
      rounded="control"
      className="flex h-full flex-col gap-2.5 p-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Sparkle
            size={16}
            weight="duotone"
            aria-hidden="true"
            style={{ color: 'var(--omt-primary)' }}
          />
          <h4 className="text-xs font-semibold">{t('help.aiFeedback.title')}</h4>
        </div>
        <Badge tone="secondary" size="sm">
          {t('help.aiFeedback.badge')}
        </Badge>
      </div>

      <p
        className="text-[11px] leading-relaxed"
        style={{ color: 'var(--omt-on-surface-variant)' }}
      >
        {t('help.aiFeedback.bestFor')}
      </p>

      <ol
        className="flex list-decimal flex-col gap-1 pl-4 text-[11px] leading-relaxed"
        style={{ color: 'var(--omt-on-surface-variant)' }}
      >
        <li>{t('help.aiFeedback.step1')}</li>
        <li>{t('help.aiFeedback.step2')}</li>
        <li>{t('help.aiFeedback.step3')}</li>
      </ol>

      <details
        className="rounded-xl px-2.5 py-1.5"
        style={{
          backgroundColor: 'var(--omt-surface-high)',
          border: '1px solid var(--omt-outline-variant)',
        }}
      >
        <summary className="cursor-pointer text-[11px] font-medium">
          {t('help.aiFeedback.previewToggle')}
        </summary>
        <pre
          className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap font-mono text-[10px] leading-relaxed"
          style={{ color: 'var(--omt-on-surface-variant)' }}
        >
          {aiPrompt}
        </pre>
      </details>

      <div className="mt-auto flex flex-wrap gap-2 pt-1">
        <Button variant="tonal" size="sm" pill onClick={() => void handleCopyPrompt()}>
          {copied ? (
            <Check size={13} weight="bold" aria-hidden="true" />
          ) : (
            <Copy size={13} aria-hidden="true" />
          )}
          {copied ? t('help.aiFeedback.copiedShort') : t('help.aiFeedback.copyPrompt')}
        </Button>
        <a
          href={submitUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="omt-focus-ring inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium no-underline"
          style={{
            backgroundColor: 'var(--omt-surface-high)',
            color: 'var(--omt-on-surface)',
            border: '1px solid var(--omt-outline-variant)',
          }}
        >
          {t('help.aiFeedback.openPortal')}
          <ArrowSquareOut size={12} aria-hidden="true" />
        </a>
      </div>
    </Surface>
  );
}
