import { useCallback, useEffect, useState } from 'react';
import { useDebugStore } from '@/stores/use-debug-store';
import { useSettingsStore } from '@/stores/use-settings-store';
import { useStyleEditorStore } from '@/stores/use-style-editor-store';
import { useWallpaperPreviewStore } from '@/stores/use-wallpaper-preview-store';
import {
  applyAndPersistTheme,
  isSafeStyleModeActive,
  setSafeStyleMode,
} from '@/themes/apply-theme';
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
  const toggleDebugMode = useDebugStore((s) => s.toggleEnabled);
  const pickerActive = useStyleEditorStore((s) => s.pickerActive);
  const inspectorOpen = useStyleEditorStore((s) => s.inspectorOpen);
  const proCssOpen = useStyleEditorStore((s) => s.proCssOpen);

  const [studioOpen, setStudioOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [wallpaperOpen, setWallpaperOpen] = useState(false);
  const [editDesktop, setEditDesktop] = useState(false);
  const [blueprintEditor, setBlueprintEditor] = useState<BlueprintEditorState | null>(
    null,
  );
  const [devSandboxOpen, setDevSandboxOpen] = useState(false);

  const toggleEditDesktop = useCallback(() => setEditDesktop((prev) => !prev), []);
  const toggleStylePicker = useCallback(() => {
    const store = useStyleEditorStore.getState();
    if (store.pickerActive) store.stopPicker();
    else store.startPicker();
  }, []);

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
        setBlueprintEditor(null);
        setDevSandboxOpen(false);
        useWallpaperPreviewStore.getState().clearPreview();
        useStyleEditorStore.getState().stopPicker();
        return;
      }

      if (event.altKey && event.shiftKey && event.key.toLowerCase() === 'd') {
        event.preventDefault();
        toggleDebugMode();
      } else if (
        event.altKey &&
        event.shiftKey &&
        (event.code === 'Digit0' || event.key === '0' || event.key === ')')
      ) {
        event.preventDefault();
        const nextSafe = !isSafeStyleModeActive();
        setSafeStyleMode(nextSafe);
        useStyleEditorStore.getState().refreshSafeMode();
        applyAndPersistTheme(useSettingsStore.getState().theme);
      } else if (event.altKey && !event.shiftKey && event.key.toLowerCase() === 'e') {
        event.preventDefault();
        toggleStylePicker();
      } else if (event.altKey && !event.shiftKey && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        toggleZenMode();
      } else if (event.altKey && !event.shiftKey && event.key.toLowerCase() === 'a') {
        event.preventDefault();
        setStudioOpen(false);
        setGalleryOpen((prev) => !prev);
      } else if (event.altKey && !event.shiftKey && event.key.toLowerCase() === 'l') {
        event.preventDefault();
        setEditDesktop((prev) => !prev);
      } else if (event.altKey && !event.shiftKey && event.key.toLowerCase() === 'm') {
        event.preventDefault();
        const cur = useSettingsStore.getState().theme.paradigm;
        setParadigm(cur === 'material-you-m3' ? 'zen-bento' : 'material-you-m3');
      } else if (event.altKey && !event.shiftKey && event.key === ',') {
        event.preventDefault();
        setStudioOpen((prev) => !prev);
      } else if (!isEditable && event.key === '?') {
        event.preventDefault();
        setShortcutsOpen((prev) => !prev);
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

    window.addEventListener('keydown', onGlobalKey);
    window.addEventListener('omt:open-blueprint-editor', onOpenBlueprint);
    window.addEventListener('omt:open-dev-sandbox', onOpenSandbox);
    return () => {
      window.removeEventListener('keydown', onGlobalKey);
      window.removeEventListener('omt:open-blueprint-editor', onOpenBlueprint);
      window.removeEventListener('omt:open-dev-sandbox', onOpenSandbox);
    };
  }, [setParadigm, toggleZenMode, toggleDebugMode, toggleStylePicker]);

  const hasOpenModal =
    studioOpen ||
    shortcutsOpen ||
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
