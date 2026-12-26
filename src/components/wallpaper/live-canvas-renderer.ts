import type { LiveWallpaperId } from '@/schemas/dotfiles';
import { getLiveCanvasParticleStyle } from '@/themes/live-wallpapers';

export type CanvasLiveMode = Extract<
  LiveWallpaperId,
  'starfield' | 'rain' | 'constellation' | 'mesh-flow' | 'matrix'
>;

export const MATRIX_GLYPHS = '01アイウエオカキクケコ∑∆Ωλ#/:;<>+-=';
export const LINK_DIST = 145;
export const LINK_DIST_SQ = LINK_DIST * LINK_DIST;
export const CONSTELLATION_LINK_ALPHAS = [0.07, 0.14, 0.21, 0.28] as const;
export const CONSTELLATION_DOT_ALPHAS = [0.2, 0.36, 0.52, 0.65] as const;
export const STARFIELD_BUCKET_COUNT = 8;
export const STARFIELD_MAX_ALPHA = 0.75;
export const RAIN_BUCKET_ALPHAS = [0.12, 0.22, 0.32] as const;

export interface CanvasParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  speed: number;
  alpha: number;
  phase: number;
  rainBucket: number;
  dotBucket: number;
}

export interface MeshFlowColors {
  c1: string;
  c2: string;
  c3: string;
}

export function readThemeTokenColor(token: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return val || fallback;
}

export function quantizeBucket(ratio: number, count: number): number {
  const idx = Math.floor(ratio * count);
  if (idx < 0) return 0;
  if (idx >= count) return count - 1;
  return idx;
}

export function createCanvasParticles(
  mode: CanvasLiveMode,
  width: number,
  height: number,
): CanvasParticle[] {
  const count = mode === 'starfield' ? 110 : mode === 'constellation' ? 68 : 85;
  return Array.from({ length: count }, () => {
    const alpha = Math.random() * 0.55 + 0.2;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      r: mode === 'starfield' ? Math.random() * 1.6 + 0.5 : Math.random() * 14 + 10,
      speed: mode === 'starfield' ? Math.random() * 0.25 + 0.06 : Math.random() * 5 + 4,
      alpha,
      phase: Math.random() * Math.PI * 2,
      rainBucket: quantizeBucket((alpha - 0.2) / 0.55, RAIN_BUCKET_ALPHAS.length),
      dotBucket: quantizeBucket((alpha - 0.2) / 0.55, CONSTELLATION_DOT_ALPHAS.length),
    };
  });
}

export function createPrecomputedStyles(isLight: boolean) {
  return {
    matrixFadeFill: getLiveCanvasParticleStyle(
      'starfield',
      !isLight,
      isLight ? 0.08 : 0.14,
    ),
    matrixGlyphFill: getLiveCanvasParticleStyle('matrix', isLight, 0.72),
    constellationLinkStyles: CONSTELLATION_LINK_ALPHAS.map((alpha) =>
      getLiveCanvasParticleStyle('constellation', isLight, alpha),
    ),
    constellationDotStyles: CONSTELLATION_DOT_ALPHAS.map((alpha) =>
      getLiveCanvasParticleStyle('constellation', isLight, alpha),
    ),
    starfieldStyles: Array.from({ length: STARFIELD_BUCKET_COUNT }, (_, i) =>
      getLiveCanvasParticleStyle(
        'starfield',
        isLight,
        ((i + 0.5) / STARFIELD_BUCKET_COUNT) * STARFIELD_MAX_ALPHA,
      ),
    ),
    rainStyles: RAIN_BUCKET_ALPHAS.map((alpha) =>
      getLiveCanvasParticleStyle('rain', isLight, alpha),
    ),
  };
}

