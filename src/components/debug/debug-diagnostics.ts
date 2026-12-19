import {
  getLibraryStorageStats,
  type LibraryStorageStats,
} from '@/storage/wallpaper-db';
import { getExtensionLocalStorage } from '@/stores/debounced-storage';
import type { DebugLogEntry } from '@/stores/use-debug-store';
import { L2_STORAGE_KEY, useSettingsStore } from '@/stores/use-settings-store';
import { THEME_CSS_VARS, type ThemeCssVar } from '@/themes/types';
import {
  hasOptionalPermission,
  type OptionalPermissionName,
} from '@/utils/browser-permissions';
import { PRIVATE_API_KEYS_STORAGE_KEY } from '@/wallpapers/api-keys';

export interface LocalStorageEntryInfo {
  key: string;
  bytes: number;
  redacted: boolean;
  preview: string;
}

export interface ThemeTokenEntry {
  name: ThemeCssVar;
  value: string;
  isColor: boolean;
}

export interface StorageAndPermissionsReport {
  localStorageEntries: LocalStorageEntryInfo[];
  localStorageTotalBytes: number;
  settingsPayloadBytes: number;
  hasExtensionStorage: boolean;
  library: LibraryStorageStats;
  quotaEstimate: { usage?: number; quota?: number } | null;
  permissions: Record<OptionalPermissionName, boolean>;
}

const SENSITIVE_KEY_PATTERN = /(?:api[-_]?key|secret|token|password|private)/i;
const COLOR_TOKEN_PATTERN =
  /^(?:--omt-bg$|--omt-surface|--omt-on-|--omt-primary|--omt-secondary|--omt-tertiary|--omt-danger|--omt-outline|--omt-state-)/;

export function isSensitiveStorageKey(key: string): boolean {
  return key === PRIVATE_API_KEYS_STORAGE_KEY || SENSITIVE_KEY_PATTERN.test(key);
}

export function utf8ByteLength(text: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).length;
  }
  return text.length * 2;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getExtensionVersion(): string {
  try {
    const chromeGlobal = (
      globalThis as unknown as {
        chrome?: { runtime?: { getManifest?: () => { version?: string } } };
      }
    ).chrome;
    const manifestVersion = chromeGlobal?.runtime?.getManifest?.()?.version;
    if (typeof manifestVersion === 'string' && manifestVersion) {
      return manifestVersion;
    }
  } catch {
    // Fallback to build-time package version in non-extension contexts
  }
  return typeof __OMT_VERSION__ !== 'undefined' ? __OMT_VERSION__ : '1.0.0';
}

export function inspectLocalStorageEntries(): LocalStorageEntryInfo[] {
  if (typeof localStorage === 'undefined') return [];
  const entries: LocalStorageEntryInfo[] = [];
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key) continue;
      const value = localStorage.getItem(key) ?? '';
      const redacted = isSensitiveStorageKey(key);
      entries.push({
        key,
        bytes: utf8ByteLength(value),
        redacted,
        preview: redacted
          ? '[REDACTED]'
          : value.length > 72
            ? `${value.slice(0, 72)}...`
            : value,
      });
    }
  } catch {
    return [];
  }
  return entries.sort((a, b) => b.bytes - a.bytes);
}

export function collectThemeTokensSnapshot(
  doc: Document = document,
): ThemeTokenEntry[] {
  const root = doc.documentElement;
  const computed =
    typeof window !== 'undefined' && typeof window.getComputedStyle === 'function'
      ? window.getComputedStyle(root)
      : null;

  return THEME_CSS_VARS.map((name) => {
    const inlineVal = root.style.getPropertyValue(name).trim();
    const computedVal = computed?.getPropertyValue(name).trim() ?? '';
    return {
      name,
      value: inlineVal || computedVal || '(unset)',
      isColor: COLOR_TOKEN_PATTERN.test(name),
    };
  });
}

