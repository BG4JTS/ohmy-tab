import { X } from '@phosphor-icons/react';
import { lazy, type ReactNode, Suspense, useEffect, useState } from 'react';
import { WallpaperBackdrop } from '@/components/WallpaperBackdrop';
import { useNewTabShell } from '@/hooks/use-newtab-shortcuts';
import { useI18n } from '@/i18n/use-i18n';
import { useDebugStore } from '@/stores/use-debug-store';
import { useSettingsStore } from '@/stores/use-settings-store';
import { useStyleEditorStore } from '@/stores/use-style-editor-store';
import { useWallpaperPreviewStore } from '@/stores/use-wallpaper-preview-store';
import type { ResolvedColorMode } from '@/themes/types';
import { ErrorBoundary } from '@/ui/ErrorBoundary';
import { IconButton } from '@/ui/IconButton';
import { ClockWidget } from '@/widgets/clock/ClockWidget';
import { OmniBarWidget } from '@/widgets/omnibar/OmniBarWidget';

const LazyDesktopGrid = lazy(() => import('@/components/DesktopGrid'));
const LazyThemeStudioDrawer = lazy(() => import('@/components/ThemeStudioDrawer'));
const LazyHelpCenterModal = lazy(() => import('@/components/help/HelpCenterModal'));
const LazyOnboardingModal = lazy(
  () => import('@/components/onboarding/OnboardingModal'),
);
const LazyOnboardingTourOverlay = lazy(
  () => import('@/components/onboarding/OnboardingTourOverlay'),
);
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
const LazyFloatingDock = lazy(() =>
  import('@/components/FloatingDock').then((m) => ({ default: m.FloatingDock })),
);
const LazyShowcaseController = lazy(() => import('@/components/ShowcaseController'));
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
const LazyCanvasContextMenu = lazy(() => import('@/components/CanvasContextMenu'));
const LazyUpdateNoticeBanner = lazy(() =>
  import('@/components/UpdateNoticeBanner').then((m) => ({
    default: m.UpdateNoticeBanner,
  })),
);
const LazyEmergencyNoticeBanner = lazy(() =>
  import('@/components/UpdateNoticeBanner').then((m) => ({
    default: m.EmergencyNoticeBanner,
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
  const showOmniBar = useSettingsStore((s) => s.layout.showOmniBar ?? true);
  const showFooter = useSettingsStore((s) => s.layout.showFooter ?? true);
  const footerText = useSettingsStore((s) => s.layout.footerText ?? '');
  const showHeroClock = useSettingsStore((s) => s.clock.showHeroClock ?? true);
  const updateClock = useSettingsStore((s) => s.updateClock);
  const addDeclarativeWidget = useSettingsStore((s) => s.addDeclarativeWidget);
  const debugEnabled = useDebugStore((s) => s.enabled);
  const safeModeActive = useStyleEditorStore((s) => s.safeModeActive);
  const hasWallpaperPreview = useWallpaperPreviewStore((s) => s.preview !== null);

  const shell = useNewTabShell();
  const [showcaseActive, setShowcaseActive] = useState(false);
  const [canvasMenu, setCanvasMenu] = useState<{
    x: number;
    y: number;
    part?: string;
  } | null>(null);
  const [wallpaperTargetMode, setWallpaperTargetMode] = useState<
    ResolvedColorMode | undefined
  >(undefined);

  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        !el?.closest('[data-omt-part="canvas"]') ||
        el.closest(
          '[data-omt-item-id], [data-omt-chrome="true"], input, textarea, a, button',
        )
      ) {
        return;
      }
      e.preventDefault();
      const partEl = el.closest('[data-omt-part]') as HTMLElement | null;
      setCanvasMenu({ x: e.clientX, y: e.clientY, part: partEl?.dataset.omtPart });
    };
    window.addEventListener('contextmenu', onContextMenu);
    return () => window.removeEventListener('contextmenu', onContextMenu);
  }, []);

  return (
    <>
      <ErrorBoundary>
        <WallpaperBackdrop />
      </ErrorBoundary>

      <div
        data-omt-part="canvas"
        data-zen-mode={zenMode ? 'true' : 'false'}
        data-omt-showcase={showcaseActive ? 'true' : 'false'}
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

            {showOmniBar ? (
              <OmniBarWidget
                onOpenStudio={() => shell.setStudioOpen(true)}
                onOpenShortcuts={() => shell.setShortcutsOpen(true)}
                onOpenStore={() => shell.setGalleryOpen(true)}
                onToggleDebug={shell.toggleDebugMode}
              />
            ) : null}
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

        {showFooter ? (
          <footer
            data-omt-part="footer"
            className="flex items-center justify-center gap-2 text-[11px]"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            <span>
              {footerText.trim() || `OhMyTab · ${t(`app.paradigm.${paradigm}`)}`}
            </span>
          </footer>
        ) : null}
      </div>

      {!hasWallpaperPreview ? (
        <LazySlot>
          <LazyFloatingDock
            editDesktop={shell.editDesktop}
            showcaseActive={showcaseActive}
            stylePickerActive={shell.pickerActive}
            hasWhatsNew={shell.hasWhatsNew}
            onOpenGallery={() => shell.setGalleryOpen(true)}
            onSetEditDesktop={shell.setEditDesktop}
            onToggleShowcase={() =>
              window.dispatchEvent(new CustomEvent('omt:toggle-showcase'))
            }
            onToggleStylePicker={shell.toggleStylePicker}
            onOpenWallpaper={() => shell.setWallpaperOpen(true)}
            onOpenShortcuts={() => shell.openHelp('quickstart')}
            onOpenStudio={() => shell.setStudioOpen(true)}
          />
        </LazySlot>
      ) : null}

      <LazySlot>
        <LazyShowcaseController
          isEditMode={shell.editDesktop}
          hasOpenModal={shell.hasOpenModal}
          onActiveChange={setShowcaseActive}
        />
      </LazySlot>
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
            onOpenWallpaperCenter={(targetMode) => {
              shell.setStudioOpen(false);
              setWallpaperTargetMode(targetMode);
              shell.setWallpaperOpen(true);
            }}
          />
        </LazySlot>
      ) : null}
      {shell.wallpaperOpen ? (
        <LazySlot
          onError={() => {
            setWallpaperTargetMode(undefined);
            shell.setWallpaperOpen(false);
          }}
        >
          <LazyWallpaperGalleryModal
            targetMode={wallpaperTargetMode}
            onClose={() => {
              setWallpaperTargetMode(undefined);
              shell.setWallpaperOpen(false);
            }}
          />
        </LazySlot>
      ) : null}
      {hasWallpaperPreview ? (
        <LazySlot onError={() => useWallpaperPreviewStore.getState().clearPreview()}>
          <LazyWallpaperPreviewBar
            onReopenGallery={() => shell.setWallpaperOpen(true)}
          />
        </LazySlot>
      ) : null}
      {shell.helpTab ? (
        <LazySlot onError={() => shell.setHelpTab(null)}>
          <LazyHelpCenterModal
            initialTab={shell.helpTab}
            hasWhatsNew={shell.hasWhatsNew}
            onClose={() => shell.setHelpTab(null)}
            onStartOnboarding={() => shell.setOnboardingOpen(true)}
            onStartTour={() => shell.setTourActive(true)}
          />
        </LazySlot>
      ) : null}
      {shell.onboardingOpen ? (
        <LazySlot onError={() => shell.setOnboardingOpen(false)}>
          <LazyOnboardingModal
            onClose={() => shell.setOnboardingOpen(false)}
            onStartTour={() => shell.setTourActive(true)}
          />
        </LazySlot>
      ) : null}
      {shell.tourActive ? (
        <LazySlot onError={() => shell.setTourActive(false)}>
          <LazyOnboardingTourOverlay onClose={() => shell.setTourActive(false)} />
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
      {shell.availableUpdate && !safeModeActive ? (
        <LazySlot onError={shell.dismissAvailableUpdate}>
          <LazyUpdateNoticeBanner
            update={shell.availableUpdate}
            onDismiss={shell.dismissAvailableUpdate}
          />
        </LazySlot>
      ) : null}
      {shell.emergencyNotice ? (
        <LazySlot onError={shell.dismissEmergencyNotice}>
          <LazyEmergencyNoticeBanner
            announcement={shell.emergencyNotice}
            onDismiss={shell.dismissEmergencyNotice}
          />
        </LazySlot>
      ) : null}
      {canvasMenu ? (
        <LazySlot onError={() => setCanvasMenu(null)}>
          <LazyCanvasContextMenu
            x={canvasMenu.x}
            y={canvasMenu.y}
            part={canvasMenu.part}
            onClose={() => setCanvasMenu(null)}
            onOpenStudio={() => shell.setStudioOpen(true)}
            onOpenWallpaper={() => shell.setWallpaperOpen(true)}
            onToggleEditDesktop={shell.toggleEditDesktop}
            onToggleStylePicker={shell.toggleStylePicker}
            onOpenShortcuts={() => shell.setShortcutsOpen(true)}
          />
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
