import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import {
  type ClockSettings,
  DEFAULT_DOTFILES,
  isSafeHttpUrl,
  type OhMyTabDotfiles,
  type ParseDotfilesResult,
  parseDotfilesJson,
  type QuickLinkItem,
  type SearchEngineId,
} from '@/schemas/dotfiles';
import { applyAndPersistTheme } from '@/themes/apply-theme';
import type { ColorMode, M3Variant, ThemeConfig, ThemeParadigm } from '@/themes/types';

const L2_STORAGE_KEY = 'omt:l2:settings';

interface ExtensionStorageArea {
  get: (key: string) => Promise<Record<string, unknown>>;
  set: (items: Record<string, unknown>) => Promise<void>;
  remove: (key: string) => Promise<void>;
}

function getExtensionLocalStorage(): ExtensionStorageArea | null {
  const globalChrome = (
    globalThis as unknown as {
      chrome?: { storage?: { local?: ExtensionStorageArea } };
    }
  ).chrome;
  if (globalChrome?.storage?.local) {
    return globalChrome.storage.local;
  }
  return null;
}

const extensionOrWebStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    const extStorage = getExtensionLocalStorage();
    if (extStorage) {
      const record = await extStorage.get(name);
      const val = record[name];
      return typeof val === 'string' ? val : null;
    }
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(name);
    }
    return null;
  },
  setItem: async (name: string, value: string): Promise<void> => {
    const extStorage = getExtensionLocalStorage();
    if (extStorage) {
      await extStorage.set({ [name]: value });
      return;
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(name, value);
    }
  },
  removeItem: async (name: string): Promise<void> => {
    const extStorage = getExtensionLocalStorage();
    if (extStorage) {
      await extStorage.remove(name);
      return;
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(name);
    }
  },
};

export interface SettingsState extends OhMyTabDotfiles {
  setParadigm: (paradigm: ThemeParadigm) => void;
  setColorMode: (mode: ColorMode) => void;
  setSeedColor: (seedColor: string) => void;
  setM3Variant: (variant: M3Variant) => void;
  setCustomCss: (customCss: string) => void;
  setDefaultEngine: (engine: SearchEngineId) => void;
  updateClock: (patch: Partial<ClockSettings>) => void;
  addQuickLink: (title: string, url: string) => { ok: boolean; error?: string };
  removeQuickLink: (id: string) => void;
  setScratchpad: (content: string) => void;
  exportDotfilesJson: () => string;
  importDotfilesJson: (rawJson: string) => ParseDotfilesResult;
  resetDefaults: () => void;
}

function syncThemeSideEffects(nextTheme: ThemeConfig): ThemeConfig {
  applyAndPersistTheme(nextTheme);
  return nextTheme;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      ...DEFAULT_DOTFILES,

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

      setCustomCss: (customCss) =>
        set((state) => ({
          theme: syncThemeSideEffects({ ...state.theme, customCss }),
        })),

      setDefaultEngine: (defaultEngine) => set({ defaultEngine }),

      updateClock: (patch) =>
        set((state) => ({
          clock: { ...state.clock, ...patch },
        })),

      addQuickLink: (rawTitle, rawUrl) => {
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
          id: `ql-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          title: title.slice(0, 48),
          url: normalizedUrl,
        };

        set((state) => ({
          quickLinks: [...state.quickLinks, nextItem].slice(0, 36),
        }));
        return { ok: true };
      },

      removeQuickLink: (id) =>
        set((state) => ({
          quickLinks: state.quickLinks.filter((item) => item.id !== id),
        })),

      setScratchpad: (scratchpad) => set({ scratchpad: scratchpad.slice(0, 8192) }),

      exportDotfilesJson: () => {
        const state = get();
        const payload: OhMyTabDotfiles = {
          version: 1,
          theme: state.theme,
          defaultEngine: state.defaultEngine,
          clock: state.clock,
          quickLinks: state.quickLinks,
          scratchpad: state.scratchpad,
        };
        return JSON.stringify(payload, null, 2);
      },

      importDotfilesJson: (rawJson) => {
        const parsed = parseDotfilesJson(rawJson);
        if (!parsed.ok) {
          return parsed;
        }
        syncThemeSideEffects(parsed.data.theme);
        set({ ...parsed.data });
        return parsed;
      },

      resetDefaults: () => {
        syncThemeSideEffects(DEFAULT_DOTFILES.theme);
        set({ ...DEFAULT_DOTFILES });
      },
    }),
    {
      name: L2_STORAGE_KEY,
      storage: createJSONStorage(() => extensionOrWebStorage),
      partialize: (state): OhMyTabDotfiles => ({
        version: state.version,
        theme: state.theme,
        defaultEngine: state.defaultEngine,
        clock: state.clock,
        quickLinks: state.quickLinks,
        scratchpad: state.scratchpad,
      }),
      onRehydrateStorage: () => (hydratedState) => {
        if (hydratedState?.theme) {
          applyAndPersistTheme(hydratedState.theme);
        }
      },
    },
  ),
);
