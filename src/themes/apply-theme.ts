import { buildTerminalMonoTokens, buildZenBentoTokens } from './presets';
import {
  type ColorMode,
  type FontFamilyPreference,
  L1_SNAPSHOT_STORAGE_KEY,
  type L1ThemeSnapshot,
  type M3Variant,
  type ResolvedColorMode,
  THEME_CSS_VARS,
  type ThemeConfig,
  type ThemeTokens,
} from './types';

const CUSTOM_CSS_STYLE_ID = 'omt-custom-css';

type M3TokenBuilder = (
  seedColor: string,
  resolvedMode: ResolvedColorMode,
  variant?: M3Variant,
  fontFamily?: FontFamilyPreference,
) => ThemeTokens;

let cachedM3Builder: M3TokenBuilder | null = null;
let m3LoaderPromise: Promise<M3TokenBuilder> | null = null;
let applySequence = 0;

/**
 * Lazily loads Google's @material/material-color-utilities HCT engine only when
 * Material Design 3 is activated, keeping the default zen-bento cold-start free
 * of the 21 KB gzipped color-science bundle.
 */
export function ensureM3Engine(): Promise<M3TokenBuilder> {
  if (cachedM3Builder) {
    return Promise.resolve(cachedM3Builder);
  }
  if (!m3LoaderPromise) {
    m3LoaderPromise = import('./m3-engine').then((mod) => {
      cachedM3Builder = mod.buildMaterialYouM3Tokens;
      return cachedM3Builder;
    });
  }
  return m3LoaderPromise;
}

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
  const font = config.fontFamily ?? 'sans';
  if (config.paradigm === 'material-you-m3' && cachedM3Builder) {
    return cachedM3Builder(config.seedColor, resolvedMode, config.m3Variant, font);
  }
  if (config.paradigm === 'terminal-mono') {
    return buildTerminalMonoTokens(config.seedColor, resolvedMode, font);
  }
  return buildZenBentoTokens(config.seedColor, resolvedMode, font);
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

function commitSnapshot(config: ThemeConfig, doc?: Document): L1ThemeSnapshot {
  const snapshot = buildL1Snapshot(config);
  if (typeof document !== 'undefined' || doc) {
    applySnapshotToDocument(snapshot, doc ?? document);
  }
  persistL1Snapshot(snapshot);
  return snapshot;
}

/**
 * Applies theme tokens synchronously for Zen Bento & Terminal Mono (and for M3
 * once the HCT engine is loaded). On the very first M3 activation, marks the
 * document paradigm immediately and resolves the lazy HCT chunk asynchronously
 * with sequence protection against rapid updates.
 */
export function applyAndPersistTheme(
  config: ThemeConfig,
  doc?: Document,
): L1ThemeSnapshot | null {
  const seq = ++applySequence;

  if (config.paradigm !== 'material-you-m3' || cachedM3Builder) {
    return commitSnapshot(config, doc);
  }

  const targetDoc = doc ?? (typeof document !== 'undefined' ? document : undefined);
  if (targetDoc) {
    targetDoc.documentElement.dataset.paradigm = 'material-you-m3';
    targetDoc.documentElement.dataset.mode = resolveColorMode(config.mode);
  }

  void ensureM3Engine().then(() => {
    if (seq !== applySequence) return;
    commitSnapshot(config, targetDoc);
  });

  return null;
}

export async function applyAndPersistThemeAsync(
  config: ThemeConfig,
  doc?: Document,
): Promise<L1ThemeSnapshot> {
  const seq = ++applySequence;
  if (config.paradigm === 'material-you-m3' && !cachedM3Builder) {
    await ensureM3Engine();
  }
  if (seq !== applySequence) {
    return buildL1Snapshot(config);
  }
  return commitSnapshot(config, doc);
}
