import type { PkgDiagnosticSummary } from '@/wallpapers/pkg/pkg-unpacker';

const DB_NAME = 'omt-media-db';
const DB_VERSION = 2;
const BLOB_STORE = 'wallpapers';
const META_STORE = 'library_meta';
const PACK_FILES_STORE = 'pack_files';

const ACTIVE_WALLPAPER_KEY = 'active';
const ACTIVE_AUDIO_KEY = 'active-audio';
export const OPFS_SIZE_THRESHOLD_BYTES = 2 * 1024 * 1024; // 2 MB

export type LocalMediaKind = 'image' | 'video' | 'pack-web' | 'pack-scene';
export type StorageBackend = 'opfs' | 'idb';

export interface PackPropertyOption {
  label: string;
  value: string | number;
}

export interface PackPropertySpec {
  key: string;
  type: 'color' | 'slider' | 'bool' | 'combo' | 'text' | 'section';
  label: string;
  value: string | number | boolean;
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
  order?: number;
  options?: PackPropertyOption[];
  condition?: string;
}

export interface LocalWallpaperMeta {
  id: string;
  title: string;
  mimeType: string;
  mediaKind: LocalMediaKind;
  sizeBytes: number;
  storageBackend: StorageBackend;
  opfsPath?: string;
  dominantColor?: string;
  sourceUrl?: string;
  entryFile?: string;
  packType?: 'video' | 'web' | 'scene' | 'application';
  packProperties?: PackPropertySpec[];
  supportsAudioProcessing?: boolean;
  pkgOpfsId?: string;
  pkgDiagnostics?: PkgDiagnosticSummary;
  notice?: string;
  createdAt: number;
}

export interface LibraryStorageStats {
  count: number;
  totalBytes: number;
  opfsSupported: boolean;
}

function makeMediaId(prefix = 'wp'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function openMediaDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(BLOB_STORE)) {
          db.createObjectStore(BLOB_STORE);
        }
        if (!db.objectStoreNames.contains(META_STORE)) {
          db.createObjectStore(META_STORE, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(PACK_FILES_STORE)) {
          db.createObjectStore(PACK_FILES_STORE);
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

export async function isOpfsAvailable(): Promise<boolean> {
  return (await getOpfsRoot()) !== null;
}

async function writeOpfsFile(segments: string[], blob: Blob): Promise<boolean> {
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
    const fileHandle = await dir.getFileHandle(fileName);
    return await fileHandle.getFile();
  } catch {
    return null;
  }
}

async function removeOpfsEntry(segments: string[], recursive = false): Promise<void> {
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
    // Ignore missing entry
  }
}

