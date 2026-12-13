import type { WidgetInstanceConfig } from '@/schemas/dotfiles-defaults';
import type { StoredPackFile } from '@/storage/wallpaper-db';

export const PACK_SANDBOX_PATH = '/pack-sandbox.html';

export function getPackSandboxUrl(): string {
  try {
    const rt = (
      globalThis as unknown as {
        chrome?: { runtime?: { getURL?: (path: string) => string } };
      }
    ).chrome?.runtime;
    if (rt?.getURL) {
      return rt.getURL(PACK_SANDBOX_PATH);
    }
  } catch {
    // Web preview fallback
  }
  return PACK_SANDBOX_PATH;
}

export function postPackLoad(
  target: Window,
  entryFile: string,
  files: StoredPackFile[],
  properties: WidgetInstanceConfig,
): void {
  // Clone buffers before transfer so cached copies remain reusable
  const transferables: Transferable[] = [];
  const payloadFiles = files.map((f) => {
    const cloned = f.data.slice(0);
    transferables.push(cloned);
    return {
      path: f.path,
      mimeType: f.mimeType,
      buffer: cloned,
    };
  });

  target.postMessage(
    {
      type: 'omt:pack:load',
      entryFile,
      files: payloadFiles,
      properties,
    },
    '*',
    transferables,
  );
}

export function postPackProperties(
  target: Window,
  properties: WidgetInstanceConfig,
): void {
  target.postMessage({ type: 'omt:pack:properties', properties }, '*');
}

export function postPackPause(target: Window, paused: boolean): void {
  target.postMessage({ type: 'omt:pack:pause', paused }, '*');
}

export function postPackAudioSpectrum(target: Window, spectrum: number[]): void {
  target.postMessage({ type: 'omt:pack:audio', spectrum }, '*');
}

export function rgbFloatToHex(raw: string): string {
  const parts = raw.trim().split(/\s+/).map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return /^#[0-9a-fA-F]{6}$/.test(raw) ? raw : '#3b82f6';
  }
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n * 255)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(parts[0] ?? 0)}${toHex(parts[1] ?? 0)}${toHex(parts[2] ?? 0)}`;
}

export function hexToRgbFloat(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '0.2 0.5 0.9';
  const r = (Number.parseInt(clean.slice(0, 2), 16) / 255).toFixed(3);
  const g = (Number.parseInt(clean.slice(2, 4), 16) / 255).toFixed(3);
  const b = (Number.parseInt(clean.slice(4, 6), 16) / 255).toFixed(3);
  return `${r} ${g} ${b}`;
}
