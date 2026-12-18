import { X } from '@phosphor-icons/react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { FloatingDock } from '@/components/FloatingDock';
import { WallpaperBackdrop } from '@/components/WallpaperBackdrop';
import { useI18n } from '@/i18n/use-i18n';
import { useDebugStore } from '@/stores/use-debug-store';
import { useSettingsStore } from '@/stores/use-settings-store';
import { useWallpaperPreviewStore } from '@/stores/use-wallpaper-preview-store';
import { applyAndPersistTheme } from '@/themes/apply-theme';
import { ErrorBoundary } from '@/ui/ErrorBoundary';
import { IconButton } from '@/ui/IconButton';
import { ClockWidget } from '@/widgets/clock/ClockWidget';
import { OmniBarWidget } from '@/widgets/omnibar/OmniBarWidget';

const LazyDesktopGrid = lazy(() => import('@/components/DesktopGrid'));
const LazyThemeStudioDrawer = lazy(() => import('@/components/ThemeStudioDrawer'));
const LazyShortcutsModal = lazy(() => import('@/components/ShortcutsModal'));
const LazyWidgetGalleryModal = lazy(() => import('@/components/WidgetGalleryModal'));
const LazyWallpaperGalleryModal = lazy(
  () => import('@/components/wallpaper/WallpaperGalleryModal'),
);
const LazyWallpaperPreviewBar = lazy(
  () => import('@/components/wallpaper/WallpaperPreviewBar'),
);
const LazyDebugInspector = lazy(() => import('@/components/debug/DebugInspector'));

