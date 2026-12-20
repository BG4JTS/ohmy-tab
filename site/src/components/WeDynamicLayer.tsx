import { useEffect, useRef } from 'react';

interface WeDynamicLayerProps {
  /** Subtle particle density: 'embers' | 'snow' | 'mist' */
  variant?: 'aurora' | 'mist' | 'twilight';
  className?: string;
}

export function WeDynamicLayer({
  variant = 'aurora',
  className = '',
}: WeDynamicLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointer.tx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      pointer.ty = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    const count = 46;
    const particles = Array.from({ length: count }, (_, i) => ({
      x: ((i * 53.7) % 100) / 100,
      y: ((i * 37.3) % 100) / 100,
      r: 0.8 + (i % 4) * 0.55,
      vy:
        variant === 'twilight'
          ? -(0.00018 + (i % 5) * 0.00005)
          : 0.0001 + (i % 5) * 0.00004,
      vx: ((i % 7) - 3) * 0.00005,
      depth: 0.4 + (i % 4) * 0.35,
      phase: i * 0.9,
    }));

    const colorRgb =
      variant === 'twilight'
        ? '242, 162, 118'
        : variant === 'mist'
          ? '230, 236, 234'
          : '148, 232, 206';

    const render = (timeMs: number) => {
      const t = timeMs * 0.001;
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      ctx.clearRect(0, 0, width, height);

      const px = (pointer.x - 0.5) * 28;
      const py = (pointer.y - 0.5) * 20;

      for (const p of particles) {
        if (!reduceMotion) {
          p.x = (p.x + p.vx + Math.sin(t * 0.5 + p.phase) * 0.00008 + 1) % 1;
          p.y = (p.y + p.vy + 1) % 1;
        }
        const x = p.x * width + px * p.depth;
        const y = p.y * height + py * p.depth;
        const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.3 + p.phase));

        ctx.fillStyle = `rgba(${colorRgb}, ${twinkle.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduceMotion && document.visibilityState === 'visible') {
        rafId = requestAnimationFrame(render);
      }
    };

    const onVis = () => {
      if (document.visibilityState === 'visible' && !reduceMotion) {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(render);
      } else {
        cancelAnimationFrame(rafId);
      }
    };
    document.addEventListener('visibilitychange', onVis);

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
}
