import {
  ArrowCounterClockwise,
  Bug,
  Code,
  Copy,
  DownloadSimple,
  Palette,
  ShieldWarning,
  Terminal,
  UploadSimple,
} from '@phosphor-icons/react';
import { useId, useState } from 'react';
import { getExtensionVersion } from '@/components/debug/debug-diagnostics';
import { useI18n } from '@/i18n/use-i18n';
import {
  encodeShareCode,
  encodeStylePackCode,
  parseDotfilesJson,
  parseStylePackJson,
} from '@/schemas/dotfiles';
import { useDebugStore } from '@/stores/use-debug-store';
import { useSettingsStore } from '@/stores/use-settings-store';
import { useStyleEditorStore } from '@/stores/use-style-editor-store';
import { Badge, Button, Dialog, Surface } from '@/ui';

const DEV_UNLOCK_TAPS = 7;
const IS_STORE_BUILD =
  typeof __OMT_STORE_BUILD__ !== 'undefined' && __OMT_STORE_BUILD__;

export function DotfilesTab() {
  const { t } = useI18n('studio');
  const customCssId = useId();
  const unlockTitleId = useId();
  const customCss = useSettingsStore((s) => s.theme.customCss);
  const setCustomCss = useSettingsStore((s) => s.setCustomCss);
  const getDotfilesSnapshot = useSettingsStore((s) => s.getDotfilesSnapshot);
  const exportDotfilesJson = useSettingsStore((s) => s.exportDotfilesJson);
  const applyImportedDotfiles = useSettingsStore((s) => s.applyImportedDotfiles);
  const applyStylePack = useSettingsStore((s) => s.applyStylePack);
  const resetDefaults = useSettingsStore((s) => s.resetDefaults);
  const developerEnabled = useSettingsStore((s) => s.developer.enabled);
  const setDeveloperEnabled = useSettingsStore((s) => s.setDeveloperEnabled);
  const debugEnabled = useDebugStore((s) => s.enabled);
  const setDebugEnabled = useDebugStore((s) => s.setEnabled);
  const setDebugPanelOpen = useDebugStore((s) => s.setPanelOpen);
  const openProCss = useStyleEditorStore((s) => s.openProCss);

  const [dotfilesText, setDotfilesText] = useState('');
  const [importFeedback, setImportFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [devTapCount, setDevTapCount] = useState(0);
  const [devDialogOpen, setDevDialogOpen] = useState(false);

  const version = getExtensionVersion();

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

  const handleCopyCode = async (code: string, message: string) => {
    setDotfilesText(code);
    try {
      await navigator.clipboard?.writeText(code);
      setImportFeedback({ ok: true, message });
    } catch {
      setImportFeedback({ ok: true, message: `${code.slice(0, 28)}...` });
    }
  };

  const handleCopyShareCode = () =>
    void handleCopyCode(
      encodeShareCode(getDotfilesSnapshot()),
      t('studio.dotfiles.copiedShare'),
    );

  const handleCopyStylePack = () =>
    void handleCopyCode(
      encodeStylePackCode({
        format: 'omt-style1',
        version: 1,
        name: 'OhMyTab Style Pack',
        createdAt: Date.now(),
        theme: useSettingsStore.getState().theme,
      }),
      t('studio.stylePack.copied'),
    );

  const handleImportApply = () => {
    const trimmed = dotfilesText.trim();
    if (trimmed.startsWith('omt-style1:') || trimmed.includes('"omt-style1"')) {
      const packRes = parseStylePackJson(trimmed);
      if (packRes.ok) {
        applyStylePack(packRes.data);
        setImportFeedback({ ok: true, message: t('studio.stylePack.applied') });
      } else {
        setImportFeedback({ ok: false, message: packRes.error });
      }
      return;
    }

    const result = parseDotfilesJson(dotfilesText);
    if (result.ok) {
      applyImportedDotfiles(result.data);
      setImportFeedback({ ok: true, message: t('studio.dotfiles.applied') });
    } else {
      setImportFeedback({ ok: false, message: result.error });
    }
  };

  const handleVersionTap = () => {
    if (IS_STORE_BUILD || developerEnabled) return;
    const next = devTapCount + 1;
    if (next >= DEV_UNLOCK_TAPS) {
      setDevTapCount(0);
      setDevDialogOpen(true);
    } else {
      setDevTapCount(next);
    }
  };

  const handleConfirmDeveloperUnlock = () => {
    setDeveloperEnabled(true);
    setDevDialogOpen(false);
    setDevTapCount(0);
  };

  const handleOpenDevSandbox = () => {
    window.dispatchEvent(new CustomEvent('omt:open-dev-sandbox'));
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
          <Button variant="tonal" size="sm" pill onClick={handleCopyShareCode}>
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
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('studio.stylePack.title')}
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="tonal" size="sm" pill onClick={openProCss}>
            <Code size={14} aria-hidden="true" />
            {t('studio.stylePack.openProCss')}
          </Button>
          <Button variant="secondary" size="sm" pill onClick={handleCopyStylePack}>
            <Palette size={14} aria-hidden="true" />
            {t('studio.stylePack.copyCode')}
          </Button>
        </div>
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
        <p className="text-[11px]" style={{ color: 'var(--omt-on-surface-variant)' }}>
          {t('studio.customCssEscapeHint')}
        </p>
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
          {!IS_STORE_BUILD && developerEnabled ? (
            <Button
              variant="secondary"
              size="sm"
              pill
              fullWidth
              onClick={handleOpenDevSandbox}
            >
              <Terminal size={14} aria-hidden="true" />
              {t('studio.devUnlock.openSandbox')}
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
        className="mt-1"
      >
        <ArrowCounterClockwise size={14} aria-hidden="true" />
        {t('studio.resetDefaults')}
      </Button>

      <div className="flex flex-col items-center gap-1 pt-1 text-center">
        <button
          type="button"
          onClick={handleVersionTap}
          className="omt-focus-ring cursor-pointer rounded-md px-2 py-1 font-mono text-[11px] opacity-65 transition-opacity hover:opacity-100"
          style={{ color: 'var(--omt-on-surface-variant)' }}
        >
          {t('studio.devUnlock.version', { version })}
        </button>
        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent('omt:open-help', { detail: { tab: 'feedback' } }),
            )
          }
          className="omt-focus-ring cursor-pointer rounded-md px-2 py-0.5 text-[11px] opacity-70 transition-opacity hover:opacity-100 hover:underline"
          style={{ color: 'var(--omt-on-surface-variant)' }}
        >
          {t('studio.devUnlock.feedbackLink')}
        </button>
        {developerEnabled ? (
          <Badge tone="primary" size="sm">
            {t('studio.devUnlock.enabledBadge')}
          </Badge>
        ) : devTapCount > 0 ? (
          <p
            role="status"
            className="text-[11px]"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {t('studio.devUnlock.remaining', {
              count: DEV_UNLOCK_TAPS - devTapCount,
            })}
          </p>
        ) : null}
      </div>

      <Dialog
        open={devDialogOpen}
        onClose={() => setDevDialogOpen(false)}
        ariaLabelledBy={unlockTitleId}
        maxWidthClassName="max-w-sm"
        className="gap-4 p-5"
      >
        <div className="flex items-start gap-3">
          <ShieldWarning
            size={22}
            weight="duotone"
            aria-hidden="true"
            className="mt-0.5 shrink-0"
            style={{ color: 'var(--omt-danger)' }}
          />
          <div className="flex flex-col gap-1.5">
            <h3 id={unlockTitleId} className="text-sm font-semibold">
              {t('studio.devUnlock.dialogTitle')}
            </h3>
            <p
              className="text-xs leading-relaxed"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {t('studio.devUnlock.dialogDesc')}
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button
            variant="secondary"
            size="sm"
            pill
            onClick={() => setDevDialogOpen(false)}
          >
            {t('studio.devUnlock.cancel')}
          </Button>
          <Button
            variant="danger"
            size="sm"
            pill
            onClick={handleConfirmDeveloperUnlock}
          >
            {t('studio.devUnlock.confirm')}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
