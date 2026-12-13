import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { type LocalePreference, persistLocaleL1 } from '@/i18n/core';
import type { SandboxedWidgetManifest } from '@/marketplace/registry-schema';
import {
  type BgmConfig,
  type ClockSettings,
  type CountdownItem,
  DEFAULT_DESKTOP_ITEMS,
  DEFAULT_DOTFILES,
  type DesktopItem,
  isSafeHttpsUrl,
  isSafeHttpUrl,
  isSafeSearchTemplate,
  type OhMyTabDotfiles,
  type PomodoroSettings,
  type QuickLinkItem,
  type SearchEngineId,
  type SearchEnginePreset,
  type WallpaperConfig,
  type WeatherSettings,
  type WidgetId,
  type WidgetInstanceConfig,
  type WidgetTileSize,
  type WorldClockItem,
} from '@/schemas/dotfiles-defaults';
import {
  createDebouncedStorage,
  subscribeCrossTabStorage,
} from '@/stores/debounced-storage';
import { applyAndPersistTheme } from '@/themes/apply-theme';
import type {
  ColorMode,
  FontFamilyPreference,
  M3Variant,
  ThemeConfig,
  ThemeParadigm,
} from '@/themes/types';

export const L2_STORAGE_KEY = 'omt:l2:settings';
const FORBIDDEN_CONFIG_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const storageController = createDebouncedStorage(300);

export function flushSettingsStorage(): Promise<void> {
  return storageController.flush();
}

function sanitizeInstanceConfig(
  current: WidgetInstanceConfig | undefined,
  patch: WidgetInstanceConfig,
): WidgetInstanceConfig {
  const next: WidgetInstanceConfig = { ...(current ?? {}) };
  for (const [key, value] of Object.entries(patch)) {
    if (!key || key.length > 48 || FORBIDDEN_CONFIG_KEYS.has(key)) continue;
    if (typeof value === 'string') {
      next[key] = value.slice(0, 256);
    } else if (
      (typeof value === 'number' && Number.isFinite(value)) ||
      typeof value === 'boolean'
    ) {
      next[key] = value;
    }
  }
  const entries = Object.entries(next).slice(0, 24);
  return Object.fromEntries(entries);
}

