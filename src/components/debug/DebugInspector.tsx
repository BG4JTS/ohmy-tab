import {
  Bug,
  CaretDown,
  CaretUp,
  Database,
  GridFour,
  Palette,
  ShieldWarning,
  Sliders,
  TerminalWindow,
  X,
} from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import { useDebugStore } from '@/stores/use-debug-store';
import { flushSettingsStorage, useSettingsStore } from '@/stores/use-settings-store';
import { Badge, IconButton, PortalOverlay } from '@/ui';
import { DebugLogsTab } from './DebugLogsTab';
import { DebugOverviewTab } from './DebugOverviewTab';
import { DebugSandboxTab } from './DebugSandboxTab';
import { DebugStorageTab } from './DebugStorageTab';
import { DebugTokensTab } from './DebugTokensTab';
import {
  buildSanitizedDiagnosticsReport,
  collectStorageAndPermissionsReport,
  collectThemeTokensSnapshot,
} from './debug-diagnostics';

type DebugTab = 'overview' | 'tokens' | 'storage' | 'logs' | 'sandbox';

interface DebugWindowHandle {
  getState: () => ReturnType<typeof useSettingsStore.getState>;
  getDebugState: () => ReturnType<typeof useDebugStore.getState>;
  getTokens: typeof collectThemeTokensSnapshot;
  flushStorage: typeof flushSettingsStorage;
  exportDiagnostics: () => Promise<string>;
}

declare global {
  interface Window {
    __OMT_DEBUG__?: DebugWindowHandle;
  }
}

