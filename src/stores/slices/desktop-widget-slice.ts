import type {
  SandboxedWidgetManifest,
  WidgetSurfaceStyle,
} from '@/marketplace/registry-schema';
import {
  type ClockSettings,
  type CommandId,
  type CountdownItem,
  DEFAULT_DOCK_CONFIG,
  DEFAULT_DOTFILES,
  DEFAULT_OMNIBAR_CONFIG,
  type DeclarativeWidgetSource,
  type DesktopAppItem,
  type DesktopItem,
  type DockConfig,
  FORBIDDEN_CONFIG_KEYS,
  isSafeHttpUrl,
  type LayoutConfig,
  type OmniBarConfig,
  type PomodoroSettings,
  type QuickLinkGroup,
  type QuickLinkItem,
  type ScratchNote,
  type SearchEngineId,
  type SearchEnginePreset,
  type ShortcutOverrides,
  type TodoItem,
  type WeatherSettings,
  type WidgetId,
  type WidgetInstanceConfig,
  type WidgetTileSize,
  type WorldClockItem,
} from '@/schemas/dotfiles-defaults';
import { mapLegacyWidgetIdToCore } from '@/widgets/declarative/core-blueprints';

export interface DeclarativeWidgetOptions {
  source?: DeclarativeWidgetSource;
  title?: string;
  manifestUrl?: string;
  surfaceStyle?: WidgetSurfaceStyle;
}

export interface DesktopWidgetSlice {
  defaultEngine: SearchEngineId;
  searchEngines: SearchEnginePreset[];
  omnibar: OmniBarConfig;
  clock: ClockSettings;
  quickLinkGroups: QuickLinkGroup[];
  quickLinks: QuickLinkItem[];
  notes: ScratchNote[];
  activeNoteId: string;
  todos: TodoItem[];
  pomodoro: PomodoroSettings;
  countdowns: CountdownItem[];
  worldClocks: WorldClockItem[];
  weather: WeatherSettings;
  layout: LayoutConfig;
  shortcuts: ShortcutOverrides;

