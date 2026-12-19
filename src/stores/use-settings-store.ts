import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { type LocalePreference, persistLocaleL1 } from '@/i18n/core';
import {
  type BgmConfig,
  DEFAULT_BGM_CONFIG,
  DEFAULT_DESKTOP_ITEMS,
  DEFAULT_DEVELOPER_OPTIONS,
  DEFAULT_DOCK_CONFIG,
  DEFAULT_DOTFILES,
  DEFAULT_ECOSYSTEM_ENDPOINTS,
  DEFAULT_OMNIBAR_CONFIG,
  DEFAULT_WALLPAPER_CONFIG,
  DEFAULT_WALLPAPER_MODE_LINK,
  DEFAULT_WALLPAPER_SHOWCASE,
  type DesktopItem,
  type DeveloperOptions,
  type DotfilesThemeConfig,
  type EcosystemEndpoints,
  mapLegacyWidgetIdToCore,
  type OhMyTabDotfiles,
  type OmniBarConfig,
  type ShortcutOverrides,
  type WallpaperConfig,
  type WidgetId,
} from '@/schemas/dotfiles-defaults';
import {
  createDebouncedStorage,
  subscribeCrossTabStorage,
} from '@/stores/debounced-storage';
import {
  createDesktopWidgetSlice,
  type DesktopWidgetSlice,
  defaultSizeForWidget,
  makeSliceId,
} from '@/stores/slices/desktop-widget-slice';
import {
  createDeveloperSlice,
  type DeveloperSlice,
} from '@/stores/slices/developer-slice';
import {
  createThemeStyleSlice,
  syncThemeSideEffects,
  type ThemeStyleSlice,
} from '@/stores/slices/theme-style-slice';
import {
  createWallpaperSlice,
  type WallpaperSlice,
} from '@/stores/slices/wallpaper-slice';
import { applyAndPersistTheme } from '@/themes/apply-theme';

export const L2_STORAGE_KEY = 'omt:l2:settings';

const storageController = createDebouncedStorage(300);

export function flushSettingsStorage(): Promise<void> {
  return storageController.flush();
}

export interface SettingsState
  extends OhMyTabDotfiles,
    ThemeStyleSlice,
    WallpaperSlice,
    DeveloperSlice,
    DesktopWidgetSlice {
  developer: DeveloperOptions;
  ecosystem: EcosystemEndpoints;
  omnibar: OmniBarConfig;
  shortcuts: ShortcutOverrides;
  setLocale: (locale: LocalePreference) => void;
  applyWorkspacePreset: (patch: {
    theme: Partial<DotfilesThemeConfig>;
    wallpaper?: Partial<WallpaperConfig>;
    enabledWidgets?: WidgetId[];
  }) => void;
  getDotfilesSnapshot: () => OhMyTabDotfiles;
  exportDotfilesJson: () => string;
  applyImportedDotfiles: (data: OhMyTabDotfiles) => void;
  resetDefaults: () => void;
}

function mergeThemeWithDefaults(
  rawTheme: Partial<DotfilesThemeConfig> | undefined,
): DotfilesThemeConfig {
  return {
    ...DEFAULT_DOTFILES.theme,
    ...(rawTheme ?? {}),
    tokenOverrides: { ...(rawTheme?.tokenOverrides ?? {}) },
    elementStyles: Array.isArray(rawTheme?.elementStyles) ? rawTheme.elementStyles : [],
  };
}

