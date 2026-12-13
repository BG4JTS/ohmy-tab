import { create } from 'zustand';
import type { WallpaperSource } from '@/schemas/dotfiles-defaults';

export interface WallpaperPreviewTarget {
  source: WallpaperSource;
  url?: string;
  mediaKind?: 'image' | 'video' | 'pack';
  title: string;
  author?: string;
  attributionUrl?: string;
  dominantColor?: string;
  provider?: string;
  presetId?: string;
  liveId?: string;
  localId?: string;
  packId?: string;
  bingIndex?: number;
  blur: number;
  dim: number;
  surfaceOpacity?: number;
  /** Optional callback invoked when user clicks Apply in WallpaperPreviewBar */
  onApply?: (options: {
    extractM3: boolean;
    blur: number;
    dim: number;
    surfaceOpacity?: number;
  }) => void;
  /** Optional callback invoked when user clicks Save to Local */
  onSaveLocal?: () => Promise<void> | void;
}

interface WallpaperPreviewStore {
  preview: WallpaperPreviewTarget | null;
  startPreview: (target: WallpaperPreviewTarget) => void;
  updatePreviewAdjustment: (patch: {
    blur?: number;
    dim?: number;
    surfaceOpacity?: number;
  }) => void;
  clearPreview: () => void;
}

/**
 * Ephemeral, non-persisted store powering Live Canvas Preview (V030-P2-04).
 * Lets WallpaperGalleryModal collapse into a bottom pill bar while rendering
 * the candidate wallpaper full-screen on the real New Tab canvas.
 */
export const useWallpaperPreviewStore = create<WallpaperPreviewStore>((set) => ({
  preview: null,
  startPreview: (target) => set({ preview: target }),
  updatePreviewAdjustment: (patch) =>
    set((state) => {
      if (!state.preview) return state;
      return {
        preview: {
          ...state.preview,
          ...(patch.blur !== undefined ? { blur: patch.blur } : {}),
          ...(patch.dim !== undefined ? { dim: patch.dim } : {}),
          ...(patch.surfaceOpacity !== undefined
            ? { surfaceOpacity: patch.surfaceOpacity }
            : {}),
        },
      };
    }),
  clearPreview: () => set({ preview: null }),
}));
