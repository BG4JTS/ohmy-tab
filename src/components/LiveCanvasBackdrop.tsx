import { useEffect, useRef } from 'react';
import type { LiveWallpaperId } from '@/schemas/dotfiles';
import { getLiveCanvasParticleStyle } from '@/themes/live-wallpapers';

export type CanvasLiveMode = Extract<
  LiveWallpaperId,
  'starfield' | 'rain' | 'constellation' | 'mesh-flow' | 'matrix'
>;

interface LiveCanvasBackdropProps {
  mode: CanvasLiveMode;
  isLight: boolean;
}

const MATRIX_GLYPHS = '01アイウエオカキクケコ∑∆Ωλ#/:;<>+-=';

function readThemeTokenColor(token: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return val || fallback;
}

export default function LiveCanvasBackdrop({ mode, isLight }: LiveCanvasBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let pointerX = 0.5;
    let pointerY = 0.5;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const onPointerMove = (e: PointerEvent) => {
      if (width > 0 && height > 0) {
        pointerX = e.clientX / width;
        pointerY = e.clientY / height;
      }
    };
    if (mode === 'constellation') {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    const count = mode === 'starfield' ? 110 : mode === 'constellation' ? 68 : 85;
    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      r: mode === 'starfield' ? Math.random() * 1.6 + 0.5 : Math.random() * 14 + 10,
      speed: mode === 'starfield' ? Math.random() * 0.25 + 0.06 : Math.random() * 5 + 4,
      alpha: Math.random() * 0.55 + 0.2,
      phase: Math.random() * Math.PI * 2,
    }));

    const matrixColWidth = 22;
    const matrixCols = Math.max(8, Math.ceil(width / matrixColWidth));
    const matrixDrops = Array.from(
      { length: matrixCols },
      () => Math.random() * (height / matrixColWidth),
    );
    let lastMatrixTick = 0;

    const drawMeshFlow = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      const t = time * 0.00025;
      const fallbackColor = getLiveCanvasParticleStyle('constellation', isLight, 0.35);
      const c1 = readThemeTokenColor('--omt-primary', fallbackColor);
      const c2 = readThemeTokenColor('--omt-tertiary-container', fallbackColor);
      const c3 = readThemeTokenColor('--omt-secondary-container', fallbackColor);

      const orbs = [
        {
          x: width * (0.25 + 0.18 * Math.sin(t)),
          y: height * (0.3 + 0.16 * Math.cos(t * 1.3)),
          r: Math.max(width, height) * 0.45,
          color: c1,
          alpha: isLight ? 0.22 : 0.28,
        },
        {
          x: width * (0.75 + 0.16 * Math.cos(t * 0.9)),
          y: height * (0.65 + 0.18 * Math.sin(t * 1.1)),
          r: Math.max(width, height) * 0.48,
          color: c2,
          alpha: isLight ? 0.35 : 0.32,
        },
        {
          x: width * (0.5 + 0.2 * Math.sin(t * 0.7 + 2)),
          y: height * (0.5 + 0.2 * Math.cos(t * 0.8 + 1)),
          r: Math.max(width, height) * 0.42,
          color: c3,
          alpha: isLight ? 0.3 : 0.26,
        },
      ];

      for (const orb of orbs) {
        ctx.save();
        ctx.globalAlpha = orb.alpha;
        const grad = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.r);
        grad.addColorStop(0, orb.color);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    const drawFrame = (time: number) => {
      if (mode === 'mesh-flow') {
        drawMeshFlow(time);
      } else if (mode === 'matrix') {
        if (time - lastMatrixTick >= 65 || lastMatrixTick === 0) {
          lastMatrixTick = time;
          ctx.fillStyle = getLiveCanvasParticleStyle(
            'starfield',
            !isLight,
            isLight ? 0.08 : 0.14,
          );
          ctx.fillRect(0, 0, width, height);
          ctx.font = '13px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.fillStyle = getLiveCanvasParticleStyle('matrix', isLight, 0.72);
          for (let i = 0; i < matrixDrops.length; i += 1) {
            const drop = matrixDrops[i] ?? 0;
            const char =
              MATRIX_GLYPHS[Math.floor(Math.random() * MATRIX_GLYPHS.length)] ?? '0';
            const x = i * matrixColWidth;
            const y = drop * matrixColWidth;
            ctx.fillText(char, x, y);
            if (y > height && Math.random() > 0.965) {
              matrixDrops[i] = 0;
            } else {
              matrixDrops[i] = drop + 1;
            }
          }
        }
      } else if (mode === 'constellation') {
        ctx.clearRect(0, 0, width, height);
        const offsetX = (pointerX - 0.5) * 24;
        const offsetY = (pointerY - 0.5) * 24;
        const linkDist = 145;

        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > width) p.vx *= -1;
          if (p.y < 0 || p.y > height) p.vy *= -1;
        }

        ctx.lineWidth = 1;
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
            const dist = Math.hypot(ax - bx, ay - by);
            if (dist < linkDist) {
              const alpha = (1 - dist / linkDist) * 0.28;
              ctx.strokeStyle = getLiveCanvasParticleStyle(
                'constellation',
                isLight,
                alpha,
              );
              ctx.beginPath();
              ctx.moveTo(ax, ay);
              ctx.lineTo(bx, by);
              ctx.stroke();
            }
          }
          ctx.fillStyle = getLiveCanvasParticleStyle(
            'constellation',
            isLight,
            a.alpha * 0.85,
          );
          ctx.beginPath();
          ctx.arc(ax, ay, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (mode === 'starfield') {
        ctx.clearRect(0, 0, width, height);
        for (const p of particles) {
          p.y -= p.speed;
          if (p.y < -4) {
            p.y = height + 4;
            p.x = Math.random() * width;
          }
          const twinkle = 0.55 + 0.45 * Math.sin(time * 0.0018 + p.phase);
          ctx.fillStyle = getLiveCanvasParticleStyle(
            'starfield',
            isLight,
            p.alpha * twinkle,
          );
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.clearRect(0, 0, width, height);
        ctx.lineWidth = 1;
        for (const p of particles) {
          p.y += p.speed;
          p.x -= p.speed * 0.14;
          if (p.y > height + 20) {
            p.y = -20;
            p.x = Math.random() * (width + 120);
          }
          ctx.strokeStyle = getLiveCanvasParticleStyle('rain', isLight, p.alpha * 0.45);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.r * 0.14, p.y + p.r);
          ctx.stroke();
        }
      }

      if (!reducedMotion && !document.hidden) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);

    const onVisibility = () => {
      if (!document.hidden && !reducedMotion) {
        window.cancelAnimationFrame(rafId);
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [mode, isLight]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
