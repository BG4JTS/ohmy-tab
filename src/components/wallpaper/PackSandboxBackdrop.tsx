import { useEffect, useRef } from 'react';
import type { WidgetInstanceConfig } from '@/schemas/dotfiles-defaults';
import { getLibraryWallpaperMeta, loadLocalPackFiles } from '@/storage/wallpaper-db';
import { useSettingsStore } from '@/stores/use-settings-store';
import { packAudioBridge } from '@/wallpapers/pack-audio-bridge';
import {
  getPackSandboxUrl,
  postPackAudioSpectrum,
  postPackLoad,
  postPackPause,
  postPackPointer,
  postPackProperties,
} from '@/wallpapers/pack-sandbox-runtime';

interface PackSandboxBackdropProps {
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

export default function PackSandboxBackdrop({
  packId,
  properties,
  className,
  style,
}: PackSandboxBackdropProps) {
  const pointerBridgeEnabled = useSettingsStore(
    (s) => s.wallpaper.packPointerBridge ?? true,
  );
  const persistedAudioSource = useSettingsStore(
    (s) => s.wallpaper.packAudioSource ?? 'off',
  );

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const readyRef = useRef(false);
  const propsRef = useRef(properties);
  propsRef.current = properties;

  useEffect(() => {
    let cancelled = false;

    const pushPack = async () => {
      const win = iframeRef.current?.contentWindow;
      if (!win || !readyRef.current) return;
      const [meta, files] = await Promise.all([
        getLibraryWallpaperMeta(packId),
        loadLocalPackFiles(packId),
      ]);
      if (cancelled || !files || files.length === 0) return;
      postPackLoad(win, meta?.entryFile || 'index.html', files, propsRef.current);
      if (document.hidden || isReducedMotion()) {
        postPackPause(win, true);
      }
    };

    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (
        event.data &&
        typeof event.data === 'object' &&
        event.data.type === 'omt:pack:ready'
      ) {
        readyRef.current = true;
        void pushPack();
      }
    };

    const onVisibility = () => {
      const win = iframeRef.current?.contentWindow;
      if (!win || !readyRef.current) return;
      postPackPause(win, document.hidden || isReducedMotion());
    };

    window.addEventListener('message', onMessage);
    document.addEventListener('visibilitychange', onVisibility);

    if (readyRef.current) {
      void pushPack();
    }

    return () => {
      cancelled = true;
      window.removeEventListener('message', onMessage);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [packId]);

  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win || !readyRef.current) return;
    postPackProperties(win, properties);
  }, [properties]);

  // Mouse / pointer coordinate bridge (passive, rAF-throttled, non-blocking to foreground widgets)
  useEffect(() => {
    if (!pointerBridgeEnabled) return;

    let rafId: number | null = null;
    let pendingMove: { x: number; y: number; buttons: number } | null = null;

    const flushMove = () => {
      rafId = null;
      if (!pendingMove || document.hidden || !readyRef.current) return;
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      postPackPointer(win, { kind: 'move', ...pendingMove });
      pendingMove = null;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (document.hidden || !readyRef.current) return;
      pendingMove = { x: e.clientX, y: e.clientY, buttons: e.buttons };
      if (rafId === null) {
        rafId = requestAnimationFrame(flushMove);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (document.hidden || !readyRef.current) return;
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      postPackPointer(win, {
        kind: 'down',
        x: e.clientX,
        y: e.clientY,
        buttons: e.buttons,
      });
    };

    const onPointerUp = (e: PointerEvent) => {
      if (document.hidden || !readyRef.current) return;
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      postPackPointer(win, {
        kind: 'up',
        x: e.clientX,
        y: e.clientY,
        buttons: e.buttons,
      });
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [pointerBridgeEnabled]);

  // 128-band stereo audio visualizer bridge (built-in BGM, shared tab/system audio, or mic/loopback)
  useEffect(() => {
    if (persistedAudioSource === 'bgm' && packAudioBridge.getState().mode === 'off') {
      void packAudioBridge.start('bgm');
    } else if (
      persistedAudioSource === 'off' &&
      packAudioBridge.getState().mode === 'bgm'
    ) {
      packAudioBridge.stop(null);
    }

    const unsubscribe = packAudioBridge.subscribeSpectrum((spectrum) => {
      const win = iframeRef.current?.contentWindow;
      if (!win || !readyRef.current || document.hidden) return;
      postPackAudioSpectrum(win, spectrum);
    });

    return () => {
      unsubscribe();
    };
  }, [persistedAudioSource]);

  return (
    <iframe
      ref={iframeRef}
      src={getPackSandboxUrl()}
      title="Local Dynamic Wallpaper Pack Sandbox"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full border-0 ${className ?? ''}`.trim()}
      style={style}
    />
  );
}
