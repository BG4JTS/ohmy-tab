import { useEffect, useRef } from 'react';
import type { WidgetInstanceConfig } from '@/schemas/dotfiles-defaults';
import {
  getLibraryWallpaperMeta,
  loadLibraryWallpaperBlob,
  loadPkgFilesFromOpfs,
} from '@/storage/wallpaper-db';
import { useSettingsStore } from '@/stores/use-settings-store';
import {
  loadPreferredPackAudioMode,
  packAudioBridge,
} from '@/wallpapers/pack-audio-bridge';
import { unpackPkgToMap } from '@/wallpapers/pkg/pkg-unpacker';
import { parseSceneJson, WebGl2SceneRenderer } from '@/wallpapers/pkg/scene-renderer';

interface PkgSceneBackdropProps {
  packId: string;
  properties: WidgetInstanceConfig;
  className?: string;
  style?: React.CSSProperties;
}

function isReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function findSceneJson(files: ReadonlyMap<string, Uint8Array>): unknown | null {
  for (const [key, value] of files.entries()) {
    if (key.toLowerCase() === 'scene.json') {
      try {
        return JSON.parse(new TextDecoder('utf-8').decode(value));
      } catch {
        return null;
      }
    }
  }
  return null;
}

export default function PkgSceneBackdrop({
  packId,
  properties,
  className,
  style,
}: PkgSceneBackdropProps) {
  const pointerBridgeEnabled = useSettingsStore(
    (s) => s.wallpaper.packPointerBridge ?? true,
  );
  const persistedAudioSource = useSettingsStore(
    (s) => s.wallpaper.packAudioSource ?? 'off',
  );
  const audioSensitivity = useSettingsStore((s) => s.wallpaper.weAudioSensitivity ?? 1);
  const audioSmoothing = useSettingsStore((s) => s.wallpaper.weAudioSmoothing ?? 0.75);
  const pauseOnHidden = useSettingsStore((s) => s.wallpaper.wePauseOnHidden ?? true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<WebGl2SceneRenderer | null>(null);
  const propsRef = useRef(properties);
  propsRef.current = properties;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let renderer: WebGl2SceneRenderer | null = null;

    const syncCanvasSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(
        1,
        Math.round((canvas.clientWidth || window.innerWidth) * dpr),
      );
      const height = Math.max(
        1,
        Math.round((canvas.clientHeight || window.innerHeight) * dpr),
      );
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };

    const mountScene = async () => {
      const meta = await getLibraryWallpaperMeta(packId);
      if (cancelled || !meta) return;

      let files: Map<string, Uint8Array> | null = null;
      if (meta.pkgOpfsId) {
        files = await loadPkgFilesFromOpfs(meta.pkgOpfsId);
      }
      if (!files || files.size === 0) {
        const blob = await loadLibraryWallpaperBlob(packId);
        if (blob) {
          try {
            const unpacked = unpackPkgToMap(await blob.arrayBuffer());
            files = unpacked.files;
          } catch {
            files = null;
          }
        }
      }
      if (cancelled || !files || files.size === 0) return;

      const sceneRaw = findSceneJson(files);
      if (!sceneRaw) return;
      const parsedScene = parseSceneJson(sceneRaw);
      syncCanvasSize();

      try {
        renderer = new WebGl2SceneRenderer(canvas, parsedScene, files);
        rendererRef.current = renderer;
        renderer.applyUserProperties(propsRef.current);
        const shouldPause = (pauseOnHidden && document.hidden) || isReducedMotion();
        renderer.renderFrame(0);
        if (shouldPause) {
          renderer.setPaused(true);
        } else {
          renderer.start();
        }
      } catch (err) {
        console.warn('[OhMyTab] Failed to initialize WebGL2 scene renderer:', err);
        renderer = null;
        rendererRef.current = null;
      }
    };

    void mountScene();

    const onResize = () => {
      syncCanvasSize();
      if (rendererRef.current && isReducedMotion()) {
        rendererRef.current.renderFrame(0);
      }
    };
    const onVisibility = () => {
      rendererRef.current?.setPaused(
        (pauseOnHidden && document.hidden) || isReducedMotion(),
      );
    };

    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      renderer?.dispose();
      rendererRef.current = null;
    };
  }, [packId, pauseOnHidden]);

  useEffect(() => {
    rendererRef.current?.applyUserProperties(properties);
  }, [properties]);

  useEffect(() => {
    if (!pointerBridgeEnabled) return;
    const onPointerMove = (e: PointerEvent) => {
      if (document.hidden || !rendererRef.current) return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      rendererRef.current.setPointer(e.clientX / w, e.clientY / h);
    };
    const onMouseLeave = () => {
      rendererRef.current?.setPointer(0.5, 0.5);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onMouseLeave, {
      passive: true,
    });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [pointerBridgeEnabled]);

  useEffect(() => {
    packAudioBridge.configure({
      gain: audioSensitivity,
      smoothing: audioSmoothing,
    });
  }, [audioSensitivity, audioSmoothing]);

  useEffect(() => {
    const preferred = loadPreferredPackAudioMode(packId);
    const targetMode =
      persistedAudioSource !== 'off' ? persistedAudioSource : preferred;
    if (
      (targetMode === 'bgm' || targetMode === 'mic') &&
      packAudioBridge.getState().mode === 'off'
    ) {
      void packAudioBridge.start(targetMode);
    } else if (
      persistedAudioSource === 'off' &&
      preferred === 'off' &&
      packAudioBridge.getState().mode === 'bgm'
    ) {
      packAudioBridge.stop(null);
    }

    const unsubscribe = packAudioBridge.subscribeSpectrum((spectrum) => {
      if (document.hidden) return;
      rendererRef.current?.setAudioSpectrum(spectrum);
    });

    return () => {
      unsubscribe();
    };
  }, [packId, persistedAudioSource]);

  return (
    <canvas
      ref={canvasRef}
      data-pkg-scene-canvas="true"
      className={`omt-backdrop-media pointer-events-none absolute inset-0 h-full w-full ${className ?? ''}`.trim()}
      style={style}
    />
  );
}
