import { buildMaterialYouM3Tokens } from './m3-engine';
import { buildZenBentoTokens } from './presets';
import {
  type ColorMode,
  L1_SNAPSHOT_STORAGE_KEY,
  type L1ThemeSnapshot,
  type ResolvedColorMode,
  THEME_CSS_VARS,
  type ThemeConfig,
  type ThemeTokens,
} from './types';

const CUSTOM_CSS_STYLE_ID = 'omt-custom-css';

export function resolveColorMode(
  mode: ColorMode,
  systemPrefersDark?: boolean,
): ResolvedColorMode {
  if (mode === 'light' || mode === 'dark') {
    return mode;
  }
  if (typeof systemPrefersDark === 'boolean') {
    return systemPrefersDark ? 'dark' : 'light';
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'dark';
}

export function buildThemeTokens(
  config: ThemeConfig,
  resolvedMode: ResolvedColorMode,
): ThemeTokens {
  if (config.paradigm === 'material-you-m3') {
    return buildMaterialYouM3Tokens(config.seedColor, resolvedMode, config.m3Variant);
  }
  return buildZenBentoTokens(config.seedColor, resolvedMode);
}

/**
 * Neutralizes closing style tags and external @import directives in Custom CSS.
 */
export function sanitizeCustomCss(css: string): string {
  return css
    .replace(/<\/style/gi, '/* blocked */')
    .replace(/@import\s+[^;]+;?/gi, '/* external @import blocked */')
    .slice(0, 16_384);
}

export function buildL1Snapshot(
  config: ThemeConfig,
  systemPrefersDark?: boolean,
): L1ThemeSnapshot {
  const resolvedMode = resolveColorMode(config.mode, systemPrefersDark);
  const tokens = buildThemeTokens(config, resolvedMode);
  return {
    version: 1,
    paradigm: config.paradigm,
    resolvedMode,
    tokens,
    customCss: sanitizeCustomCss(config.customCss),
  };
}

export function applySnapshotToDocument(
  snapshot: L1ThemeSnapshot,
  doc: Document = document,
): void {
  const root = doc.documentElement;
  root.dataset.paradigm = snapshot.paradigm;
  root.dataset.mode = snapshot.resolvedMode;

  for (const key of THEME_CSS_VARS) {
    const value = snapshot.tokens[key];
    if (value) {
      root.style.setProperty(key, value);
    }
  }

  let styleEl = doc.getElementById(CUSTOM_CSS_STYLE_ID) as HTMLStyleElement | null;
  if (snapshot.customCss.trim().length > 0) {
    if (!styleEl) {
      styleEl = doc.createElement('style');
      styleEl.id = CUSTOM_CSS_STYLE_ID;
      doc.head.appendChild(styleEl);
    }
    styleEl.textContent = snapshot.customCss;
  } else if (styleEl) {
    styleEl.textContent = '';
  }
}

export function persistL1Snapshot(snapshot: L1ThemeSnapshot): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(L1_SNAPSHOT_STORAGE_KEY, JSON.stringify(snapshot));
    }
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function applyAndPersistTheme(
  config: ThemeConfig,
  doc?: Document,
): L1ThemeSnapshot {
  const snapshot = buildL1Snapshot(config);
  if (typeof document !== 'undefined' || doc) {
    applySnapshotToDocument(snapshot, doc ?? document);
  }
  persistL1Snapshot(snapshot);
  return snapshot;
}
