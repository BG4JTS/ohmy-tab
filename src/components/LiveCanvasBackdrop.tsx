import { useEffect, useRef } from 'react';
import {
  type CanvasLiveMode,
  CONSTELLATION_DOT_ALPHAS,
  CONSTELLATION_LINK_ALPHAS,
  createCanvasParticles,
  createPrecomputedStyles,
  drawConstellationFrame,
  drawMeshFlowFrame,
  drawRainFrame,
  drawStarfieldFrame,
  MATRIX_GLYPHS,
  readThemeTokenColor,
  STARFIELD_BUCKET_COUNT,
} from '@/components/wallpaper/live-canvas-renderer';
import { getLiveCanvasParticleStyle } from '@/themes/live-wallpapers';
import { subscribeThemeBridgeUpdates } from '@/themes/theme-bridge';

export type { CanvasLiveMode };

interface LiveCanvasBackdropProps {
  mode: CanvasLiveMode;
  isLight: boolean;
}

const RESIZE_DEBOUNCE_MS = 120;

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
    let resizeTimerId = 0;
    let lastTime = 0;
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
    const onResize = () => {
      window.clearTimeout(resizeTimerId);
      resizeTimerId = window.setTimeout(() => {
        resize();
        if (reducedMotion || document.hidden) drawFrame(lastTime);
      }, RESIZE_DEBOUNCE_MS);
    };
    resize();
    window.addEventListener('resize', onResize);

    const onPointerMove = (e: PointerEvent) => {
      if (width > 0 && height > 0) {
        pointerX = e.clientX / width;
        pointerY = e.clientY / height;
      }
    };
    if (mode === 'constellation') {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    const fallbackMeshColor = getLiveCanvasParticleStyle(
      'constellation',
      isLight,
      0.35,
    );
    const meshColors = {
      c1: fallbackMeshColor,
      c2: fallbackMeshColor,
      c3: fallbackMeshColor,
    };
    const refreshMeshColors = () => {
      meshColors.c1 = readThemeTokenColor('--omt-primary', fallbackMeshColor);
      meshColors.c2 = readThemeTokenColor(
        '--omt-tertiary-container',
        fallbackMeshColor,
      );
      meshColors.c3 = readThemeTokenColor(
        '--omt-secondary-container',
        fallbackMeshColor,
      );
    };
    let unsubscribeTheme: (() => void) | undefined;
    if (mode === 'mesh-flow') {
      refreshMeshColors();
      unsubscribeTheme = subscribeThemeBridgeUpdates(() => {
        refreshMeshColors();
        if (reducedMotion) {
          drawMeshFlowFrame(ctx, width, height, lastTime, isLight, meshColors);
        }
      });
    }

    const styles = createPrecomputedStyles(isLight);
    const particles = createCanvasParticles(mode, width, height);
    const linkBuckets: number[][] = CONSTELLATION_LINK_ALPHAS.map(() => []);
    const dotBuckets: number[][] = CONSTELLATION_DOT_ALPHAS.map(() => []);
    const starBuckets: number[][] = Array.from(
      { length: STARFIELD_BUCKET_COUNT },
      () => [],
    );

    const matrixColWidth = 22;
    const matrixCols = Math.max(8, Math.ceil(width / matrixColWidth));
    const matrixDrops = Array.from(
      { length: matrixCols },
      () => Math.random() * (height / matrixColWidth),
    );
    let lastMatrixTick = 0;

    const drawFrame = (time: number) => {
      lastTime = time;
      if (mode === 'mesh-flow') {
        drawMeshFlowFrame(ctx, width, height, time, isLight, meshColors);
      } else if (mode === 'matrix') {
        if (time - lastMatrixTick >= 65 || lastMatrixTick === 0) {
          lastMatrixTick = time;
          ctx.fillStyle = styles.matrixFadeFill;
          ctx.fillRect(0, 0, width, height);
          ctx.font = '13px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.fillStyle = styles.matrixGlyphFill;
          for (let i = 0; i < matrixDrops.length; i += 1) {
            const drop = matrixDrops[i] ?? 0;
            const char =
              MATRIX_GLYPHS[Math.floor(Math.random() * MATRIX_GLYPHS.length)] ?? '0';
            const x = i * matrixColWidth;
            const y = drop * matrixColWidth;
            ctx.fillText(char, x, y);
            matrixDrops[i] = y > height && Math.random() > 0.965 ? 0 : drop + 1;
          }
        }
      } else if (mode === 'constellation') {
        drawConstellationFrame(
          ctx,
          width,
          height,
          particles,
          pointerX,
          pointerY,
          linkBuckets,
          dotBuckets,
          styles.constellationLinkStyles,
          styles.constellationDotStyles,
        );
      } else if (mode === 'starfield') {
        drawStarfieldFrame(
          ctx,
          width,
          height,
          time,
          particles,
          starBuckets,
          styles.starfieldStyles,
        );
      } else {
        drawRainFrame(ctx, width, height, particles, styles.rainStyles);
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
      window.clearTimeout(resizeTimerId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
      unsubscribeTheme?.();
    };
  }, [mode, isLight]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
