import {
  argbFromHex,
  blueFromArgb,
  greenFromArgb,
  Hct,
  hexFromArgb,
  redFromArgb,
} from '@material/material-color-utilities';
import { DEFAULT_SEED_COLOR, normalizeSeedHex } from './m3-engine';
import type { ResolvedColorMode, ThemeConfig, ThemeTokens } from './types';

export interface SeedColorPreset {
  id: string;
  label: string;
  hex: string;
}

export const SEED_COLOR_PRESETS: readonly SeedColorPreset[] = [
  { id: 'forest-sage', label: 'Forest Sage', hex: '#2f6f5e' },
  { id: 'ocean-cobalt', label: 'Ocean Cobalt', hex: '#2563eb' },
  { id: 'terracotta', label: 'Terracotta', hex: '#c25e3e' },
  { id: 'amber-ochre', label: 'Amber Ochre', hex: '#b45309' },
  { id: 'crimson-rose', label: 'Crimson Rose', hex: '#be123c' },
  { id: 'mineral-slate', label: 'Mineral Slate', hex: '#475569' },
] as const;

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  paradigm: 'zen-bento',
  mode: 'dark',
  seedColor: DEFAULT_SEED_COLOR,
  m3Variant: 'tonal-spot',
  customCss: '',
};

function hctToRgba(hue: number, chroma: number, tone: number, alpha: number): string {
  const argb = Hct.from(hue, chroma, tone).toInt();
  return `rgba(${redFromArgb(argb)}, ${greenFromArgb(argb)}, ${blueFromArgb(argb)}, ${alpha})`;
}

/**
 * Default non-M3 theme paradigm: Zen Bento.
 * Restrained mineral neutrals, crisp 1px specular borders, balanced 16px corners,
 * and a calm singular accent calibrated from the chosen seed hue.
 */
export function buildZenBentoTokens(
  seedColor: string,
  resolvedMode: ResolvedColorMode,
): ThemeTokens {
  const safeHex = normalizeSeedHex(seedColor);
  const seedHct = Hct.fromInt(argbFromHex(safeHex));
  const hue = seedHct.hue;
  const accentChroma = Math.min(Math.max(seedHct.chroma, 24), 48);

  if (resolvedMode === 'light') {
    const primaryHex = hexFromArgb(Hct.from(hue, accentChroma, 38).toInt());
    const onPrimaryHex = hexFromArgb(Hct.from(hue, 12, 98).toInt());
    const onPrimaryContainerHex = hexFromArgb(Hct.from(hue, accentChroma, 22).toInt());

    return {
      '--omt-bg': '#f4f6f7',
      '--omt-bg-accent': `radial-gradient(circle at 18% 10%, ${hctToRgba(hue, accentChroma, 65, 0.12)}, transparent 50%)`,
      '--omt-surface-lowest': '#ffffff',
      '--omt-surface-low': 'rgba(255, 255, 255, 0.82)',
      '--omt-surface': 'rgba(255, 255, 255, 0.92)',
      '--omt-surface-high': 'rgba(255, 255, 255, 0.96)',
      '--omt-surface-highest': '#e8ecef',
      '--omt-on-bg': '#111618',
      '--omt-on-surface': '#182024',
      '--omt-on-surface-variant': '#58666d',
      '--omt-primary': primaryHex,
      '--omt-on-primary': onPrimaryHex,
      '--omt-primary-container': hctToRgba(hue, accentChroma, 55, 0.15),
      '--omt-on-primary-container': onPrimaryContainerHex,
      '--omt-secondary-container': 'rgba(24, 32, 36, 0.06)',
      '--omt-on-secondary-container': '#273339',
      '--omt-tertiary-container': hctToRgba((hue + 35) % 360, 26, 55, 0.14),
      '--omt-on-tertiary-container': hexFromArgb(
        Hct.from((hue + 35) % 360, 28, 26).toInt(),
      ),
      '--omt-outline': '#95a3aa',
      '--omt-outline-variant': 'rgba(17, 22, 24, 0.09)',
      '--omt-state-hover': 'rgba(17, 22, 24, 0.04)',
      '--omt-state-press': 'rgba(17, 22, 24, 0.08)',
      '--omt-radius-card': '16px',
      '--omt-radius-control': '10px',
      '--omt-radius-pill': '12px',
      '--omt-surface-blur': '14px',
      '--omt-card-border-width': '1px',
      '--omt-shadow-card': `0 12px 28px -16px ${hctToRgba(hue, 12, 20, 0.16)}`,
      '--omt-ease': 'cubic-bezier(0.2, 0, 0, 1)',
      '--omt-duration': '180ms',
    };
  }

  const primaryHex = hexFromArgb(Hct.from(hue, accentChroma, 72).toInt());
  const onPrimaryHex = hexFromArgb(Hct.from(hue, accentChroma, 14).toInt());
  const onPrimaryContainerHex = hexFromArgb(Hct.from(hue, accentChroma, 88).toInt());

  return {
    '--omt-bg': '#0f1214',
    '--omt-bg-accent': `radial-gradient(circle at 18% 12%, ${hctToRgba(hue, accentChroma, 48, 0.16)}, transparent 52%)`,
    '--omt-surface-lowest': '#0a0c0e',
    '--omt-surface-low': 'rgba(22, 27, 31, 0.78)',
    '--omt-surface': 'rgba(28, 34, 39, 0.88)',
    '--omt-surface-high': 'rgba(35, 42, 48, 0.92)',
    '--omt-surface-highest': '#2b343c',
    '--omt-on-bg': '#f1f5f4',
    '--omt-on-surface': '#e6ecea',
    '--omt-on-surface-variant': '#94a39e',
    '--omt-primary': primaryHex,
    '--omt-on-primary': onPrimaryHex,
    '--omt-primary-container': hctToRgba(hue, accentChroma, 64, 0.18),
    '--omt-on-primary-container': onPrimaryContainerHex,
    '--omt-secondary-container': 'rgba(255, 255, 255, 0.07)',
    '--omt-on-secondary-container': '#d2dcd9',
    '--omt-tertiary-container': hctToRgba((hue + 35) % 360, 26, 62, 0.18),
    '--omt-on-tertiary-container': hexFromArgb(
      Hct.from((hue + 35) % 360, 28, 86).toInt(),
    ),
    '--omt-outline': '#4d5d58',
    '--omt-outline-variant': 'rgba(255, 255, 255, 0.08)',
    '--omt-state-hover': 'rgba(255, 255, 255, 0.05)',
    '--omt-state-press': 'rgba(255, 255, 255, 0.09)',
    '--omt-radius-card': '16px',
    '--omt-radius-control': '10px',
    '--omt-radius-pill': '12px',
    '--omt-surface-blur': '14px',
    '--omt-card-border-width': '1px',
    '--omt-shadow-card': '0 14px 32px -16px rgba(0, 0, 0, 0.52)',
    '--omt-ease': 'cubic-bezier(0.2, 0, 0, 1)',
    '--omt-duration': '180ms',
  };
}
