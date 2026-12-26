import type {
  WallpaperConfig,
  WallpaperSceneBinding,
} from '@/schemas/dotfiles-defaults';
import type { ResolvedColorMode } from '@/themes/types';

/**
 * Extracts a reusable scene snapshot from a `WallpaperConfig` for binding
 * to either the light or dark mode slot.
 */
export function extractSceneBinding(wallpaper: WallpaperConfig): WallpaperSceneBinding {
  return {
    source: wallpaper.source,
    ...(wallpaper.presetId !== undefined ? { presetId: wallpaper.presetId } : {}),
    ...(wallpaper.bingIndex !== undefined ? { bingIndex: wallpaper.bingIndex } : {}),
    ...(wallpaper.onlineCategory !== undefined
      ? { onlineCategory: wallpaper.onlineCategory }
      : {}),
    ...(wallpaper.customUrl !== undefined ? { customUrl: wallpaper.customUrl } : {}),
    ...(wallpaper.liveId !== undefined ? { liveId: wallpaper.liveId } : {}),
    ...(wallpaper.activeLocalId !== undefined
      ? { activeLocalId: wallpaper.activeLocalId }
      : {}),
    ...(wallpaper.packId !== undefined ? { packId: wallpaper.packId } : {}),
    ...(wallpaper.onlineTitle !== undefined
      ? { onlineTitle: wallpaper.onlineTitle }
      : {}),
    ...(wallpaper.onlineAuthor !== undefined
      ? { onlineAuthor: wallpaper.onlineAuthor }
      : {}),
    ...(wallpaper.onlineDominantColor !== undefined
      ? { onlineDominantColor: wallpaper.onlineDominantColor }
      : {}),
    ...(wallpaper.blur !== undefined ? { blur: wallpaper.blur } : {}),
    ...(wallpaper.dim !== undefined ? { dim: wallpaper.dim } : {}),
    ...(wallpaper.brightness !== undefined ? { brightness: wallpaper.brightness } : {}),
    ...(wallpaper.contrast !== undefined ? { contrast: wallpaper.contrast } : {}),
    ...(wallpaper.saturate !== undefined ? { saturate: wallpaper.saturate } : {}),
    ...(wallpaper.vignette !== undefined ? { vignette: wallpaper.vignette } : {}),
    ...(wallpaper.surfaceOpacity !== undefined
      ? { surfaceOpacity: wallpaper.surfaceOpacity }
      : {}),
    ...(wallpaper.packProperties
      ? { packProperties: { ...wallpaper.packProperties } }
      : {}),
  };
}

/**
 * Resolves the effective `WallpaperConfig` for the given resolved color mode.
 * When `modeLink.enabled` is true and a binding exists for `resolvedMode`,
 * overlays the bound scene (and optionally its visual adjustments) onto `wallpaper`.
 */
export function resolveEffectiveWallpaper<
  T extends Pick<
    WallpaperConfig,
    | 'source'
    | 'presetId'
    | 'bingIndex'
    | 'onlineCategory'
    | 'customUrl'
    | 'liveId'
    | 'activeLocalId'
    | 'packId'
    | 'packProperties'
    | 'onlineTitle'
    | 'onlineAuthor'
    | 'onlineDominantColor'
    | 'blur'
    | 'dim'
    | 'brightness'
    | 'contrast'
    | 'saturate'
    | 'vignette'
    | 'surfaceOpacity'
    | 'modeLink'
  >,
>(wallpaper: T, resolvedMode: ResolvedColorMode): T {
  const modeLink = wallpaper.modeLink;
  if (!modeLink?.enabled) return wallpaper;

  const binding = modeLink[resolvedMode];
  if (!binding) return wallpaper;

  const next: T = {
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
    if (binding.blur !== undefined) next.blur = binding.blur;
    if (binding.dim !== undefined) next.dim = binding.dim;
    if (binding.brightness !== undefined) next.brightness = binding.brightness;
    if (binding.contrast !== undefined) next.contrast = binding.contrast;
    if (binding.saturate !== undefined) next.saturate = binding.saturate;
    if (binding.vignette !== undefined) next.vignette = binding.vignette;
    if (binding.surfaceOpacity !== undefined) {
      next.surfaceOpacity = binding.surfaceOpacity;
    }
  }

  return next;
}