function defaultSizeForWidget(widgetId: WidgetId): WidgetTileSize {
  if (widgetId === 'clock') return '4x2';
  if (widgetId === 'quick-links' || widgetId === 'bookmarks') return '4x2';
  if (widgetId === 'weather') return '2x1';
  if (widgetId === 'todo' || widgetId === 'scratchpad') return '4x2';
  return '2x2';
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export interface SettingsState extends OhMyTabDotfiles {
  /** Backward-compatible active note content getter/setter */
  setLocale: (locale: LocalePreference) => void;
  setRegistryBaseUrl: (url: string) => void;
  setParadigm: (paradigm: ThemeParadigm) => void;
  setColorMode: (mode: ColorMode) => void;
  setSeedColor: (seedColor: string) => void;
  setM3Variant: (variant: M3Variant) => void;
  setFontFamily: (fontFamily: FontFamilyPreference) => void;
  setCustomCss: (customCss: string) => void;
  applyThemePatch: (patch: Partial<ThemeConfig>) => void;
  updateWallpaper: (patch: Partial<WallpaperConfig>) => void;
  updateBgm: (patch: Partial<BgmConfig>) => void;

  setDefaultEngine: (engine: SearchEngineId) => void;
  addSearchEngine: (
    label: string,
    prefix: string,
    searchUrlTemplate: string,
  ) => { ok: boolean; error?: string };
  removeSearchEngine: (id: string) => void;

  updateClock: (patch: Partial<ClockSettings>) => void;

  addQuickLinkGroup: (name: string) => void;
  removeQuickLinkGroup: (id: string) => void;
  addQuickLink: (
    title: string,
    url: string,
    groupId?: string,
  ) => { ok: boolean; error?: string };
  updateQuickLink: (
    id: string,
    title: string,
    url: string,
    groupId?: string,
  ) => { ok: boolean; error?: string };
  removeQuickLink: (id: string) => void;
  reorderQuickLinks: (fromId: string, toId: string) => void;
  importQuickLinksBatch: (items: Array<{ title: string; url: string }>) => number;
  setUseFavicons: (enabled: boolean) => void;

  addNote: (title?: string) => void;
  selectNote: (id: string) => void;
  updateNoteContent: (id: string, content: string) => void;
  renameNote: (id: string, title: string) => void;
  deleteNote: (id: string) => void;

  addTodo: (text: string) => void;
  toggleTodo: (id: string) => void;
  removeTodo: (id: string) => void;
  clearCompletedTodos: () => void;

  updatePomodoro: (patch: Partial<PomodoroSettings>) => void;

  addCountdown: (title: string, targetDate: string) => void;
  removeCountdown: (id: string) => void;
  addWorldClock: (label: string, timeZone: string) => void;
  removeWorldClock: (id: string) => void;

  updateWeather: (patch: Partial<WeatherSettings>) => void;

  toggleZenMode: () => void;
  setZenMode: (zenMode: boolean) => void;
  toggleWidget: (id: WidgetId) => void;
  addDesktopApp: (
    title: string,
    url: string,
    accentColor?: string,
  ) => { ok: boolean; error?: string };
  updateDesktopApp: (
    id: string,
    title: string,
    url: string,
    accentColor?: string,
  ) => { ok: boolean; error?: string };
  addDesktopWidget: (
    widgetId: WidgetId,
    size?: WidgetTileSize,
    instanceConfig?: WidgetInstanceConfig,
  ) => void;
  addOnlineDesktopWidget: (
    manifest: SandboxedWidgetManifest,
    size?: WidgetTileSize,
    instanceConfig?: WidgetInstanceConfig,
  ) => void;
  updateDesktopWidgetConfig: (itemId: string, patch: WidgetInstanceConfig) => void;
  removeDesktopItem: (id: string) => void;
  removeDesktopWidgetsByType: (widgetId: WidgetId) => void;
  resizeDesktopItem: (id: string, size: WidgetTileSize) => void;
  reorderDesktopItems: (fromId: string, toId: string) => void;
  applyWorkspacePreset: (patch: {
    theme: Partial<ThemeConfig>;
    wallpaper?: Partial<WallpaperConfig>;
    enabledWidgets?: WidgetId[];
  }) => void;

  getDotfilesSnapshot: () => OhMyTabDotfiles;
  exportDotfilesJson: () => string;
  applyImportedDotfiles: (data: OhMyTabDotfiles) => void;
  resetDefaults: () => void;
}

function syncThemeSideEffects(nextTheme: ThemeConfig): ThemeConfig {
  applyAndPersistTheme(nextTheme);
  return nextTheme;
}

function extractDotfiles(state: SettingsState): OhMyTabDotfiles {
  return {
    version: 2,
    locale: state.locale,
    ...(state.registryBaseUrl ? { registryBaseUrl: state.registryBaseUrl } : {}),
    theme: state.theme,
    wallpaper: state.wallpaper,
    bgm: state.bgm,
    defaultEngine: state.defaultEngine,
    searchEngines: state.searchEngines,
    clock: state.clock,
    quickLinkGroups: state.quickLinkGroups,
    quickLinks: state.quickLinks,
    notes: state.notes,
    activeNoteId: state.activeNoteId,
    todos: state.todos,
    pomodoro: state.pomodoro,
    countdowns: state.countdowns,
    worldClocks: state.worldClocks,
    weather: state.weather,
    layout: state.layout,
  };
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      ...DEFAULT_DOTFILES,

      setLocale: (locale) => {
        persistLocaleL1(locale);
        set({ locale });
      },

      setRegistryBaseUrl: (rawUrl) => {
        const trimmed = rawUrl.trim();
        if (trimmed === '' || isSafeHttpsUrl(trimmed)) {
          set({ registryBaseUrl: trimmed || undefined });
        }
      },

      setParadigm: (paradigm) =>
        set((state) => ({
          theme: syncThemeSideEffects({ ...state.theme, paradigm }),
        })),

      setColorMode: (mode) =>
        set((state) => ({
          theme: syncThemeSideEffects({ ...state.theme, mode }),
        })),

      setSeedColor: (seedColor) =>
        set((state) => ({
          theme: syncThemeSideEffects({ ...state.theme, seedColor }),
        })),

      setM3Variant: (m3Variant) =>
        set((state) => ({
          theme: syncThemeSideEffects({ ...state.theme, m3Variant }),
        })),

      setFontFamily: (fontFamily) =>
        set((state) => ({
          theme: syncThemeSideEffects({ ...state.theme, fontFamily }),
        })),

      setCustomCss: (customCss) =>
        set((state) => ({
          theme: syncThemeSideEffects({ ...state.theme, customCss }),
        })),

      applyThemePatch: (patch) =>
        set((state) => ({
          theme: syncThemeSideEffects({ ...state.theme, ...patch }),
        })),

      updateWallpaper: (patch) =>
        set((state) => ({
          wallpaper: { ...state.wallpaper, ...patch },
        })),

      updateBgm: (patch) =>
        set((state) => ({
          bgm: {
            ...state.bgm,
            ...patch,
            volume:
              patch.volume !== undefined
                ? Math.max(0, Math.min(1, patch.volume))
                : state.bgm.volume,
          },
        })),

      setDefaultEngine: (defaultEngine) => set({ defaultEngine }),

      addSearchEngine: (rawLabel, rawPrefix, rawTemplate) => {
        const label = rawLabel.trim();
        const prefix = rawPrefix.trim().toLowerCase();
        const searchUrlTemplate = rawTemplate.trim();
        if (!label || !/^[a-z0-9]{1,8}$/i.test(prefix)) {
          return { ok: false, error: 'Name and 1-8 char prefix required.' };
        }
        if (!isSafeSearchTemplate(searchUrlTemplate)) {
          return {
            ok: false,
            error: 'Template must be http(s) and include {query}.',
          };
        }
        const next: SearchEnginePreset = {
          id: makeId('eng'),
          label: label.slice(0, 32),
          prefix,
          searchUrlTemplate,
        };
        set((state) => ({
          searchEngines: [...state.searchEngines, next].slice(0, 16),
        }));
        return { ok: true };
      },

      removeSearchEngine: (id) =>
        set((state) => {
          if (state.searchEngines.length <= 1) {
            return state;
          }
          const filtered = state.searchEngines.filter((e) => e.id !== id);
          const defaultEngine =
            state.defaultEngine === id
              ? (filtered[0]?.id ?? 'google')
              : state.defaultEngine;
          return { searchEngines: filtered, defaultEngine };
        }),

      updateClock: (patch) =>
        set((state) => ({
          clock: { ...state.clock, ...patch },
        })),

      addQuickLinkGroup: (rawName) => {
        const name = rawName.trim().slice(0, 24);
        if (!name) return;
        set((state) => ({
          quickLinkGroups: [
            ...state.quickLinkGroups,
            { id: makeId('grp'), name },
          ].slice(0, 12),
        }));
      },

      removeQuickLinkGroup: (id) =>
        set((state) => ({
          quickLinkGroups: state.quickLinkGroups.filter((g) => g.id !== id),
          quickLinks: state.quickLinks.map((l) =>
            l.groupId === id ? { ...l, groupId: undefined } : l,
          ),
        })),

      addQuickLink: (rawTitle, rawUrl, groupId) => {
        const title = rawTitle.trim();
        const normalizedUrl = /^https?:\/\//i.test(rawUrl.trim())
          ? rawUrl.trim()
          : `https://${rawUrl.trim()}`;

        if (!title) {
          return { ok: false, error: 'Title is required.' };
        }
        if (!isSafeHttpUrl(normalizedUrl)) {
          return { ok: false, error: 'Enter a valid http:// or https:// URL.' };
        }

        const nextItem: QuickLinkItem = {
          id: makeId('ql'),
          title: title.slice(0, 48),
          url: normalizedUrl,
          ...(groupId ? { groupId } : {}),
        };

        set((state) => ({
          quickLinks: [...state.quickLinks, nextItem].slice(0, 64),
        }));
        return { ok: true };
      },

      updateQuickLink: (id, rawTitle, rawUrl, groupId) => {
        const title = rawTitle.trim();
        const normalizedUrl = /^https?:\/\//i.test(rawUrl.trim())
          ? rawUrl.trim()
          : `https://${rawUrl.trim()}`;
        if (!title) {
          return { ok: false, error: 'Title is required.' };
        }
        if (!isSafeHttpUrl(normalizedUrl)) {
          return { ok: false, error: 'Enter a valid http:// or https:// URL.' };
        }
        set((state) => ({
          quickLinks: state.quickLinks.map((item) =>
            item.id === id
              ? {
                  ...item,
                  title: title.slice(0, 48),
                  url: normalizedUrl,
                  groupId: groupId || undefined,
                }
              : item,
          ),
        }));
        return { ok: true };
      },

      removeQuickLink: (id) =>
        set((state) => ({
          quickLinks: state.quickLinks.filter((item) => item.id !== id),
        })),

      reorderQuickLinks: (fromId, toId) =>
        set((state) => {
          if (fromId === toId) return state;
          const items = [...state.quickLinks];
          const fromIdx = items.findIndex((i) => i.id === fromId);
          const toIdx = items.findIndex((i) => i.id === toId);
          if (fromIdx === -1 || toIdx === -1) return state;
          const [moved] = items.splice(fromIdx, 1);
          if (!moved) return state;
          items.splice(toIdx, 0, moved);
          return { quickLinks: items };
        }),

      importQuickLinksBatch: (candidates) => {
        const existingUrls = new Set(get().quickLinks.map((l) => l.url));
        const toAdd: QuickLinkItem[] = [];
        for (const item of candidates) {
          const url = item.url.trim();
          const title = item.title.trim();
          if (!title || !isSafeHttpUrl(url) || existingUrls.has(url)) continue;
          existingUrls.add(url);
          toAdd.push({
            id: makeId('ql'),
            title: title.slice(0, 48),
            url,
          });
        }
        if (toAdd.length === 0) return 0;
        set((state) => ({
          quickLinks: [...state.quickLinks, ...toAdd].slice(0, 64),
        }));
        return toAdd.length;
      },

      setUseFavicons: (useFavicons) =>
        set((state) => ({
          layout: { ...state.layout, useFavicons },
        })),

      addNote: (title) =>
        set((state) => {
          if (state.notes.length >= 12) return state;
          const id = makeId('note');
          const next = {
            id,
            title: (title?.trim() || `Note ${state.notes.length + 1}`).slice(0, 48),
            content: '',
            updatedAt: Date.now(),
          };
          return {
            notes: [...state.notes, next],
            activeNoteId: id,
          };
        }),

      selectNote: (activeNoteId) => set({ activeNoteId }),

      updateNoteContent: (id, content) =>
        set((state) => ({
          notes: state.notes.map((n) =>
            n.id === id
              ? { ...n, content: content.slice(0, 16384), updatedAt: Date.now() }
              : n,
          ),
        })),

      renameNote: (id, rawTitle) => {
        const title = rawTitle.trim().slice(0, 48);
        if (!title) return;
        set((state) => ({
          notes: state.notes.map((n) => (n.id === id ? { ...n, title } : n)),
        }));
      },

      deleteNote: (id) =>
        set((state) => {
          if (state.notes.length <= 1) return state;
          const remaining = state.notes.filter((n) => n.id !== id);
          const activeNoteId =
            state.activeNoteId === id
              ? (remaining[0]?.id ?? 'note-1')
              : state.activeNoteId;
          return { notes: remaining, activeNoteId };
        }),

      addTodo: (rawText) => {
        const text = rawText.trim().slice(0, 200);
        if (!text) return;
        set((state) => ({
          todos: [
            { id: makeId('todo'), text, done: false, createdAt: Date.now() },
            ...state.todos,
          ].slice(0, 50),
        }));
      },

      toggleTodo: (id) =>
        set((state) => ({
          todos: state.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
        })),

      removeTodo: (id) =>
        set((state) => ({
          todos: state.todos.filter((t) => t.id !== id),
        })),

      clearCompletedTodos: () =>
        set((state) => ({
          todos: state.todos.filter((t) => !t.done),
        })),

      updatePomodoro: (patch) =>
        set((state) => ({
          pomodoro: { ...state.pomodoro, ...patch },
        })),

      addCountdown: (rawTitle, targetDate) => {
        const title = rawTitle.trim().slice(0, 64);
        if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) return;
        const next: CountdownItem = { id: makeId('cd'), title, targetDate };
        set((state) => ({
          countdowns: [...state.countdowns, next].slice(0, 12),
        }));
      },

      removeCountdown: (id) =>
        set((state) => ({
          countdowns: state.countdowns.filter((c) => c.id !== id),
        })),

      addWorldClock: (rawLabel, rawTz) => {
        const label = rawLabel.trim().slice(0, 32);
        const timeZone = rawTz.trim();
        if (!label || !timeZone) return;
        try {
          new Intl.DateTimeFormat(undefined, { timeZone });
        } catch {
          return;
        }
        const next: WorldClockItem = { id: makeId('wc'), label, timeZone };
        set((state) => ({
          worldClocks: [...state.worldClocks, next].slice(0, 8),
        }));
      },

      removeWorldClock: (id) =>
        set((state) => ({
          worldClocks: state.worldClocks.filter((w) => w.id !== id),
        })),

      updateWeather: (patch) =>
        set((state) => ({
          weather: { ...state.weather, ...patch },
        })),

      toggleZenMode: () =>
        set((state) => ({
          layout: { ...state.layout, zenMode: !state.layout.zenMode },
        })),

      setZenMode: (zenMode) =>
        set((state) => ({
          layout: { ...state.layout, zenMode },
        })),

      toggleWidget: (id) =>
        set((state) => {
          const exists = state.layout.desktopItems.some(
            (item) => item.kind === 'widget' && item.widgetId === id,
          );
          const desktopItems: DesktopItem[] = exists
            ? state.layout.desktopItems.filter(
                (item) => !(item.kind === 'widget' && item.widgetId === id),
              )
            : [
                ...state.layout.desktopItems,
                {
                  id: makeId('w'),
                  kind: 'widget',
                  widgetId: id,
                  size: id === 'quick-links' || id === 'bookmarks' ? '4x2' : '2x2',
                },
              ];
          return {
            layout: {
              ...state.layout,
              desktopItems,
            },
          };
        }),

      addDesktopApp: (rawTitle, rawUrl, accentColor) => {
        const title = rawTitle.trim();
        const normalizedUrl = /^https?:\/\//i.test(rawUrl.trim())
          ? rawUrl.trim()
          : `https://${rawUrl.trim()}`;
        if (!title) {
          return { ok: false, error: 'Title is required.' };
        }
        if (!isSafeHttpUrl(normalizedUrl)) {
          return { ok: false, error: 'Enter a valid http:// or https:// URL.' };
        }
        const nextItem: DesktopItem = {
          id: makeId('app'),
          kind: 'app',
          title: title.slice(0, 48),
          url: normalizedUrl,
          size: '1x1',
          ...(accentColor && /^#[0-9a-fA-F]{6}$/.test(accentColor)
            ? { accentColor }
            : {}),
        };
        set((state) => ({
          layout: {
            ...state.layout,
            desktopItems: [...state.layout.desktopItems, nextItem].slice(0, 64),
          },
        }));
        return { ok: true };
      },

      updateDesktopApp: (id, rawTitle, rawUrl, accentColor) => {
        const title = rawTitle.trim();
        const normalizedUrl = /^https?:\/\//i.test(rawUrl.trim())
          ? rawUrl.trim()
          : `https://${rawUrl.trim()}`;
        if (!title) {
          return { ok: false, error: 'Title is required.' };
        }
        if (!isSafeHttpUrl(normalizedUrl)) {
          return { ok: false, error: 'Enter a valid http:// or https:// URL.' };
        }
        set((state) => ({
          layout: {
            ...state.layout,
            desktopItems: state.layout.desktopItems.map((item) =>
              item.id === id && item.kind === 'app'
                ? {
                    ...item,
                    title: title.slice(0, 48),
                    url: normalizedUrl,
                    accentColor:
                      accentColor && /^#[0-9a-fA-F]{6}$/.test(accentColor)
                        ? accentColor
                        : item.accentColor,
                  }
                : item,
            ),
          },
        }));
        return { ok: true };
      },

      addDesktopWidget: (widgetId, size, instanceConfig) =>
        set((state) => {
          const sanitizedConfig = instanceConfig
            ? sanitizeInstanceConfig(undefined, instanceConfig)
            : undefined;
          const nextItem: DesktopItem = {
            id: makeId('w'),
            kind: 'widget',
            widgetId,
            size: size ?? defaultSizeForWidget(widgetId),
            ...(sanitizedConfig && Object.keys(sanitizedConfig).length > 0
              ? { instanceConfig: sanitizedConfig }
              : {}),
          };
          const desktopItems = [...state.layout.desktopItems, nextItem].slice(0, 64);
          return {
            layout: {
              ...state.layout,
              desktopItems,
            },
          };
        }),

      addOnlineDesktopWidget: (manifest, size, instanceConfig) =>
        set((state) => {
          const sanitizedConfig = instanceConfig
            ? sanitizeInstanceConfig(undefined, instanceConfig)
            : undefined;
          const nextItem: DesktopItem = {
            id: makeId('ow'),
            kind: 'online-widget',
            size: size ?? manifest.defaultSize,
            manifest,
            ...(sanitizedConfig && Object.keys(sanitizedConfig).length > 0
              ? { instanceConfig: sanitizedConfig }
              : {}),
          };
          return {
            layout: {
              ...state.layout,
              desktopItems: [...state.layout.desktopItems, nextItem].slice(0, 64),
            },
          };
        }),

      updateDesktopWidgetConfig: (itemId, patch) =>
        set((state) => ({
          layout: {
            ...state.layout,
            desktopItems: state.layout.desktopItems.map((item) =>
              item.id === itemId &&
              (item.kind === 'widget' || item.kind === 'online-widget')
                ? {
                    ...item,
                    instanceConfig: sanitizeInstanceConfig(item.instanceConfig, patch),
                  }
                : item,
            ),
          },
        })),

      removeDesktopItem: (id) => {
        const target = get().layout.desktopItems.find((item) => item.id === id);
        set((state) => {
          const desktopItems = state.layout.desktopItems.filter(
            (item) => item.id !== id,
          );
          return {
            layout: {
              ...state.layout,
              desktopItems,
            },
          };
        });
        if (target?.kind === 'online-widget') {
          void import('@/widgets/sandbox/capabilities/widget-storage')
            .then((m) => m.clearWidgetInstanceStorage(id))
            .catch(() => {});
        }
      },

      removeDesktopWidgetsByType: (widgetId) =>
        set((state) => {
          const desktopItems = state.layout.desktopItems.filter(
            (item) => !(item.kind === 'widget' && item.widgetId === widgetId),
          );
          return {
            layout: {
              ...state.layout,
              desktopItems,
            },
          };
        }),

      resizeDesktopItem: (id, size) =>
        set((state) => ({
          layout: {
            ...state.layout,
            desktopItems: state.layout.desktopItems.map((item) =>
              item.id === id &&
              (item.kind === 'widget' || item.kind === 'online-widget')
                ? { ...item, size }
                : item,
            ),
          },
        })),

      reorderDesktopItems: (fromId, toId) =>
        set((state) => {
          if (fromId === toId) return state;
          const items = [...state.layout.desktopItems];
          const fromIdx = items.findIndex((i) => i.id === fromId);
          const toIdx = items.findIndex((i) => i.id === toId);
          if (fromIdx === -1 || toIdx === -1) return state;
          const [moved] = items.splice(fromIdx, 1);
          if (!moved) return state;
          items.splice(toIdx, 0, moved);
          return { layout: { ...state.layout, desktopItems: items } };
        }),

      applyWorkspacePreset: ({ theme, wallpaper, enabledWidgets }) =>
        set((state) => {
          const nextTheme = syncThemeSideEffects({ ...state.theme, ...theme });
          const nextWallpaper = wallpaper
            ? { ...state.wallpaper, ...wallpaper }
            : state.wallpaper;
          const preservedApps = state.layout.desktopItems.filter(
            (item) => item.kind === 'app',
          );
          const nextDesktopItems: DesktopItem[] = enabledWidgets
            ? [
                ...preservedApps,
                ...enabledWidgets.map(
                  (widgetId): DesktopItem => ({
                    id: makeId('w'),
                    kind: 'widget',
                    widgetId,
                    size: defaultSizeForWidget(widgetId),
                  }),
                ),
              ].slice(0, 64)
            : state.layout.desktopItems;
          return {
            theme: nextTheme,
            wallpaper: nextWallpaper,
            layout: {
              ...state.layout,
              zenMode: false,
              desktopItems: nextDesktopItems,
            },
          };
        }),

      getDotfilesSnapshot: () => extractDotfiles(get()),

      exportDotfilesJson: () => JSON.stringify(extractDotfiles(get()), null, 2),

      applyImportedDotfiles: (data) => {
        syncThemeSideEffects(data.theme);
        set({ ...data });
      },

      resetDefaults: () => {
        syncThemeSideEffects(DEFAULT_DOTFILES.theme);
        set({ ...DEFAULT_DOTFILES });
      },
    }),
    {
      name: L2_STORAGE_KEY,
      version: 2,
      storage: createJSONStorage(() => storageController.storage),
      migrate: (persisted: unknown): OhMyTabDotfiles => {
        if (!persisted || typeof persisted !== 'object') {
          return DEFAULT_DOTFILES;
        }
        const raw = persisted as Record<string, unknown>;
        if (raw.version !== 2) {
          return DEFAULT_DOTFILES;
        }
        const rawLayout = raw.layout as Partial<OhMyTabDotfiles['layout']> | undefined;
        const desktopItems = Array.isArray(rawLayout?.desktopItems)
          ? rawLayout.desktopItems
          : DEFAULT_DESKTOP_ITEMS;
        return {
          ...DEFAULT_DOTFILES,
          ...(raw as Partial<OhMyTabDotfiles>),
          theme: {
            ...DEFAULT_DOTFILES.theme,
            ...((raw.theme as Partial<ThemeConfig> | undefined) ?? {}),
          },
          wallpaper: {
            ...DEFAULT_DOTFILES.wallpaper,
            ...((raw.wallpaper as Partial<WallpaperConfig> | undefined) ?? {}),
          },
          bgm: {
            ...DEFAULT_DOTFILES.bgm,
            ...((raw.bgm as Partial<BgmConfig> | undefined) ?? {}),
          },
          layout: {
            zenMode: rawLayout?.zenMode ?? DEFAULT_DOTFILES.layout.zenMode,
            useFavicons: rawLayout?.useFavicons ?? DEFAULT_DOTFILES.layout.useFavicons,
            desktopItems,
          },
        };
      },
      partialize: (state): OhMyTabDotfiles => extractDotfiles(state),
      onRehydrateStorage: () => (hydratedState) => {
        if (hydratedState?.theme) {
          applyAndPersistTheme(hydratedState.theme);
        }
        if (hydratedState?.locale) {
          persistLocaleL1(hydratedState.locale);
        }
      },
    },
  ),
);

