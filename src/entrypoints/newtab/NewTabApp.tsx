import { X } from '@phosphor-icons/react';
import { lazy, type ReactNode, Suspense } from 'react';
import { FloatingDock } from '@/components/FloatingDock';
import { WallpaperBackdrop } from '@/components/WallpaperBackdrop';
import { useNewTabShell } from '@/hooks/use-newtab-shortcuts';
import { useShowcaseMode } from '@/hooks/use-showcase-mode';
import { useI18n } from '@/i18n/use-i18n';
import { useDebugStore } from '@/stores/use-debug-store';
import { useSettingsStore } from '@/stores/use-settings-store';
import { useStyleEditorStore } from '@/stores/use-style-editor-store';
import { useWallpaperPreviewStore } from '@/stores/use-wallpaper-preview-store';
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
const LazyDeclarativeEditorModal = lazy(
  () => import('@/components/store/DeclarativeEditorModal'),
);
const LazyDeveloperSandboxDrawer = lazy(
  () => import('@/components/developer/DeveloperSandboxDrawer'),
);
const LazyShowcaseOverlay = lazy(() =>
  import('@/components/ShowcaseOverlay').then((m) => ({ default: m.ShowcaseOverlay })),
);
const LazyElementPickerOverlay = lazy(() =>
  import('@/components/style-editor/ElementPickerOverlay').then((m) => ({
    default: m.ElementPickerOverlay,
  })),
);
const LazyVisualStyleInspector = lazy(() =>
  import('@/components/style-editor/VisualStyleInspector').then((m) => ({
    default: m.VisualStyleInspector,
  })),
);
const LazyProCssStudio = lazy(() => import('@/components/style-editor/ProCssStudio'));
const LazySafeStyleBanner = lazy(() =>
  import('@/components/style-editor/SafeStyleBanner').then((m) => ({
    default: m.SafeStyleBanner,
  })),
);

function LazySlot({
  children,
  onError,
}: {
  children: ReactNode;
  onError?: () => void;
}) {
  const content = <Suspense fallback={null}>{children}</Suspense>;
  return onError ? <ErrorBoundary onError={onError}>{content}</ErrorBoundary> : content;
}

