import {
  argbFromRgb,
  hexFromArgb,
  QuantizerCelebi,
  Score,
} from '@material/material-color-utilities';
import type { WallpaperConfig } from '@/schemas/dotfiles-defaults';
import { LIVE_WALLPAPER_SEEDS, PRESET_WALLPAPER_SEEDS } from '@/themes/live-wallpapers';

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function quantizeCanvasSource(source: CanvasImageSource): string | null {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(source, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  const pixels: number[] = [];
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] ?? 255;
    if (a < 200) continue;
    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;
    pixels.push(argbFromRgb(r, g, b));
  }

  if (pixels.length === 0) return null;

  const quantized = QuantizerCelebi.quantize(pixels, 128);
  const ranked = Score.score(quantized);
  const bestArgb = ranked[0];
  return typeof bestArgb === 'number' ? hexFromArgb(bestArgb).toLowerCase() : null;
}

/**
 * Lazily-loaded local image color quantizer.
 * Downsamples the uploaded wallpaper onto an offscreen 128x128 canvas and runs
 * Google's QuantizerCelebi + Score algorithms to derive the optimal M3 HCT seed hex.
 */
export async function extractSeedColorFromBlob(
  blob: Blob,
  timeoutMs = 2000,
): Promise<string | null> {
  if (
    typeof document === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return null;
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      const timer = setTimeout(() => {
        el.onload = null;
        el.onerror = null;
        reject(new Error('Blob image decode timeout'));
      }, timeoutMs);
      el.onload = () => {
        clearTimeout(timer);
        resolve(el);
      };
      el.onerror = () => {
        clearTimeout(timer);
        reject(new Error('Image decode failed'));
      };
      el.src = objectUrl;
    });
    return quantizeCanvasSource(img);
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Extracts an M3 HCT seed hex from a local video wallpaper (MP4/WebM) by
 * capturing an early decoded frame onto an offscreen 128x128 canvas.
 */
export async function extractSeedColorFromVideoBlob(
  blob: Blob,
  timeoutMs = 4000,
): Promise<string | null> {
  if (
    typeof document === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return null;
  }

  const objectUrl = URL.createObjectURL(blob);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error('Video frame decode timeout'));
      }, timeoutMs);

      const finish = () => {
        clearTimeout(timer);
        resolve();
      };

      video.onloadeddata = () => {
        if (video.duration > 0.6 && Number.isFinite(video.duration)) {
          video.onseeked = finish;
          try {
            video.currentTime = Math.min(0.5, video.duration / 3);
          } catch {
            finish();
          }
        } else {
          finish();
        }
      };
      video.onerror = () => {
        clearTimeout(timer);
        reject(new Error('Video decode failed'));
      };
      video.src = objectUrl;
    });

    if (video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }
    return quantizeCanvasSource(video);
  } catch {
    return null;
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Extracts an M3 HCT seed hex from any online wallpaper URL using `crossOrigin="anonymous"`.
 * Gracefully falls back to pre-computed `fallbackHex` (e.g. Unsplash/Wallhaven dominantColor)
 * whenever an image host lacks CORS headers or canvas readback is tainted.
 */
export async function extractSeedColorFromUrl(
  url: string,
  fallbackHex?: string,
  timeoutMs = 5000,
): Promise<string | null> {
  const safeFallback =
    fallbackHex && HEX_COLOR_RE.test(fallbackHex.trim())
      ? fallbackHex.trim().toLowerCase()
      : null;

  if (typeof document === 'undefined' || !/^https?:\/\//i.test(url)) {
    return safeFallback;
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      const timer = setTimeout(() => {
        el.onload = null;
        el.onerror = null;
        reject(new Error('Image load timeout'));
      }, timeoutMs);
      el.crossOrigin = 'anonymous';
      el.onload = () => {
        clearTimeout(timer);
        resolve(el);
      };
      el.onerror = () => {
        clearTimeout(timer);
        reject(new Error('CORS image load failed'));
      };
      el.src = url;
    });
    return quantizeCanvasSource(img) ?? safeFallback;
  } catch {
    return safeFallback;
  }
}

/**
 * Unified M3 HCT seed color extractor covering every wallpaper source:
 * Live Motion engines, Local Video/Image, Local Dynamic Packs, Online/Bing, and Art Presets.
 */
export async function extractSeedColorForWallpaper(
  wallpaper: WallpaperConfig,
  currentSeed: string,
): Promise<string | null> {
  if (wallpaper.source === 'live') {
    if (wallpaper.liveId === 'mesh-flow') {
      return HEX_COLOR_RE.test(currentSeed) ? currentSeed.toLowerCase() : '#2563eb';
    }
    return LIVE_WALLPAPER_SEEDS[wallpaper.liveId] ?? '#2563eb';
  }

  if (wallpaper.source === 'preset') {
    return PRESET_WALLPAPER_SEEDS[wallpaper.presetId] ?? '#2f6f5e';
  }

  if (wallpaper.source === 'online' || wallpaper.source === 'bing') {
    if (wallpaper.customUrl) {
      return extractSeedColorFromUrl(
        wallpaper.customUrl,
        wallpaper.onlineDominantColor,
      );
    }
    return wallpaper.onlineDominantColor ?? null;
  }

  if (wallpaper.source === 'local') {
    const { loadLibraryWallpaperBlob, loadLocalWallpaper } = await import(
      '@/storage/wallpaper-db'
    );
    const blob = wallpaper.activeLocalId
      ? ((await loadLibraryWallpaperBlob(wallpaper.activeLocalId)) ??
        (await loadLocalWallpaper()))
      : await loadLocalWallpaper();
    if (!blob) return wallpaper.onlineDominantColor ?? null;
    if (blob.type.startsWith('video/')) {
      return (
        (await extractSeedColorFromVideoBlob(blob)) ??
        wallpaper.onlineDominantColor ??
        null
      );
    }
    return (
      (await extractSeedColorFromBlob(blob)) ?? wallpaper.onlineDominantColor ?? null
    );
  }

  if (wallpaper.source === 'pack' && wallpaper.packId) {
    const { getLibraryWallpaperMeta, loadLibraryWallpaperThumb } = await import(
      '@/storage/wallpaper-db'
    );
    const { rgbFloatToHex } = await import('@/wallpapers/pack-sandbox-runtime');
    const meta = await getLibraryWallpaperMeta(wallpaper.packId);
    // Prefer user-adjusted color property on active web pack if present
    const colorSpec = meta?.packProperties?.find((p) => p.type === 'color');
    if (colorSpec) {
      const rawVal = wallpaper.packProperties?.[colorSpec.key] ?? colorSpec.value;
      if (typeof rawVal === 'string') {
        const hex = rgbFloatToHex(rawVal);
        if (HEX_COLOR_RE.test(hex)) return hex.toLowerCase();
      }
    }
    if (meta?.dominantColor && HEX_COLOR_RE.test(meta.dominantColor)) {
      return meta.dominantColor.toLowerCase();
    }
    const thumb = await loadLibraryWallpaperThumb(wallpaper.packId);
    if (thumb) {
      const extracted = await extractSeedColorFromBlob(thumb);
      if (extracted) return extracted;
    }
    return wallpaper.onlineDominantColor ?? null;
  }

  return null;
}
