export const MAX_PKG_UNPACK_BYTES = 300 * 1024 * 1024; // 300 MB OPFS cap
export const MAX_PKG_ENTRIES = 16_384;

const PKG_MAGIC_RE = /^PKGV\d{4}$/;
const FORBIDDEN_EXECUTABLE_EXTS = /\.(exe|dll|bat|cmd|msi|sh|ps1|com|scr|vbs)$/i;

export interface PkgEntryMeta {
  path: string;
  offset: number;
  size: number;
}

export interface PkgDiagnosticSummary {
  version: string;
  entryCount: number;
  totalBytes: number;
  hasSceneJson: boolean;
  hasAudio: boolean;
  hasParticles: boolean;
  has3dModels: boolean;
  mdlFiles: string[];
  texCount: number;
  shaderCount: number;
  skippedExecutables: number;
}

export interface PkgIndex {
  version: string;
  dataStart: number;
  entries: PkgEntryMeta[];
  diagnostics: PkgDiagnosticSummary;
}

export interface PkgOpfsUnpackResult {
  index: PkgIndex;
  opfsRootPath: string | null;
  writtenFiles: number;
  totalBytes: number;
}

/**
 * Sanitizes an archive entry path, normalizing leading `/` and `./` segments while
 * strictly blocking path traversal (`..`), drive prefixes (`C:`), null bytes,
 * and dangerous executable extensions.
 */
export function sanitizePkgEntryPath(rawPath: string): string | null {
  if (!rawPath || rawPath.includes('\0')) return null;
  let normalized = rawPath.replaceAll('\\', '/').trim();
  if (!normalized || /^[a-zA-Z]:/.test(normalized)) {
    return null;
  }
  while (normalized.startsWith('/') || normalized.startsWith('./')) {
    normalized = normalized.startsWith('/') ? normalized.slice(1) : normalized.slice(2);
  }
  const rawSegments = normalized.split('/').filter((s) => s.length > 0);
  if (rawSegments.length === 0) return null;
  const segments: string[] = [];
  for (const seg of rawSegments) {
    if (seg === '..' || seg.includes('\0') || /^[a-zA-Z]:/.test(seg)) {
      return null;
    }
    if (seg === '.') continue;
    segments.push(seg);
  }
  if (segments.length === 0) return null;
  const joined = segments.join('/');
  if (FORBIDDEN_EXECUTABLE_EXTS.test(joined)) {
    return null;
  }
  return joined;
}

function validatePkgMagic(version: string): void {
  if (PKG_MAGIC_RE.test(version)) return;
  if (version.startsWith('PKGM')) {
    throw new Error(
      `Unsupported mobile PKG format magic: "${version}". Only desktop PKGV archives are supported.`,
    );
  }
  throw new Error(`Unsupported PKG version magic: "${version}".`);
}

function buildPkgIndexFromRawEntries(
  version: string,
  dataStart: number,
  payloadAvailable: number,
  rawEntries: Array<{ rawPath: string; offset: number; size: number }>,
): PkgIndex {
  const entries: PkgEntryMeta[] = [];
  const mdlFiles: string[] = [];
  let totalBytes = 0;
  let hasSceneJson = false;
  let hasAudio = false;
  let hasParticles = false;
  let texCount = 0;
  let shaderCount = 0;
  let skippedExecutables = 0;

  for (const item of rawEntries) {
    if (FORBIDDEN_EXECUTABLE_EXTS.test(item.rawPath)) {
      skippedExecutables += 1;
      continue;
    }
    const safePath = sanitizePkgEntryPath(item.rawPath);
    if (!safePath) {
      throw new Error(`Blocked unsafe path traversal entry in PKG: "${item.rawPath}".`);
    }
    if (item.offset + item.size > payloadAvailable) {
      throw new Error(`PKG entry "${safePath}" exceeds archive bounds.`);
    }
    totalBytes += item.size;
    if (totalBytes > MAX_PKG_UNPACK_BYTES) {
      throw new Error('PKG unpacked content exceeds 300 MB safety cap.');
    }

    const lower = safePath.toLowerCase();
    if (lower === 'scene.json') hasSceneJson = true;
    else if (lower.endsWith('.tex')) texCount += 1;
    else if (lower.endsWith('.frag') || lower.endsWith('.vert')) shaderCount += 1;
    else if (lower.startsWith('particles/') && lower.endsWith('.json'))
      hasParticles = true;
    else if (/\.(mp3|ogg|wav|flac)$/i.test(lower)) hasAudio = true;
    else if (lower.endsWith('.mdl')) mdlFiles.push(safePath);

    entries.push({ path: safePath, offset: item.offset, size: item.size });
  }

  return {
    version,
    dataStart,
    entries,
    diagnostics: {
      version,
      entryCount: entries.length,
      totalBytes,
      hasSceneJson,
      hasAudio,
      hasParticles,
      has3dModels: mdlFiles.length > 0,
      mdlFiles,
      texCount,
      shaderCount,
      skippedExecutables,
    },
  };
}