async function putIdbValue(
  storeName: string,
  value: unknown,
  key?: string,
): Promise<boolean> {
  const db = await openMediaDb();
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
  const db = await openMediaDb();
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
  const db = await openMediaDb();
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
  const db = await openMediaDb();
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

// ---------- Legacy single-slot API (kept for full compatibility) ----------

export function saveLocalWallpaper(blob: Blob): Promise<boolean> {
  return putIdbValue(BLOB_STORE, blob, ACTIVE_WALLPAPER_KEY);
}

export async function loadLocalWallpaper(): Promise<Blob | null> {
  const val = await getIdbValue<unknown>(BLOB_STORE, ACTIVE_WALLPAPER_KEY);
  return val instanceof Blob ? val : null;
}

export function clearLocalWallpaper(): Promise<void> {
  return deleteIdbValue(BLOB_STORE, ACTIVE_WALLPAPER_KEY);
}

export function saveLocalAudio(blob: Blob): Promise<boolean> {
  return putIdbValue(BLOB_STORE, blob, ACTIVE_AUDIO_KEY);
}

export async function loadLocalAudio(): Promise<Blob | null> {
  const val = await getIdbValue<unknown>(BLOB_STORE, ACTIVE_AUDIO_KEY);
  return val instanceof Blob ? val : null;
}

export function clearLocalAudio(): Promise<void> {
  return deleteIdbValue(BLOB_STORE, ACTIVE_AUDIO_KEY);
}

// ---------- v0.3.0 L3 Multi-Item Library (IDB v2 + OPFS > 2MB) ----------

export async function saveLibraryWallpaper(input: {
  id?: string;
  title: string;
  blob: Blob;
  thumbBlob?: Blob;
  mediaKind?: LocalMediaKind;
  dominantColor?: string;
  sourceUrl?: string;
  packType?: 'video' | 'web' | 'scene' | 'application';
  entryFile?: string;
  packProperties?: PackPropertySpec[];
  supportsAudioProcessing?: boolean;
  pkgOpfsId?: string;
  pkgDiagnostics?: PkgDiagnosticSummary;
  notice?: string;
}): Promise<LocalWallpaperMeta | null> {
  const id = input.id ?? makeMediaId('wp');
  const mediaKind: LocalMediaKind =
    input.mediaKind ?? (input.blob.type.startsWith('video/') ? 'video' : 'image');
  let storageBackend: StorageBackend = 'idb';
  let opfsPath: string | undefined;

  if (input.blob.size >= OPFS_SIZE_THRESHOLD_BYTES) {
    const segments = ['omt-wallpapers', `${id}.bin`];
    const wroteOpfs = await writeOpfsFile(segments, input.blob);
    if (wroteOpfs) {
      storageBackend = 'opfs';
      opfsPath = segments.join('/');
    }
  }

  if (storageBackend === 'idb') {
    const ok = await putIdbValue(BLOB_STORE, input.blob, `item:${id}`);
    if (!ok) return null;
  }

  if (input.thumbBlob) {
    await putIdbValue(BLOB_STORE, input.thumbBlob, `thumb:${id}`);
  }

  const meta: LocalWallpaperMeta = {
    id,
    title: input.title.trim().slice(0, 120) || 'Local Wallpaper',
    mimeType: input.blob.type || 'application/octet-stream',
    mediaKind,
    sizeBytes: input.blob.size,
    storageBackend,
    ...(opfsPath ? { opfsPath } : {}),
    ...(input.dominantColor ? { dominantColor: input.dominantColor } : {}),
    ...(input.sourceUrl ? { sourceUrl: input.sourceUrl } : {}),
    ...(input.entryFile ? { entryFile: input.entryFile } : {}),
    ...(input.packType ? { packType: input.packType } : {}),
    ...(input.packProperties ? { packProperties: input.packProperties } : {}),
    ...(input.supportsAudioProcessing !== undefined
      ? { supportsAudioProcessing: input.supportsAudioProcessing }
      : {}),
    ...(input.pkgOpfsId ? { pkgOpfsId: input.pkgOpfsId } : {}),
    ...(input.pkgDiagnostics ? { pkgDiagnostics: input.pkgDiagnostics } : {}),
    ...(input.notice ? { notice: input.notice } : {}),
    createdAt: Date.now(),
  };

  const savedMeta = await putIdbValue(META_STORE, meta);
  return savedMeta ? meta : null;
}

export async function listLibraryWallpapers(): Promise<LocalWallpaperMeta[]> {
  const items = await getAllIdbValues<LocalWallpaperMeta>(META_STORE);
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

export function getLibraryWallpaperMeta(
  id: string,
): Promise<LocalWallpaperMeta | null> {
  return getIdbValue<LocalWallpaperMeta>(META_STORE, id);
}

export async function loadLibraryWallpaperBlob(id: string): Promise<Blob | null> {
  const meta = await getLibraryWallpaperMeta(id);
  if (meta?.storageBackend === 'opfs' && meta.opfsPath) {
    const blob = await readOpfsFile(meta.opfsPath.split('/'));
    if (blob) {
      const needsMimeRestore =
        Boolean(meta.mimeType) &&
        (!blob.type || blob.type === 'application/octet-stream') &&
        blob.type !== meta.mimeType;
      return needsMimeRestore ? new Blob([blob], { type: meta.mimeType }) : blob;
    }
  }
  const val = await getIdbValue<unknown>(BLOB_STORE, `item:${id}`);
  if (!(val instanceof Blob)) return null;
  if (
    meta?.mimeType &&
    (!val.type || val.type === 'application/octet-stream') &&
    val.type !== meta.mimeType
  ) {
    return new Blob([val], { type: meta.mimeType });
  }
  return val;
}

export async function loadLibraryWallpaperThumb(id: string): Promise<Blob | null> {
  const thumb = await getIdbValue<unknown>(BLOB_STORE, `thumb:${id}`);
  if (thumb instanceof Blob) return thumb;
  const meta = await getLibraryWallpaperMeta(id);
  if (
    meta?.mediaKind === 'image' ||
    (meta?.mediaKind === 'pack-scene' && meta.mimeType.startsWith('image/'))
  ) {
    return loadLibraryWallpaperBlob(id);
  }
  return null;
}

export async function deletePkgOpfsDir(pkgOpfsId: string): Promise<void> {
  if (!pkgOpfsId) return;
  const safePkgId = pkgOpfsId.replace(/[^a-zA-Z0-9_-]/g, '_');
  await removeOpfsEntry(['packs', safePkgId], true);
}

export async function deleteLibraryWallpaper(id: string): Promise<void> {
  const meta = await getLibraryWallpaperMeta(id);
  if (meta?.opfsPath) {
    await removeOpfsEntry(meta.opfsPath.split('/'));
  }
  if (meta?.pkgOpfsId) {
    await deletePkgOpfsDir(meta.pkgOpfsId);
  }
  await removeOpfsEntry(['local-packs', id], true);
  await deleteIdbValue(BLOB_STORE, `item:${id}`);
  await deleteIdbValue(BLOB_STORE, `thumb:${id}`);
  await deleteIdbValue(PACK_FILES_STORE, id);
  await deleteIdbValue(META_STORE, id);
}

export async function getLibraryStorageStats(): Promise<LibraryStorageStats> {
  const [items, opfsSupported] = await Promise.all([
    listLibraryWallpapers(),
    isOpfsAvailable(),
  ]);
  const totalBytes = items.reduce((sum, item) => sum + (item.sizeBytes || 0), 0);
  return { count: items.length, totalBytes, opfsSupported };
}

// ---------- Phase 3 Helper: Local Dynamic Pack File Storage (OPFS + IDB fallback) ----------

export interface StoredPackFile {
  path: string;
  mimeType: string;
  data: ArrayBuffer;
}

export async function saveLocalPackBundle(
  packId: string,
  meta: Omit<LocalWallpaperMeta, 'id' | 'storageBackend' | 'createdAt'>,
  files: Array<{ path: string; blob: Blob; mimeType: string }>,
  thumbBlob?: Blob,
): Promise<LocalWallpaperMeta | null> {
  let storageBackend: StorageBackend = 'idb';
  let opfsSuccess = await isOpfsAvailable();

  if (opfsSuccess) {
    for (const file of files) {
      const segs = ['local-packs', packId, ...file.path.split('/').filter(Boolean)];
      const ok = await writeOpfsFile(segs, file.blob);
      if (!ok) {
        opfsSuccess = false;
        break;
      }
    }
  }

  if (opfsSuccess) {
    storageBackend = 'opfs';
    // Store manifest of paths so reader knows exact files to retrieve from OPFS
    await putIdbValue(
      PACK_FILES_STORE,
      {
        backend: 'opfs',
        files: files.map((f) => ({ path: f.path, mimeType: f.mimeType })),
      },
      packId,
    );
  } else {
    const serialized: StoredPackFile[] = await Promise.all(
      files.map(async (f) => ({
        path: f.path,
        mimeType: f.mimeType,
        data: await f.blob.arrayBuffer(),
      })),
    );
    const ok = await putIdbValue(
      PACK_FILES_STORE,
      { backend: 'idb', files: serialized },
      packId,
    );
    if (!ok) return null;
  }

  if (thumbBlob) {
    await putIdbValue(BLOB_STORE, thumbBlob, `thumb:${packId}`);
  }

  const fullMeta: LocalWallpaperMeta = {
    ...meta,
    id: packId,
    storageBackend,
    opfsPath: storageBackend === 'opfs' ? `local-packs/${packId}` : undefined,
    createdAt: Date.now(),
  };

  const saved = await putIdbValue(META_STORE, fullMeta);
  return saved ? fullMeta : null;
}

export async function loadLocalPackFiles(
  packId: string,
): Promise<StoredPackFile[] | null> {
  const record = await getIdbValue<
    | { backend: 'opfs'; files: Array<{ path: string; mimeType: string }> }
    | { backend: 'idb'; files: StoredPackFile[] }
  >(PACK_FILES_STORE, packId);

  if (!record) return null;

  if (record.backend === 'idb') {
    return record.files;
  }

  const results: StoredPackFile[] = [];
  for (const entry of record.files) {
    const segs = ['local-packs', packId, ...entry.path.split('/').filter(Boolean)];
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

async function collectOpfsDirFiles(
  dir: FileSystemDirectoryHandle,
  prefix: string,
  out: Map<string, Uint8Array>,
): Promise<void> {
  const iterable = dir as FileSystemDirectoryHandle & {
    entries?: () => AsyncIterableIterator<[string, FileSystemHandle]>;
  };
  if (typeof iterable.entries !== 'function') return;
  for await (const [name, handle] of iterable.entries()) {
    const rel = prefix ? `${prefix}/${name}` : name;
    if (handle.kind === 'directory') {
      await collectOpfsDirFiles(handle as FileSystemDirectoryHandle, rel, out);
    } else if (handle.kind === 'file') {
      const file = await (handle as FileSystemFileHandle).getFile();
      out.set(rel, new Uint8Array(await file.arrayBuffer()));
    }
  }
}

/**
 * Loads all unpacked `.pkg` scene files from OPFS `/packs/<pkgOpfsId>/` into a Map
 * keyed by normalized relative path for `WebGl2SceneRenderer`.
 */
export async function loadPkgFilesFromOpfs(
  pkgOpfsId: string,
): Promise<Map<string, Uint8Array> | null> {
  const root = await getOpfsRoot();
  if (!root || !pkgOpfsId) return null;
  try {
    const packsDir = await root.getDirectoryHandle('packs');
    const safeId = pkgOpfsId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const packDir = await packsDir.getDirectoryHandle(safeId);
    const files = new Map<string, Uint8Array>();
    await collectOpfsDirFiles(packDir, '', files);
    return files.size > 0 ? files : null;
  } catch {
    return null;
  }
}
