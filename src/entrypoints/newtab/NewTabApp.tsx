import {
  Check,
  Eye,
  EyeSlash,
  Keyboard,
  Layout,
  Plus,
  Sliders,
  Sparkle,
} from '@phosphor-icons/react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { WallpaperBackdrop } from '@/components/WallpaperBackdrop';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { applyAndPersistTheme } from '@/themes/apply-theme';
import { ClockWidget } from '@/widgets/clock/ClockWidget';
import { OmniBarWidget } from '@/widgets/omnibar/OmniBarWidget';

const LazyBgmPlayer = lazy(() => import('@/components/BgmPlayer'));
const LazyDesktopGrid = lazy(() => import('@/components/DesktopGrid'));
const LazyThemeStudioDrawer = lazy(() => import('@/components/ThemeStudioDrawer'));
const LazyShortcutsModal = lazy(() => import('@/components/ShortcutsModal'));
const LazyWidgetGalleryModal = lazy(() => import('@/components/WidgetGalleryModal'));

export function NewTabApp() {
  const { t } = useI18n();
  const paradigm = useSettingsStore((s) => s.theme.paradigm);
  const mode = useSettingsStore((s) => s.theme.mode);
  const zenMode = useSettingsStore((s) => s.layout.zenMode);
  const setParadigm = useSettingsStore((s) => s.setParadigm);
  const toggleZenMode = useSettingsStore((s) => s.toggleZenMode);

  const [studioOpen, setStudioOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [editDesktop, setEditDesktop] = useState(false);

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
        setEditDesktop(false);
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
  }, [setParadigm, toggleZenMode]);

  const toggleM3QuickPreview = () => {
    setParadigm(paradigm === 'material-you-m3' ? 'zen-bento' : 'material-you-m3');
  };

  return (
    <>
      <WallpaperBackdrop />

      <div className="mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col items-center justify-between gap-10 px-6 pt-12 pb-24 md:px-10 md:pt-16">
        {/* Hero Viewing Area + Interaction Canvas (One UI × iTab centered axis) */}
        <main
          className={`flex w-full flex-1 flex-col items-center gap-8 ${
            zenMode ? 'justify-center' : 'justify-start pt-2 md:pt-4'
          }`}
        >
          <ClockWidget />

          <OmniBarWidget
            onOpenStudio={() => setStudioOpen(true)}
            onOpenShortcuts={() => setShortcutsOpen(true)}
            onOpenStore={() => setGalleryOpen(true)}
          />

          {!zenMode ? (
            <div className="mt-2 w-full">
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

        {/* Whisper-quiet status caption */}
        <footer
          className="flex items-center justify-center gap-2 text-[11px] opacity-45 transition-opacity hover:opacity-80"
          style={{ color: 'var(--omt-on-surface-variant)' }}
        >
          <span>OhMyTab · {t(`app.paradigm.${paradigm}`)}</span>
        </footer>
      </div>

      {/* Minimalist Floating Utility Dock (One UI bottom anchor) */}
      <nav
        aria-label={t('studio.title')}
        className="omt-floating-dock fixed bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 px-2 py-1.5"
      >
        {!zenMode ? (
          <>
            <button
              type="button"
              onClick={() => setGalleryOpen(true)}
              aria-label={t('desktop.galleryTitle')}
              title={t('desktop.galleryTitle')}
              className="omt-interactive flex h-8 w-8 cursor-pointer items-center justify-center rounded-full"
              style={{ color: 'var(--omt-on-surface)' }}
            >
              <Plus size={16} weight="bold" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setEditDesktop((prev) => !prev)}
              aria-pressed={editDesktop}
              aria-label={editDesktop ? t('desktop.done') : t('app.editLayout')}
              title={editDesktop ? t('desktop.done') : t('app.editLayout')}
              className={`omt-interactive inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full ${
                editDesktop ? 'px-3 text-xs font-semibold' : 'w-8'
              }`}
              style={{
                backgroundColor: editDesktop ? 'var(--omt-primary)' : undefined,
                color: editDesktop ? 'var(--omt-on-primary)' : 'var(--omt-on-surface)',
              }}
            >
              {editDesktop ? (
                <>
                  <Check size={14} weight="bold" aria-hidden="true" />
                  <span>{t('desktop.done')}</span>
                </>
              ) : (
                <Layout size={16} aria-hidden="true" />
              )}
            </button>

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

        <button
          type="button"
          onClick={toggleZenMode}
          aria-pressed={zenMode}
          aria-label={zenMode ? t('app.exitZenFocus') : t('app.zenFocus')}
          title={zenMode ? t('app.exitZenFocus') : t('app.zenFocus')}
          className="omt-interactive flex h-8 w-8 cursor-pointer items-center justify-center rounded-full"
          style={{
            backgroundColor: zenMode ? 'var(--omt-tertiary-container)' : undefined,
            color: zenMode
              ? 'var(--omt-on-tertiary-container)'
              : 'var(--omt-on-surface)',
          }}
        >
          {zenMode ? (
            <Eye size={16} aria-hidden="true" />
          ) : (
            <EyeSlash size={16} aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={toggleM3QuickPreview}
          aria-pressed={paradigm === 'material-you-m3'}
          aria-label={
            paradigm === 'material-you-m3' ? t('app.m3Active') : t('app.tryM3')
          }
          title={paradigm === 'material-you-m3' ? t('app.m3Active') : t('app.tryM3')}
          className="omt-interactive flex h-8 w-8 cursor-pointer items-center justify-center rounded-full"
          style={{
            backgroundColor:
              paradigm === 'material-you-m3'
                ? 'var(--omt-primary-container)'
                : undefined,
            color:
              paradigm === 'material-you-m3'
                ? 'var(--omt-on-primary-container)'
                : 'var(--omt-on-surface)',
          }}
        >
          <Sparkle
            size={16}
            weight={paradigm === 'material-you-m3' ? 'fill' : 'regular'}
            aria-hidden="true"
          />
        </button>

        <span
          aria-hidden="true"
          className="mx-0.5 h-4 w-px"
          style={{ backgroundColor: 'var(--omt-outline-variant)' }}
        />

        <button
          type="button"
          onClick={() => setShortcutsOpen(true)}
          aria-label={t('app.shortcuts')}
          title={t('app.shortcuts')}
          className="omt-interactive flex h-8 w-8 cursor-pointer items-center justify-center rounded-full"
          style={{ color: 'var(--omt-on-surface)' }}
        >
          <Keyboard size={16} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setStudioOpen(true)}
          aria-label={t('studio.title')}
          title={t('studio.title')}
          className="omt-interactive flex h-8 w-8 cursor-pointer items-center justify-center rounded-full"
          style={{ color: 'var(--omt-on-surface)' }}
        >
          <Sliders size={16} weight="bold" aria-hidden="true" />
        </button>
      </nav>

      {galleryOpen ? (
        <Suspense fallback={null}>
          <LazyWidgetGalleryModal onClose={() => setGalleryOpen(false)} />
        </Suspense>
      ) : null}

      {studioOpen ? (
        <Suspense fallback={null}>
          <LazyThemeStudioDrawer
            onClose={() => setStudioOpen(false)}
            onOpenStore={() => {
              setStudioOpen(false);
              setGalleryOpen(true);
            }}
          />
        </Suspense>
      ) : null}

      {shortcutsOpen ? (
        <Suspense fallback={null}>
          <LazyShortcutsModal onClose={() => setShortcutsOpen(false)} />
        </Suspense>
      ) : null}
    </>
  );
}
