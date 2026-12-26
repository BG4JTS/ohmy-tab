function hasUnsafeDecodedSegment(segment: string): boolean {
  if (segment === '.' || segment === '..') return true;
  try {
    const decoded = decodeURIComponent(segment);
    if (
      decoded === '.' ||
      decoded === '..' ||
      decoded.includes('/') ||
      decoded.includes('\\') ||
      decoded.includes('\0')
    ) {
      return true;
    }
    if (decoded !== segment && decoded.includes('%')) {
      const secondPass = decodeURIComponent(decoded);
      if (
        secondPass === '.' ||
        secondPass === '..' ||
        secondPass.includes('/') ||
        secondPass.includes('\\') ||
        secondPass.includes('\0')
      ) {
        return true;
      }
    }
    return false;
  } catch {
    return true;
  }
}

/**
 * Normalizes a relative pack path and rejects path traversal (`../`),
 * absolute paths, Windows drive prefixes, NUL bytes, malformed percent-encoding,
 * and URI-encoded traversal segments (`%2e%2e`, `%2f`, `%5c`, `%00`, double-encoded).
 */
export function sanitizeRelativePackPath(
  rawPath: string,
  options: { stripLeadingDotSlash?: boolean } = {},
): string | null {
  let normalized = rawPath.replaceAll('\\', '/').trim();
  if (
    !normalized ||
    normalized.startsWith('/') ||
    /^[a-zA-Z]:/.test(normalized) ||
    normalized.includes('\0')
  ) {
    return null;
  }
  if (options.stripLeadingDotSlash) {
    while (normalized.startsWith('./')) {
      normalized = normalized.slice(2);
    }
  }
  const segments = normalized.split('/').filter((s) => s.length > 0);
  if (segments.length === 0) return null;
  for (const seg of segments) {
    if (hasUnsafeDecodedSegment(seg)) {
      return null;
    }
  }
  return segments.join('/');
}

export interface NormalizedPackInputFile {
  relativePath: string;
  file: Blob;
  name: string;
  type: string;
  size: number;
}

/**
 * Strips a single common leading folder segment across all entries
 * (e.g. `my-pack/project.json` -> `project.json`).
 */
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
 * Normalizes `<input webkitdirectory>` files to relative paths with common
 * root folder prefix stripped.
 */
export function normalizePackDirectoryFiles(
  files: FileList | File[],
): NormalizedPackInputFile[] {
  const list = Array.from(files);
  const mapped: NormalizedPackInputFile[] = list.map((file) => {
    const withRel = file as File & { webkitRelativePath?: string };
    const relativePath = (withRel.webkitRelativePath || file.name).replaceAll(
      '\\',
      '/',
    );
    return {
      relativePath,
      file,
      name: file.name,
      type: file.type,
      size: file.size,
    };
  });
  return stripCommonRootPrefix(mapped);
}

export function getPackFileExtension(path: string): string {
  const base = path.split('/').pop() ?? '';
  const dot = base.lastIndexOf('.');
  if (dot <= 0) return '';
  return base.slice(dot + 1).toLowerCase();
}

export function guessPackMimeType(
  path: string,
  fallbackType: string,
  mimeByExt: Record<string, string>,
  options: { ignoreOctetStream?: boolean } = {},
): string {
  if (
    fallbackType &&
    (!options.ignoreOctetStream || fallbackType !== 'application/octet-stream')
  ) {
    return fallbackType;
  }
  const ext = getPackFileExtension(path);
  return mimeByExt[ext] ?? (fallbackType || 'application/octet-stream');
}
