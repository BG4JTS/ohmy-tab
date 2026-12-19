import type {
  WallpaperConfig,
  WallpaperSceneBinding,
} from '@/schemas/dotfiles-defaults';
import type { ResolvedColorMode } from '@/themes/types';

const ADJUSTMENT_KEYS = [
  'blur',
  'dim',
  'brightness',
  'contrast',
  'saturate',
  'vignette',
  'surfaceOpacity',
] as const;

const SCENE_KEYS = [
  'source',
  'presetId',
  'bingIndex',
  'onlineCategory',
  'customUrl',
  'liveId',
  'activeLocalId',
  'packId',
  'onlineTitle',
  'onlineAuthor',
  'onlineDominantColor',
  ...ADJUSTMENT_KEYS,
] as const;

/**
 * Extracts a reusable scene snapshot from a `WallpaperConfig` for binding
 * to either the light or dark mode slot.
 */
export function extractSceneBinding(wallpaper: WallpaperConfig): WallpaperSceneBinding {
  const out: Record<string, unknown> = { source: wallpaper.source };
  for (const key of SCENE_KEYS) {
    const val = wallpaper[key];
    if (val !== undefined) out[key] = val;
  }
  if (wallpaper.packProperties) {
    out.packProperties = { ...wallpaper.packProperties };
  }
  return out as unknown as WallpaperSceneBinding;
}

/**
 * Resolves the effective `WallpaperConfig` for the given resolved color mode.
 * When `modeLink.enabled` is true and a binding exists for `resolvedMode`,
 * overlays the bound scene (and optionally its visual adjustments) onto `wallpaper`.
 */
export function resolveEffectiveWallpaper(
  wallpaper: WallpaperConfig,
  resolvedMode: ResolvedColorMode,
): WallpaperConfig {
  const modeLink = wallpaper.modeLink;
  if (!modeLink?.enabled) return wallpaper;

  const binding = modeLink[resolvedMode];
  if (!binding) return wallpaper;

  const next: WallpaperConfig = {
    ...wallpaper,
    source: binding.source,
    presetId: binding.presetId ?? wallpaper.presetId,
    bingIndex: binding.bingIndex ?? wallpaper.bingIndex,
    onlineCategory: binding.onlineCategory ?? wallpaper.onlineCategory,
    customUrl: binding.customUrl ?? wallpaper.customUrl,
    liveId: binding.liveId ?? wallpaper.liveId,
    activeLocalId: binding.activeLocalId,
    packId: binding.packId,
    packProperties: binding.packProperties ? { ...binding.packProperties } : undefined,
    onlineTitle: binding.onlineTitle,
    onlineAuthor: binding.onlineAuthor,
    onlineDominantColor: binding.onlineDominantColor,
  };

  if (modeLink.syncAdjustments !== false) {
    const mutable = next as unknown as Record<string, unknown>;
    for (const key of ADJUSTMENT_KEYS) {
      if (binding[key] !== undefined) mutable[key] = binding[key];
    }
  }

  return next;
}
