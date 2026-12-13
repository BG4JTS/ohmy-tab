const FORBIDDEN_SEGMENTS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Safely traverses a dot-separated path (`a.b.0.c`) on plain JSON data.
 * Strictly blocks prototype-chain properties (`__proto__`, `constructor`, `prototype`)
 * and checks own-property ownership at every step.
 */
export function getSafePath(target: unknown, dotPath: string): unknown {
  if (target === null || target === undefined) return undefined;
  const trimmed = dotPath.trim();
  if (!trimmed) return undefined;

  const segments = trimmed.split('.');
  let current: unknown = target;

  for (const rawSeg of segments) {
    const seg = rawSeg.trim();
    if (!seg || FORBIDDEN_SEGMENTS.has(seg)) {
      return undefined;
    }
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    if (Array.isArray(current)) {
      const idx = Number(seg);
      if (!Number.isInteger(idx) || idx < 0 || idx >= current.length) {
        return undefined;
      }
      current = current[idx];
    } else {
      if (!Object.hasOwn(current, seg)) {
        return undefined;
      }
      current = (current as Record<string, unknown>)[seg];
    }
  }

  return current;
}

/**
 * Replaces `{{field.path}}` placeholders using `getSafePath` with zero code execution.
 */
export function interpolateTemplate(template: string, context: unknown): string {
  return template.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_match, rawPath: string) => {
    const value = getSafePath(context, rawPath);
    if (value === null || value === undefined) return '';
    if (typeof value === 'number') {
      return Number.isInteger(value) ? String(value) : value.toFixed(2);
    }
    if (typeof value === 'string' || typeof value === 'boolean') {
      return String(value);
    }
    return '';
  });
}

export function computeYearProgressData(
  now = new Date(),
): Record<string, string | number> {
  const year = now.getFullYear();
  const startOfYear = new Date(year, 0, 1).getTime();
  const endOfYear = new Date(year + 1, 0, 1).getTime();
  const yearProgress = Math.max(
    0,
    Math.min(1, (now.getTime() - startOfYear) / (endOfYear - startOfYear)),
  );
  const daysRemaining = Math.max(
    0,
    Math.ceil((endOfYear - now.getTime()) / (24 * 60 * 60 * 1000)),
  );

  const startOfMonth = new Date(year, now.getMonth(), 1).getTime();
  const endOfMonth = new Date(year, now.getMonth() + 1, 1).getTime();
  const monthProgress = Math.max(
    0,
    Math.min(1, (now.getTime() - startOfMonth) / (endOfMonth - startOfMonth)),
  );

  const startOfDay = new Date(year, now.getMonth(), now.getDate()).getTime();
  const endOfDay = startOfDay + 24 * 60 * 60 * 1000;
  const dayProgress = Math.max(
    0,
    Math.min(1, (now.getTime() - startOfDay) / (endOfDay - startOfDay)),
  );

  return {
    yearLabel: String(year),
    yearProgress,
    yearPercent: (yearProgress * 100).toFixed(1),
    monthPercent: (monthProgress * 100).toFixed(1),
    dayPercent: (dayProgress * 100).toFixed(1),
    daysRemaining,
  };
}
