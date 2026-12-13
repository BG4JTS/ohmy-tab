import { create } from 'zustand';

export const DEBUG_STORAGE_KEY = 'omt:debug:state';
export const MAX_DEBUG_LOGS = 100;

export type DebugLogLevel = 'info' | 'warn' | 'error';

export interface DebugLogEntry {
  id: string;
  timestamp: number;
  level: DebugLogLevel;
  scope: string;
  message: string;
  detail?: string;
}

interface PersistedDebugPrefs {
  enabled: boolean;
  showGridOverlay: boolean;
  verboseConsole: boolean;
}

export interface DebugState extends PersistedDebugPrefs {
  panelOpen: boolean;
  logs: DebugLogEntry[];
  setEnabled: (enabled: boolean, openPanel?: boolean) => void;
  toggleEnabled: () => void;
  setPanelOpen: (open: boolean) => void;
  togglePanelOpen: () => void;
  setShowGridOverlay: (show: boolean) => void;
  toggleGridOverlay: () => void;
  setVerboseConsole: (verbose: boolean) => void;
  log: (level: DebugLogLevel, scope: string, message: string, detail?: string) => void;
  clearLogs: () => void;
}

let logSeq = 0;

function hasDebugQueryParam(): boolean {
  if (typeof window === 'undefined' || !window.location?.search) return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const value = params.get('debug');
    return value === '1' || value === 'true';
  } catch {
    return false;
  }
}

export function readPersistedDebugPrefs(): PersistedDebugPrefs {
  const fallback: PersistedDebugPrefs = {
    enabled: false,
    showGridOverlay: false,
    verboseConsole: false,
  };
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(DEBUG_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedDebugPrefs>;
        fallback.enabled = parsed.enabled === true;
        fallback.showGridOverlay = parsed.showGridOverlay === true;
        fallback.verboseConsole = parsed.verboseConsole === true;
      }
    } catch {
      // Ignore corrupted local debug preferences
    }
  }
  if (hasDebugQueryParam()) {
    fallback.enabled = true;
  }
  return fallback;
}

function persistDebugPrefs(prefs: PersistedDebugPrefs): void {
  if (typeof localStorage === 'undefined') return;
  try {
    if (!prefs.enabled && !prefs.showGridOverlay && !prefs.verboseConsole) {
      localStorage.removeItem(DEBUG_STORAGE_KEY);
      return;
    }
    localStorage.setItem(DEBUG_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function syncDebugDocumentAttributes(
  enabled: boolean,
  showGridOverlay: boolean,
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (enabled) {
    root.dataset.debug = 'true';
  } else {
    delete root.dataset.debug;
  }
  if (enabled && showGridOverlay) {
    root.dataset.debugGrid = 'true';
  } else {
    delete root.dataset.debugGrid;
  }
}

const initialPrefs = readPersistedDebugPrefs();
syncDebugDocumentAttributes(initialPrefs.enabled, initialPrefs.showGridOverlay);

export const useDebugStore = create<DebugState>()((set, get) => ({
  enabled: initialPrefs.enabled,
  showGridOverlay: initialPrefs.showGridOverlay,
  verboseConsole: initialPrefs.verboseConsole,
  panelOpen: hasDebugQueryParam(),
  logs: [],

  setEnabled: (enabled, openPanel) => {
    const state = get();
    const nextGrid = enabled ? state.showGridOverlay : false;
    const nextPanel = enabled ? (openPanel ?? state.panelOpen) : false;
    persistDebugPrefs({
      enabled,
      showGridOverlay: nextGrid,
      verboseConsole: state.verboseConsole,
    });
    syncDebugDocumentAttributes(enabled, nextGrid);
    set({
      enabled,
      showGridOverlay: nextGrid,
      panelOpen: nextPanel,
    });
    if (enabled) {
      get().log('info', 'debug', 'Debug mode enabled');
    }
  },

  toggleEnabled: () => {
    const next = !get().enabled;
    get().setEnabled(next, next);
  },

  setPanelOpen: (panelOpen) => set({ panelOpen }),

  togglePanelOpen: () => set((state) => ({ panelOpen: !state.panelOpen })),

  setShowGridOverlay: (showGridOverlay) => {
    const state = get();
    persistDebugPrefs({
      enabled: state.enabled,
      showGridOverlay,
      verboseConsole: state.verboseConsole,
    });
    syncDebugDocumentAttributes(state.enabled, showGridOverlay);
    set({ showGridOverlay });
  },

  toggleGridOverlay: () => {
    get().setShowGridOverlay(!get().showGridOverlay);
  },

  setVerboseConsole: (verboseConsole) => {
    const state = get();
    persistDebugPrefs({
      enabled: state.enabled,
      showGridOverlay: state.showGridOverlay,
      verboseConsole,
    });
    set({ verboseConsole });
  },

  log: (level, scope, message, detail) => {
    const state = get();
    if (!state.enabled) return;
    logSeq += 1;
    const entry: DebugLogEntry = {
      id: `dbg-${logSeq}`,
      timestamp: Date.now(),
      level,
      scope,
      message: message.slice(0, 240),
      ...(detail ? { detail: detail.slice(0, 600) } : {}),
    };
    if (state.verboseConsole && typeof console !== 'undefined') {
      const prefix = `[OhMyTab:${scope}]`;
      if (level === 'error') {
        console.error(prefix, entry.message, entry.detail ?? '');
      } else if (level === 'warn') {
        console.warn(prefix, entry.message, entry.detail ?? '');
      } else {
        console.debug(prefix, entry.message, entry.detail ?? '');
      }
    }
    set((prev) => ({
      logs: [entry, ...prev.logs].slice(0, MAX_DEBUG_LOGS),
    }));
  },

  clearLogs: () => set({ logs: [] }),
}));
