import { useEffect, useRef } from 'react';
import type { WidgetInstanceConfig } from '@/schemas/dotfiles-defaults';
import { getLibraryWallpaperMeta, loadLocalPackFiles } from '@/storage/wallpaper-db';
import {
  getPackSandboxUrl,
  postPackLoad,
  postPackPause,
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