function mergeWallpaperWithDefaults(
  rawWallpaper: Partial<WallpaperConfig> | undefined,
): WallpaperConfig {
  return {
    ...DEFAULT_WALLPAPER_CONFIG,
    ...(rawWallpaper ?? {}),
    focalPoint: rawWallpaper?.focalPoint
      ? { ...rawWallpaper.focalPoint }
      : { x: 50, y: 50 },
    showcase: {
      ...DEFAULT_WALLPAPER_SHOWCASE,
      ...(rawWallpaper?.showcase ?? {}),
    },
    modeLink: {
      ...DEFAULT_WALLPAPER_MODE_LINK,
      ...(rawWallpaper?.modeLink ?? {}),
      ...(rawWallpaper?.modeLink?.light
        ? {
            light: {
              ...rawWallpaper.modeLink.light,
              ...(rawWallpaper.modeLink.light.packProperties
                ? { packProperties: { ...rawWallpaper.modeLink.light.packProperties } }
                : {}),
            },
          }
        : {}),
      ...(rawWallpaper?.modeLink?.dark
        ? {
            dark: {
              ...rawWallpaper.modeLink.dark,
              ...(rawWallpaper.modeLink.dark.packProperties
                ? { packProperties: { ...rawWallpaper.modeLink.dark.packProperties } }
                : {}),
            },
          }
        : {}),
    },
  };
}

function mergeDeveloperWithDefaults(
  rawDev: Partial<DeveloperOptions> | undefined,
): DeveloperOptions {
  return {
    ...DEFAULT_DEVELOPER_OPTIONS,
    ...(rawDev ?? {}),
  };
}

function mergeEcosystemWithDefaults(
  rawEco: Partial<EcosystemEndpoints> | undefined,
): EcosystemEndpoints {
  return {
    ...DEFAULT_ECOSYSTEM_ENDPOINTS,
    ...(rawEco ?? {}),
    lanAllowlist: Array.isArray(rawEco?.lanAllowlist) ? rawEco.lanAllowlist : [],
    federatedCatalogUrls: Array.isArray(rawEco?.federatedCatalogUrls)
      ? rawEco.federatedCatalogUrls
      : [],
  };
}

function mergeDockWithDefaults(
  rawDock: Partial<OhMyTabDotfiles['layout']['dock']> | undefined,
) {
  return {
    ...DEFAULT_DOCK_CONFIG,
    ...(rawDock ?? {}),
    items: Array.isArray(rawDock?.items)
      ? [...rawDock.items]
      : [...DEFAULT_DOCK_CONFIG.items],
  };
}