export default function DebugInspector() {
  const { t } = useI18n('debug');
  const panelOpen = useDebugStore((s) => s.panelOpen);
  const showGridOverlay = useDebugStore((s) => s.showGridOverlay);
  const logCount = useDebugStore((s) => s.logs.length);
  const togglePanelOpen = useDebugStore((s) => s.togglePanelOpen);
  const toggleGridOverlay = useDebugStore((s) => s.toggleGridOverlay);
  const setEnabled = useDebugStore((s) => s.setEnabled);
  const log = useDebugStore((s) => s.log);

  const paradigm = useSettingsStore((s) => s.theme.paradigm);

  const [tab, setTab] = useState<DebugTab>('overview');
  const [fps, setFps] = useState(60);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 0,
    height: typeof window !== 'undefined' ? window.innerHeight : 0,
    dpr: typeof window !== 'undefined' ? (window.devicePixelRatio ?? 1) : 1,
  }));

  // Expose window.__OMT_DEBUG__ handle strictly while Debug Mode is active
  useEffect(() => {
    window.__OMT_DEBUG__ = {
      getState: () => useSettingsStore.getState(),
      getDebugState: () => useDebugStore.getState(),
      getTokens: collectThemeTokensSnapshot,
      flushStorage: flushSettingsStorage,
      exportDiagnostics: async () => {
        const storage = await collectStorageAndPermissionsReport();
        return buildSanitizedDiagnosticsReport(storage, useDebugStore.getState().logs);
      },
    };
    return () => {
      delete window.__OMT_DEBUG__;
    };
  }, []);

  // Capture runtime errors and unhandled promise rejections while Debug Mode is active
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      const location = event.filename
        ? `${event.filename}:${event.lineno}:${event.colno}`
        : undefined;
      log('error', 'runtime', event.message || 'Uncaught error', location);
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason =
        event.reason instanceof Error
          ? event.reason.message
          : String(event.reason ?? 'Unknown rejection');
      log('error', 'promise', reason);
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, [log]);

  // Track top-level settings store mutations while Debug Mode is active
  useEffect(() => {
    const unsubscribe = useSettingsStore.subscribe((next, prev) => {
      const changedKeys: string[] = [];
      for (const key of Object.keys(next) as Array<keyof typeof next>) {
        if (typeof next[key] === 'function') continue;
        if (!Object.is(next[key], prev[key])) {
          changedKeys.push(String(key));
        }
      }
      if (changedKeys.length > 0) {
        log('info', 'store', `Updated: ${changedKeys.join(', ')}`);
      }
    });
    return unsubscribe;
  }, [log]);

  // Track viewport size changes
  useEffect(() => {
    const onResize = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
        dpr: window.devicePixelRatio ?? 1,
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Live FPS counter (only active while Debug Inspector is mounted and visible)
  useEffect(() => {
    if (typeof requestAnimationFrame !== 'function') return;
    let rafId = 0;
    let frames = 0;
    let lastSample = performance.now();

    const tick = (now: number) => {
      if (!document.hidden) {
        frames += 1;
        const elapsed = now - lastSample;
        if (elapsed >= 1000) {
          setFps(Math.round((frames * 1000) / elapsed));
          frames = 0;
          lastSample = now;
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const tabs: Array<{ id: DebugTab; label: string; icon: typeof Sliders }> = [
    { id: 'overview', label: t('debug.tab.overview'), icon: Sliders },
    { id: 'tokens', label: t('debug.tab.tokens'), icon: Palette },
    { id: 'storage', label: t('debug.tab.storage'), icon: Database },
    { id: 'logs', label: t('debug.tab.logs'), icon: TerminalWindow },
    { id: 'sandbox', label: t('debug.tab.sandbox'), icon: ShieldWarning },
  ];

  return (
    <PortalOverlay
      open
      onClose={() => setEnabled(false)}
      layer="inspector"
      closeOnEscape={false}
      closeOnOutsideClick={false}
    >
      {panelOpen ? (
        <section
          aria-label={t('debug.title')}
          className="omt-overlay-surface omt-popover-panel fixed right-4 bottom-16 flex max-h-[min(72dvh,600px)] w-[min(460px,calc(100vw-2rem))] flex-col gap-3 p-4"
          style={{ borderRadius: 'var(--omt-radius-card)' }}
        >
          <header className="flex shrink-0 items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <Bug
                size={18}
                weight="duotone"
                aria-hidden="true"
                style={{ color: 'var(--omt-primary)' }}
              />
              <h2 className="truncate text-sm font-semibold">{t('debug.title')}</h2>
              <Badge tone="primary" className="tabular-nums">
                {fps} FPS
              </Badge>
            </div>
            <div className="flex items-center gap-1">
              <IconButton
                size="sm"
                pill
                onClick={togglePanelOpen}
                aria-label={t('debug.collapse')}
                title={t('debug.collapse')}
              >
                <CaretDown size={14} weight="bold" aria-hidden="true" />
              </IconButton>
              <IconButton
                size="sm"
                pill
                onClick={() => setEnabled(false)}
                aria-label={t('debug.exit')}
                title={t('debug.exit')}
              >
                <X size={14} weight="bold" aria-hidden="true" />
              </IconButton>
            </div>
          </header>

          <nav
            aria-label={t('debug.title')}
            className="grid shrink-0 grid-cols-5 gap-1"
          >
            {tabs.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  aria-pressed={active}
                  className={`omt-btn gap-1 px-2 py-1.5 text-[11px] font-semibold ${
                    active ? 'omt-btn-tonal' : 'omt-btn-secondary'
                  }`}
                >
                  <Icon
                    size={13}
                    weight={active ? 'fill' : 'regular'}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="omt-scroll min-h-0 flex-1 overflow-y-auto pr-0.5">
            {tab === 'overview' ? (
              <DebugOverviewTab fps={fps} viewport={viewport} />
            ) : null}
            {tab === 'tokens' ? <DebugTokensTab /> : null}
            {tab === 'storage' ? <DebugStorageTab /> : null}
            {tab === 'logs' ? <DebugLogsTab /> : null}
            {tab === 'sandbox' ? <DebugSandboxTab /> : null}
          </div>
        </section>
      ) : null}

      {/* Compact Floating Debug HUD Pill */}
      <div
        role="toolbar"
        aria-label={t('debug.hudLabel')}
        className="omt-floating-dock fixed right-4 bottom-4 flex items-center gap-1.5 px-2.5 py-1 text-xs"
      >
        <button
          type="button"
          onClick={togglePanelOpen}
          aria-expanded={panelOpen}
          className="omt-btn omt-btn-tonal h-7 gap-1.5 rounded-full px-2.5 text-[11px] font-semibold"
        >
          <Bug size={13} weight="fill" aria-hidden="true" />
          <span>DEBUG</span>
          <span className="tabular-nums opacity-80">
            {fps} · {paradigm === 'material-you-m3' ? 'M3' : paradigm.split('-')[0]}
          </span>
          {logCount > 0 ? (
            <span className="tabular-nums opacity-75">({logCount})</span>
          ) : null}
          {panelOpen ? (
            <CaretDown size={11} weight="bold" aria-hidden="true" />
          ) : (
            <CaretUp size={11} weight="bold" aria-hidden="true" />
          )}
        </button>

        <IconButton
          size="sm"
          pill
          variant={showGridOverlay ? 'tonal' : 'ghost'}
          aria-pressed={showGridOverlay}
          aria-label={t('debug.toggle.gridOverlay')}
          title={t('debug.toggle.gridOverlay')}
          onClick={toggleGridOverlay}
          className="h-7 w-7"
        >
          <GridFour size={14} aria-hidden="true" />
        </IconButton>

        <IconButton
          size="sm"
          pill
          aria-label={t('debug.exit')}
          title={t('debug.exit')}
          onClick={() => setEnabled(false)}
          className="h-7 w-7"
        >
          <X size={13} weight="bold" aria-hidden="true" />
        </IconButton>
      </div>
    </PortalOverlay>
  );
}
