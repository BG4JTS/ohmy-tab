import { DEFAULT_SEED_COLOR, FONT_STACKS, normalizeSeedHex } from './tokens-shared';
import type {
  FontFamilyPreference,
  ResolvedColorMode,
  ThemeConfig,
  ThemeTokens,
} from './types';

export interface WallpaperPreset {
  id: string;
  label: string;
  darkCss: string;
  lightCss: string;
}

export const WALLPAPER_PRESETS: readonly WallpaperPreset[] = [
  {
    id: 'aurora-mist',
    label: 'Aurora Mist',
    darkCss:
      'radial-gradient(ellipse 80% 60% at 15% 15%, rgba(47, 111, 94, 0.36), transparent 60%), radial-gradient(ellipse 70% 55% at 85% 85%, rgba(37, 99, 235, 0.24), transparent 60%), linear-gradient(160deg, #0b1012 0%, #11181c 100%)',
    lightCss:
      'radial-gradient(ellipse 80% 60% at 15% 15%, rgba(47, 111, 94, 0.16), transparent 60%), radial-gradient(ellipse 70% 55% at 85% 85%, rgba(37, 99, 235, 0.12), transparent 60%), linear-gradient(160deg, #eef3f5 0%, #f8fafb 100%)',
  },
  {
    id: 'topo-grid',
    label: 'Topo Grid',
    darkCss:
      'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px), radial-gradient(circle at 75% 20%, rgba(56, 189, 248, 0.16), transparent 45%)',
    lightCss:
      'linear-gradient(rgba(15,23,42,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.05) 1px, transparent 1px), radial-gradient(circle at 75% 20%, rgba(37, 99, 235, 0.09), transparent 45%)',
  },
  {
    id: 'warm-paper',
    label: 'Warm Dune',
    darkCss:
      'radial-gradient(circle at 20% 80%, rgba(194, 94, 62, 0.26), transparent 55%), radial-gradient(circle at 80% 15%, rgba(180, 83, 9, 0.22), transparent 50%), linear-gradient(180deg, #161311 0%, #0f0d0c 100%)',
    lightCss:
      'radial-gradient(circle at 20% 80%, rgba(194, 94, 62, 0.14), transparent 55%), radial-gradient(circle at 80% 15%, rgba(180, 83, 9, 0.12), transparent 50%), linear-gradient(180deg, #f7f3ee 0%, #efe9e0 100%)',
  },
  {
    id: 'midnight-mesh',
    label: 'Mineral Slate',
    darkCss:
      'radial-gradient(circle at 50% 0%, rgba(148, 163, 184, 0.18), transparent 60%), linear-gradient(145deg, #090c10 0%, #161d26 100%)',
    lightCss:
      'radial-gradient(circle at 50% 0%, rgba(71, 85, 105, 0.12), transparent 60%), linear-gradient(145deg, #e7edf3 0%, #f5f7fa 100%)',
  },
] as const;

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  paradigm: 'zen-bento',
  mode: 'dark',
  seedColor: DEFAULT_SEED_COLOR,
  m3Variant: 'tonal-spot',
  fontFamily: 'sans',
  customCss: '',
};

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const r = Number.parseInt(hex.slice(1, 3), 16) / 255;
  const g = Number.parseInt(hex.slice(3, 5), 16) / 255;
  const b = Number.parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) {
    return { h: 165, s: 0, l: l * 100 };
  }
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: s * 100, l: l * 100 };
}

