import {
  argbFromHex,
  blueFromArgb,
  type DynamicScheme,
  greenFromArgb,
  Hct,
  hexFromArgb,
  MaterialDynamicColors,
  redFromArgb,
  SchemeExpressive,
  SchemeMonochrome,
  SchemeTonalSpot,
  SchemeVibrant,
} from '@material/material-color-utilities';
import { DEFAULT_SEED_COLOR, FONT_STACKS, normalizeSeedHex } from './tokens-shared';
import type {
  FontFamilyPreference,
  M3Variant,
  ResolvedColorMode,
  ThemeTokens,
} from './types';

export { DEFAULT_SEED_COLOR, FONT_STACKS, normalizeSeedHex };

const mdc = new MaterialDynamicColors();

function createM3Scheme(
  sourceHct: Hct,
  isDark: boolean,
  variant: M3Variant,
): DynamicScheme {
  switch (variant) {
    case 'vibrant':
      return new SchemeVibrant(sourceHct, isDark, 0.0);
    case 'expressive':
      return new SchemeExpressive(sourceHct, isDark, 0.0);
    case 'monochrome':
      return new SchemeMonochrome(sourceHct, isDark, 0.0);
    default:
      return new SchemeTonalSpot(sourceHct, isDark, 0.0);
  }
}

function argbToRgba(argb: number, alpha: number): string {
  const r = redFromArgb(argb);
  const g = greenFromArgb(argb);
  const b = blueFromArgb(argb);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Generates authentic Google Material Design 3 (Material You) design tokens
 * using HCT perceptually uniform color space and Tonal Surface Elevation.
 */
export function buildMaterialYouM3Tokens(
  seedColor: string,
  resolvedMode: ResolvedColorMode,
  variant: M3Variant = 'tonal-spot',
  fontFamily: FontFamilyPreference = 'sans',
): ThemeTokens {
  const safeHex = normalizeSeedHex(seedColor);
  const sourceArgb = argbFromHex(safeHex);
  const sourceHct = Hct.fromInt(sourceArgb);
  const isDark = resolvedMode === 'dark';
  const scheme = createM3Scheme(sourceHct, isDark, variant);

  const surfaceArgb = mdc.surface().getArgb(scheme);
  const onSurfaceArgb = mdc.onSurface().getArgb(scheme);
  const primaryArgb = mdc.primary().getArgb(scheme);
  const tertiaryContainerArgb = mdc.tertiaryContainer().getArgb(scheme);

  return {
    '--omt-bg': hexFromArgb(surfaceArgb),
    '--omt-bg-accent': `radial-gradient(circle at 82% 8%, ${argbToRgba(primaryArgb, isDark ? 0.1 : 0.07)}, transparent 46%), radial-gradient(circle at 12% 88%, ${argbToRgba(tertiaryContainerArgb, isDark ? 0.12 : 0.18)}, transparent 50%)`,
    '--omt-surface-lowest': hexFromArgb(mdc.surfaceContainerLowest().getArgb(scheme)),
    '--omt-surface-low': hexFromArgb(mdc.surfaceContainerLow().getArgb(scheme)),
    '--omt-surface': hexFromArgb(mdc.surfaceContainer().getArgb(scheme)),
    '--omt-surface-high': hexFromArgb(mdc.surfaceContainerHigh().getArgb(scheme)),
    '--omt-surface-highest': hexFromArgb(mdc.surfaceContainerHighest().getArgb(scheme)),
    '--omt-on-bg': hexFromArgb(mdc.onBackground().getArgb(scheme)),
    '--omt-on-surface': hexFromArgb(onSurfaceArgb),
    '--omt-on-surface-variant': hexFromArgb(mdc.onSurfaceVariant().getArgb(scheme)),
    '--omt-primary': hexFromArgb(primaryArgb),
    '--omt-on-primary': hexFromArgb(mdc.onPrimary().getArgb(scheme)),
    '--omt-primary-container': hexFromArgb(mdc.primaryContainer().getArgb(scheme)),
    '--omt-on-primary-container': hexFromArgb(mdc.onPrimaryContainer().getArgb(scheme)),
    '--omt-secondary-container': hexFromArgb(mdc.secondaryContainer().getArgb(scheme)),
    '--omt-on-secondary-container': hexFromArgb(
      mdc.onSecondaryContainer().getArgb(scheme),
    ),
    '--omt-tertiary-container': hexFromArgb(tertiaryContainerArgb),
    '--omt-on-tertiary-container': hexFromArgb(
      mdc.onTertiaryContainer().getArgb(scheme),
    ),
    '--omt-danger': hexFromArgb(mdc.error().getArgb(scheme)),
    '--omt-on-danger': hexFromArgb(mdc.onError().getArgb(scheme)),
    '--omt-outline': hexFromArgb(mdc.outline().getArgb(scheme)),
    '--omt-outline-variant': argbToRgba(
      mdc.outlineVariant().getArgb(scheme),
      isDark ? 0.45 : 0.55,
    ),
    '--omt-state-hover': argbToRgba(onSurfaceArgb, 0.08),
    '--omt-state-press': argbToRgba(onSurfaceArgb, 0.12),
    '--omt-radius-card': '28px',
    '--omt-radius-control': '16px',
    '--omt-radius-pill': '9999px',
    '--omt-radius-dock': '9999px',
    '--omt-radius-app-icon': '28%',
    '--omt-surface-blur': '0px',
    '--omt-card-border-width': '0px',
    '--omt-card-inset-highlight': 'none',
    '--omt-shadow-card': 'none',
    '--omt-ease': 'cubic-bezier(0.05, 0.7, 0.1, 1)',
    '--omt-duration': '320ms',
    '--omt-font-family': FONT_STACKS[fontFamily],
  };
}
