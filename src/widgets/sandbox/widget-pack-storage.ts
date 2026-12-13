export interface StoredWidgetPackFile {
  path: string;
  mimeType: string;
  data: ArrayBuffer;
}

export interface LocalWidgetPackMeta<TManifest = Record<string, unknown>> {
  packId: string;
  manifest: TManifest;
  entryFile: string;
  fileCount: number;
  totalBytes: number;
  storageBackend: 'opfs' | 'idb';
  opfsPath?: string;
  importedAt: number;
  updatedAt: number;
}

export const LOCAL_WIDGET_PACK_UPDATED_EVENT = 'omt:local-widget-pack-updated';

const DB_NAME = 'omt-widget-packs-db';
const DB_VERSION = 1;
const META_STORE = 'widget_packs_meta';
const FILES_STORE = 'widget_packs_files';
const OPFS_ROOT_DIR = 'local-widgets';
const OPFS_INDEX_FILE = '_omt_pack_index.json';

interface OpfsFileIndex {
  backend: 'opfs';
  files: Array<{ path: string; mimeType: string }>;
}

interface IdbFileRecord {
  backend: 'idb';
  files: StoredWidgetPackFile[];
}

function openWidgetPacksDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(META_STORE)) {
          db.createObjectStore(META_STORE, { keyPath: 'packId' });
        }
        if (!db.objectStoreNames.contains(FILES_STORE)) {
          db.createObjectStore(FILES_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function getOpfsRoot(): Promise<FileSystemDirectoryHandle | null> {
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

export async function isWidgetOpfsAvailable(): Promise<boolean> {
  return (await getOpfsRoot()) !== null;
}

async function writeOpfsFile(segments: string[], data: Blob): Promise<boolean> {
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
    const handle = await dir.getFileHandle(fileName, { create: true });
    const writable = await handle.createWritable();
    await writable.write(data);
    await writable.close();
    return true;
  } catch {
    return false;
  }
}

async function readOpfsFile(segments: string[]): Promise<Blob | null> {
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
    const handle = await dir.getFileHandle(fileName);
    return await handle.getFile();
  } catch {
    return null;
  }
}

async function removeOpfsDir(segments: string[]): Promise<void> {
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
    await dir.removeEntry(target, { recursive: true });
  } catch {
    // Ignore missing OPFS directory
  }
}

