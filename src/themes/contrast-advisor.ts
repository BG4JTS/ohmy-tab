export interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface ContrastEvaluation {
  ratio: number;
  passesAA: boolean;
  passesAAA: boolean;
  level: 'AAA' | 'AA' | 'fail';
}

const HEX_3_RE = /^#([0-9a-f]{3})$/i;
const HEX_6_RE = /^#([0-9a-f]{6})$/i;
const HEX_8_RE = /^#([0-9a-f]{8})$/i;
const RGBA_RE =
  /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i;

export function parseCssColor(raw: string): RgbaColor | null {
  const s = raw.trim();
  const m6 = HEX_6_RE.exec(s);
  if (m6?.[1]) {
    const h = m6[1];
    return {
      r: Number.parseInt(h.slice(0, 2), 16),
      g: Number.parseInt(h.slice(2, 4), 16),
      b: Number.parseInt(h.slice(4, 6), 16),
      a: 1,
    };
  }
  const m3 = HEX_3_RE.exec(s);
  if (m3?.[1]) {
    const h = m3[1];
    const c0 = h.charAt(0);
    const c1 = h.charAt(1);
    const c2 = h.charAt(2);
    return {
      r: Number.parseInt(c0 + c0, 16),
      g: Number.parseInt(c1 + c1, 16),
      b: Number.parseInt(c2 + c2, 16),
      a: 1,
    };
  }
  const m8 = HEX_8_RE.exec(s);
  if (m8?.[1]) {
    const h = m8[1];
    return {
      r: Number.parseInt(h.slice(0, 2), 16),
      g: Number.parseInt(h.slice(2, 4), 16),
      b: Number.parseInt(h.slice(4, 6), 16),
      a: Number.parseInt(h.slice(6, 8), 16) / 255,
    };
  }
  const mRgba = RGBA_RE.exec(s);
  if (mRgba?.[1] && mRgba[2] && mRgba[3]) {
    let alpha = 1;
    if (mRgba[4] !== undefined) {
      alpha = mRgba[4].endsWith('%')
        ? Number.parseFloat(mRgba[4]) / 100
        : Number.parseFloat(mRgba[4]);
    }
    return {
      r: Math.max(0, Math.min(255, Number(mRgba[1]))),
      g: Math.max(0, Math.min(255, Number(mRgba[2]))),
      b: Math.max(0, Math.min(255, Number(mRgba[3]))),
      a: Math.max(0, Math.min(1, alpha)),
    };
  }
  return null;
}

function compositeOver(fg: RgbaColor, bg: RgbaColor): RgbaColor {
  const a = fg.a;
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
    a: 1,
  };
}

function relativeLuminance(c: RgbaColor): number {
  const lin = (channel: number) => {
    const v = channel / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
}

export function computeContrastRatio(
  fgRaw: string,
  bgRaw: string,
  backdropRaw = '#0f1214',
): number | null {
  const fgParsed = parseCssColor(fgRaw);
  const bgParsed = parseCssColor(bgRaw);
  if (!fgParsed || !bgParsed) return null;

  const backdrop = parseCssColor(backdropRaw) ?? { r: 15, g: 18, b: 20, a: 1 };
  const bgOpaque = bgParsed.a < 1 ? compositeOver(bgParsed, backdrop) : bgParsed;
  const fgOpaque = fgParsed.a < 1 ? compositeOver(fgParsed, bgOpaque) : fgParsed;

  const l1 = relativeLuminance(fgOpaque);
  const l2 = relativeLuminance(bgOpaque);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function evaluateContrast(
  fgRaw: string,
  bgRaw: string,
  options?: { largeText?: boolean; backdrop?: string },
): ContrastEvaluation | null {
  const ratio = computeContrastRatio(fgRaw, bgRaw, options?.backdrop);
  if (ratio === null) return null;
  const aaThreshold = options?.largeText ? 3.0 : 4.5;
  const aaaThreshold = options?.largeText ? 4.5 : 7.0;
  const passesAA = ratio >= aaThreshold;
  const passesAAA = ratio >= aaaThreshold;
  return {
    ratio: Math.round(ratio * 100) / 100,
    passesAA,
    passesAAA,
    level: passesAAA ? 'AAA' : passesAA ? 'AA' : 'fail',
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g).toString(16).padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`;
}

/**
 * Nudges a foreground hex/rgb color toward light or dark until it meets the
 * target WCAG AA contrast ratio against `bgRaw`.
 */
export function suggestAccessibleColor(
  fgRaw: string,
  bgRaw: string,
  minRatio = 4.5,
  backdropRaw = '#0f1214',
): string | null {
  const fg = parseCssColor(fgRaw);
  const bgParsed = parseCssColor(bgRaw);
  if (!fg || !bgParsed) return null;

  const backdrop = parseCssColor(backdropRaw) ?? { r: 15, g: 18, b: 20, a: 1 };
  const bg = bgParsed.a < 1 ? compositeOver(bgParsed, backdrop) : bgParsed;
  const bgLum = relativeLuminance(bg);
  const target = bgLum < 0.5 ? 255 : 0;

  for (let step = 1; step <= 24; step += 1) {
    const t = step / 24;
    const nr = fg.r + (target - fg.r) * t;
    const ng = fg.g + (target - fg.g) * t;
    const nb = fg.b + (target - fg.b) * t;
    const candidate = rgbToHex(nr, ng, nb);
    const ratio = computeContrastRatio(candidate, bgRaw, backdropRaw);
    if (ratio !== null && ratio >= minRatio) {
      return candidate;
    }
  }

  return target === 255 ? '#ffffff' : '#000000';
}
