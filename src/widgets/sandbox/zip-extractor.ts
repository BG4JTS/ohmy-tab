export interface ExtractedZipEntry {
  relativePath: string;
  file: Blob;
  name: string;
  type: string;
  size: number;
}

export interface ExtractZipOptions {
  maxBytes: number;
  maxFiles: number;
  guessMimeType: (path: string, fallbackType: string) => string;
}

async function inflateRawBytes(
  compressed: Uint8Array,
  maxBytes: number,
): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('DecompressionStream is not supported in this runtime.');
  }
  const stream = new DecompressionStream('deflate-raw');
  const writer = stream.writable.getWriter();
  const writePromise = writer
    .write(compressed as BufferSource)
    .then(() => writer.close());

  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel();
          return null;
        }
        chunks.push(value);
      }
    }
    await writePromise;
  } catch {
    return null;
  }

  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

export function stripCommonRootPrefix<T extends { relativePath: string }>(
  entries: T[],
): T[] {
  if (entries.length === 0) return entries;
  const firstSegments = new Set(
    entries.map((e) =>
      e.relativePath.includes('/') ? e.relativePath.split('/')[0] : '',
    ),
  );
  const shouldStrip = firstSegments.size === 1 && !firstSegments.has('');
  if (!shouldStrip) return entries;
  return entries
    .map((e) => ({
      ...e,
      relativePath: e.relativePath.slice(e.relativePath.indexOf('/') + 1),
    }))
    .filter((e) => e.relativePath.length > 0);
}

/**
 * Lightweight native ZIP archive extractor supporting STORE (0) and DEFLATE (8)
 * via browser-native `DecompressionStream('deflate-raw')` with ZIP-bomb size caps.
 */
export async function extractZipArchiveEntries(
  buffer: ArrayBuffer,
  options: ExtractZipOptions,
): Promise<{ ok: true; files: ExtractedZipEntry[] } | { ok: false; error: string }> {
  const { maxBytes, maxFiles, guessMimeType } = options;
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  if (bytes.byteLength < 22) {
    return { ok: false, error: 'Invalid ZIP archive: file is too small.' };
  }

  // Locate End of Central Directory (EOCD: 0x06054b50)
  const minOffset = Math.max(0, bytes.byteLength - 65557);
  let eocdOffset = -1;
  for (let pos = bytes.byteLength - 22; pos >= minOffset; pos -= 1) {
    if (view.getUint32(pos, true) === 0x06054b50) {
      eocdOffset = pos;
      break;
    }
  }
  if (eocdOffset < 0) {
    return { ok: false, error: 'Invalid ZIP archive: missing central directory.' };
  }

  const entryCount = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  if (entryCount === 0) {
    return { ok: false, error: 'The ZIP archive contains no files.' };
  }
  if (entryCount > maxFiles * 2) {
    return {
      ok: false,
      error: `Archive exceeds maximum file count (${maxFiles}).`,
    };
  }

  const decoder = new TextDecoder('utf-8');
  const rawEntries: ExtractedZipEntry[] = [];
  let cursor = cdOffset;
  let totalUncompressed = 0;

  for (let i = 0; i < entryCount; i += 1) {
    if (cursor + 46 > bytes.byteLength || view.getUint32(cursor, true) !== 0x02014b50) {
      return { ok: false, error: 'Corrupted ZIP archive central directory.' };
    }
    const method = view.getUint16(cursor + 10, true);
    const compSize = view.getUint32(cursor + 20, true);
    const uncompSize = view.getUint32(cursor + 24, true);
    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const localHeaderOffset = view.getUint32(cursor + 42, true);

    const rawName = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLen));
    cursor += 46 + nameLen + extraLen + commentLen;

    if (rawName.endsWith('/')) continue;

    if (uncompSize > maxBytes || totalUncompressed + uncompSize > maxBytes) {
      return { ok: false, error: 'Archive exceeds 10 MB uncompressed size limit.' };
    }

    if (
      localHeaderOffset + 30 > bytes.byteLength ||
      view.getUint32(localHeaderOffset, true) !== 0x04034b50
    ) {
      return { ok: false, error: `Corrupted ZIP local header for "${rawName}".` };
    }
    const lNameLen = view.getUint16(localHeaderOffset + 26, true);
    const lExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
    const dataEnd = dataStart + compSize;
    if (dataEnd > bytes.byteLength) {
      return { ok: false, error: `Truncated ZIP entry data for "${rawName}".` };
    }

    const compressedSlice = bytes.subarray(dataStart, dataEnd);
    let fileBytes: Uint8Array;
    if (method === 0) {
      fileBytes = compressedSlice.slice();
    } else if (method === 8) {
      const remainingBudget = maxBytes - totalUncompressed;
      const inflated = await inflateRawBytes(compressedSlice, remainingBudget);
      if (!inflated) {
        return {
          ok: false,
          error: `Failed to decompress "${rawName}" or exceeded 10 MB safety limit.`,
        };
      }
      fileBytes = inflated;
    } else {
      return {
        ok: false,
        error: `Unsupported ZIP compression method (${method}) for "${rawName}". Use STORE or DEFLATE.`,
      };
    }

    totalUncompressed += fileBytes.byteLength;
    const mime = guessMimeType(rawName, '');
    const blob = new Blob([fileBytes.buffer as ArrayBuffer], { type: mime });
    rawEntries.push({
      relativePath: rawName.replaceAll('\\', '/'),
      file: blob,
      name: rawName.split('/').pop() ?? rawName,
      type: mime,
      size: fileBytes.byteLength,
    });
  }

  return { ok: true, files: stripCommonRootPrefix(rawEntries) };
}