export function NewTabApp() {
  const { t } = useI18n();
  const paradigm = useSettingsStore((s) => s.theme.paradigm);
  const mode = useSettingsStore((s) => s.theme.mode);
  const zenMode = useSettingsStore((s) => s.layout.zenMode);
  const showHeroClock = useSettingsStore((s) => s.clock.showHeroClock ?? true);
  const setParadigm = useSettingsStore((s) => s.setParadigm);
  const toggleZenMode = useSettingsStore((s) => s.toggleZenMode);
  const updateClock = useSettingsStore((s) => s.updateClock);
  const debugEnabled = useDebugStore((s) => s.enabled);
  const toggleDebugMode = useDebugStore((s) => s.toggleEnabled);

  const [studioOpen, setStudioOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [wallpaperOpen, setWallpaperOpen] = useState(false);
  const [editDesktop, setEditDesktop] = useState(false);
  const hasWallpaperPreview = useWallpaperPreviewStore((s) => s.preview !== null);

  useEffect(() => {
    const currentTheme = useSettingsStore.getState().theme;
    applyAndPersistTheme(currentTheme);

    if (mode !== 'system' || typeof window.matchMedia !== 'function') {
      return;
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemChange = () => {
      applyAndPersistTheme(useSettingsStore.getState().theme);
    };
    media.addEventListener('change', onSystemChange);
    return () => media.removeEventListener('change', onSystemChange);
  }, [mode]);

  useEffect(() => {
    const onGlobalKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if (event.key === 'Escape') {
        setStudioOpen(false);
        setShortcutsOpen(false);
        setGalleryOpen(false);
        setWallpaperOpen(false);
        setEditDesktop(false);
        useWallpaperPreviewStore.getState().clearPreview();
        return;
      }

      if (event.altKey && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        toggleZenMode();
      } else if (event.altKey && event.key.toLowerCase() === 'a') {
        event.preventDefault();
        setStudioOpen(false);
        setGalleryOpen((prev) => !prev);
      } else if (event.altKey && event.key.toLowerCase() === 'l') {
        event.preventDefault();
        setEditDesktop((prev) => !prev);
      } else if (event.altKey && event.key.toLowerCase() === 'm') {
        event.preventDefault();
        const cur = useSettingsStore.getState().theme.paradigm;
        setParadigm(cur === 'material-you-m3' ? 'zen-bento' : 'material-you-m3');
      } else if (event.altKey && event.shiftKey && event.key.toLowerCase() === 'd') {
        event.preventDefault();
        toggleDebugMode();
      } else if (event.altKey && event.key === ',') {
        event.preventDefault();
        setStudioOpen((prev) => !prev);
      } else if (!isEditable && event.key === '?') {
        event.preventDefault();
        setShortcutsOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [setParadigm, toggleZenMode, toggleDebugMode]);

  return (
    <>
      <ErrorBoundary>
        <WallpaperBackdrop />
      </ErrorBoundary>

      <div
        data-omt-part="canvas"
        data-zen-mode={zenMode ? 'true' : 'false'}
        className="omt-z-canvas relative mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col items-center justify-between gap-10 px-6 pt-12 pb-24 md:px-10 md:pt-16"
      >
        <main
          data-zen-mode={zenMode ? 'true' : 'false'}
          className={`omt-zen-transition flex w-full flex-1 flex-col items-center gap-8 ${
            zenMode ? 'justify-center' : 'justify-start pt-2 md:pt-4'
          }`}
        >
          <div className="omt-zen-transition flex w-full flex-col items-center gap-8">
            {showHeroClock ? (
              editDesktop ? (
                <div
                  className="relative px-8 py-3"
                  style={{
                    border: '1.5px dashed var(--omt-outline)',
                    borderRadius: 'var(--omt-radius-card)',
                  }}
                >
                  <ClockWidget />
                  <IconButton
                    onClick={() => updateClock({ showHeroClock: false })}
                    aria-label={t('desktop.removeItem', { name: t('clock.title') })}
                    variant="danger"
                    size="sm"
                    pill
                    className="absolute top-1.5 left-1.5 shadow-sm"
                  >
                    <X size={12} weight="bold" aria-hidden="true" />
                  </IconButton>
                </div>
              ) : (
                <ClockWidget />
              )
            ) : null}

            <OmniBarWidget
              onOpenStudio={() => setStudioOpen(true)}
              onOpenShortcuts={() => setShortcutsOpen(true)}
              onOpenStore={() => setGalleryOpen(true)}
              onToggleDebug={toggleDebugMode}
            />
          </div>

          {!zenMode ? (
            <div className="omt-zen-transition mt-2 w-full">
              <Suspense
                fallback={<div className="omt-desktop-grid min-h-60" aria-hidden />}
              >
                <LazyDesktopGrid
                  editMode={editDesktop}
                  onOpenGallery={() => setGalleryOpen(true)}
                  onToggleEditMode={() => setEditDesktop((prev) => !prev)}
                />
              </Suspense>
            </div>
          ) : null}
        </main>

        <footer
          data-omt-part="footer"
          className="flex items-center justify-center gap-2 text-[11px]"
          style={{ color: 'var(--omt-on-surface-variant)' }}
        >
          <span>OhMyTab · {t(`app.paradigm.${paradigm}`)}</span>
        </footer>
      </div>

      {/* Paradigm-Driven Floating Utility Dock (hidden while Live Wallpaper Preview bar is active) */}
      {!hasWallpaperPreview ? (
        <FloatingDock
          editDesktop={editDesktop}
          onOpenGallery={() => setGalleryOpen(true)}
          onSetEditDesktop={setEditDesktop}
          onOpenWallpaper={() => setWallpaperOpen(true)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          onOpenStudio={() => setStudioOpen(true)}
        />
      ) : null}

      {galleryOpen ? (
        <ErrorBoundary onError={() => setGalleryOpen(false)}>
          <Suspense fallback={null}>
            <LazyWidgetGalleryModal onClose={() => setGalleryOpen(false)} />
          </Suspense>
        </ErrorBoundary>
      ) : null}

      {studioOpen ? (
        <ErrorBoundary onError={() => setStudioOpen(false)}>
          <Suspense fallback={null}>
            <LazyThemeStudioDrawer
              onClose={() => setStudioOpen(false)}
              onOpenStore={() => {
                setStudioOpen(false);
                setGalleryOpen(true);
              }}
              onOpenWallpaperCenter={() => {
                setStudioOpen(false);
                setWallpaperOpen(true);
              }}
            />
          </Suspense>
        </ErrorBoundary>
      ) : null}

      {wallpaperOpen ? (
        <ErrorBoundary onError={() => setWallpaperOpen(false)}>
          <Suspense fallback={null}>
            <LazyWallpaperGalleryModal onClose={() => setWallpaperOpen(false)} />
          </Suspense>
        </ErrorBoundary>
      ) : null}

      {hasWallpaperPreview ? (
        <ErrorBoundary
          onError={() => useWallpaperPreviewStore.getState().clearPreview()}
        >
          <Suspense fallback={null}>
            <LazyWallpaperPreviewBar onReopenGallery={() => setWallpaperOpen(true)} />
          </Suspense>
        </ErrorBoundary>
      ) : null}

      {shortcutsOpen ? (
        <Suspense fallback={null}>
          <LazyShortcutsModal onClose={() => setShortcutsOpen(false)} />
        </Suspense>
      ) : null}

      {debugEnabled ? (
        <Suspense fallback={null}>
          <LazyDebugInspector />
        </Suspense>
      ) : null}
    </>
  );
}