export async function collectStorageAndPermissionsReport(): Promise<StorageAndPermissionsReport> {
  const localStorageEntries = inspectLocalStorageEntries();
  const localStorageTotalBytes = localStorageEntries.reduce(
    (sum, item) => sum + item.bytes,
    0,
  );
  const settingsJson = useSettingsStore.getState().exportDotfilesJson();
  const settingsPayloadBytes = utf8ByteLength(settingsJson);
  const hasExtensionStorage = getExtensionLocalStorage() !== null;

  const [library, bookmarks, topSites, favicon] = await Promise.all([
    getLibraryStorageStats(),
    hasOptionalPermission('bookmarks'),
    hasOptionalPermission('topSites'),
    hasOptionalPermission('favicon'),
  ]);

  let quotaEstimate: { usage?: number; quota?: number } | null = null;
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.storage?.estimate === 'function'
  ) {
    try {
      const est = await navigator.storage.estimate();
      quotaEstimate = { usage: est.usage, quota: est.quota };
    } catch {
      quotaEstimate = null;
    }
  }

  return {
    localStorageEntries,
    localStorageTotalBytes,
    settingsPayloadBytes,
    hasExtensionStorage,
    library,
    quotaEstimate,
    permissions: {
      bookmarks,
      topSites,
      favicon,
    },
  };
}

export function buildSanitizedDiagnosticsReport(
  storageReport: StorageAndPermissionsReport | null,
  logs: readonly DebugLogEntry[],
): string {
  const state = useSettingsStore.getState();
  const items = state.layout.desktopItems;
  const appCount = items.filter((item) => item.kind === 'app').length;
  const widgetCount = items.filter((item) => item.kind === 'declarative').length;
  const sandboxItems = items.filter((item) => item.kind === 'sandbox-js');
  const remoteSandboxCount = sandboxItems.filter(
    (item) => item.manifest.source.kind === 'remote',
  ).length;
  const localPackCount = sandboxItems.length - remoteSandboxCount;

  const root = typeof document !== 'undefined' ? document.documentElement : null;

  const report = {
    generatedAt: new Date().toISOString(),
    product: 'OhMyTab',
    version: getExtensionVersion(),
    runtime: {
      viewport:
        typeof window !== 'undefined'
          ? {
              width: window.innerWidth,
              height: window.innerHeight,
              dpr: window.devicePixelRatio ?? 1,
            }
          : null,
      localePreference: state.locale,
      navigatorLanguage:
        typeof navigator !== 'undefined' ? navigator.language : undefined,
      extensionStorage: getExtensionLocalStorage() !== null,
      l2StorageKey: L2_STORAGE_KEY,
    },
    theme: {
      paradigm: state.theme.paradigm,
      mode: state.theme.mode,
      resolvedMode: root?.dataset.mode ?? null,
      seedColor: state.theme.seedColor,
      m3Variant: state.theme.m3Variant,
      fontFamily: state.theme.fontFamily ?? 'sans',
      hasCustomCss: state.theme.customCss.trim().length > 0,
      customCssBytes: utf8ByteLength(state.theme.customCss),
    },
    wallpaper: {
      source: state.wallpaper.source,
      presetId: state.wallpaper.presetId,
      liveId: state.wallpaper.liveId,
      rotation: state.wallpaper.rotation ?? 'off',
      blur: state.wallpaper.blur,
      dim: state.wallpaper.dim,
      autoExtractM3: state.wallpaper.autoExtractM3,
    },
    layout: {
      zenMode: state.layout.zenMode,
      useFavicons: state.layout.useFavicons,
      desktopItemCount: items.length,
      breakdown: {
        apps: appCount,
        widgets: widgetCount,
        sandboxWidgets: sandboxItems.length,
        remoteSandboxWidgets: remoteSandboxCount,
        localPackWidgets: localPackCount,
      },
    },
    storage: storageReport
      ? {
          localStorageKeys: storageReport.localStorageEntries.map((entry) => ({
            key: entry.key,
            bytes: entry.bytes,
            redacted: entry.redacted,
          })),
          localStorageTotalBytes: storageReport.localStorageTotalBytes,
          settingsPayloadBytes: storageReport.settingsPayloadBytes,
          library: storageReport.library,
          quotaEstimate: storageReport.quotaEstimate,
        }
      : null,
    permissions: storageReport?.permissions ?? null,
    recentLogs: logs.slice(0, 30),
  };

  return JSON.stringify(report, null, 2);
}