export function drawMeshFlowFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  isLight: boolean,
  colors: MeshFlowColors,
): void {
  ctx.clearRect(0, 0, width, height);
  const t = time * 0.00025;
  const baseRadius = Math.max(width, height);

  const orbs = [
    {
      x: width * (0.25 + 0.18 * Math.sin(t)),
      y: height * (0.3 + 0.16 * Math.cos(t * 1.3)),
      r: baseRadius * 0.45,
      color: colors.c1,
      alpha: isLight ? 0.22 : 0.28,
    },
    {
      x: width * (0.75 + 0.16 * Math.cos(t * 0.9)),
      y: height * (0.65 + 0.18 * Math.sin(t * 1.1)),
      r: baseRadius * 0.48,
      color: colors.c2,
      alpha: isLight ? 0.35 : 0.32,
    },
    {
      x: width * (0.5 + 0.2 * Math.sin(t * 0.7 + 2)),
      y: height * (0.5 + 0.2 * Math.cos(t * 0.8 + 1)),
      r: baseRadius * 0.42,
      color: colors.c3,
      alpha: isLight ? 0.3 : 0.26,
    },
  ];

  for (const orb of orbs) {
    ctx.globalAlpha = orb.alpha;
    const grad = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.r);
    grad.addColorStop(0, orb.color);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawConstellationFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  particles: CanvasParticle[],
  pointerX: number,
  pointerY: number,
  linkBuckets: number[][],
  dotBuckets: number[][],
  linkStyles: string[],
  dotStyles: string[],
): void {
  ctx.clearRect(0, 0, width, height);
  const offsetX = (pointerX - 0.5) * 24;
  const offsetY = (pointerY - 0.5) * 24;

  for (const bucket of linkBuckets) bucket.length = 0;
  for (const bucket of dotBuckets) bucket.length = 0;

  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    if (p.x < 0 || p.x > width) p.vx *= -1;
    if (p.y < 0 || p.y > height) p.vy *= -1;
  }

  for (let i = 0; i < particles.length; i += 1) {
    const a = particles[i];
    if (!a) continue;
    const ax = a.x + offsetX;
    const ay = a.y + offsetY;
    for (let j = i + 1; j < particles.length; j += 1) {
      const b = particles[j];
      if (!b) continue;
      const bx = b.x + offsetX;
      const by = b.y + offsetY;
      const dx = ax - bx;
      const dy = ay - by;
      const distSq = dx * dx + dy * dy;
      if (distSq < LINK_DIST_SQ) {
        const dist = Math.sqrt(distSq);
        const bIdx = quantizeBucket(
          1 - dist / LINK_DIST,
          CONSTELLATION_LINK_ALPHAS.length,
        );
        const segs = linkBuckets[bIdx];
        if (segs) segs.push(ax, ay, bx, by);
      }
    }
    const dots = dotBuckets[a.dotBucket];
    if (dots) dots.push(ax, ay);
  }

  ctx.lineWidth = 1;
  for (let b = 0; b < linkBuckets.length; b += 1) {
    const segs = linkBuckets[b];
    const style = linkStyles[b];
    if (!segs || segs.length === 0 || !style) continue;
    ctx.strokeStyle = style;
    ctx.beginPath();
    for (let k = 0; k < segs.length; k += 4) {
      ctx.moveTo(segs[k] ?? 0, segs[k + 1] ?? 0);
      ctx.lineTo(segs[k + 2] ?? 0, segs[k + 3] ?? 0);
    }
    ctx.stroke();
  }

  for (let b = 0; b < dotBuckets.length; b += 1) {
    const dots = dotBuckets[b];
    const style = dotStyles[b];
    if (!dots || dots.length === 0 || !style) continue;
    ctx.fillStyle = style;
    ctx.beginPath();
    for (let k = 0; k < dots.length; k += 2) {
      const x = dots[k] ?? 0;
      const y = dots[k + 1] ?? 0;
      ctx.moveTo(x + 2, y);
      ctx.arc(x, y, 2, 0, Math.PI * 2);
    }
    ctx.fill();
  }
}

export function drawStarfieldFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  particles: CanvasParticle[],
  starBuckets: number[][],
  starfieldStyles: string[],
): void {
  ctx.clearRect(0, 0, width, height);
  for (const bucket of starBuckets) bucket.length = 0;

  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    if (!p) continue;
    p.y -= p.speed;
    if (p.y < -4) {
      p.y = height + 4;
      p.x = Math.random() * width;
    }
    const twinkle = 0.55 + 0.45 * Math.sin(time * 0.0018 + p.phase);
    const bIdx = quantizeBucket(
      (p.alpha * twinkle) / STARFIELD_MAX_ALPHA,
      STARFIELD_BUCKET_COUNT,
    );
    const bucket = starBuckets[bIdx];
    if (bucket) bucket.push(i);
  }

  for (let b = 0; b < starBuckets.length; b += 1) {
    const bucket = starBuckets[b];
    const style = starfieldStyles[b];
    if (!bucket || bucket.length === 0 || !style) continue;
    ctx.fillStyle = style;
    ctx.beginPath();
    for (const idx of bucket) {
      const p = particles[idx];
      if (!p) continue;
      ctx.moveTo(p.x + p.r, p.y);
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    }
    ctx.fill();
  }
}

export function drawRainFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  particles: CanvasParticle[],
  rainStyles: string[],
): void {
  ctx.clearRect(0, 0, width, height);
  ctx.lineWidth = 1;
  for (const p of particles) {
    p.y += p.speed;
    p.x -= p.speed * 0.14;
    if (p.y > height + 20) {
      p.y = -20;
      p.x = Math.random() * (width + 120);
    }
  }
  for (let b = 0; b < rainStyles.length; b += 1) {
    const style = rainStyles[b];
    if (!style) continue;
    let started = false;
    for (const p of particles) {
      if (p.rainBucket !== b) continue;
      if (!started) {
        ctx.strokeStyle = style;
        ctx.beginPath();
        started = true;
      }
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.r * 0.14, p.y + p.r);
    }
    if (started) ctx.stroke();
  }
}
