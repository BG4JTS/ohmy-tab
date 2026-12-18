export type ThemeParadigm = 'zen-bento' | 'material-you-m3' | 'terminal-mono';

export type ColorMode = 'system' | 'light' | 'dark';

export type ResolvedColorMode = 'light' | 'dark';

export type M3Variant = 'tonal-spot' | 'vibrant' | 'expressive' | 'monochrome';

export type FontFamilyPreference = 'sans' | 'serif' | 'mono';

export interface ThemeConfig {
  /** Active design language paradigm. Default is 'zen-bento' (NOT M3). */
  paradigm: ThemeParadigm;
  /** Color scheme preference. */
  mode: ColorMode;
  /** Hex seed color (#RRGGBB) driving M3 HCT dynamic palette and Zen accent. */
  seedColor: string;
  /** Material Design 3 dynamic scheme variant when paradigm === 'material-you-m3'. */
  m3Variant: M3Variant;
  /** Typography family preference. */
  fontFamily: FontFamilyPreference;
  /** User-supplied Custom CSS overrides. */
  customCss: string;
}

export const THEME_CSS_VARS = [
  '--omt-bg',
  '--omt-bg-accent',
  '--omt-surface-lowest',
  '--omt-surface-low',
  '--omt-surface',
  '--omt-surface-high',
  '--omt-surface-highest',
  '--omt-on-bg',
  '--omt-on-surface',
  '--omt-on-surface-variant',
  '--omt-primary',
  '--omt-on-primary',
  '--omt-primary-container',
  '--omt-on-primary-container',
  '--omt-secondary-container',
  '--omt-on-secondary-container',
  '--omt-tertiary-container',
  '--omt-on-tertiary-container',
  '--omt-danger',
  '--omt-on-danger',
  '--omt-outline',
  '--omt-outline-variant',
  '--omt-state-hover',
  '--omt-state-press',
  '--omt-radius-card',
  '--omt-radius-control',
  '--omt-radius-pill',
  '--omt-radius-dock',
  '--omt-radius-app-icon',
  '--omt-surface-blur',
  '--omt-card-border-width',
  '--omt-card-inset-highlight',
  '--omt-shadow-card',
  '--omt-ease',
  '--omt-duration',
  '--omt-font-family',
] as const;

export type ThemeCssVar = (typeof THEME_CSS_VARS)[number];

export type ThemeTokens = Record<ThemeCssVar, string>;

export interface L1ThemeSnapshot {
  version: 1;
  paradigm: ThemeParadigm;
  resolvedMode: ResolvedColorMode;
  tokens: ThemeTokens;
  customCss: string;
}

export { isOmtPartId, OMT_PARTS, type OmtPartId } from './omt-parts';

export const L1_SNAPSHOT_STORAGE_KEY = 'omt:l1:theme-snapshot';
