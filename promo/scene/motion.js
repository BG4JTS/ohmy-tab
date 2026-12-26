/**
 * Precision motion, color & vector geometry primitives for the 100s Apple tribute.
 * Zero external dependencies — deterministic pure functions of timestamp `t`.
 */

export const W = 1920;
export const H = 1080;
export const CX = W / 2;
export const CY = H / 2;

export const FONT_SANS =
  '"SF Pro Display", "PingFang SC", "Microsoft YaHei UI", "Segoe UI", system-ui, sans-serif';
export const FONT_MONO =
  '"JetBrains Mono", "Cascadia Mono", "SF Mono", Consolas, monospace';
export const FONT_SCRIPT =
  '"Segoe Script", "Snell Roundhand", "Brush Script MT", Georgia, italic, serif';

export const PALETTE = {
  ink: '#151518',
  graphite: '#3a3a44',
  muted: '#71717a',
  silver: '#c4c7cf',
  porcelain: '#f5f5f7',
  white: '#ffffff',
  coral: '#f05a46',
  amber: '#f59e0b',
  sage: '#16a34a',
  teal: '#0ea5a4',
  cobalt: '#2563eb',
  iris: '#7c5dfa',
  crimson: '#e11d48',
  pink: '#ec4899',
  phosphor: '#22c55e',
};

export const RAINBOW_5 = [
  PALETTE.coral,
  PALETTE.amber,
  PALETTE.sage,
  PALETTE.cobalt,
  PALETTE.iris,
];

export const RAINBOW_8 = [
  PALETTE.coral,
  PALETTE.amber,
  '#eab308',
  PALETTE.sage,
  PALETTE.teal,
  PALETTE.cobalt,
  PALETTE.iris,
  PALETTE.crimson,
];

export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, u) => a + (b - a) * u;
export const seg = (t, t0, t1) => clamp((t - t0) / Math.max(1e-5, t1 - t0));

export function easeOutCubic(u) {
  const x = clamp(u);
  return 1 - (1 - x) ** 3;
}

export function easeInCubic(u) {
  const x = clamp(u);
  return x * x * x;
}

export function easeInOutCubic(u) {
  const x = clamp(u);
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
}

export function easeOutQuint(u) {
  const x = clamp(u);
  return 1 - (1 - x) ** 5;
}

export function easeInOutQuint(u) {
  const x = clamp(u);
  return x < 0.5 ? 16 * x ** 5 : 1 - (-2 * x + 2) ** 5 / 2;
}

export function easeOutExpo(u) {
  const x = clamp(u);
  return x >= 1 ? 1 : 1 - 2 ** (-10 * x);
}

/** Crisp Apple-style overshoot spring (underdamped, zero jitter at settle) */
export function appleSpring(u, damping = 6.5, freq = 10.5) {
  const x = clamp(u);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return 1 - Math.exp(-damping * x) * Math.cos(freq * x);
}

/** Snappy pop curve that peaks at 1 in the middle and returns cleanly to 0 */
export function bellCurve(u) {
  const x = clamp(u);
  return Math.sin(x * Math.PI);
}

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function lerpHex(hexA, hexB, u) {
  const t = clamp(u);
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(lerp(r1, r2, t));
  const g = Math.round(lerp(g1, g2, t));
  const b = Math.round(lerp(b1, b2, t));
  return `rgb(${r},${g},${b})`;
}

export function rgba(color, alpha) {
  const a = clamp(alpha);
  if (color.startsWith('rgb(')) {
    return color.replace('rgb(', 'rgba(').replace(')', `,${a})`);
  }
  const [r, g, b] = hexToRgb(color);
  return `rgba(${r},${g},${b},${a})`;
}

/** Signature Apple "Wonderful Tools" radial studio porcelain backdrop */
export function drawGalleryBg(ctx, options = {}) {
  const { darkMix = 0, centerHex = '#ededf0', edgeHex = '#cfd2d8' } = options;
  const c0 = darkMix > 0 ? lerpHex(centerHex, '#181920', darkMix) : centerHex;
  const c1 = darkMix > 0 ? lerpHex('#e2e4e9', '#101116', darkMix) : '#e2e4e9';
  const c2 = darkMix > 0 ? lerpHex(edgeHex, '#08090d', darkMix) : edgeHex;
  const grad = ctx.createRadialGradient(CX, CY, 60, CX, CY, 1180);
  grad.addColorStop(0, c0);
  grad.addColorStop(0.58, c1);
  grad.addColorStop(1, c2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
}

/** Crisp rounded rectangle path */
export function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/** Draw an image cover-fitted inside a clipped rounded rect */
export function drawImageCover(ctx, img, x, y, w, h, radius = 0, alpha = 1) {
  if (!img?.width || !img.height || w <= 1 || h <= 1) return;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  if (radius > 0) {
    roundRectPath(ctx, x, y, w, h, radius);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
  }
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let dw = w;
  let dh = h;
  let dx = x;
  let dy = y;
  if (imgRatio > boxRatio) {
    dh = h;
    dw = h * imgRatio;
    dx = x - (dw - w) / 2;
  } else {
    dw = w;
    dh = w / imgRatio;
    dy = y - (dh - h) / 2;
  }
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

/** Draw an image cover-fitted inside a circular portal */
export function drawImageCircle(ctx, img, cx, cy, r, alpha = 1) {
  if (!img?.width || !img.height || r <= 1) return;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const d = r * 2;
  const imgRatio = img.width / img.height;
  let dw = d;
  let dh = d;
  if (imgRatio > 1) {
    dw = d * imgRatio;
  } else {
    dh = d / imgRatio;
  }
  ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
  ctx.restore();
}

/** Draw OhMyTab crisp geometric vector mark (Bento 2x2 squircle icon) */
export function drawOhMyTabMark(ctx, cx, cy, size, options = {}) {
  const {
    bg = PALETTE.ink,
    tileMain = '#ffffff',
    tileAccent = '#34d399',
    tileSub = '#94a3b8',
    radiusRatio = 0.24,
    alpha = 1,
  } = options;
  if (size <= 1 || alpha <= 0.001) return;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.translate(cx, cy);
  const half = size / 2;
  roundRectPath(ctx, -half, -half, size, size, size * radiusRatio);
  ctx.fillStyle = bg;
  ctx.fill();

  // Inner Bento 3-tile grid motif (faithful to OhMyTab icon silhouette)
  const pad = size * 0.17;
  const gap = size * 0.08;
  const inner = size - pad * 2;
  const topH = inner * 0.44;
  const botH = inner - topH - gap;
  const leftW = inner * 0.56;
  const rightW = inner - leftW - gap;
  const rTile = size * 0.095;

  // Top wide OmniBar tile
  roundRectPath(ctx, -half + pad, -half + pad, inner, topH, rTile);
  ctx.fillStyle = tileMain;
  ctx.fill();

  // Bottom-left Bento accent tile
  roundRectPath(ctx, -half + pad, -half + pad + topH + gap, leftW, botH, rTile);
  ctx.fillStyle = tileAccent;
  ctx.fill();

  // Bottom-right secondary tile
  roundRectPath(
    ctx,
    -half + pad + leftW + gap,
    -half + pad + topH + gap,
    rightW,
    botH,
    rTile,
  );
  ctx.fillStyle = tileSub;
  ctx.fill();
  ctx.restore();
}
