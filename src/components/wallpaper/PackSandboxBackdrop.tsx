import { useEffect, useRef } from 'react';
import type { WidgetInstanceConfig } from '@/schemas/dotfiles-defaults';
import { subscribeContextSnapshot } from '@/services/context-bridge';
import { getLibraryWallpaperMeta, loadLocalPackFiles } from '@/storage/wallpaper-db';
import { useSettingsStore } from '@/stores/use-settings-store';
import {
  loadPreferredPackAudioMode,
  packAudioBridge,
} from '@/wallpapers/pack-audio-bridge';
import {
  computeNormalizedPointer,
  createLerpPointerTracker,
  getPackSandboxUrl,
  type PackPointerKind,
  postPackAudioSpectrum,
  postPackContext,
  postPackGeneralProperties,
  postPackLoad,
  postPackPause,
  postPackPointer,
  postPackProperties,
  shouldForwardPointerEvent,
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

function isShowcaseActive(): boolean {
  return (
    typeof document !== 'undefined' &&
    document.documentElement.dataset.omtShowcase === 'true'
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
  const audioSensitivity = useSettingsStore((s) => s.wallpaper.weAudioSensitivity ?? 1);
  const audioSmoothing = useSettingsStore((s) => s.wallpaper.weAudioSmoothing ?? 0.75);
  const fpsLimit = useSettingsStore((s) => s.wallpaper.weFpsLimit ?? 60);
  const pauseOnHidden = useSettingsStore((s) => s.wallpaper.wePauseOnHidden ?? true);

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
      postPackGeneralProperties(win, { fps: fpsLimit });
      if ((pauseOnHidden && document.hidden) || isReducedMotion()) {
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
      postPackPause(win, (pauseOnHidden && document.hidden) || isReducedMotion());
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
  }, [packId, fpsLimit, pauseOnHidden]);

  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win || !readyRef.current) return;
    postPackProperties(win, properties);
  }, [properties]);

  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win || !readyRef.current) return;
    postPackGeneralProperties(win, { fps: fpsLimit });
  }, [fpsLimit]);

  // Context Bridge: subscribe to OmtContextSnapshot and push to sandbox
  useEffect(() => {
    const unsubscribe = subscribeContextSnapshot(
      (snapshot) => {
        const win = iframeRef.current?.contentWindow;
        if (!win || !readyRef.current) return;
        postPackContext(win, snapshot);
      },
      { emitInitial: true },
    );
    return unsubscribe;
  }, []);

  // Pointer Bridge 2.0: normalized nx/ny, velocity, click/dblclick/wheel/enter/leave,
  // Lerp damping + Return-to-Center, foreground hit guard, Showcase passthrough
  useEffect(() => {
    if (!pointerBridgeEnabled) return;

    const tracker = createLerpPointerTracker(0.5, 0.5);
    let rafId: number | null = null;
    let lastClientX = 0;
    let lastClientY = 0;
    let lastButtons = 0;
    let lastMods = { altKey: false, ctrlKey: false, shiftKey: false, metaKey: false };

    const getRect = () =>
      iframeRef.current?.getBoundingClientRect() ?? {
        left: 0,
        top: 0,
        width: window.innerWidth || 1,
        height: window.innerHeight || 1,
      };

    const emitPointer = (
      kind: PackPointerKind,
      e: MouseEvent | PointerEvent | WheelEvent,
    ) => {
      if (document.hidden || !readyRef.current) return;
      const showcase = isShowcaseActive();
      if (!shouldForwardPointerEvent(kind, e.target, showcase)) return;
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      const rect = getRect();
      const coords = computeNormalizedPointer(e.clientX, e.clientY, rect);
      postPackPointer(win, {
        kind,
        ...coords,
        movementX: 'movementX' in e ? e.movementX : 0,
        movementY: 'movementY' in e ? e.movementY : 0,
        deltaX: 'deltaX' in e ? e.deltaX : 0,
        deltaY: 'deltaY' in e ? e.deltaY : 0,
        buttons: e.buttons,
        button: e.button,
        altKey: e.altKey,
        ctrlKey: e.ctrlKey,
        shiftKey: e.shiftKey,
        metaKey: e.metaKey,
        showcase,
      });
    };

    const tickLerp = () => {
      rafId = null;
      if (document.hidden || !readyRef.current) return;
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      const rect = getRect();
      const { nx, ny, settled } = tracker.step(0.24);
      const x = nx * rect.width;
      const y = ny * rect.height;
      postPackPointer(win, {
        kind: 'move',
        x,
        y,
        nx,
        ny,
        movementX: lastClientX ? x - lastClientX : 0,
        movementY: lastClientY ? y - lastClientY : 0,
        buttons: lastButtons,
        ...lastMods,
        showcase: isShowcaseActive(),
      });
      lastClientX = x;
      lastClientY = y;
      if (!settled) {
        rafId = requestAnimationFrame(tickLerp);
      }
    };

    const scheduleLerp = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(tickLerp);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (document.hidden || !readyRef.current) return;
      const rect = getRect();
      const coords = computeNormalizedPointer(e.clientX, e.clientY, rect);
      lastButtons = e.buttons;
      lastMods = {
        altKey: e.altKey,
        ctrlKey: e.ctrlKey,
        shiftKey: e.shiftKey,
        metaKey: e.metaKey,
      };
      tracker.setTarget(coords.nx, coords.ny);
      scheduleLerp();
    };

    const onPointerDown = (e: PointerEvent) => emitPointer('down', e);
    const onPointerUp = (e: PointerEvent) => emitPointer('up', e);
    const onClick = (e: MouseEvent) => emitPointer('click', e);
    const onDblClick = (e: MouseEvent) => emitPointer('dblclick', e);
    const onWheel = (e: WheelEvent) => emitPointer('wheel', e);
    const onMouseEnter = (e: MouseEvent) => emitPointer('enter', e);
    const onMouseLeave = (e: MouseEvent) => {
      tracker.resetToCenter();
      scheduleLerp();
      emitPointer('leave', e);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('click', onClick, { passive: true });
    window.addEventListener('dblclick', onDblClick, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    document.documentElement.addEventListener('mouseenter', onMouseEnter, {
      passive: true,
    });
    document.documentElement.addEventListener('mouseleave', onMouseLeave, {
      passive: true,
    });

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('click', onClick);
      window.removeEventListener('dblclick', onDblClick);
      window.removeEventListener('wheel', onWheel);
      document.documentElement.removeEventListener('mouseenter', onMouseEnter);
      document.documentElement.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [pointerBridgeEnabled]);

  // 128-band stereo audio visualizer bridge with gain/smoothing & preferred mode restore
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
      const win = iframeRef.current?.contentWindow;
      if (!win || !readyRef.current || document.hidden) return;
      postPackAudioSpectrum(win, spectrum);
    });

    return () => {
      unsubscribe();
    };
  }, [packId, persistedAudioSource]);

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
