import { lazy, Suspense, useEffect, useState } from 'react';
import type { WidgetInstanceConfig } from '@/schemas/dotfiles-defaults';

const LazyPackSandboxBackdrop = lazy(() => import('./PackSandboxBackdrop'));
const LazyPkgSceneBackdrop = lazy(() => import('./PkgSceneBackdrop'));

interface PackBackdropRouterProps {
  packId: string;
  properties: WidgetInstanceConfig;
  style?: React.CSSProperties;
}

export default function PackBackdropRouter({
  packId,
  properties,
  style,
}: PackBackdropRouterProps) {
  const [kind, setKind] = useState<'web' | 'scene' | null>(null);

  useEffect(() => {
    let cancelled = false;
    void import('@/storage/wallpaper-db')
      .then((db) => db.getLibraryWallpaperMeta(packId))
      .then((meta) => {
        if (cancelled) return;
        setKind(meta?.mediaKind === 'pack-scene' && meta.pkgOpfsId ? 'scene' : 'web');
      })
      .catch(() => {
        if (!cancelled) setKind('web');
      });
    return () => {
      cancelled = true;
    };
  }, [packId]);

  if (kind === 'scene') {
    return (
      <Suspense fallback={null}>
        <LazyPkgSceneBackdrop
          key={packId}
          packId={packId}
          properties={properties}
          style={style}
        />
      </Suspense>
    );
  }
  if (kind === 'web') {
    return (
      <Suspense fallback={null}>
        <LazyPackSandboxBackdrop
          key={packId}
          packId={packId}
          properties={properties}
          style={style}
        />
      </Suspense>
    );
  }
  return null;
}
