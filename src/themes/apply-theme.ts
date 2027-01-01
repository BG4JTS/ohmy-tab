import type { DotfilesThemeConfig } from '@/schemas/dotfiles-defaults';
import { sanitizeCustomCss } from './css-sanitizer';
import { buildTerminalMonoTokens, buildZenBentoTokens } from './presets';
import { compileStyleSheet } from './style-compiler';
import { getPreviewRevision, notifyThemeBridgeUpdated } from './theme-bridge';
import {
  type ColorMode,
  type FontFamilyPreference,
  L1_SNAPSHOT_STORAGE_KEY,
  type L1ThemeSnapshot,
  type M3Variant,
  type ResolvedColorMode,
  SAFE_STYLE_SESSION_KEY,
  SLOT_CSS_VARS,
  THEME_CSS_VARS,
  type ThemeConfig,
  type ThemeTokens,
} from './types';

export { sanitizeCustomCss } from './css-sanitizer';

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
let lastAppliedFingerprint: string | null = null;
let lastAppliedSnapshot: L1ThemeSnapshot | null = null;
let lastAppliedEffectiveSnapshot: L1ThemeSnapshot | null = null;
let lastAppliedDoc: Document | null = null;
let lastAppliedPreviewRev = 0;
let lastPersistedJson: string | null = null;

function computeThemeFingerprint(
  config: ThemeConfig | DotfilesThemeConfig,
  resolvedMode: ResolvedColorMode,
  safeMode: boolean,
): string {
  const full = config as DotfilesThemeConfig;
  return JSON.stringify([
    config.paradigm,
    resolvedMode,
    config.seedColor,
    config.m3Variant,
    config.fontFamily ?? 'sans',
    safeMode ? 1 : 0,
    full.tokenOverrides ?? null,
    full.elementStyles ?? null,
    config.customCss ?? '',
  ]);
}

function readPersistedL1SnapshotRaw(): string | null {
  try {
    return typeof localStorage !== 'undefined'
      ? localStorage.getItem(L1_SNAPSHOT_STORAGE_KEY)
      : null;
  } catch {
    return null;
  }
}

function isDocumentMatchingSnapshot(
  doc: Document,
  snapshot: L1ThemeSnapshot,
  safeMode: boolean,
): boolean {
  const root = doc.documentElement;
  if (
    root.dataset.paradigm !== snapshot.paradigm ||
    root.dataset.mode !== snapshot.resolvedMode
  ) {
    return false;
  }
  const expectedBg = snapshot.tokens['--omt-bg'];
  if (expectedBg && root.style.getPropertyValue('--omt-bg') !== expectedBg) {
    return false;
  }
  const overrides = safeMode ? {} : (snapshot.tokenOverrides ?? {});
  const hasOverrideEntries = Object.entries(overrides).some(
    ([key, value]) =>
      key.startsWith('--omt-') && typeof value === 'string' && value.trim().length > 0,
  );
  const cssToInject = safeMode
    ? ''
    : (snapshot.compiledCss ?? snapshot.customCss ?? '').trim();
  const expectedHasOverrides = hasOverrideEntries || cssToInject.length > 0;
  if (Boolean(root.dataset.omtHasOverrides) !== expectedHasOverrides) {
    return false;
  }
  const styleEl = doc.getElementById(CUSTOM_CSS_STYLE_ID) as HTMLStyleElement | null;
  if (cssToInject.length > 0) {
    return styleEl?.textContent === cssToInject;
  }
  return !styleEl?.textContent;
}

/**
 * Checks whether Safe Style Mode is active via `?safe-style=1` URL query or
 * `sessionStorage['omt:safe-style'] === '1'`.
 */
export function isSafeStyleModeActive(): boolean {
  try {
    if (typeof window !== 'undefined' && window.location?.search) {
      const params = new URLSearchParams(window.location.search);
      if (params.get('safe-style') === '1') {
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem(SAFE_STYLE_SESSION_KEY, '1');
        }
        return true;
      }
    }
    if (typeof sessionStorage !== 'undefined') {
      return sessionStorage.getItem(SAFE_STYLE_SESSION_KEY) === '1';
    }
  } catch {
    // Ignore restricted storage environments
  }
  return false;
}

