import { useCallback, useEffect, useState } from 'react';
import {
  matchShortcutEvent,
  resolveShortcutBinding,
} from '@/commands/shortcut-matcher';
import type { HelpTabId } from '@/components/help/HelpCenterModal';
import type {
  RemoteAnnouncement,
  UpdateCheckResult,
} from '@/marketplace/update-checker';
import { useDebugStore } from '@/stores/use-debug-store';
import { useSettingsStore } from '@/stores/use-settings-store';
import { useStyleEditorStore } from '@/stores/use-style-editor-store';
import { useWallpaperPreviewStore } from '@/stores/use-wallpaper-preview-store';
import {
  applyAndPersistTheme,
  isSafeStyleModeActive,
  setSafeStyleMode,
} from '@/themes/apply-theme';
import {
  hasWhatsNewVersion,
  shouldAutoCheckUpdates,
  shouldAutoShowWhatsNew,
  shouldShowOnboardingOnBoot,
} from '@/utils/onboarding-storage';
import { getExtensionVersion } from '@/utils/runtime-globals';
import type { DeclarativeWidgetSpec } from '@/widgets/declarative/schema';

export interface BlueprintEditorLaunchDetail {
  itemId?: string;
  widgetId?: string;
}

export interface BlueprintEditorState {
  itemId?: string;
  initialSpec?: DeclarativeWidgetSpec;
}

