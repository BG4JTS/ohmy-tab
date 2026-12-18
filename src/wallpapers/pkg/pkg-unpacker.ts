export const MAX_PKG_UNPACK_BYTES = 300 * 1024 * 1024; // 300 MB OPFS cap
export const MAX_PKG_ENTRIES = 4_096;

const PKG_MAGIC_RE = /^PKGV00(0[1-9]|1[0-9]|2[0-2])$/;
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
 * Sanitizes an archive entry path, blocking path traversal (`../`),
 * root/drive prefixes, null bytes, and dangerous executable extensions.
 */
export function sanitizePkgEntryPath(rawPath: string): string | null {
  const normalized = rawPath.replaceAll('\\', '/').trim();
  if (!normalized || normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized)) {
    return null;
  }
  const segments = normalized.split('/').filter((s) => s.length > 0);
  if (segments.length === 0) return null;
  for (const seg of segments) {
    if (seg === '.' || seg === '..' || seg.includes('\0')) {
      return null;
    }
  }
  const joined = segments.join('/');
  if (FORBIDDEN_EXECUTABLE_EXTS.test(joined)) {
    return null;
  }
  return joined;
}

function toUint8Array(input: ArrayBuffer | Uint8Array): Uint8Array {
  return input instanceof Uint8Array ? input : new Uint8Array(input);
}

/**
 * Parses a Wallpaper Engine `.pkg` (`PKGV0001`–`PKGV0022`) binary header and entry table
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
  if (!PKG_MAGIC_RE.test(version)) {
    throw new Error(`Unsupported PKG version magic: "${version}".`);
  }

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
