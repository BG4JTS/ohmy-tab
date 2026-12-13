import { useEffect, useRef } from 'react';
import type { LiveWallpaperId } from '@/schemas/dotfiles';

interface LiveCanvasBackdropProps {
  mode: Extract<LiveWallpaperId, 'starfield' | 'rain'>;
  isLight: boolean;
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

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };
    resize();
    window.addEventListener('resize', resize);

    const count = mode === 'starfield' ? 110 : 85;
    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: mode === 'starfield' ? Math.random() * 1.6 + 0.5 : Math.random() * 14 + 10,
      speed: mode === 'starfield' ? Math.random() * 0.25 + 0.06 : Math.random() * 5 + 4,
      alpha: Math.random() * 0.55 + 0.2,
      phase: Math.random() * Math.PI * 2,
    }));

    const drawFrame = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      if (mode === 'starfield') {
        const dotColor = isLight ? '30, 41, 59' : '226, 232, 240';
        for (const p of particles) {
          p.y -= p.speed;
          if (p.y < -4) {
            p.y = height + 4;
            p.x = Math.random() * width;
          }
          const twinkle = 0.55 + 0.45 * Math.sin(time * 0.0018 + p.phase);
          ctx.fillStyle = `rgba(${dotColor}, ${(p.alpha * twinkle).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const strokeColor = isLight ? '51, 65, 85' : '186, 230, 253';
        ctx.lineWidth = 1;
        for (const p of particles) {
          p.y += p.speed;
          p.x -= p.speed * 0.14;
          if (p.y > height + 20) {
            p.y = -20;
            p.x = Math.random() * (width + 120);
          }
          ctx.strokeStyle = `rgba(${strokeColor}, ${(p.alpha * 0.45).toFixed(3)})`;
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