export function useNewTabShell() {
  const setParadigm = useSettingsStore((s) => s.setParadigm);
  const toggleZenMode = useSettingsStore((s) => s.toggleZenMode);
  const mode = useSettingsStore((s) => s.theme.mode);
  const widgetBoundsDebug = useSettingsStore(
    (s) => s.developer.enabled && s.developer.showWidgetBoundsDebug,
  );
  const registryBaseUrl = useSettingsStore((s) => s.registryBaseUrl);
  const toggleDebugMode = useDebugStore((s) => s.toggleEnabled);
  const pickerActive = useStyleEditorStore((s) => s.pickerActive);
  const inspectorOpen = useStyleEditorStore((s) => s.inspectorOpen);
  const proCssOpen = useStyleEditorStore((s) => s.proCssOpen);

  const [studioOpen, setStudioOpen] = useState(false);
  const [helpTab, setHelpTab] = useState<HelpTabId | null>(null);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [hasWhatsNew, setHasWhatsNew] = useState(false);
  const [availableUpdate, setAvailableUpdate] = useState<UpdateCheckResult | null>(
    null,
  );
  const [emergencyNotice, setEmergencyNotice] = useState<RemoteAnnouncement | null>(
    null,
  );
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [wallpaperOpen, setWallpaperOpen] = useState(false);
  const [editDesktop, setEditDesktop] = useState(false);
  const [blueprintEditor, setBlueprintEditor] = useState<BlueprintEditorState | null>(
    null,
  );
  const [devSandboxOpen, setDevSandboxOpen] = useState(false);

  const shortcutsOpen = helpTab !== null;
  const setShortcutsOpen = useCallback((open: boolean) => {
    setHelpTab(open ? 'shortcuts' : null);
  }, []);
  const openHelp = useCallback((tab: HelpTabId = 'quickstart') => {
    setHelpTab(tab);
    setHasWhatsNew(false);
  }, []);

  useEffect(() => {
    const version = getExtensionVersion();
    const shouldShow = shouldShowOnboardingOnBoot(version);
    if (shouldShow) {
      const timer = window.setTimeout(() => setOnboardingOpen(true), 120);
      return () => window.clearTimeout(timer);
    }
    const updated = hasWhatsNewVersion(version);
    setHasWhatsNew(updated);
    if (updated && shouldAutoShowWhatsNew()) {
      const timer = window.setTimeout(() => setHelpTab('feedback'), 240);
      return () => window.clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    if (!shouldAutoCheckUpdates()) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void Promise.all([
        import('@/marketplace/update-checker'),
        import('@/marketplace/ota-manager'),
        import('@/components/UpdateNoticeBanner'),
      ]).then(async ([updateMod, otaMod, bannerMod]) => {
        if (!active) return;
        const currentVersion = getExtensionVersion();
        const [updateRes] = await Promise.all([
          updateMod.checkForExtensionUpdate(currentVersion, {
            registryBaseUrl,
          }),
          otaMod.syncOtaContent({ registryBaseUrl }),
        ]);
        if (!active) return;
        const activeAnn = updateMod.getActiveAnnouncement(
          updateRes.manifest,
          currentVersion,
        );
        if (
          activeAnn &&
          (activeAnn.severity === 'critical' || activeAnn.severity === 'warning') &&
          !bannerMod.isAnnouncementDismissed(activeAnn.id)
        ) {
          setEmergencyNotice(activeAnn);
        }
        if (!updateRes.hasUpdate) return;
        const dismissed =
          typeof localStorage !== 'undefined' &&
          localStorage.getItem('omt:dismissed-update-version') ===
            updateRes.latestVersion;
        if (!dismissed) setAvailableUpdate(updateRes);
      });
    }, 2500);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [registryBaseUrl]);

  const toggleEditDesktop = useCallback(() => setEditDesktop((prev) => !prev), []);
  const toggleStylePicker = useCallback(() => {
    const store = useStyleEditorStore.getState();
    if (store.pickerActive) store.stopPicker();
    else store.startPicker();
  }, []);

  useEffect(() => {
    if (useSettingsStore.persist.hasHydrated()) {
      applyAndPersistTheme(useSettingsStore.getState().theme);
    }

    if (mode !== 'system' || typeof window.matchMedia !== 'function') {
      return;
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemChange = () => {
      if (useSettingsStore.persist.hasHydrated()) {
        applyAndPersistTheme(useSettingsStore.getState().theme);
      }
    };
    media.addEventListener('change', onSystemChange);
    return () => media.removeEventListener('change', onSystemChange);
  }, [mode]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (widgetBoundsDebug) {
      root.dataset.debugWidgetBounds = 'true';
    } else {
      delete root.dataset.debugWidgetBounds;
    }
    return () => {
      delete root.dataset.debugWidgetBounds;
    };
  }, [widgetBoundsDebug]);

  useEffect(() => {
    const onGlobalKey = (event: KeyboardEvent) => {
      if (event.isComposing || event.keyCode === 229) return;
      const target = event.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if (event.key === 'Escape') {
        setStudioOpen(false);
        setHelpTab(null);
        setOnboardingOpen(false);
        setTourActive(false);
        setGalleryOpen(false);
        setWallpaperOpen(false);
        setEditDesktop(false);
        setBlueprintEditor(null);
        setDevSandboxOpen(false);
        useWallpaperPreviewStore.getState().clearPreview();
        const styleStore = useStyleEditorStore.getState();
        styleStore.closeInspector();
        styleStore.closeProCss();
        return;
      }

      const overrides = useSettingsStore.getState().shortcuts;
      const bindings: Array<
        [Parameters<typeof resolveShortcutBinding>[0], () => void, boolean?]
      > = [
        ['debug.toggleInspector', toggleDebugMode],
        [
          'style.toggleSafeMode',
          () => {
            setSafeStyleMode(!isSafeStyleModeActive());
            useStyleEditorStore.getState().refreshSafeMode();
            applyAndPersistTheme(useSettingsStore.getState().theme);
          },
        ],
        ['style.togglePicker', toggleStylePicker, true],
        [
          'style.openProCss',
          () => {
            const st = useStyleEditorStore.getState();
            if (st.proCssOpen) st.closeProCss();
            else st.openProCss();
          },
          true,
        ],
        ['view.toggleZen', toggleZenMode, true],
        [
          'desktop.openGallery',
          () => {
            setStudioOpen(false);
            setGalleryOpen((p) => !p);
          },
          true,
        ],
        ['desktop.toggleEdit', () => setEditDesktop((p) => !p), true],
        [
          'theme.toggleM3',
          () => {
            const cur = useSettingsStore.getState().theme.paradigm;
            setParadigm(cur === 'material-you-m3' ? 'zen-bento' : 'material-you-m3');
          },
          true,
        ],
        ['wallpaper.openCenter', () => setWallpaperOpen((p) => !p), true],
        ['studio.open', () => setStudioOpen((p) => !p), true],
        [
          'shortcuts.openModal',
          () => setHelpTab((prev) => (prev ? null : 'shortcuts')),
          true,
        ],
      ];

      for (const [id, run, skipInInput] of bindings) {
        if (skipInInput && isEditable) continue;
        if (matchShortcutEvent(event, resolveShortcutBinding(id, overrides))) {
          event.preventDefault();
          run();
          return;
        }
      }
    };

    const onOpenBlueprint = (event: Event) => {
      const detail = (event as CustomEvent<BlueprintEditorLaunchDetail | undefined>)
        .detail;
      const itemId = detail?.itemId;
      const items = useSettingsStore.getState().layout.desktopItems;
      const matched = itemId ? items.find((i) => i.id === itemId) : undefined;
      const widgetId =
        matched?.kind === 'declarative' ? matched.widgetId : detail?.widgetId;

      if (!widgetId) {
        setBlueprintEditor({ itemId });
        return;
      }

      void import('@/widgets/declarative/core-blueprints').then((mod) => {
        const spec = mod.resolveDeclarativeSpecById(widgetId) ?? undefined;
        setBlueprintEditor({ itemId, initialSpec: spec });
      });
    };

    const onOpenSandbox = () => setDevSandboxOpen(true);
    const onOpenHelp = (event: Event) => {
      const detail = (event as CustomEvent<{ tab?: HelpTabId } | undefined>).detail;
      setHelpTab(detail?.tab ?? 'quickstart');
      setHasWhatsNew(false);
    };
    const onStartOnboarding = () => {
      setHelpTab(null);
      setTourActive(false);
      setOnboardingOpen(true);
    };
    const onStartTour = () => {
      setHelpTab(null);
      setOnboardingOpen(false);
      setTourActive(true);
    };

    window.addEventListener('keydown', onGlobalKey);
    window.addEventListener('omt:open-blueprint-editor', onOpenBlueprint);
    window.addEventListener('omt:open-dev-sandbox', onOpenSandbox);
    window.addEventListener('omt:open-help', onOpenHelp);
    window.addEventListener('omt:start-onboarding', onStartOnboarding);
    window.addEventListener('omt:start-tour', onStartTour);
    return () => {
      window.removeEventListener('keydown', onGlobalKey);
      window.removeEventListener('omt:open-blueprint-editor', onOpenBlueprint);
      window.removeEventListener('omt:open-dev-sandbox', onOpenSandbox);
      window.removeEventListener('omt:open-help', onOpenHelp);
      window.removeEventListener('omt:start-onboarding', onStartOnboarding);
      window.removeEventListener('omt:start-tour', onStartTour);
    };
  }, [setParadigm, toggleZenMode, toggleDebugMode, toggleStylePicker]);

  const hasOpenModal =
    studioOpen ||
    shortcutsOpen ||
    onboardingOpen ||
    tourActive ||
    galleryOpen ||
    wallpaperOpen ||
    blueprintEditor !== null ||
    devSandboxOpen ||
    pickerActive ||
    inspectorOpen ||
    proCssOpen;

  return {
    studioOpen,
    setStudioOpen,
    helpTab,
    setHelpTab,
    openHelp,
    onboardingOpen,
    setOnboardingOpen,
    tourActive,
    setTourActive,
    hasWhatsNew,
    availableUpdate,
    dismissAvailableUpdate: () => setAvailableUpdate(null),
    emergencyNotice,
    dismissEmergencyNotice: () => setEmergencyNotice(null),
    shortcutsOpen,
    setShortcutsOpen,
    galleryOpen,
    setGalleryOpen,
    wallpaperOpen,
    setWallpaperOpen,
    editDesktop,
    setEditDesktop,
    toggleEditDesktop,
    blueprintEditor,
    setBlueprintEditor,
    devSandboxOpen,
    setDevSandboxOpen,
    widgetBoundsDebug,
    toggleDebugMode,
    toggleStylePicker,
    pickerActive,
    inspectorOpen,
    proCssOpen,
    hasOpenModal,
  };
}
