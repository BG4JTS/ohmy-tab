import type { WallpaperConfig, WidgetId } from '@/schemas/dotfiles';
import type { ThemeConfig } from './types';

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

export interface WorkspacePreset {
  id: string;
  label: string;
  desc: string;
  theme: Partial<ThemeConfig>;
  wallpaper: Partial<WallpaperConfig>;
  enabledWidgets: WidgetId[];
}

export const WORKSPACE_PRESETS: readonly WorkspacePreset[] = [
  {
    id: 'zen-minimal',
    label: 'Zen Minimal',
    desc: 'Calm mineral Bento with Links & Scratchpad',
    theme: {
      paradigm: 'zen-bento',
      mode: 'dark',
      seedColor: '#2f6f5e',
      fontFamily: 'sans',
    },
    wallpaper: { source: 'none', blur: 0, dim: 0.2 },
    enabledWidgets: ['quick-links', 'scratchpad', 'todo'],
  },
  {
    id: 'pixel-m3',
    label: 'Pixel Material You',
    desc: 'Expressive M3 tonal surfaces & full Bento suite',
    theme: {
      paradigm: 'material-you-m3',
      mode: 'dark',
      seedColor: '#2563eb',
      m3Variant: 'expressive',
      fontFamily: 'sans',
    },
    wallpaper: { source: 'preset', presetId: 'aurora-mist', blur: 0, dim: 0.2 },
    enabledWidgets: ['quick-links', 'scratchpad', 'todo', 'pomodoro', 'countdown'],
  },
  {
    id: 'hacker-terminal',
    label: 'Hacker Terminal',
    desc: 'High-contrast Terminal Mono grid & Pomodoro focus',
    theme: {
      paradigm: 'terminal-mono',
      mode: 'dark',
      seedColor: '#16a34a',
      fontFamily: 'mono',
    },
    wallpaper: { source: 'preset', presetId: 'topo-grid', blur: 0, dim: 0.15 },
    enabledWidgets: ['quick-links', 'scratchpad', 'todo', 'pomodoro'],
  },
] as const;