function toUint8Array(input: ArrayBuffer | Uint8Array): Uint8Array {
  return input instanceof Uint8Array ? input : new Uint8Array(input);
}

/**
 * Parses a Wallpaper Engine `.pkg` (`PKGV0001`–`PKGV0023+`) binary header and entry table
 * without copying file payloads.
 */
export function parsePkgIndex(input: ArrayBuffer | Uint8Array): PkgIndex {
  const bytes = toUint8Array(input);
  if (bytes.byteLength < 16) {
    throw new Error('PKG file is too small to contain a valid header.');
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder('utf-8');
  let cursor = 0;

  const magicLen = view.getUint32(cursor, true);
  cursor += 4;
  if (magicLen < 4 || magicLen > 32 || cursor + magicLen + 4 > bytes.byteLength) {
    throw new Error('Invalid PKG magic length.');
  }
  const version = decoder
    .decode(bytes.subarray(cursor, cursor + magicLen))
    .replace(/\0+$/, '');
  cursor += magicLen;
  validatePkgMagic(version);

  const entryCount = view.getUint32(cursor, true);
  cursor += 4;
  if (entryCount > MAX_PKG_ENTRIES) {
    throw new Error(
      `PKG entry count (${entryCount}) exceeds limit (${MAX_PKG_ENTRIES}).`,
    );
  }

  const rawEntries: Array<{ rawPath: string; offset: number; size: number }> = [];
  for (let i = 0; i < entryCount; i += 1) {
    if (cursor + 4 > bytes.byteLength) {
      throw new Error('Truncated PKG entry table (name length).');
    }
    const nameLen = view.getUint32(cursor, true);
    cursor += 4;
    if (nameLen === 0 || nameLen > 512 || cursor + nameLen + 8 > bytes.byteLength) {
      throw new Error(`Invalid PKG entry name length at index ${i}.`);
    }
    const rawPath = decoder.decode(bytes.subarray(cursor, cursor + nameLen));
    cursor += nameLen;
    const offset = view.getUint32(cursor, true);
    const size = view.getUint32(cursor + 4, true);
    cursor += 8;
    rawEntries.push({ rawPath, offset, size });
  }

  const dataStart = cursor;
  const payloadAvailable = bytes.byteLength - dataStart;
  return buildPkgIndexFromRawEntries(version, dataStart, payloadAvailable, rawEntries);
}

/**
 * Parses a `.pkg` header and entry table directly from a `Blob` using `Blob.slice`,
 * avoiding loading the entire archive payload into RAM.
 */
export async function parsePkgIndexFromBlob(blob: Blob): Promise<PkgIndex> {
  if (blob.size < 16) {
    throw new Error('PKG file is too small to contain a valid header.');
  }
  const decoder = new TextDecoder('utf-8');
  const preambleLen = Math.min(blob.size, 64);
  const preambleBytes = new Uint8Array(await blob.slice(0, preambleLen).arrayBuffer());
  const preambleView = new DataView(
    preambleBytes.buffer,
    preambleBytes.byteOffset,
    preambleBytes.byteLength,
  );
  let cursor = 0;
  const magicLen = preambleView.getUint32(cursor, true);
  cursor += 4;
  if (
    magicLen < 4 ||
    magicLen > 32 ||
    cursor + magicLen + 4 > preambleBytes.byteLength
  ) {
    throw new Error('Invalid PKG magic length.');
  }
  const version = decoder
    .decode(preambleBytes.subarray(cursor, cursor + magicLen))
    .replace(/\0+$/, '');
  cursor += magicLen;
  validatePkgMagic(version);

  const entryCount = preambleView.getUint32(cursor, true);
  cursor += 4;
  if (entryCount > MAX_PKG_ENTRIES) {
    throw new Error(
      `PKG entry count (${entryCount}) exceeds limit (${MAX_PKG_ENTRIES}).`,
    );
  }

  // Read entry table incrementally using bounded slices so large payloads stay on disk.
  const tableStart = cursor;
  let windowSize = Math.min(
    blob.size - tableStart,
    Math.max(64 * 1024, entryCount * 96),
  );
  const rawEntries: Array<{ rawPath: string; offset: number; size: number }> = [];

  while (true) {
    const tableBytes = new Uint8Array(
      await blob.slice(tableStart, tableStart + windowSize).arrayBuffer(),
    );
    const view = new DataView(
      tableBytes.buffer,
      tableBytes.byteOffset,
      tableBytes.byteLength,
    );
    rawEntries.length = 0;
    let relCursor = 0;
    let needMore = false;

    for (let i = 0; i < entryCount; i += 1) {
      if (relCursor + 4 > tableBytes.byteLength) {
        needMore = true;
        break;
      }
      const nameLen = view.getUint32(relCursor, true);
      relCursor += 4;
      if (nameLen === 0 || nameLen > 512) {
        throw new Error(`Invalid PKG entry name length at index ${i}.`);
      }
      if (relCursor + nameLen + 8 > tableBytes.byteLength) {
        needMore = true;
        break;
      }
      const rawPath = decoder.decode(
        tableBytes.subarray(relCursor, relCursor + nameLen),
      );
      relCursor += nameLen;
      const offset = view.getUint32(relCursor, true);
      const size = view.getUint32(relCursor + 4, true);
      relCursor += 8;
      rawEntries.push({ rawPath, offset, size });
    }

    if (!needMore) {
      const dataStart = tableStart + relCursor;
      const payloadAvailable = blob.size - dataStart;
      return buildPkgIndexFromRawEntries(
        version,
        dataStart,
        payloadAvailable,
        rawEntries,
      );
    }

    if (tableStart + windowSize >= blob.size) {
      throw new Error('Truncated PKG entry table.');
    }
    windowSize = Math.min(blob.size - tableStart, windowSize * 2);
  }
}

/**
 * Extracts a single entry slice from a `.pkg` buffer (zero-copy subarray view).
 */
export function extractPkgEntry(
  input: ArrayBuffer | Uint8Array,
  index: PkgIndex,
  entry: PkgEntryMeta,
): Uint8Array {
  const bytes = toUint8Array(input);
  const start = index.dataStart + entry.offset;
  return bytes.subarray(start, start + entry.size);
}

/**
 * Unpacks all validated entries into an in-memory map keyed by normalized relative path.
 */
export function unpackPkgToMap(input: ArrayBuffer | Uint8Array): {
  index: PkgIndex;
  files: Map<string, Uint8Array>;
} {
  const bytes = toUint8Array(input);
  const index = parsePkgIndex(bytes);
  const files = new Map<string, Uint8Array>();
  for (const entry of index.entries) {
    files.set(entry.path, extractPkgEntry(bytes, index, entry));
  }
  return { index, files };
}

/**
 * Streams `.pkg` entries directly into OPFS under `/packs/<packId>/` with 300 MB cap.
 * Returns `opfsRootPath: null` gracefully when OPFS is unavailable (e.g. jsdom).
 */
export async function streamUnpackPkgToOpfs(
  packId: string,
  input: ArrayBuffer | Uint8Array,
  onProgress?: (completed: number, total: number) => void,
): Promise<PkgOpfsUnpackResult> {
  const bytes = toUint8Array(input);
  const index = parsePkgIndex(bytes);

  if (
    typeof navigator === 'undefined' ||
    typeof navigator.storage?.getDirectory !== 'function'
  ) {
    return {
      index,
      opfsRootPath: null,
      writtenFiles: 0,
      totalBytes: index.diagnostics.totalBytes,
    };
  }

  const root = await navigator.storage.getDirectory();
  const packsDir = await root.getDirectoryHandle('packs', { create: true });
  const safePackId = packId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const packDir = await packsDir.getDirectoryHandle(safePackId, { create: true });

  let writtenFiles = 0;
  for (const entry of index.entries) {
    const segments = entry.path.split('/');
    let dir = packDir;
    for (let i = 0; i < segments.length - 1; i += 1) {
      const seg = segments[i];
      if (!seg) continue;
      dir = await dir.getDirectoryHandle(seg, { create: true });
    }
    const fileName = segments[segments.length - 1];
    if (!fileName) continue;
    const handle = await dir.getFileHandle(fileName, { create: true });
    const writable = await handle.createWritable();
    const slice = extractPkgEntry(bytes, index, entry);
    await writable.write(
      slice.buffer.slice(
        slice.byteOffset,
        slice.byteOffset + slice.byteLength,
      ) as ArrayBuffer,
    );
    await writable.close();
    writtenFiles += 1;
    onProgress?.(writtenFiles, index.entries.length);
  }

  return {
    index,
    opfsRootPath: `/packs/${safePackId}/`,
    writtenFiles,
    totalBytes: index.diagnostics.totalBytes,
  };
}

/**
 * Streams `.pkg` entries from a `Blob` directly into OPFS under `/packs/<packId>/`
 * via `Blob.slice`, avoiding full-archive `arrayBuffer()` RAM spikes.
 */
export async function streamUnpackPkgBlobToOpfs(
  packId: string,
  blob: Blob,
  onProgress?: (completed: number, total: number) => void,
): Promise<PkgOpfsUnpackResult> {
  const index = await parsePkgIndexFromBlob(blob);

  if (
    typeof navigator === 'undefined' ||
    typeof navigator.storage?.getDirectory !== 'function'
  ) {
    return {
      index,
      opfsRootPath: null,
      writtenFiles: 0,
      totalBytes: index.diagnostics.totalBytes,
    };
  }

  const root = await navigator.storage.getDirectory();
  const packsDir = await root.getDirectoryHandle('packs', { create: true });
  const safePackId = packId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const packDir = await packsDir.getDirectoryHandle(safePackId, { create: true });

  let writtenFiles = 0;
  for (const entry of index.entries) {
    const segments = entry.path.split('/');
    let dir = packDir;
    for (let i = 0; i < segments.length - 1; i += 1) {
      const seg = segments[i];
      if (!seg) continue;
      dir = await dir.getDirectoryHandle(seg, { create: true });
    }
    const fileName = segments[segments.length - 1];
    if (!fileName) continue;
    const handle = await dir.getFileHandle(fileName, { create: true });
    const writable = await handle.createWritable();
    const start = index.dataStart + entry.offset;
    await writable.write(blob.slice(start, start + entry.size));
    await writable.close();
    writtenFiles += 1;
    onProgress?.(writtenFiles, index.entries.length);
  }

  return {
    index,
    opfsRootPath: `/packs/${safePackId}/`,
    writtenFiles,
    totalBytes: index.diagnostics.totalBytes,
  };
}
