import {
  type BgmConfig,
  DEFAULT_BGM_CONFIG,
  DEFAULT_WALLPAPER_CONFIG,
  DEFAULT_WALLPAPER_SHOWCASE,
  type WallpaperConfig,
  type WallpaperShowcaseConfig,
} from '@/schemas/dotfiles-defaults';

export interface WallpaperSlice {
  wallpaper: WallpaperConfig;
  bgm: BgmConfig;
  updateWallpaper: (patch: Partial<WallpaperConfig>) => void;
  updateWallpaperShowcase: (patch: Partial<WallpaperShowcaseConfig>) => void;
  setWallpaperShowcaseEnabled: (enabled: boolean) => void;
  setWallpaperFocalPoint: (x: number, y: number) => void;
  resetWallpaperAdjustments: () => void;
  updateBgm: (patch: Partial<BgmConfig>) => void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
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
