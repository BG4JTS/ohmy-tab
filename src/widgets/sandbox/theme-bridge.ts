import { useSettingsStore } from '@/stores/use-settings-store';
import { resolveColorMode } from '@/themes/apply-theme';
import type { ResolvedColorMode, ThemeParadigm } from '@/themes/types';
import {
  type OmtThemeMessage,
  SANDBOX_THEME_TOKEN_KEYS,
  type SandboxThemePayload,
  type SandboxThemeTokenKey,
} from '@/widgets/sandbox/protocol';

const TOKEN_FALLBACK_MAP: Partial<Record<SandboxThemeTokenKey, readonly string[]>> = {
  '--omt-surface-container': ['--omt-surface', '--omt-surface-low'],
  '--omt-surface-container-high': ['--omt-surface-high'],
  '--omt-text': ['--omt-on-surface'],
  '--omt-text-muted': ['--omt-on-surface-variant'],
  '--omt-border': ['--omt-outline-variant'],
  '--omt-font-sans': ['--omt-font-family'],
};

const DEFAULT_MONO_FONT =
  'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace';

function parseParadigm(raw: string | undefined): ThemeParadigm {
  if (raw === 'material-you-m3' || raw === 'terminal-mono' || raw === 'zen-bento') {
    return raw;
  }
  return useSettingsStore.getState().theme.paradigm;
}

function parseMode(raw: string | undefined): ResolvedColorMode {
  if (raw === 'light' || raw === 'dark') {
    return raw;
  }
  return resolveColorMode(useSettingsStore.getState().theme.mode);
}

function readCssVar(
  root: HTMLElement,
  computed: CSSStyleDeclaration | null,
  varName: string,
): string {
  const inlineVal = root.style.getPropertyValue(varName).trim();
  if (inlineVal) return inlineVal;
  const computedVal = computed?.getPropertyValue(varName).trim() ?? '';
  return computedVal;
}

/**
 * Extracts the allowlisted `--omt-*` CSS variables, active paradigm, and
 * resolved color mode from `document.documentElement`.
 */
export function extractSandboxThemePayload(
  doc: Document | undefined = typeof document !== 'undefined' ? document : undefined,
): SandboxThemePayload {
  const root = doc?.documentElement;
  const computed =
    root && typeof getComputedStyle === 'function' ? getComputedStyle(root) : null;

  const paradigm = parseParadigm(root?.dataset.paradigm);
  const mode = parseMode(root?.dataset.mode);
  const tokens: Record<string, string> = {};

  if (root) {
    for (const key of SANDBOX_THEME_TOKEN_KEYS) {
      let val = readCssVar(root, computed, key);
      if (!val) {
        const fallbacks = TOKEN_FALLBACK_MAP[key];
        if (fallbacks) {
          for (const fallbackKey of fallbacks) {
            val = readCssVar(root, computed, fallbackKey);
            if (val) break;
          }
        }
      }
      if (!val && key === '--omt-font-mono') {
        val = DEFAULT_MONO_FONT;
      }
      if (val) {
        tokens[key] = val.slice(0, 256);
      }
    }
  }

  return { paradigm, mode, tokens };
}

export interface SandboxThemeTarget {
  postTheme: (message: OmtThemeMessage) => void;
}

const activeTargets = new Set<SandboxThemeTarget>();
let storeUnsubscribe: (() => void) | null = null;
let mutationObserver: MutationObserver | null = null;
let scheduledBroadcast = false;

export function broadcastThemeToSandboxes(
  doc: Document | undefined = typeof document !== 'undefined' ? document : undefined,
): SandboxThemePayload {
  const payload = extractSandboxThemePayload(doc);
  const message: OmtThemeMessage = {
    type: 'omt:theme',
    payload,
  };
  for (const target of activeTargets) {
    try {
      target.postTheme(message);
    } catch {
      // Ignore disconnected iframe targets
    }
  }
  return payload;
}

function scheduleBroadcast(): void {
  if (scheduledBroadcast || activeTargets.size === 0) return;
  scheduledBroadcast = true;
  queueMicrotask(() => {
    scheduledBroadcast = false;
    if (activeTargets.size > 0) {
      broadcastThemeToSandboxes();
    }
  });
}

function startThemeBridgeListeners(): void {
  if (!storeUnsubscribe) {
    let prevTheme = useSettingsStore.getState().theme;
    storeUnsubscribe = useSettingsStore.subscribe((state) => {
      if (state.theme !== prevTheme) {
        prevTheme = state.theme;
        scheduleBroadcast();
      }
    });
  }

  if (
    !mutationObserver &&
    typeof document !== 'undefined' &&
    typeof MutationObserver === 'function'
  ) {
    mutationObserver = new MutationObserver(() => {
      scheduleBroadcast();
    });
    mutationObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style', 'data-paradigm', 'data-mode'],
    });
  }
}

function stopThemeBridgeListeners(): void {
  if (storeUnsubscribe) {
    storeUnsubscribe();
    storeUnsubscribe = null;
  }
  if (mutationObserver) {
    mutationObserver.disconnect();
    mutationObserver = null;
  }
  scheduledBroadcast = false;
}

/**
 * Registers an active sandbox iframe target to receive real-time `omt:theme`
 * broadcasts whenever the theme paradigm, color mode, or M3 dynamic palette changes.
 */
export function registerSandboxThemeTarget(target: SandboxThemeTarget): () => void {
  activeTargets.add(target);
  if (activeTargets.size === 1) {
    startThemeBridgeListeners();
  }
  return () => {
    activeTargets.delete(target);
    if (activeTargets.size === 0) {
      stopThemeBridgeListeners();
    }
  };
}

export function getActiveSandboxThemeTargetCount(): number {
  return activeTargets.size;
}
