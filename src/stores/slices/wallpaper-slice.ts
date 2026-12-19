import {
  type BgmConfig,
  DEFAULT_BGM_CONFIG,
  DEFAULT_WALLPAPER_CONFIG,
  DEFAULT_WALLPAPER_MODE_LINK,
  DEFAULT_WALLPAPER_SHOWCASE,
  type WallpaperConfig,
  type WallpaperModeLinkConfig,
  type WallpaperSceneBinding,
  type WallpaperShowcaseConfig,
} from '@/schemas/dotfiles-defaults';
import { resolveColorMode } from '@/themes/apply-theme';
import type { ResolvedColorMode } from '@/themes/types';
import { extractSceneBinding } from '@/wallpapers/mode-link';

export interface WallpaperSlice {
  wallpaper: WallpaperConfig;
  bgm: BgmConfig;
  updateWallpaper: (patch: Partial<WallpaperConfig>) => void;
  updateWallpaperShowcase: (patch: Partial<WallpaperShowcaseConfig>) => void;
  setWallpaperShowcaseEnabled: (enabled: boolean) => void;
  setWallpaperModeLinkEnabled: (
    enabled: boolean,
    currentMode?: ResolvedColorMode,
  ) => void;
  updateWallpaperModeLinkOptions: (
    patch: Partial<
      Pick<WallpaperModeLinkConfig, 'syncAdjustments' | 'autoExtractM3OnSwitch'>
    >,
  ) => void;
  bindWallpaperModeScene: (
    mode: ResolvedColorMode,
    binding: WallpaperSceneBinding,
  ) => void;
  captureCurrentWallpaperToMode: (mode: ResolvedColorMode) => void;
  clearWallpaperModeScene: (mode: ResolvedColorMode) => void;
  setWallpaperFocalPoint: (x: number, y: number) => void;
  resetWallpaperAdjustments: () => void;
  updateBgm: (patch: Partial<BgmConfig>) => void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function mergeModeLink(
  prev: WallpaperModeLinkConfig | undefined,
  patch: Partial<WallpaperModeLinkConfig>,
): WallpaperModeLinkConfig {
  return {
    ...DEFAULT_WALLPAPER_MODE_LINK,
    ...(prev ?? {}),
    ...patch,
  };
}

type SetWallpaperSlice = (
  partial:
    | Partial<WallpaperSlice>
    | ((state: WallpaperSlice) => Partial<WallpaperSlice>),
) => void;

export function createWallpaperSlice(set: SetWallpaperSlice): WallpaperSlice {
  return {
    wallpaper: {
      ...DEFAULT_WALLPAPER_CONFIG,
      focalPoint: { x: 50, y: 50 },
      showcase: { ...DEFAULT_WALLPAPER_SHOWCASE },
      modeLink: { ...DEFAULT_WALLPAPER_MODE_LINK },
    },
    bgm: { ...DEFAULT_BGM_CONFIG },

    updateWallpaper: (patch) =>
      set((state) => ({
        wallpaper: {
          ...state.wallpaper,
          ...patch,
          ...(patch.showcase
            ? {
                showcase: {
                  ...DEFAULT_WALLPAPER_SHOWCASE,
                  ...(state.wallpaper.showcase ?? {}),
                  ...patch.showcase,
                },
              }
            : {}),
          ...(patch.modeLink
            ? { modeLink: mergeModeLink(state.wallpaper.modeLink, patch.modeLink) }
            : {}),
        },
      })),

    updateWallpaperShowcase: (patch) =>
      set((state) => ({
        wallpaper: {
          ...state.wallpaper,
          showcase: {
            ...DEFAULT_WALLPAPER_SHOWCASE,
            ...(state.wallpaper.showcase ?? {}),
            ...patch,
          },
        },
      })),

    setWallpaperShowcaseEnabled: (enabled) =>
      set((state) => ({
        wallpaper: {
          ...state.wallpaper,
          showcase: {
            ...DEFAULT_WALLPAPER_SHOWCASE,
            ...(state.wallpaper.showcase ?? {}),
            enabled,
          },
        },
      })),

    setWallpaperModeLinkEnabled: (enabled, currentMode) =>
      set((state) => {
        const next = mergeModeLink(state.wallpaper.modeLink, { enabled });
        if (enabled) {
          const mode = currentMode ?? resolveColorMode('system');
          if (!next[mode]) next[mode] = extractSceneBinding(state.wallpaper);
        }
        return { wallpaper: { ...state.wallpaper, modeLink: next } };
      }),

    updateWallpaperModeLinkOptions: (patch) =>
      set((state) => ({
        wallpaper: {
          ...state.wallpaper,
          modeLink: mergeModeLink(state.wallpaper.modeLink, patch),
        },
      })),

    bindWallpaperModeScene: (mode, binding) =>
      set((state) => ({
        wallpaper: {
          ...state.wallpaper,
          modeLink: mergeModeLink(state.wallpaper.modeLink, {
            [mode]: {
              ...binding,
              ...(binding.packProperties
                ? { packProperties: { ...binding.packProperties } }
                : {}),
            },
          }),
        },
      })),

    captureCurrentWallpaperToMode: (mode) =>
      set((state) => ({
        wallpaper: {
          ...state.wallpaper,
          modeLink: mergeModeLink(state.wallpaper.modeLink, {
            [mode]: extractSceneBinding(state.wallpaper),
          }),
        },
      })),

    clearWallpaperModeScene: (mode) =>
      set((state) => {
        const next = mergeModeLink(state.wallpaper.modeLink, {});
        delete next[mode];
        return { wallpaper: { ...state.wallpaper, modeLink: next } };
      }),

    setWallpaperFocalPoint: (x, y) =>
      set((state) => ({
        wallpaper: {
          ...state.wallpaper,
          focalPoint: {
            x: clamp(Math.round(x), 0, 100),
            y: clamp(Math.round(y), 0, 100),
          },
        },
      })),

    resetWallpaperAdjustments: () =>
      set((state) => ({
        wallpaper: {
          ...state.wallpaper,
          fitMode: DEFAULT_WALLPAPER_CONFIG.fitMode,
          focalPoint: { x: 50, y: 50 },
          blur: DEFAULT_WALLPAPER_CONFIG.blur,
          dim: DEFAULT_WALLPAPER_CONFIG.dim,
          brightness: DEFAULT_WALLPAPER_CONFIG.brightness,
          contrast: DEFAULT_WALLPAPER_CONFIG.contrast,
          saturate: DEFAULT_WALLPAPER_CONFIG.saturate,
          vignette: DEFAULT_WALLPAPER_CONFIG.vignette,
          videoPlaybackRate: DEFAULT_WALLPAPER_CONFIG.videoPlaybackRate,
        },
      })),

    updateBgm: (patch) =>
      set((state) => ({
        bgm: {
          ...state.bgm,
          ...patch,
          volume:
            patch.volume !== undefined ? clamp(patch.volume, 0, 1) : state.bgm.volume,
        },
      })),
  };
}