  setDefaultEngine: (engine: SearchEngineId) => void;
  addSearchEngine: (
    label: string,
    prefix: string,
    searchUrlTemplate: string,
  ) => { ok: boolean; error?: string };
  removeSearchEngine: (id: string) => void;
  updateOmniBar: (patch: Partial<OmniBarConfig>) => void;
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
  addDeclarativeWidget: (
    widgetId: string,
    size?: WidgetTileSize,
    instanceConfig?: WidgetInstanceConfig,
    options?: DeclarativeWidgetOptions,
  ) => void;
  addSandboxJsWidget: (
    manifest: SandboxedWidgetManifest,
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
  setShortcut: (id: CommandId, binding: string | null) => void;
  resetShortcuts: (id?: CommandId) => void;
  updateDock: (patch: Partial<DockConfig>) => void;
  resetDock: () => void;
  updatePageLayout: (
    patch: Partial<Pick<LayoutConfig, 'showOmniBar' | 'showFooter' | 'footerText'>>,
  ) => void;
}

export function makeSliceId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function defaultSizeForWidget(widgetId: WidgetId): WidgetTileSize {
  if (widgetId === 'clock' || widgetId === 'quick-links' || widgetId === 'bookmarks') {
    return '4x2';
  }
  if (widgetId === 'weather') return '2x1';
  if (widgetId === 'todo' || widgetId === 'scratchpad') return '4x2';
  return '2x2';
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
  return Object.fromEntries(Object.entries(next).slice(0, 24));
}

function normalizeHttpInput(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function isConfigurableWidget(
  item: DesktopItem,
): item is Exclude<DesktopItem, DesktopAppItem> {
  return item.kind !== 'app';
}

type SetDesktopSlice = (
  partial:
    | Partial<DesktopWidgetSlice>
    | ((state: DesktopWidgetSlice) => Partial<DesktopWidgetSlice>),
) => void;

export function createDesktopWidgetSlice(
  set: SetDesktopSlice,
  get: () => DesktopWidgetSlice,
): DesktopWidgetSlice {
  return {
    defaultEngine: DEFAULT_DOTFILES.defaultEngine,
    searchEngines: DEFAULT_DOTFILES.searchEngines,
    omnibar: { ...DEFAULT_OMNIBAR_CONFIG },
    clock: DEFAULT_DOTFILES.clock,
    quickLinkGroups: DEFAULT_DOTFILES.quickLinkGroups,
    quickLinks: DEFAULT_DOTFILES.quickLinks,
    notes: DEFAULT_DOTFILES.notes,
    activeNoteId: DEFAULT_DOTFILES.activeNoteId,
    todos: DEFAULT_DOTFILES.todos,
    pomodoro: DEFAULT_DOTFILES.pomodoro,
    countdowns: DEFAULT_DOTFILES.countdowns,
    worldClocks: DEFAULT_DOTFILES.worldClocks,
    weather: DEFAULT_DOTFILES.weather,
    layout: DEFAULT_DOTFILES.layout,
    shortcuts: {},

    setDefaultEngine: (defaultEngine) => set({ defaultEngine }),

    addSearchEngine: (rawLabel, rawPrefix, rawTemplate) => {
      const label = rawLabel.trim();
      const prefix = rawPrefix.trim().toLowerCase();
      const searchUrlTemplate = rawTemplate.trim();
      if (!label || !/^[a-z0-9]{1,8}$/i.test(prefix)) {
        return { ok: false, error: 'Name and 1-8 char prefix required.' };
      }
      if (
        !searchUrlTemplate.includes('{query}') ||
        !isSafeHttpUrl(searchUrlTemplate.replaceAll('{query}', 'test'))
      ) {
        return { ok: false, error: 'Template must be http(s) and include {query}.' };
      }
      const next: SearchEnginePreset = {
        id: makeSliceId('eng'),
        label: label.slice(0, 32),
        prefix,
        searchUrlTemplate,
      };
      set((s) => ({ searchEngines: [...s.searchEngines, next].slice(0, 16) }));
      return { ok: true };
    },

    removeSearchEngine: (id) =>
      set((s) => {
        if (s.searchEngines.length <= 1) return s;
        const filtered = s.searchEngines.filter((e) => e.id !== id);
        return {
          searchEngines: filtered,
          defaultEngine:
            s.defaultEngine === id ? (filtered[0]?.id ?? 'google') : s.defaultEngine,
        };
      }),

    updateOmniBar: (patch) =>
      set((s) => ({ omnibar: { ...DEFAULT_OMNIBAR_CONFIG, ...s.omnibar, ...patch } })),

    updateClock: (patch) => set((s) => ({ clock: { ...s.clock, ...patch } })),

    addQuickLinkGroup: (rawName) => {
      const name = rawName.trim().slice(0, 24);
      if (!name) return;
      set((s) => ({
        quickLinkGroups: [...s.quickLinkGroups, { id: makeSliceId('grp'), name }].slice(
          0,
          12,
        ),
      }));
    },

    removeQuickLinkGroup: (id) =>
      set((s) => ({
        quickLinkGroups: s.quickLinkGroups.filter((g) => g.id !== id),
        quickLinks: s.quickLinks.map((l) =>
          l.groupId === id ? { ...l, groupId: undefined } : l,
        ),
      })),

    addQuickLink: (rawTitle, rawUrl, groupId) => {
      const title = rawTitle.trim();
      const url = normalizeHttpInput(rawUrl);
      if (!title) return { ok: false, error: 'Title is required.' };
      if (!isSafeHttpUrl(url)) {
        return { ok: false, error: 'Enter a valid http:// or https:// URL.' };
      }
      const nextItem: QuickLinkItem = {
        id: makeSliceId('ql'),
        title: title.slice(0, 48),
        url,
        ...(groupId ? { groupId } : {}),
      };
      set((s) => ({ quickLinks: [...s.quickLinks, nextItem].slice(0, 64) }));
      return { ok: true };
    },

    updateQuickLink: (id, rawTitle, rawUrl, groupId) => {
      const title = rawTitle.trim();
      const url = normalizeHttpInput(rawUrl);
      if (!title) return { ok: false, error: 'Title is required.' };
      if (!isSafeHttpUrl(url)) {
        return { ok: false, error: 'Enter a valid http:// or https:// URL.' };
      }
      set((s) => ({
        quickLinks: s.quickLinks.map((item) =>
          item.id === id
            ? { ...item, title: title.slice(0, 48), url, groupId: groupId || undefined }
            : item,
        ),
      }));
      return { ok: true };
    },

    removeQuickLink: (id) =>
      set((s) => ({ quickLinks: s.quickLinks.filter((item) => item.id !== id) })),

    reorderQuickLinks: (fromId, toId) =>
      set((s) => {
        if (fromId === toId) return s;
        const items = [...s.quickLinks];
        const fromIdx = items.findIndex((i) => i.id === fromId);
        const toIdx = items.findIndex((i) => i.id === toId);
        if (fromIdx === -1 || toIdx === -1) return s;
        const [moved] = items.splice(fromIdx, 1);
        if (!moved) return s;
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
        toAdd.push({ id: makeSliceId('ql'), title: title.slice(0, 48), url });
      }
      if (toAdd.length === 0) return 0;
      set((s) => ({ quickLinks: [...s.quickLinks, ...toAdd].slice(0, 64) }));
      return toAdd.length;
    },

    setUseFavicons: (useFavicons) =>
      set((s) => ({ layout: { ...s.layout, useFavicons } })),

    addNote: (title) =>
      set((s) => {
        if (s.notes.length >= 12) return s;
        const id = makeSliceId('note');
        const next: ScratchNote = {
          id,
          title: (title?.trim() || `Note ${s.notes.length + 1}`).slice(0, 48),
          content: '',
          updatedAt: Date.now(),
        };
        return { notes: [...s.notes, next], activeNoteId: id };
      }),

    selectNote: (activeNoteId) => set({ activeNoteId }),

    updateNoteContent: (id, content) =>
      set((s) => ({
        notes: s.notes.map((n) =>
          n.id === id
            ? { ...n, content: content.slice(0, 16384), updatedAt: Date.now() }
            : n,
        ),
      })),

    renameNote: (id, rawTitle) => {
      const title = rawTitle.trim().slice(0, 48);
      if (!title) return;
      set((s) => ({ notes: s.notes.map((n) => (n.id === id ? { ...n, title } : n)) }));
    },

    deleteNote: (id) =>
      set((s) => {
        if (s.notes.length <= 1) return s;
        const remaining = s.notes.filter((n) => n.id !== id);
        return {
          notes: remaining,
          activeNoteId:
            s.activeNoteId === id ? (remaining[0]?.id ?? 'note-1') : s.activeNoteId,
        };
      }),

    addTodo: (rawText) => {
      const text = rawText.trim().slice(0, 200);
      if (!text) return;
      set((s) => ({
        todos: [
          { id: makeSliceId('todo'), text, done: false, createdAt: Date.now() },
          ...s.todos,
        ].slice(0, 50),
      }));
    },

    toggleTodo: (id) =>
      set((s) => ({
        todos: s.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
      })),

    removeTodo: (id) => set((s) => ({ todos: s.todos.filter((t) => t.id !== id) })),

    clearCompletedTodos: () => set((s) => ({ todos: s.todos.filter((t) => !t.done) })),

    updatePomodoro: (patch) => set((s) => ({ pomodoro: { ...s.pomodoro, ...patch } })),

    addCountdown: (rawTitle, targetDate) => {
      const title = rawTitle.trim().slice(0, 64);
      if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) return;
      set((s) => ({
        countdowns: [
          ...s.countdowns,
          { id: makeSliceId('cd'), title, targetDate },
        ].slice(0, 12),
      }));
    },

    removeCountdown: (id) =>
      set((s) => ({ countdowns: s.countdowns.filter((c) => c.id !== id) })),

    addWorldClock: (rawLabel, rawTz) => {
      const label = rawLabel.trim().slice(0, 32);
      const timeZone = rawTz.trim();
      if (!label || !timeZone) return;
      try {
        new Intl.DateTimeFormat(undefined, { timeZone });
      } catch {
        return;
      }
      set((s) => ({
        worldClocks: [
          ...s.worldClocks,
          { id: makeSliceId('wc'), label, timeZone },
        ].slice(0, 8),
      }));
    },

    removeWorldClock: (id) =>
      set((s) => ({ worldClocks: s.worldClocks.filter((w) => w.id !== id) })),

    updateWeather: (patch) => set((s) => ({ weather: { ...s.weather, ...patch } })),

    toggleZenMode: () =>
      set((s) => ({ layout: { ...s.layout, zenMode: !s.layout.zenMode } })),

    setZenMode: (zenMode) => set((s) => ({ layout: { ...s.layout, zenMode } })),

    toggleWidget: (id) =>
      set((s) => {
        const coreId = mapLegacyWidgetIdToCore(id);
        const exists = s.layout.desktopItems.some(
          (item) => item.kind === 'declarative' && item.widgetId === coreId,
        );
        const desktopItems: DesktopItem[] = exists
          ? s.layout.desktopItems.filter(
              (item) => !(item.kind === 'declarative' && item.widgetId === coreId),
            )
          : [
              ...s.layout.desktopItems,
              {
                id: makeSliceId('dw'),
                kind: 'declarative',
                widgetId: coreId,
                source: 'builtin',
                size: id === 'quick-links' || id === 'bookmarks' ? '4x2' : '2x2',
              },
            ];
        return { layout: { ...s.layout, desktopItems } };
      }),

    addDesktopApp: (rawTitle, rawUrl, accentColor) => {
      const title = rawTitle.trim();
      const url = normalizeHttpInput(rawUrl);
      if (!title) return { ok: false, error: 'Title is required.' };
      if (!isSafeHttpUrl(url)) {
        return { ok: false, error: 'Enter a valid http:// or https:// URL.' };
      }
      const nextItem: DesktopItem = {
        id: makeSliceId('app'),
        kind: 'app',
        title: title.slice(0, 48),
        url,
        size: '1x1',
        ...(accentColor && /^#[0-9a-fA-F]{6}$/.test(accentColor)
          ? { accentColor }
          : {}),
      };
      set((s) => ({
        layout: {
          ...s.layout,
          desktopItems: [...s.layout.desktopItems, nextItem].slice(0, 64),
        },
      }));
      return { ok: true };
    },

    updateDesktopApp: (id, rawTitle, rawUrl, accentColor) => {
      const title = rawTitle.trim();
      const url = normalizeHttpInput(rawUrl);
      if (!title) return { ok: false, error: 'Title is required.' };
      if (!isSafeHttpUrl(url)) {
        return { ok: false, error: 'Enter a valid http:// or https:// URL.' };
      }
      set((s) => ({
        layout: {
          ...s.layout,
          desktopItems: s.layout.desktopItems.map((item) =>
            item.id === id && item.kind === 'app'
              ? {
                  ...item,
                  title: title.slice(0, 48),
                  url,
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
      set((s) => {
        const sanitized = instanceConfig
          ? sanitizeInstanceConfig(undefined, instanceConfig)
          : undefined;
        const nextItem: DesktopItem = {
          id: makeSliceId('dw'),
          kind: 'declarative',
          widgetId: mapLegacyWidgetIdToCore(widgetId),
          source: 'builtin',
          size: size ?? defaultSizeForWidget(widgetId),
          ...(sanitized && Object.keys(sanitized).length > 0
            ? { instanceConfig: sanitized }
            : {}),
        };
        return {
          layout: {
            ...s.layout,
            desktopItems: [...s.layout.desktopItems, nextItem].slice(0, 64),
          },
        };
      }),

    addDeclarativeWidget: (widgetId, size = '2x2', instanceConfig, options) =>
      set((s) => {
        const sanitized = instanceConfig
          ? sanitizeInstanceConfig(undefined, instanceConfig)
          : undefined;
        const nextItem: DesktopItem = {
          id: makeSliceId('dw'),
          kind: 'declarative',
          widgetId: widgetId.trim(),
          size,
          source: options?.source ?? 'builtin',
          ...(options?.title ? { title: options.title.trim().slice(0, 64) } : {}),
          ...(options?.manifestUrl ? { manifestUrl: options.manifestUrl.trim() } : {}),
          ...(options?.surfaceStyle ? { surfaceStyle: options.surfaceStyle } : {}),
          ...(sanitized && Object.keys(sanitized).length > 0
            ? { instanceConfig: sanitized }
            : {}),
        };
        return {
          layout: {
            ...s.layout,
            desktopItems: [...s.layout.desktopItems, nextItem].slice(0, 64),
          },
        };
      }),

    addSandboxJsWidget: (manifest, size, instanceConfig) =>
      set((s) => {
        const sanitized = instanceConfig
          ? sanitizeInstanceConfig(undefined, instanceConfig)
          : undefined;
        const nextItem: DesktopItem = {
          id: makeSliceId('sbx'),
          kind: 'sandbox-js',
          size: size ?? manifest.defaultSize,
          manifest,
          trusted: false,
          ...(sanitized && Object.keys(sanitized).length > 0
            ? { instanceConfig: sanitized }
            : {}),
        };
        return {
          layout: {
            ...s.layout,
            desktopItems: [...s.layout.desktopItems, nextItem].slice(0, 64),
          },
        };
      }),

    addOnlineDesktopWidget: (manifest, size, instanceConfig) =>
      set((s) => {
        const sanitized = instanceConfig
          ? sanitizeInstanceConfig(undefined, instanceConfig)
          : undefined;
        const nextItem: DesktopItem = {
          id: makeSliceId('sbx'),
          kind: 'sandbox-js',
          size: size ?? manifest.defaultSize,
          manifest,
          trusted: false,
          ...(sanitized && Object.keys(sanitized).length > 0
            ? { instanceConfig: sanitized }
            : {}),
        };
        return {
          layout: {
            ...s.layout,
            desktopItems: [...s.layout.desktopItems, nextItem].slice(0, 64),
          },
        };
      }),

    updateDesktopWidgetConfig: (itemId, patch) =>
      set((s) => ({
        layout: {
          ...s.layout,
          desktopItems: s.layout.desktopItems.map((item) =>
            item.id === itemId && isConfigurableWidget(item)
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
      set((s) => ({
        layout: {
          ...s.layout,
          desktopItems: s.layout.desktopItems.filter((item) => item.id !== id),
        },
      }));
      if (target?.kind === 'sandbox-js') {
        void import('@/widgets/sandbox/capabilities/widget-storage')
          .then((m) => m.clearWidgetInstanceStorage(id))
          .catch((err) => {
            console.warn(
              `[OhMyTab] Failed to clear sandbox widget storage for "${id}":`,
              err,
            );
          });
      } else if (target?.kind === 'declarative') {
        void import('@/widgets/declarative/data-pipeline')
          .then((m) => m.clearDeclarativeKv(id))
          .catch((err) => {
            console.warn(
              `[OhMyTab] Failed to clear declarative KV storage for "${id}":`,
              err,
            );
          });
      }
    },

    removeDesktopWidgetsByType: (widgetId) =>
      set((s) => {
        const coreId = mapLegacyWidgetIdToCore(widgetId);
        return {
          layout: {
            ...s.layout,
            desktopItems: s.layout.desktopItems.filter(
              (item) => !(item.kind === 'declarative' && item.widgetId === coreId),
            ),
          },
        };
      }),

    resizeDesktopItem: (id, size) =>
      set((s) => ({
        layout: {
          ...s.layout,
          desktopItems: s.layout.desktopItems.map((item) =>
            item.id === id && isConfigurableWidget(item) ? { ...item, size } : item,
          ),
        },
      })),

    reorderDesktopItems: (fromId, toId) =>
      set((s) => {
        if (fromId === toId) return s;
        const items = [...s.layout.desktopItems];
        const fromIdx = items.findIndex((i) => i.id === fromId);
        const toIdx = items.findIndex((i) => i.id === toId);
        if (fromIdx === -1 || toIdx === -1) return s;
        const [moved] = items.splice(fromIdx, 1);
        if (!moved) return s;
        items.splice(toIdx, 0, moved);
        return { layout: { ...s.layout, desktopItems: items } };
      }),

    setShortcut: (id, binding) =>
      set((s) => ({
        shortcuts: { ...s.shortcuts, [id]: binding },
      })),

    resetShortcuts: (id) =>
      set((s) => {
        if (!id) return { shortcuts: {} };
        const next = { ...s.shortcuts };
        delete next[id];
        return { shortcuts: next };
      }),

    updateDock: (patch) =>
      set((s) => {
        const cur = s.layout.dock ?? DEFAULT_DOCK_CONFIG;
        return {
          layout: {
            ...s.layout,
            dock: {
              ...cur,
              ...patch,
              items: patch.items ? [...patch.items] : [...cur.items],
            },
          },
        };
      }),

    resetDock: () =>
      set((s) => ({
        layout: {
          ...s.layout,
          dock: { ...DEFAULT_DOCK_CONFIG, items: [...DEFAULT_DOCK_CONFIG.items] },
        },
      })),

    updatePageLayout: (patch) =>
      set((s) => ({
        layout: {
          ...s.layout,
          ...patch,
          ...(typeof patch.footerText === 'string'
            ? { footerText: patch.footerText.slice(0, 80) }
            : {}),
        },
      })),
  };
}