async function putIdbValue(
  storeName: string,
  value: unknown,
  key?: string,
): Promise<boolean> {
  const db = await openWidgetPacksDb();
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

async function getIdbValue<T>(storeName: string, key: string): Promise<T | null> {
  const db = await openWidgetPacksDb();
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

async function getAllIdbValues<T>(storeName: string): Promise<T[]> {
  const db = await openWidgetPacksDb();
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

async function deleteIdbValue(storeName: string, key: string): Promise<void> {
  const db = await openWidgetPacksDb();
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

export async function saveLocalWidgetPack<TManifest>(
  packId: string,
  manifest: TManifest,
  entryFile: string,
  files: Array<{ path: string; blob: Blob; mimeType: string }>,
  existingImportedAt?: number,
): Promise<LocalWidgetPackMeta<TManifest> | null> {
  let storageBackend: 'opfs' | 'idb' = 'idb';
  let opfsSuccess = await isWidgetOpfsAvailable();

  if (opfsSuccess) {
    // Clean old directory on reload so removed files do not linger
    await removeOpfsDir([OPFS_ROOT_DIR, packId]);
    for (const file of files) {
      const segs = [OPFS_ROOT_DIR, packId, ...file.path.split('/').filter(Boolean)];
      const ok = await writeOpfsFile(segs, file.blob);
      if (!ok) {
        opfsSuccess = false;
        break;
      }
    }
  }

  const now = Date.now();
  const totalBytes = files.reduce((sum, f) => sum + f.blob.size, 0);

  if (opfsSuccess) {
    storageBackend = 'opfs';
    const indexRecord: OpfsFileIndex = {
      backend: 'opfs',
      files: files.map((f) => ({ path: f.path, mimeType: f.mimeType })),
    };
    const indexBlob = new Blob([JSON.stringify(indexRecord)], {
      type: 'application/json',
    });
    const wroteIndex = await writeOpfsFile(
      [OPFS_ROOT_DIR, packId, OPFS_INDEX_FILE],
      indexBlob,
    );
    if (!wroteIndex) {
      opfsSuccess = false;
      storageBackend = 'idb';
    } else {
      await putIdbValue(FILES_STORE, indexRecord, packId);
    }
  }

  if (!opfsSuccess) {
    const serialized: StoredWidgetPackFile[] = await Promise.all(
      files.map(async (f) => ({
        path: f.path,
        mimeType: f.mimeType,
        data: await f.blob.arrayBuffer(),
      })),
    );
    const idbRecord: IdbFileRecord = { backend: 'idb', files: serialized };
    const ok = await putIdbValue(FILES_STORE, idbRecord, packId);
    if (!ok) return null;
  }

  const meta: LocalWidgetPackMeta<TManifest> = {
    packId,
    manifest,
    entryFile,
    fileCount: files.length,
    totalBytes,
    storageBackend,
    ...(storageBackend === 'opfs' ? { opfsPath: `${OPFS_ROOT_DIR}/${packId}` } : {}),
    importedAt: existingImportedAt ?? now,
    updatedAt: now,
  };

  const savedMeta = await putIdbValue(META_STORE, meta);
  // If OPFS succeeded in a test/runtime without IDB, still return meta
  if (!savedMeta && storageBackend === 'idb') {
    return null;
  }
  return meta;
}

export async function loadLocalWidgetPackFiles(
  packId: string,
): Promise<StoredWidgetPackFile[] | null> {
  const idbRecord = await getIdbValue<OpfsFileIndex | IdbFileRecord>(
    FILES_STORE,
    packId,
  );

  if (idbRecord?.backend === 'idb') {
    return idbRecord.files;
  }

  let opfsIndex: OpfsFileIndex | null =
    idbRecord?.backend === 'opfs' ? idbRecord : null;

  if (!opfsIndex) {
    const indexBlob = await readOpfsFile([OPFS_ROOT_DIR, packId, OPFS_INDEX_FILE]);
    if (indexBlob) {
      try {
        const parsed = JSON.parse(await indexBlob.text()) as OpfsFileIndex;
        if (parsed.backend === 'opfs' && Array.isArray(parsed.files)) {
          opfsIndex = parsed;
        }
      } catch {
        return null;
      }
    }
  }

  if (!opfsIndex) return null;

  const results: StoredWidgetPackFile[] = [];
  for (const entry of opfsIndex.files) {
    const segs = [OPFS_ROOT_DIR, packId, ...entry.path.split('/').filter(Boolean)];
    const blob = await readOpfsFile(segs);
    if (!blob) continue;
    results.push({
      path: entry.path,
      mimeType: entry.mimeType,
      data: await blob.arrayBuffer(),
    });
  }
  return results.length > 0 ? results : null;
}

export async function listLocalWidgetPacks<
  TManifest = Record<string, unknown>,
>(): Promise<LocalWidgetPackMeta<TManifest>[]> {
  const items = await getAllIdbValues<LocalWidgetPackMeta<TManifest>>(META_STORE);
  return items.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getLocalWidgetPackMeta<TManifest = Record<string, unknown>>(
  packId: string,
): Promise<LocalWidgetPackMeta<TManifest> | null> {
  return getIdbValue<LocalWidgetPackMeta<TManifest>>(META_STORE, packId);
}

export async function deleteLocalWidgetPack(packId: string): Promise<void> {
  await removeOpfsDir([OPFS_ROOT_DIR, packId]);
  await deleteIdbValue(FILES_STORE, packId);
  await deleteIdbValue(META_STORE, packId);
}

export function notifyLocalWidgetPackUpdated(packId: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(LOCAL_WIDGET_PACK_UPDATED_EVENT, { detail: { packId } }),
  );
}