export function setSafeStyleMode(active: boolean): void {
  try {
    if (typeof sessionStorage !== 'undefined') {
      if (active) {
        sessionStorage.setItem(SAFE_STYLE_SESSION_KEY, '1');
      } else {
        sessionStorage.removeItem(SAFE_STYLE_SESSION_KEY);
      }
    }
    if (!active && typeof window !== 'undefined' && window.location?.search) {
      const url = new URL(window.location.href);
      if (url.searchParams.has('safe-style')) {
        url.searchParams.delete('safe-style');
        window.history.replaceState({}, '', url.toString());
      }
    }
  } catch {
    // Ignore history/storage errors
  }
}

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
    m3LoaderPromise = import('./m3-engine')
      .then((mod) => {
        cachedM3Builder = mod.buildMaterialYouM3Tokens;
        return cachedM3Builder;
      })
      .catch((err) => {
        m3LoaderPromise = null;
        throw err;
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

export function buildL1Snapshot(
  config: ThemeConfig | DotfilesThemeConfig,
  systemPrefersDark?: boolean,
): L1ThemeSnapshot {
  const resolvedMode = resolveColorMode(config.mode, systemPrefersDark);
  const baseTokens = buildThemeTokens(config, resolvedMode);
  const fullConfig = config as DotfilesThemeConfig;

  const compiled = compileStyleSheet(
    baseTokens,
    {
      tokenOverrides: fullConfig.tokenOverrides,
      elementStyles: fullConfig.elementStyles,
      customCss: config.customCss,
    },
    resolvedMode,
  );

  return {
    version: 1,
    paradigm: config.paradigm,
    resolvedMode,
    tokens: compiled.effectiveTokens,
    baseTokens,
    tokenOverrides: compiled.effectiveOverrides,
    compiledCss: compiled.compiledCss,
    customCss: sanitizeCustomCss(config.customCss),
  };
}

export function applySnapshotToDocument(
  snapshot: L1ThemeSnapshot,
  doc: Document = document,
  options?: { safeMode?: boolean },
): void {
  const safeMode = options?.safeMode ?? isSafeStyleModeActive();
  const root = doc.documentElement;
  root.dataset.paradigm = snapshot.paradigm;
  root.dataset.mode = snapshot.resolvedMode;

  const activeTokens = safeMode
    ? (snapshot.baseTokens ?? snapshot.tokens)
    : snapshot.tokens;
  for (const key of THEME_CSS_VARS) {
    const value = activeTokens[key];
    if (value) {
      root.style.setProperty(key, value);
    }
  }

  // Clear stale slot-token inline properties before re-applying active overrides
  for (const slotKey of SLOT_CSS_VARS) {
    root.style.removeProperty(slotKey);
  }

  const overrides = safeMode ? {} : (snapshot.tokenOverrides ?? {});
  let appliedOverrideCount = 0;
  for (const [key, value] of Object.entries(overrides)) {
    if (key.startsWith('--omt-') && typeof value === 'string' && value.trim()) {
      root.style.setProperty(key, value);
      appliedOverrideCount += 1;
    }
  }

  const cssToInject = safeMode
    ? ''
    : (snapshot.compiledCss ?? snapshot.customCss ?? '').trim();

  if (appliedOverrideCount > 0 || cssToInject.length > 0) {
    root.dataset.omtHasOverrides = 'true';
  } else {
    delete root.dataset.omtHasOverrides;
  }

  let styleEl = doc.getElementById(CUSTOM_CSS_STYLE_ID) as HTMLStyleElement | null;
  if (cssToInject.length > 0) {
    if (!styleEl) {
      styleEl = doc.createElement('style');
      styleEl.id = CUSTOM_CSS_STYLE_ID;
      doc.head.appendChild(styleEl);
    }
    styleEl.textContent = cssToInject;
  } else if (styleEl) {
    styleEl.textContent = '';
  }

  notifyThemeBridgeUpdated(doc);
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

function commitSnapshot(
  config: ThemeConfig | DotfilesThemeConfig,
  doc?: Document,
): L1ThemeSnapshot {
  const safeMode = isSafeStyleModeActive();
  const resolvedMode = resolveColorMode(config.mode);
  const targetDoc = doc ?? (typeof document !== 'undefined' ? document : undefined);
  const previewRev = getPreviewRevision();
  const fingerprint = computeThemeFingerprint(config, resolvedMode, safeMode);
  const existingRaw = readPersistedL1SnapshotRaw();

  const previewMatches = previewRev === lastAppliedPreviewRev;
  if (
    fingerprint === lastAppliedFingerprint &&
    previewMatches &&
    lastAppliedSnapshot !== null &&
    lastAppliedEffectiveSnapshot !== null &&
    existingRaw === lastPersistedJson &&
    (!targetDoc ||
      (targetDoc === lastAppliedDoc &&
        isDocumentMatchingSnapshot(targetDoc, lastAppliedEffectiveSnapshot, safeMode)))
  ) {
    return lastAppliedSnapshot;
  }

  const snapshot = buildL1Snapshot(config);
  const appliedSnapshot = safeMode
    ? {
        ...snapshot,
        tokens: buildThemeTokens(config, snapshot.resolvedMode),
        tokenOverrides: {},
        compiledCss: '',
        customCss: '',
      }
    : snapshot;
  const snapshotJson = JSON.stringify(snapshot);
  if (targetDoc) {
    const domMatches =
      previewMatches &&
      isDocumentMatchingSnapshot(targetDoc, appliedSnapshot, safeMode);
    if (!domMatches) {
      applySnapshotToDocument(appliedSnapshot, targetDoc, { safeMode });
    } else if (lastAppliedFingerprint === null) {
      notifyThemeBridgeUpdated(targetDoc);
    }
  }
  if (existingRaw !== snapshotJson) {
    persistL1Snapshot(snapshot);
  }

  lastAppliedFingerprint = fingerprint;
  lastAppliedSnapshot = snapshot;
  lastAppliedEffectiveSnapshot = appliedSnapshot;
  lastAppliedDoc = targetDoc ?? null;
  lastAppliedPreviewRev = previewRev;
  lastPersistedJson = snapshotJson;
  return snapshot;
}

/**
 * Applies theme tokens synchronously for Zen Bento & Terminal Mono (and for M3
 * once the HCT engine is loaded). On the very first M3 activation, marks the
 * document paradigm immediately and resolves the lazy HCT chunk asynchronously
 * with sequence protection against rapid updates.
 */
export function applyAndPersistTheme(
  config: ThemeConfig | DotfilesThemeConfig,
  doc?: Document,
): L1ThemeSnapshot | null {
  const seq = ++applySequence;

  if (config.paradigm !== 'material-you-m3' || cachedM3Builder) {
    return commitSnapshot(config, doc);
  }

  const targetDoc = doc ?? (typeof document !== 'undefined' ? document : undefined);
  if (targetDoc) {
    const resolved = resolveColorMode(config.mode);
    if (targetDoc.documentElement.dataset.paradigm !== 'material-you-m3') {
      targetDoc.documentElement.dataset.paradigm = 'material-you-m3';
    }
    if (targetDoc.documentElement.dataset.mode !== resolved) {
      targetDoc.documentElement.dataset.mode = resolved;
    }
  }

  void ensureM3Engine()
    .then(() => {
      if (seq !== applySequence) return;
      commitSnapshot(config, targetDoc);
    })
    .catch((err) => {
      if (seq !== applySequence) return;
      console.warn(
        '[OhMyTab] Failed to load M3 engine, falling back to base tokens:',
        err,
      );
      commitSnapshot({ ...config, paradigm: 'zen-bento' }, targetDoc);
    });

  return null;
}

export async function applyAndPersistThemeAsync(
  config: ThemeConfig | DotfilesThemeConfig,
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
