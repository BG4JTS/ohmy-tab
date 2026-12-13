import type { LiveWallpaperId } from '@/schemas/dotfiles';

export interface DualModeCss {
  light: string;
  dark: string;
}

export const LIVE_WALLPAPER_BACKGROUNDS: Record<
  'starfield' | 'waves' | 'aurora' | 'constellation' | 'mesh-flow' | 'matrix',
  DualModeCss
> = {
  starfield: {
    light: 'linear-gradient(160deg, #e2e8f0 0%, #f1f5f9 100%)',
    dark: 'radial-gradient(circle at 30% 20%, #1e293b 0%, #090d16 70%)',
  },
  waves: {
    light: 'linear-gradient(120deg, #dbeafe, #ccfbf1, #fef3c7, #e0e7ff)',
    dark: 'linear-gradient(120deg, #0f172a, #134e4a, #1e1b4b, #0c4a6e)',
  },
  aurora: {
    light:
      'radial-gradient(circle at 20% 25%, rgba(45, 212, 191, 0.34), transparent 50%), radial-gradient(circle at 80% 30%, rgba(56, 189, 248, 0.32), transparent 52%), radial-gradient(circle at 50% 80%, rgba(167, 139, 250, 0.25), transparent 52%)',
    dark: 'radial-gradient(circle at 20% 25%, rgba(45, 212, 191, 0.28), transparent 48%), radial-gradient(circle at 80% 30%, rgba(56, 189, 248, 0.25), transparent 50%), radial-gradient(circle at 50% 80%, rgba(52, 211, 153, 0.22), transparent 50%)',
  },
  constellation: {
    light: 'radial-gradient(circle at 25% 25%, #e2e8f0 0%, #f8fafc 70%)',
    dark: 'radial-gradient(circle at 70% 20%, #172554 0%, #070b14 75%)',
  },
  'mesh-flow': {
    light: 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%)',
    dark: 'linear-gradient(135deg, #0b1120 0%, #111827 100%)',
  },
  matrix: {
    light: 'linear-gradient(180deg, #f4f7f5 0%, #e9efeb 100%)',
    dark: 'linear-gradient(180deg, #060a07 0%, #0b120d 100%)',
  },
};

/**
 * Low-contrast structural mono grid used by the Terminal Mono paradigm when a
 * colorful preset or live gradient wallpaper is suppressed.
 */
export const TERMINAL_MONO_GRID_CSS: DualModeCss = {
  light:
    'linear-gradient(rgba(12, 15, 13, 0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(12, 15, 13, 0.045) 1px, transparent 1px)',
  dark: 'linear-gradient(rgba(232, 237, 233, 0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(232, 237, 233, 0.045) 1px, transparent 1px)',
};

const CANVAS_PARTICLE_RGB: Record<
  Extract<LiveWallpaperId, 'starfield' | 'rain' | 'constellation' | 'matrix'>,
  DualModeCss
> = {
  starfield: {
    light: '30, 41, 59',
    dark: '226, 232, 240',
  },
  rain: {
    light: '51, 65, 85',
    dark: '186, 230, 253',
  },
  constellation: {
    light: '37, 99, 235',
    dark: '147, 197, 253',
  },
  matrix: {
    light: '22, 101, 52',
    dark: '74, 222, 128',
  },
};

export function getLiveCanvasParticleStyle(
  mode: Extract<LiveWallpaperId, 'starfield' | 'rain' | 'constellation' | 'matrix'>,
  isLight: boolean,
  alpha: number,
): string {
  const rgb = isLight
    ? CANVAS_PARTICLE_RGB[mode].light
    : CANVAS_PARTICLE_RGB[mode].dark;
  return `rgba(${rgb}, ${alpha.toFixed(3)})`;
}

export const LIVE_WALLPAPER_SEEDS: Record<LiveWallpaperId, string> = {
  aurora: '#0d9488',
  starfield: '#3b82f6',
  rain: '#0284c7',
  waves: '#0891b2',
  constellation: '#4f46e5',
  'mesh-flow': '#2563eb',
  matrix: '#16a34a',
};

export const PRESET_WALLPAPER_SEEDS: Record<string, string> = {
  'aurora-mist': '#2f6f5e',
  'topo-grid': '#0284c7',
  'warm-paper': '#c25e3e',
  'midnight-mesh': '#475569',
};

export function getLiveWallpaperPreviewCss(
  liveId: LiveWallpaperId,
  isLight: boolean,
): string {
  const key = liveId === 'rain' ? 'starfield' : liveId;
  return isLight
    ? LIVE_WALLPAPER_BACKGROUNDS[key].light
    : LIVE_WALLPAPER_BACKGROUNDS[key].dark;
}

export function getWallpaperDimColor(isLight: boolean, dim: number): string {
  return isLight ? `rgba(255, 255, 255, ${dim * 0.55})` : `rgba(0, 0, 0, ${dim})`;
}
