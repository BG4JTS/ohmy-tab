import {
  buildSanitizedDiagnosticsReport,
  getExtensionVersion,
  type StorageAndPermissionsReport,
} from '@/components/debug/debug-diagnostics';
import type { DebugLogEntry } from '@/stores/use-debug-store';
import { useSettingsStore } from '@/stores/use-settings-store';
import { isSafeStyleModeActive } from '@/themes/apply-theme';

export const REPO_OWNER = 'BG4JTS';
export const REPO_NAME = 'ohmy-tab';
export const REPO_URL = `https://github.com/${REPO_OWNER}/${REPO_NAME}`;
export const ISSUES_NEW_URL = `${REPO_URL}/issues/new`;
export const DISCUSSIONS_URL = `${REPO_URL}/discussions`;
export const RELEASES_URL = `${REPO_URL}/releases`;
export const PRIVACY_URL = `${REPO_URL}/blob/main/PRIVACY.md`;

export const MAX_ISSUE_URL_LENGTH = 1800;

export function detectBrowserSummary(
  ua: string = typeof navigator !== 'undefined' ? navigator.userAgent : '',
): string {
  const edge = ua.match(/Edg\/(\d+(?:\.\d+)?)/i);
  if (edge) return `Edge ${edge[1]}`;
  const chrome = ua.match(/Chrome\/(\d+(?:\.\d+)?)/i);
  if (chrome) return `Chrome ${chrome[1]}`;
  const firefox = ua.match(/Firefox\/(\d+(?:\.\d+)?)/i);
  if (firefox) return `Firefox ${firefox[1]}`;
  return 'Unknown Chromium Browser';
}

export function detectPlatformSummary(): string {
  if (typeof navigator === 'undefined') return 'unknown';
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  if (nav.userAgentData?.platform) return nav.userAgentData.platform;
  return navigator.platform || 'unknown';
}

/**
 * Builds a compact, strictly allowlisted Markdown environment summary.
 * Never includes URLs, bookmarks, search history, notes/todos, Custom CSS,
 * API keys, local filenames, or extension IDs.
 */
export function buildCompactDiagnosticsSummary(
  storageReport?: StorageAndPermissionsReport | null,
): string {
  const state = useSettingsStore.getState();
  const items = state.layout.desktopItems;
  const appCount = items.filter((item) => item.kind === 'app').length;
  const widgetCount = items.filter((item) => item.kind === 'declarative').length;
  const sandboxCount = items.filter((item) => item.kind === 'sandbox-js').length;
  const root = typeof document !== 'undefined' ? document.documentElement : null;
  const viewport =
    typeof window !== 'undefined'
      ? `${window.innerWidth}x${window.innerHeight} @${window.devicePixelRatio ?? 1}x`
      : 'n/a';

  const perms = storageReport?.permissions;
  const permSummary = perms
    ? `bookmarks=${perms.bookmarks ? 'yes' : 'no'}, topSites=${perms.topSites ? 'yes' : 'no'}, favicon=${perms.favicon ? 'yes' : 'no'}`
    : 'unchecked';

  const lines = [
    `- **Version**: v${getExtensionVersion()}`,
    `- **Browser**: ${detectBrowserSummary()}`,
    `- **Platform**: ${detectPlatformSummary()}`,
    `- **Viewport**: ${viewport}`,
    `- **Locale**: ${state.locale}`,
    `- **Theme**: ${state.theme.paradigm} (${state.theme.mode} -> ${root?.dataset.mode ?? 'auto'})`,
    `- **Wallpaper**: ${state.wallpaper.source}`,
    `- **Desktop Items**: ${items.length} (apps=${appCount}, widgets=${widgetCount}, sandbox=${sandboxCount})`,
    `- **Safe Style Mode**: ${isSafeStyleModeActive() ? 'on' : 'off'}`,
    `- **Developer Mode**: ${state.developer.enabled ? 'on' : 'off'}`,
    `- **Optional Perms**: ${permSummary}`,
  ];

  return lines.join('\n');
}

export function buildBugReportIssueUrl(options: {
  includeDiagnostics: boolean;
  summary?: string;
}): { url: string; truncated: boolean } {
  const version = `v${getExtensionVersion()}`;
  const browser = detectBrowserSummary();
  const params = new URLSearchParams();
  params.set('template', 'bug_report.yml');
  params.set('version', version);
  params.set('browser', browser);

  let truncated = false;
  if (options.includeDiagnostics && options.summary) {
    const baseUrl = `${ISSUES_NEW_URL}?${params.toString()}`;
    const available = MAX_ISSUE_URL_LENGTH - baseUrl.length - 20;
    if (available > 60) {
      let env = options.summary;
      if (encodeURIComponent(env).length > available) {
        truncated = true;
        // Trim progressively until URL fits safely within MAX_ISSUE_URL_LENGTH
        while (
          env.length > 0 &&
          encodeURIComponent(`${env}\n...(truncated)`).length > available
        ) {
          env = env.slice(0, Math.max(0, env.length - 24));
        }
        env = `${env.trimEnd()}\n...(truncated)`;
      }
      params.set('env', env);
    } else {
      truncated = true;
    }
  }

  return {
    url: `${ISSUES_NEW_URL}?${params.toString()}`,
    truncated,
  };
}

export function buildFeatureRequestIssueUrl(): string {
  const params = new URLSearchParams();
  params.set('template', 'feature_request.yml');
  return `${ISSUES_NEW_URL}?${params.toString()}`;
}

export function buildDiagnosticsDownloadFilename(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `ohmytab-diagnostics-${yyyy}${mm}${dd}.json`;
}

export function downloadSanitizedDiagnosticsJson(
  storageReport: StorageAndPermissionsReport | null,
  logs: readonly DebugLogEntry[],
): string {
  const json = buildSanitizedDiagnosticsReport(storageReport, logs);
  if (typeof document !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = buildDiagnosticsDownloadFilename();
    anchor.click();
    URL.revokeObjectURL(url);
  }
  return json;
}
