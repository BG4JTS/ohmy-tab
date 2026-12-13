const DB_NAME = 'omt-media-db';
const STORE_NAME = 'wallpapers';
const ACTIVE_WALLPAPER_KEY = 'active';
const ACTIVE_AUDIO_KEY = 'active-audio';

function openMediaDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function saveBlob(key: string, blob: Blob): Promise<boolean> {
  const db = await openMediaDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, key);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

async function loadBlob(key: string): Promise<Blob | null> {
  const db = await openMediaDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => {
        db.close();
        resolve(req.result instanceof Blob ? req.result : null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function deleteBlob(key: string): Promise<void> {
  const db = await openMediaDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

/** Supports both local images (image/*) and local video wallpapers (video/*) */
export function saveLocalWallpaper(blob: Blob): Promise<boolean> {
  return saveBlob(ACTIVE_WALLPAPER_KEY, blob);
}

export function loadLocalWallpaper(): Promise<Blob | null> {
  return loadBlob(ACTIVE_WALLPAPER_KEY);
}

export function clearLocalWallpaper(): Promise<void> {
  return deleteBlob(ACTIVE_WALLPAPER_KEY);
}

/** Local background music file storage (L3 IndexedDB) */
export function saveLocalAudio(blob: Blob): Promise<boolean> {
  return saveBlob(ACTIVE_AUDIO_KEY, blob);
}

export function loadLocalAudio(): Promise<Blob | null> {
  return loadBlob(ACTIVE_AUDIO_KEY);
}

export function clearLocalAudio(): Promise<void> {
  return deleteBlob(ACTIVE_AUDIO_KEY);
}