/**
 * Applies a persisted Zustand JSON snapshot received from another New Tab
 * (via `chrome.storage.onChanged` or `window` `storage` event) and syncs
 * theme CSS tokens + L1 locale cache immediately.
 */
export function applyExternalStorageSnapshot(rawJson: string): boolean {
  try {
    const parsed = JSON.parse(rawJson) as {
      state?: Partial<OhMyTabDotfiles>;
      version?: number;
    };
    if (!parsed?.state || typeof parsed.state !== 'object') {
      return false;
    }
    const incoming = parsed.state;
    const prev = useSettingsStore.getState();
    const nextTheme: ThemeConfig = incoming.theme
      ? { ...DEFAULT_DOTFILES.theme, ...incoming.theme }
      : prev.theme;
    const nextWallpaper: WallpaperConfig = incoming.wallpaper
      ? { ...DEFAULT_DOTFILES.wallpaper, ...incoming.wallpaper }
      : prev.wallpaper;
    const nextLayout = incoming.layout
      ? {
          zenMode: incoming.layout.zenMode ?? prev.layout.zenMode,
          useFavicons: incoming.layout.useFavicons ?? prev.layout.useFavicons,
          desktopItems: Array.isArray(incoming.layout.desktopItems)
            ? incoming.layout.desktopItems
            : prev.layout.desktopItems,
        }
      : prev.layout;

    useSettingsStore.setState({
      ...incoming,
      theme: nextTheme,
      wallpaper: nextWallpaper,
      layout: nextLayout,
    });

    if (incoming.theme) {
      applyAndPersistTheme(nextTheme);
    }
    if (incoming.locale) {
      persistLocaleL1(incoming.locale);
    }
    return true;
  } catch {
    return false;
  }
}

subscribeCrossTabStorage(
  L2_STORAGE_KEY,
  storageController.getLastWritten,
  applyExternalStorageSnapshot,
);