function extractDotfiles(state: SettingsState): OhMyTabDotfiles {
  return {
    version: 2,
    locale: state.locale,
    ...(state.registryBaseUrl ? { registryBaseUrl: state.registryBaseUrl } : {}),
    theme: state.theme,
    wallpaper: state.wallpaper,
    bgm: state.bgm,
    developer: state.developer,
    ecosystem: state.ecosystem,
    defaultEngine: state.defaultEngine,
    searchEngines: state.searchEngines,
    omnibar: state.omnibar,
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
    shortcuts: state.shortcuts,
  };
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      version: 2,
      locale: DEFAULT_DOTFILES.locale,
      ...createThemeStyleSlice(set),
      ...createWallpaperSlice(set),
      ...createDeveloperSlice(set),
      ...createDesktopWidgetSlice(set, get),

      setLocale: (locale) => {
        persistLocaleL1(locale);
        set({ locale });
      },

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
                    id: makeSliceId('dw'),
                    kind: 'declarative',
                    widgetId: mapLegacyWidgetIdToCore(widgetId),
                    source: 'builtin',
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
        const nextTheme = mergeThemeWithDefaults(data.theme);
        syncThemeSideEffects(nextTheme);
        set({
          ...data,
          theme: nextTheme,
          wallpaper: mergeWallpaperWithDefaults(data.wallpaper),
          bgm: { ...DEFAULT_BGM_CONFIG, ...data.bgm },
          developer: mergeDeveloperWithDefaults(data.developer),
          ecosystem: mergeEcosystemWithDefaults(data.ecosystem),
          omnibar: { ...DEFAULT_OMNIBAR_CONFIG, ...(data.omnibar ?? {}) },
          shortcuts: { ...(data.shortcuts ?? {}) },
          layout: {
            ...data.layout,
            dock: mergeDockWithDefaults(data.layout.dock),
          },
        });
      },

      resetDefaults: () => {
        const nextTheme = mergeThemeWithDefaults(DEFAULT_DOTFILES.theme);
        syncThemeSideEffects(nextTheme);
        set({
          ...DEFAULT_DOTFILES,
          registryBaseUrl: undefined,
          theme: nextTheme,
          wallpaper: mergeWallpaperWithDefaults(DEFAULT_DOTFILES.wallpaper),
          bgm: { ...DEFAULT_BGM_CONFIG },
          developer: mergeDeveloperWithDefaults(DEFAULT_DEVELOPER_OPTIONS),
          ecosystem: mergeEcosystemWithDefaults(DEFAULT_ECOSYSTEM_ENDPOINTS),
          omnibar: { ...DEFAULT_OMNIBAR_CONFIG },
          shortcuts: {},
        });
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
          theme: mergeThemeWithDefaults(
            raw.theme as Partial<DotfilesThemeConfig> | undefined,
          ),
          wallpaper: mergeWallpaperWithDefaults(
            raw.wallpaper as Partial<WallpaperConfig> | undefined,
          ),
          bgm: {
            ...DEFAULT_BGM_CONFIG,
            ...((raw.bgm as Partial<BgmConfig> | undefined) ?? {}),
          },
          developer: mergeDeveloperWithDefaults(
            raw.developer as Partial<DeveloperOptions> | undefined,
          ),
          ecosystem: mergeEcosystemWithDefaults(
            raw.ecosystem as Partial<EcosystemEndpoints> | undefined,
          ),
          omnibar: {
            ...DEFAULT_OMNIBAR_CONFIG,
            ...((raw.omnibar as Partial<OmniBarConfig> | undefined) ?? {}),
          },
          shortcuts: { ...(raw.shortcuts as OhMyTabDotfiles['shortcuts']) },
          layout: {
            zenMode: rawLayout?.zenMode ?? DEFAULT_DOTFILES.layout.zenMode,
            useFavicons: rawLayout?.useFavicons ?? DEFAULT_DOTFILES.layout.useFavicons,
            desktopItems,
            dock: mergeDockWithDefaults(rawLayout?.dock),
            showOmniBar: rawLayout?.showOmniBar ?? true,
            showFooter: rawLayout?.showFooter ?? true,
            footerText:
              typeof rawLayout?.footerText === 'string' ? rawLayout.footerText : '',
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
    const nextTheme = incoming.theme
      ? mergeThemeWithDefaults(incoming.theme)
      : prev.theme;
    const nextWallpaper = incoming.wallpaper
      ? mergeWallpaperWithDefaults(incoming.wallpaper)
      : prev.wallpaper;
    const nextDeveloper = incoming.developer
      ? mergeDeveloperWithDefaults(incoming.developer)
      : prev.developer;
    const nextEcosystem = incoming.ecosystem
      ? mergeEcosystemWithDefaults(incoming.ecosystem)
      : prev.ecosystem;
    const nextLayout = incoming.layout
      ? {
          ...prev.layout,
          ...incoming.layout,
          desktopItems: Array.isArray(incoming.layout.desktopItems)
            ? incoming.layout.desktopItems
            : prev.layout.desktopItems,
          dock: incoming.layout.dock ?? prev.layout.dock ?? DEFAULT_DOCK_CONFIG,
        }
      : prev.layout;

    useSettingsStore.setState({
      ...incoming,
      theme: nextTheme,
      wallpaper: nextWallpaper,
      developer: nextDeveloper,
      ecosystem: nextEcosystem,
      omnibar: incoming.omnibar
        ? { ...DEFAULT_OMNIBAR_CONFIG, ...prev.omnibar, ...incoming.omnibar }
        : prev.omnibar,
      shortcuts: incoming.shortcuts ?? prev.shortcuts,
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
