import { ArrowClockwise, Copy, GridFour } from '@phosphor-icons/react';
import { useState } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import { useDebugStore } from '@/stores/use-debug-store';
import { flushSettingsStorage, useSettingsStore } from '@/stores/use-settings-store';
import { applyAndPersistTheme } from '@/themes/apply-theme';
import { Badge, Button, Surface } from '@/ui';
import {
  buildSanitizedDiagnosticsReport,
  collectStorageAndPermissionsReport,
  getExtensionVersion,
} from './debug-diagnostics';

export interface DebugOverviewTabProps {
  fps: number;
  viewport: { width: number; height: number; dpr: number };
}

export function DebugOverviewTab({ fps, viewport }: DebugOverviewTabProps) {
  const { t, resolvedLocale } = useI18n('debug');
  const paradigm = useSettingsStore((s) => s.theme.paradigm);
  const mode = useSettingsStore((s) => s.theme.mode);
  const seedColor = useSettingsStore((s) => s.theme.seedColor);
  const m3Variant = useSettingsStore((s) => s.theme.m3Variant);
  const wallpaperSource = useSettingsStore((s) => s.wallpaper.source);
  const zenMode = useSettingsStore((s) => s.layout.zenMode);
  const desktopItems = useSettingsStore((s) => s.layout.desktopItems);
  const locale = useSettingsStore((s) => s.locale);

  const showGridOverlay = useDebugStore((s) => s.showGridOverlay);
  const verboseConsole = useDebugStore((s) => s.verboseConsole);
  const toggleGridOverlay = useDebugStore((s) => s.toggleGridOverlay);
  const setVerboseConsole = useDebugStore((s) => s.setVerboseConsole);
  const log = useDebugStore((s) => s.log);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const resolvedMode =
    typeof document !== 'undefined'
      ? (document.documentElement.dataset.mode ?? mode)
      : mode;

  const appCount = desktopItems.filter((item) => item.kind === 'app').length;
  const widgetCount = desktopItems.filter((item) => item.kind === 'declarative').length;
  const sandboxItems = desktopItems.filter((item) => item.kind === 'sandbox-js');
  const remoteSandboxCount = sandboxItems.filter(
    (item) => item.manifest.source.kind === 'remote',
  ).length;
  const localPackCount = sandboxItems.length - remoteSandboxCount;

  const handleFlushStorage = async () => {
    await flushSettingsStorage();
    log('info', 'storage', 'Manually flushed debounced L2 settings storage');
    setStatusMessage(t('debug.status.flushed'));
  };

  const handleReapplyTheme = () => {
    const theme = useSettingsStore.getState().theme;
    applyAndPersistTheme(theme);
    log('info', 'theme', `Re-applied theme (${theme.paradigm} / ${theme.mode})`);
    setStatusMessage(t('debug.status.themeReapplied'));
  };

  const handleCopyReport = async () => {
    try {
      const storageReport = await collectStorageAndPermissionsReport();
      const report = buildSanitizedDiagnosticsReport(
        storageReport,
        useDebugStore.getState().logs,
      );
      await navigator.clipboard?.writeText(report);
      log('info', 'diagnostics', 'Copied sanitized diagnostics report to clipboard');
      setStatusMessage(t('debug.status.copied'));
    } catch {
      setStatusMessage(t('debug.status.copyFailed'));
    }
  };

  const metrics: Array<{ label: string; value: string }> = [
    { label: t('debug.metric.version'), value: `v${getExtensionVersion()}` },
    { label: t('debug.metric.fps'), value: `${fps} FPS` },
    {
      label: t('debug.metric.viewport'),
      value: `${viewport.width}×${viewport.height} @${viewport.dpr.toFixed(1)}x`,
    },
    { label: t('debug.metric.locale'), value: `${locale} → ${resolvedLocale}` },
    { label: t('debug.metric.paradigm'), value: paradigm },
    { label: t('debug.metric.colorMode'), value: `${mode} → ${resolvedMode}` },
    { label: t('debug.metric.seed'), value: `${seedColor} (${m3Variant})` },
    { label: t('debug.metric.wallpaper'), value: wallpaperSource },
    {
      label: t('debug.metric.desktop'),
      value: `${desktopItems.length} (${appCount}A / ${widgetCount}W / ${remoteSandboxCount}R / ${localPackCount}L)${zenMode ? ' · Zen' : ''}`,
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-1.5">
        {metrics.map((item) => (
          <Surface
            key={item.label}
            variant="default"
            rounded="control"
            className="flex flex-col gap-0.5 px-2.5 py-2"
          >
            <span
              className="text-[10px] font-medium uppercase tracking-wider"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {item.label}
            </span>
            <span className="tabular-nums truncate font-mono text-xs font-semibold">
              {item.value}
            </span>
          </Surface>
        ))}
      </div>

      <div className="flex flex-col gap-1.5">
        <Surface
          variant="default"
          rounded="control"
          className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
        >
          <span className="flex items-center gap-2 font-medium">
            <GridFour size={14} aria-hidden="true" />
            {t('debug.toggle.gridOverlay')}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={showGridOverlay}
            aria-label={t('debug.toggle.gridOverlay')}
            onClick={toggleGridOverlay}
            className="omt-focus-ring relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors"
            style={{
              backgroundColor: showGridOverlay
                ? 'var(--omt-primary)'
                : 'var(--omt-outline-variant)',
            }}
          >
            <span
              aria-hidden="true"
              className="block h-3.5 w-3.5 rounded-full transition-transform"
              style={{
                backgroundColor: showGridOverlay
                  ? 'var(--omt-on-primary)'
                  : 'var(--omt-on-surface)',
                transform: showGridOverlay ? 'translateX(19px)' : 'translateX(3px)',
              }}
            />
          </button>
        </Surface>

        <Surface
          variant="default"
          rounded="control"
          className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
        >
          <span className="font-medium">{t('debug.toggle.verboseConsole')}</span>
          <button
            type="button"
            role="switch"
            aria-checked={verboseConsole}
            aria-label={t('debug.toggle.verboseConsole')}
            onClick={() => setVerboseConsole(!verboseConsole)}
            className="omt-focus-ring relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors"
            style={{
              backgroundColor: verboseConsole
                ? 'var(--omt-primary)'
                : 'var(--omt-outline-variant)',
            }}
          >
            <span
              aria-hidden="true"
              className="block h-3.5 w-3.5 rounded-full transition-transform"
              style={{
                backgroundColor: verboseConsole
                  ? 'var(--omt-on-primary)'
                  : 'var(--omt-on-surface)',
                transform: verboseConsole ? 'translateX(19px)' : 'translateX(3px)',
              }}
            />
          </button>
        </Surface>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          variant="secondary"
          size="sm"
          pill
          onClick={() => void handleFlushStorage()}
        >
          <ArrowClockwise size={13} aria-hidden="true" />
          {t('debug.action.flushStorage')}
        </Button>
        <Button variant="secondary" size="sm" pill onClick={handleReapplyTheme}>
          <ArrowClockwise size={13} aria-hidden="true" />
          {t('debug.action.reapplyTheme')}
        </Button>
        <Button variant="tonal" size="sm" pill onClick={() => void handleCopyReport()}>
          <Copy size={13} aria-hidden="true" />
          {t('debug.action.copyReport')}
        </Button>
      </div>

      {statusMessage ? (
        <div role="status" className="flex items-center gap-1.5">
          <Badge tone="primary">{statusMessage}</Badge>
        </div>
      ) : null}
    </div>
  );
}
