import {
  ArrowCounterClockwise,
  Bug,
  Copy,
  DownloadSimple,
  UploadSimple,
} from '@phosphor-icons/react';
import { useId, useState } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import { encodeShareCode, parseDotfilesJson } from '@/schemas/dotfiles';
import { useDebugStore } from '@/stores/use-debug-store';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Button, Surface } from '@/ui';

export function DotfilesTab() {
  const { t } = useI18n('studio');
  const customCssId = useId();
  const customCss = useSettingsStore((s) => s.theme.customCss);
  const setCustomCss = useSettingsStore((s) => s.setCustomCss);
  const getDotfilesSnapshot = useSettingsStore((s) => s.getDotfilesSnapshot);
  const exportDotfilesJson = useSettingsStore((s) => s.exportDotfilesJson);
  const applyImportedDotfiles = useSettingsStore((s) => s.applyImportedDotfiles);
  const resetDefaults = useSettingsStore((s) => s.resetDefaults);
  const debugEnabled = useDebugStore((s) => s.enabled);
  const setDebugEnabled = useDebugStore((s) => s.setEnabled);
  const setDebugPanelOpen = useDebugStore((s) => s.setPanelOpen);

  const [dotfilesText, setDotfilesText] = useState('');
  const [importFeedback, setImportFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const handleExportDownload = () => {
    const json = exportDotfilesJson();
    setDotfilesText(json);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'ohmytab.dotfiles.json';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyShareCode = async () => {
    const code = encodeShareCode(getDotfilesSnapshot());
    setDotfilesText(code);
    try {
      await navigator.clipboard?.writeText(code);
      setImportFeedback({ ok: true, message: t('studio.dotfiles.copiedShare') });
    } catch {
      setImportFeedback({ ok: true, message: `${code.slice(0, 28)}...` });
    }
  };

  const handleImportApply = () => {
    const result = parseDotfilesJson(dotfilesText);
    if (result.ok) {
      applyImportedDotfiles(result.data);
      setImportFeedback({ ok: true, message: t('studio.dotfiles.applied') });
    } else {
      setImportFeedback({ ok: false, message: result.error });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('studio.dotfiles.title')}
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" size="sm" pill onClick={handleExportDownload}>
            <DownloadSimple size={14} aria-hidden="true" />
            {t('studio.dotfiles.export')}
          </Button>
          <Button
            variant="tonal"
            size="sm"
            pill
            onClick={() => void handleCopyShareCode()}
          >
            <Copy size={14} aria-hidden="true" />
            {t('studio.dotfiles.copyShare')}
          </Button>
        </div>

        <textarea
          value={dotfilesText}
          onChange={(e) => setDotfilesText(e.target.value)}
          rows={4}
          placeholder={t('studio.dotfiles.sharePlaceholder')}
          className="omt-input w-full resize-y p-2.5 font-mono text-xs"
        />

        <Button variant="primary" size="sm" pill fullWidth onClick={handleImportApply}>
          <UploadSimple size={14} aria-hidden="true" />
          {t('studio.dotfiles.import')} / {t('studio.dotfiles.importShare')}
        </Button>

        {importFeedback ? (
          <p
            role="status"
            className="text-xs font-medium"
            style={{
              color: importFeedback.ok ? 'var(--omt-primary)' : 'var(--omt-danger)',
            }}
          >
            {importFeedback.message}
          </p>
        ) : null}
      </section>

      <section className="flex flex-col gap-2">
        <label
          htmlFor={customCssId}
          className="text-xs font-semibold uppercase tracking-wider opacity-75"
        >
          {t('studio.customCss')}
        </label>
        <textarea
          id={customCssId}
          value={customCss}
          onChange={(e) => setCustomCss(e.target.value)}
          rows={5}
          placeholder={t('studio.customCssPlaceholder')}
          className="omt-input w-full resize-y p-2.5 font-mono text-xs"
        />
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('studio.debug.title')}
        </h3>
        <Surface
          variant="default"
          rounded="control"
          className="flex flex-col gap-2.5 p-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <Bug
                size={16}
                weight="duotone"
                aria-hidden="true"
                style={{ color: 'var(--omt-primary)' }}
              />
              <span className="text-sm font-medium">{t('studio.debug.toggle')}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={debugEnabled}
              aria-label={t('studio.debug.toggle')}
              onClick={() => setDebugEnabled(!debugEnabled, !debugEnabled)}
              className="omt-focus-ring relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors"
              style={{
                backgroundColor: debugEnabled
                  ? 'var(--omt-primary)'
                  : 'var(--omt-outline-variant)',
              }}
            >
              <span
                aria-hidden="true"
                className="block h-4 w-4 rounded-full transition-transform"
                style={{
                  backgroundColor: debugEnabled
                    ? 'var(--omt-on-primary)'
                    : 'var(--omt-on-surface)',
                  transform: debugEnabled ? 'translateX(24px)' : 'translateX(4px)',
                }}
              />
            </button>
          </div>
          <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
            {t('studio.debug.desc')}
          </p>
          {debugEnabled ? (
            <Button
              variant="tonal"
              size="sm"
              pill
              fullWidth
              onClick={() => setDebugPanelOpen(true)}
            >
              <Bug size={14} aria-hidden="true" />
              {t('studio.debug.openInspector')}
            </Button>
          ) : null}
        </Surface>
      </section>

      <Button
        variant="secondary"
        size="md"
        pill
        fullWidth
        onClick={resetDefaults}
        className="mt-2"
      >
        <ArrowCounterClockwise size={14} aria-hidden="true" />
        {t('studio.resetDefaults')}
      </Button>
    </div>
  );
}