export function NewTabApp() {
  const { t } = useI18n();
  const paradigm = useSettingsStore((s) => s.theme.paradigm);
  const zenMode = useSettingsStore((s) => s.layout.zenMode);
  const showHeroClock = useSettingsStore((s) => s.clock.showHeroClock ?? true);
  const updateClock = useSettingsStore((s) => s.updateClock);
  const addDeclarativeWidget = useSettingsStore((s) => s.addDeclarativeWidget);
  const debugEnabled = useDebugStore((s) => s.enabled);
  const safeModeActive = useStyleEditorStore((s) => s.safeModeActive);
  const hasWallpaperPreview = useWallpaperPreviewStore((s) => s.preview !== null);

  const shell = useNewTabShell();
  const showcase = useShowcaseMode({
    isEditMode: shell.editDesktop,
    hasOpenModal: shell.hasOpenModal,
  });

  return (
    <>
      <ErrorBoundary>
        <WallpaperBackdrop />
      </ErrorBoundary>

      <div
        data-omt-part="canvas"
        data-zen-mode={zenMode ? 'true' : 'false'}
        data-omt-showcase={showcase.active ? 'true' : 'false'}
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
              shell.editDesktop ? (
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
                    aria-label={t('clock.hideHero')}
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
              onOpenStudio={() => shell.setStudioOpen(true)}
              onOpenShortcuts={() => shell.setShortcutsOpen(true)}
              onOpenStore={() => shell.setGalleryOpen(true)}
              onToggleDebug={shell.toggleDebugMode}
            />
          </div>

          {!zenMode ? (
            <div className="omt-zen-transition mt-2 w-full">
              <Suspense
                fallback={<div className="omt-desktop-grid min-h-60" aria-hidden />}
              >
                <LazyDesktopGrid
                  editMode={shell.editDesktop}
                  showWidgetBoundsDebug={shell.widgetBoundsDebug}
                  onOpenGallery={() => shell.setGalleryOpen(true)}
                  onToggleEditMode={shell.toggleEditDesktop}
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

      {!hasWallpaperPreview ? (
        <FloatingDock
          editDesktop={shell.editDesktop}
          showcaseActive={showcase.active}
          stylePickerActive={shell.pickerActive}
          onOpenGallery={() => shell.setGalleryOpen(true)}
          onSetEditDesktop={shell.setEditDesktop}
          onToggleShowcase={showcase.toggleShowcaseLock}
          onToggleStylePicker={shell.toggleStylePicker}
          onOpenWallpaper={() => shell.setWallpaperOpen(true)}
          onOpenShortcuts={() => shell.setShortcutsOpen(true)}
          onOpenStudio={() => shell.setStudioOpen(true)}
        />
      ) : null}

      {showcase.active ? (
        <LazySlot>
          <LazyShowcaseOverlay
            active={showcase.active}
            locked={showcase.locked}
            visualMode={showcase.visualMode}
            showWallpaperCaption={showcase.config.showWallpaperCaption}
            onChangeVisualMode={showcase.setVisualMode}
            onExit={showcase.exitShowcase}
          />
        </LazySlot>
      ) : null}
      {shell.galleryOpen ? (
        <LazySlot onError={() => shell.setGalleryOpen(false)}>
          <LazyWidgetGalleryModal onClose={() => shell.setGalleryOpen(false)} />
        </LazySlot>
      ) : null}
      {shell.studioOpen ? (
        <LazySlot onError={() => shell.setStudioOpen(false)}>
          <LazyThemeStudioDrawer
            onClose={() => shell.setStudioOpen(false)}
            onOpenStore={() => {
              shell.setStudioOpen(false);
              shell.setGalleryOpen(true);
            }}
            onOpenWallpaperCenter={() => {
              shell.setStudioOpen(false);
              shell.setWallpaperOpen(true);
            }}
          />
        </LazySlot>
      ) : null}
      {shell.wallpaperOpen ? (
        <LazySlot onError={() => shell.setWallpaperOpen(false)}>
          <LazyWallpaperGalleryModal onClose={() => shell.setWallpaperOpen(false)} />
        </LazySlot>
      ) : null}
      {hasWallpaperPreview ? (
        <LazySlot onError={() => useWallpaperPreviewStore.getState().clearPreview()}>
          <LazyWallpaperPreviewBar
            onReopenGallery={() => shell.setWallpaperOpen(true)}
          />
        </LazySlot>
      ) : null}
      {shell.shortcutsOpen ? (
        <LazySlot>
          <LazyShortcutsModal onClose={() => shell.setShortcutsOpen(false)} />
        </LazySlot>
      ) : null}
      {shell.blueprintEditor ? (
        <LazySlot onError={() => shell.setBlueprintEditor(null)}>
          <LazyDeclarativeEditorModal
            open
            initialSpec={shell.blueprintEditor.initialSpec}
            onClose={() => shell.setBlueprintEditor(null)}
            onSavedAndInstall={(spec, size) => {
              if (!shell.blueprintEditor?.itemId) {
                const title = typeof spec.name === 'string' ? spec.name : spec.name.en;
                addDeclarativeWidget(spec.id, size, undefined, {
                  source: 'custom',
                  title,
                });
              }
            }}
          />
        </LazySlot>
      ) : null}
      {shell.devSandboxOpen ? (
        <LazySlot onError={() => shell.setDevSandboxOpen(false)}>
          <LazyDeveloperSandboxDrawer
            open
            onClose={() => shell.setDevSandboxOpen(false)}
          />
        </LazySlot>
      ) : null}
      {shell.pickerActive ? (
        <LazySlot>
          <LazyElementPickerOverlay />
        </LazySlot>
      ) : null}
      {shell.inspectorOpen ? (
        <LazySlot>
          <LazyVisualStyleInspector />
        </LazySlot>
      ) : null}
      {shell.proCssOpen ? (
        <LazySlot>
          <LazyProCssStudio />
        </LazySlot>
      ) : null}
      {safeModeActive ? (
        <LazySlot>
          <LazySafeStyleBanner />
        </LazySlot>
      ) : null}
      {debugEnabled ? (
        <LazySlot>
          <LazyDebugInspector />
        </LazySlot>
      ) : null}
    </>
  );
}
