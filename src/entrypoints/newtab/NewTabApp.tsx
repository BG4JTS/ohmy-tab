import {
  Check,
  Eye,
  EyeSlash,
  Image as ImageIcon,
  Keyboard,
  Layout,
  Plus,
  Sliders,
  Sparkle,
  X,
} from '@phosphor-icons/react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { WallpaperBackdrop } from '@/components/WallpaperBackdrop';
import { useI18n } from '@/i18n/use-i18n';
import { useDebugStore } from '@/stores/use-debug-store';
import { useSettingsStore } from '@/stores/use-settings-store';
import { useWallpaperPreviewStore } from '@/stores/use-wallpaper-preview-store';
import { applyAndPersistTheme } from '@/themes/apply-theme';
import { Button } from '@/ui/Button';
import { ErrorBoundary } from '@/ui/ErrorBoundary';
import { IconButton } from '@/ui/IconButton';
import { ClockWidget } from '@/widgets/clock/ClockWidget';
import { OmniBarWidget } from '@/widgets/omnibar/OmniBarWidget';

const LazyBgmPlayer = lazy(() => import('@/components/BgmPlayer'));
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

  const toggleM3QuickPreview = () => {
    setParadigm(paradigm === 'material-you-m3' ? 'zen-bento' : 'material-you-m3');
  };

  return (
    <>
      <ErrorBoundary>
        <WallpaperBackdrop />
      </ErrorBoundary>

      <div className="omt-z-canvas relative mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col items-center justify-between gap-10 px-6 pt-12 pb-24 md:px-10 md:pt-16">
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
          className="flex items-center justify-center gap-2 text-[11px]"
          style={{ color: 'var(--omt-on-surface-variant)' }}
        >
          <span>OhMyTab · {t(`app.paradigm.${paradigm}`)}</span>
        </footer>
      </div>

      {/* Paradigm-Driven Floating Utility Dock (hidden while Live Wallpaper Preview bar is active) */}
      {!hasWallpaperPreview ? (
        <nav
          aria-label={t('studio.title')}
          className="omt-floating-dock omt-z-dock fixed bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-1 px-2 py-1.5"
        >
          {!zenMode ? (
            <>
              <IconButton
                onClick={() => setGalleryOpen(true)}
                aria-label={t('desktop.galleryTitle')}
                title={t('desktop.galleryTitle')}
                size="sm"
                pill
                className="h-8 w-8"
              >
                <Plus size={16} weight="bold" aria-hidden="true" />
              </IconButton>

              {editDesktop ? (
                <Button
                  onClick={() => setEditDesktop(false)}
                  aria-pressed
                  aria-label={t('desktop.done')}
                  title={t('desktop.done')}
                  variant="primary"
                  size="sm"
                  pill
                  className="h-8 px-3 font-semibold"
                >
                  <Check size={14} weight="bold" aria-hidden="true" />
                  <span>{t('desktop.done')}</span>
                </Button>
              ) : (
                <IconButton
                  onClick={() => setEditDesktop(true)}
                  aria-pressed={false}
                  aria-label={t('app.editLayout')}
                  title={t('app.editLayout')}
                  size="sm"
                  pill
                  className="h-8 w-8"
                >
                  <Layout size={16} aria-hidden="true" />
                </IconButton>
              )}

              <span
                aria-hidden="true"
                className="mx-0.5 h-4 w-px"
                style={{ backgroundColor: 'var(--omt-outline-variant)' }}
              />
            </>
          ) : null}

          <Suspense fallback={null}>
            <LazyBgmPlayer compact />
          </Suspense>

          <IconButton
            onClick={toggleZenMode}
            aria-pressed={zenMode}
            aria-label={zenMode ? t('app.exitZenFocus') : t('app.zenFocus')}
            title={zenMode ? t('app.exitZenFocus') : t('app.zenFocus')}
            variant={zenMode ? 'tonal' : 'ghost'}
            size="sm"
            pill
            className="h-8 w-8"
            style={
              zenMode
                ? {
                    backgroundColor: 'var(--omt-tertiary-container)',
                    color: 'var(--omt-on-tertiary-container)',
                  }
                : undefined
            }
          >
            {zenMode ? (
              <Eye size={16} aria-hidden="true" />
            ) : (
              <EyeSlash size={16} aria-hidden="true" />
            )}
          </IconButton>

          <IconButton
            onClick={toggleM3QuickPreview}
            aria-pressed={paradigm === 'material-you-m3'}
            aria-label={
              paradigm === 'material-you-m3' ? t('app.m3Active') : t('app.tryM3')
            }
            title={paradigm === 'material-you-m3' ? t('app.m3Active') : t('app.tryM3')}
            variant={paradigm === 'material-you-m3' ? 'tonal' : 'ghost'}
            size="sm"
            pill
            className="h-8 w-8"
          >
            <Sparkle
              size={16}
              weight={paradigm === 'material-you-m3' ? 'fill' : 'regular'}
              aria-hidden="true"
            />
          </IconButton>

          <span
            aria-hidden="true"
            className="mx-0.5 h-4 w-px"
            style={{ backgroundColor: 'var(--omt-outline-variant)' }}
          />

          <IconButton
            onClick={() => setWallpaperOpen(true)}
            aria-label={t('wallpaper.centerTitle')}
            title={t('wallpaper.centerTitle')}
            size="sm"
            pill
            className="h-8 w-8"
          >
            <ImageIcon size={16} aria-hidden="true" />
          </IconButton>

          <IconButton
            onClick={() => setShortcutsOpen(true)}
            aria-label={t('app.shortcuts')}
            title={t('app.shortcuts')}
            size="sm"
            pill
            className="h-8 w-8"
          >
            <Keyboard size={16} aria-hidden="true" />
          </IconButton>

          <IconButton
            onClick={() => setStudioOpen(true)}
            aria-label={t('studio.title')}
            title={t('studio.title')}
            size="sm"
            pill
            className="h-8 w-8"
          >
            <Sliders size={16} weight="bold" aria-hidden="true" />
          </IconButton>
        </nav>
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
