import {
  argbFromRgb,
  hexFromArgb,
  QuantizerCelebi,
  Score,
} from '@material/material-color-utilities';

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function quantizeImageElement(img: HTMLImageElement): string | null {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0, size, size);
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
export async function extractSeedColorFromBlob(blob: Blob): Promise<string | null> {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return null;
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = objectUrl;
    });
    return quantizeImageElement(img);
  } catch {
    return null;
  } finally {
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
    return quantizeImageElement(img) ?? safeFallback;
  } catch {
    return safeFallback;
  }
}
