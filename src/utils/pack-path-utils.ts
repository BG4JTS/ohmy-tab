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
