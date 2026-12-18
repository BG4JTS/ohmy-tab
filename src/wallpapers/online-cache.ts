const ONLINE_CACHE_DIR = 'omt-online-wallpaper-cache';
const MAX_CACHED_BYTES = 20 * 1024 * 1024; // 20 MB per cached image

function hashUrlKey(url: string): string {
  let hash = 2166136261;
  for (let i = 0; i < url.length; i += 1) {
    hash ^= url.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `wp-${(hash >>> 0).toString(36)}.bin`;
}

async function getCacheDir(create: boolean): Promise<FileSystemDirectoryHandle | null> {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.storage?.getDirectory !== 'function'
  ) {
    return null;
  }
  try {
    const root = await navigator.storage.getDirectory();
    return await root.getDirectoryHandle(ONLINE_CACHE_DIR, { create });
  } catch {
    return null;
  }
}

/**
 * Loads a previously auto-cached online wallpaper Blob from L3 OPFS for 0ms local render.
 */
export async function loadCachedOnlineWallpaper(url: string): Promise<Blob | null> {
  const trimmed = url.trim();
  if (!trimmed) return null;
  const dir = await getCacheDir(false);
  if (!dir) return null;
  try {
    const fileHandle = await dir.getFileHandle(hashUrlKey(trimmed), { create: false });
    const file = await fileHandle.getFile();
    return file.size > 0 ? file : null;
  } catch {
    return null;
  }
}

/**
 * Fetches and auto-caches an online wallpaper to L3 OPFS in the background.
 * Silently no-ops if CORS blocks or OPFS is unavailable.
 */
export async function cacheOnlineWallpaperToOpfs(
  url: string,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const trimmed = url.trim();
  if (!trimmed || !/^https:\/\//i.test(trimmed)) return false;
  const dir = await getCacheDir(true);
  if (!dir) return false;
  try {
    const res = await fetchImpl(trimmed);
    if (!res.ok) return false;
    const blob = await res.blob();
    if (blob.size === 0 || blob.size > MAX_CACHED_BYTES) return false;
    const fileHandle = await dir.getFileHandle(hashUrlKey(trimmed), { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(blob);
    await writable.close();
    return true;
  } catch {
    return false;
  }
}