function hslToRgb(h: number, sPct: number, lPct: number): [number, number, number] {
  const hue = ((h % 360) + 360) % 360;
  const s = Math.max(0, Math.min(100, sPct)) / 100;
  const l = Math.max(0, Math.min(100, lPct)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hue < 60) [r1, g1, b1] = [c, x, 0];
  else if (hue < 120) [r1, g1, b1] = [x, c, 0];
  else if (hue < 180) [r1, g1, b1] = [0, c, x];
  else if (hue < 240) [r1, g1, b1] = [0, x, c];
  else if (hue < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return [
    Math.round((r1 + m) * 255),
    Math.round((g1 + m) * 255),
    Math.round((b1 + m) * 255),
  ];
}

function hslToHex(h: number, s: number, l: number): string {
  const [r, g, b] = hslToRgb(h, s, l);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function hslToRgba(h: number, s: number, l: number, alpha: number): string {
  const [r, g, b] = hslToRgb(h, s, l);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Default non-M3 theme paradigm: Zen Bento.
 * Zero dependency on @material/material-color-utilities so cold-start stays ultra-light.
 */
export function buildZenBentoTokens(
  seedColor: string,
  resolvedMode: ResolvedColorMode,
  fontFamily: FontFamilyPreference = 'sans',
): ThemeTokens {
  const safeHex = normalizeSeedHex(seedColor);
  const { h: hue, s } = hexToHsl(safeHex);
  const sat = Math.min(Math.max(s, 30), 58);

  if (resolvedMode === 'light') {
    const primaryHex = hslToHex(hue, sat, 34);
    const onPrimaryHex = '#f8fbfa';
    const onPrimaryContainerHex = hslToHex(hue, sat, 20);

    return {
      '--omt-bg': '#f4f6f7',
      '--omt-bg-accent': `radial-gradient(circle at 18% 10%, ${hslToRgba(hue, sat, 55, 0.12)}, transparent 50%)`,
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
      '--omt-primary-container': hslToRgba(hue, sat, 48, 0.15),
      '--omt-on-primary-container': onPrimaryContainerHex,
      '--omt-secondary-container': 'rgba(24, 32, 36, 0.06)',
      '--omt-on-secondary-container': '#273339',
      '--omt-tertiary-container': hslToRgba((hue + 35) % 360, 34, 48, 0.14),
      '--omt-on-tertiary-container': hslToHex((hue + 35) % 360, 38, 24),
      '--omt-danger': '#c5221f',
      '--omt-on-danger': '#ffffff',
      '--omt-outline': '#95a3aa',
      '--omt-outline-variant': 'rgba(17, 22, 24, 0.09)',
      '--omt-state-hover': 'rgba(17, 22, 24, 0.04)',
      '--omt-state-press': 'rgba(17, 22, 24, 0.08)',
      '--omt-radius-card': '16px',
      '--omt-radius-control': '10px',
      '--omt-radius-pill': '12px',
      '--omt-radius-dock': '16px',
      '--omt-radius-app-icon': '24%',
      '--omt-surface-blur': '14px',
      '--omt-card-border-width': '1px',
      '--omt-card-inset-highlight': 'inset 0 1px 0 rgba(255, 255, 255, 0.65)',
      '--omt-shadow-card': `0 12px 28px -16px ${hslToRgba(hue, 16, 18, 0.16)}`,
      '--omt-ease': 'cubic-bezier(0.2, 0, 0, 1)',
      '--omt-duration': '180ms',
      '--omt-font-family': FONT_STACKS[fontFamily],
    };
  }

  const primaryHex = hslToHex(hue, sat, 68);
  const onPrimaryHex = hslToHex(hue, Math.min(sat, 36), 12);
  const onPrimaryContainerHex = hslToHex(hue, Math.min(sat, 42), 88);

  return {
    '--omt-bg': '#0f1214',
    '--omt-bg-accent': `radial-gradient(circle at 18% 12%, ${hslToRgba(hue, sat, 44, 0.16)}, transparent 52%)`,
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
    '--omt-primary-container': hslToRgba(hue, sat, 54, 0.18),
    '--omt-on-primary-container': onPrimaryContainerHex,
    '--omt-secondary-container': 'rgba(255, 255, 255, 0.07)',
    '--omt-on-secondary-container': '#d2dcd9',
    '--omt-tertiary-container': hslToRgba((hue + 35) % 360, 34, 54, 0.18),
    '--omt-on-tertiary-container': hslToHex((hue + 35) % 360, 36, 86),
    '--omt-danger': '#f28b82',
    '--omt-on-danger': '#380a08',
    '--omt-outline': '#4d5d58',
    '--omt-outline-variant': 'rgba(255, 255, 255, 0.08)',
    '--omt-state-hover': 'rgba(255, 255, 255, 0.05)',
    '--omt-state-press': 'rgba(255, 255, 255, 0.09)',
    '--omt-radius-card': '16px',
    '--omt-radius-control': '10px',
    '--omt-radius-pill': '12px',
    '--omt-radius-dock': '16px',
    '--omt-radius-app-icon': '24%',
    '--omt-surface-blur': '14px',
    '--omt-card-border-width': '1px',
    '--omt-card-inset-highlight': 'inset 0 1px 0 rgba(255, 255, 255, 0.06)',
    '--omt-shadow-card': '0 14px 32px -16px rgba(0, 0, 0, 0.52)',
    '--omt-ease': 'cubic-bezier(0.2, 0, 0, 1)',
    '--omt-duration': '180ms',
    '--omt-font-family': FONT_STACKS[fontFamily],
  };
}

/**
 * 3rd Paradigm: Terminal Mono.
 * High-contrast developer grid, crisp 4px corners, 1px solid wireframes,
 * zero backdrop blur, and snappy 90ms feedback.
 */
export function buildTerminalMonoTokens(
  seedColor: string,
  resolvedMode: ResolvedColorMode,
  fontFamily: FontFamilyPreference = 'mono',
): ThemeTokens {
  const safeHex = normalizeSeedHex(seedColor);
  const { h: hue, s } = hexToHsl(safeHex);
  const sat = Math.min(Math.max(s, 45), 76);

  if (resolvedMode === 'light') {
    const primaryHex = hslToHex(hue, sat, 32);
    return {
      '--omt-bg': '#f4f4f0',
      '--omt-bg-accent': 'none',
      '--omt-surface-lowest': '#fafaf7',
      '--omt-surface-low': '#f8f8f5',
      '--omt-surface': '#ffffff',
      '--omt-surface-high': '#efefea',
      '--omt-surface-highest': '#e6e6df',
      '--omt-on-bg': '#0c0f0d',
      '--omt-on-surface': '#121614',
      '--omt-on-surface-variant': '#4b5550',
      '--omt-primary': primaryHex,
      '--omt-on-primary': '#ffffff',
      '--omt-primary-container': hslToRgba(hue, sat, 45, 0.14),
      '--omt-on-primary-container': hslToHex(hue, sat, 20),
      '--omt-secondary-container': '#e4e6e1',
      '--omt-on-secondary-container': '#1c2420',
      '--omt-tertiary-container': hslToRgba((hue + 40) % 360, 42, 46, 0.14),
      '--omt-on-tertiary-container': hslToHex((hue + 40) % 360, 42, 22),
      '--omt-danger': '#b91c1c',
      '--omt-on-danger': '#ffffff',
      '--omt-outline': '#2c3530',
      '--omt-outline-variant': 'rgba(12, 15, 13, 0.22)',
      '--omt-state-hover': 'rgba(12, 15, 13, 0.06)',
      '--omt-state-press': 'rgba(12, 15, 13, 0.12)',
      '--omt-radius-card': '4px',
      '--omt-radius-control': '3px',
      '--omt-radius-pill': '3px',
      '--omt-radius-dock': '4px',
      '--omt-radius-app-icon': '4px',
      '--omt-surface-blur': '0px',
      '--omt-card-border-width': '1px',
      '--omt-card-inset-highlight': 'none',
      '--omt-shadow-card': 'none',
      '--omt-ease': 'cubic-bezier(0.2, 0, 0, 1)',
      '--omt-duration': '90ms',
      '--omt-font-family': FONT_STACKS[fontFamily === 'sans' ? 'mono' : fontFamily],
    };
  }

  const primaryHex = hslToHex(hue, sat, 68);
  return {
    '--omt-bg': '#080b0a',
    '--omt-bg-accent': 'none',
    '--omt-surface-lowest': '#050706',
    '--omt-surface-low': '#0c110f',
    '--omt-surface': '#111715',
    '--omt-surface-high': '#161f1c',
    '--omt-surface-highest': '#1b2622',
    '--omt-on-bg': '#e8f3ed',
    '--omt-on-surface': '#dcebe3',
    '--omt-on-surface-variant': '#7d978a',
    '--omt-primary': primaryHex,
    '--omt-on-primary': '#04120c',
    '--omt-primary-container': hslToRgba(hue, sat, 52, 0.2),
    '--omt-on-primary-container': hslToHex(hue, Math.min(sat, 50), 88),
    '--omt-secondary-container': '#19231f',
    '--omt-on-secondary-container': '#cbe0d6',
    '--omt-tertiary-container': hslToRgba((hue + 40) % 360, 42, 52, 0.18),
    '--omt-on-tertiary-container': hslToHex((hue + 40) % 360, 44, 86),
    '--omt-danger': '#f87171',
    '--omt-on-danger': '#2a0808',
    '--omt-outline': '#3d5449',
    '--omt-outline-variant': 'rgba(125, 151, 138, 0.26)',
    '--omt-state-hover': 'rgba(255, 255, 255, 0.06)',
    '--omt-state-press': 'rgba(255, 255, 255, 0.12)',
    '--omt-radius-card': '4px',
    '--omt-radius-control': '3px',
    '--omt-radius-pill': '3px',
    '--omt-radius-dock': '4px',
    '--omt-radius-app-icon': '4px',
    '--omt-surface-blur': '0px',
    '--omt-card-border-width': '1px',
    '--omt-card-inset-highlight': 'none',
    '--omt-shadow-card': 'none',
    '--omt-ease': 'cubic-bezier(0.2, 0, 0, 1)',
    '--omt-duration': '90ms',
    '--omt-font-family': FONT_STACKS[fontFamily === 'sans' ? 'mono' : fontFamily],
  };
}
