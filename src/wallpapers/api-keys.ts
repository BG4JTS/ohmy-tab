import { getExtensionLocalStorage } from '@/stores/debounced-storage';
import type { WallpaperApiKeys } from './types';

/**
 * Isolated private storage key for user-supplied personal API keys.
 * NEVER stored inside OhMyTabDotfiles, NEVER exported in JSON or `omt2:` share codes.
 */
export const PRIVATE_API_KEYS_STORAGE_KEY = 'omt:private:wallpaper-api-keys';

function sanitizeKeys(raw: unknown): WallpaperApiKeys {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  const out: WallpaperApiKeys = {};
  if (typeof obj.unsplash === 'string' && obj.unsplash.trim()) {
    out.unsplash = obj.unsplash.trim().slice(0, 128);
  }
  if (typeof obj.pexels === 'string' && obj.pexels.trim()) {
    out.pexels = obj.pexels.trim().slice(0, 128);
  }
  if (typeof obj.wallhaven === 'string' && obj.wallhaven.trim()) {
    out.wallhaven = obj.wallhaven.trim().slice(0, 128);
  }
  return out;
}

export async function loadWallpaperApiKeys(): Promise<WallpaperApiKeys> {
  try {
    const extStorage = getExtensionLocalStorage();
    if (extStorage) {
      const record = await extStorage.get(PRIVATE_API_KEYS_STORAGE_KEY);
      const val = record[PRIVATE_API_KEYS_STORAGE_KEY];
      if (typeof val === 'string') {
        return sanitizeKeys(JSON.parse(val));
      }
      return sanitizeKeys(val);
    }
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(PRIVATE_API_KEYS_STORAGE_KEY);
      return raw ? sanitizeKeys(JSON.parse(raw)) : {};
    }
  } catch {
    // Ignore storage or JSON errors
  }
  return {};
}

export async function saveWallpaperApiKeys(
  keys: WallpaperApiKeys,
): Promise<WallpaperApiKeys> {
  const clean = sanitizeKeys(keys);
  const serialized = JSON.stringify(clean);
  try {
    const extStorage = getExtensionLocalStorage();
    if (extStorage) {
      await extStorage.set({ [PRIVATE_API_KEYS_STORAGE_KEY]: serialized });
      return clean;
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PRIVATE_API_KEYS_STORAGE_KEY, serialized);
    }
  } catch {
    // Ignore storage quota errors
  }
  return clean;
}
