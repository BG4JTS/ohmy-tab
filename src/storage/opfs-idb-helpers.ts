/**
 * Shared Origin Private File System (OPFS) and IndexedDB utility helpers
 * reused by both wallpaper media storage and local sandboxed widget pack storage.
 */

export type OpenIdbFn = () => Promise<IDBDatabase | null>;

export async function getOpfsRoot(): Promise<FileSystemDirectoryHandle | null> {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.storage?.getDirectory !== 'function'
  ) {
    return null;
  }
  try {
    return await navigator.storage.getDirectory();
  } catch {
    return null;
  }
}

export async function writeOpfsFile(segments: string[], blob: Blob): Promise<boolean> {
  const root = await getOpfsRoot();
  if (!root || segments.length === 0) return false;
  try {
    let dir = root;
    for (let i = 0; i < segments.length - 1; i += 1) {
      const seg = segments[i];
      if (!seg) return false;
      dir = await dir.getDirectoryHandle(seg, { create: true });
    }
    const fileName = segments[segments.length - 1];
    if (!fileName) return false;
    const fileHandle = await dir.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(blob);
    await writable.close();
    return true;
  } catch {
    return false;
  }
}

export async function readOpfsFile(segments: string[]): Promise<Blob | null> {
  const root = await getOpfsRoot();
  if (!root || segments.length === 0) return null;
  try {
    let dir = root;
    for (let i = 0; i < segments.length - 1; i += 1) {
      const seg = segments[i];
      if (!seg) return null;
      dir = await dir.getDirectoryHandle(seg);
    }
    const fileName = segments[segments.length - 1];
    if (!fileName) return null;
    const fileHandle = await dir.getFileHandle(fileName);
    return await fileHandle.getFile();
  } catch {
    return null;
  }
}

export async function removeOpfsEntry(
  segments: string[],
  recursive = false,
): Promise<void> {
  const root = await getOpfsRoot();
  if (!root || segments.length === 0) return;
  try {
    let dir = root;
    for (let i = 0; i < segments.length - 1; i += 1) {
      const seg = segments[i];
      if (!seg) return;
      dir = await dir.getDirectoryHandle(seg);
    }
    const target = segments[segments.length - 1];
    if (!target) return;
    await dir.removeEntry(target, { recursive });
  } catch {
    // Ignore missing OPFS entry
  }
}

export async function putIdbValue(
  openDb: OpenIdbFn,
  storeName: string,
  value: unknown,
  key?: string,
): Promise<boolean> {
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      if (key !== undefined) {
        store.put(value, key);
      } else {
        store.put(value);
      }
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

export async function getIdbValue<T>(
  openDb: OpenIdbFn,
  storeName: string,
  key: string,
): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as T | undefined) ?? null);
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

export async function getAllIdbValues<T>(
  openDb: OpenIdbFn,
  storeName: string,
): Promise<T[]> {
  const db = await openDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => {
        db.close();
        resolve(Array.isArray(req.result) ? (req.result as T[]) : []);
      };
      req.onerror = () => {
        db.close();
        resolve([]);
      };
    } catch {
      db.close();
      resolve([]);
    }
  });
}

export async function deleteIdbValue(
  openDb: OpenIdbFn,
  storeName: string,
  key: string,
): Promise<void> {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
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
