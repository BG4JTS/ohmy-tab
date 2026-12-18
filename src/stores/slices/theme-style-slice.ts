import {
  DEFAULT_DOTFILES,
  type DotfilesThemeConfig,
  type ElementStyleRule,
  MAX_CUSTOM_CSS_LENGTH,
  type StylePackDocument,
  type ThemeTokenOverrides,
} from '@/schemas/dotfiles-defaults';
import { applyAndPersistTheme } from '@/themes/apply-theme';
import type {
  ColorMode,
  FontFamilyPreference,
  M3Variant,
  ThemeCssVar,
  ThemeParadigm,
} from '@/themes/types';

const UNSAFE_CSS_VALUE_RE =
  /(?:<\/style|@import|url\s*\(|expression\s*\(|javascript:|behavior\s*:|[{};])/i;

export interface ThemeStyleSlice {
  theme: DotfilesThemeConfig;
  setParadigm: (paradigm: ThemeParadigm) => void;
  setColorMode: (mode: ColorMode) => void;
  setSeedColor: (seedColor: string) => void;
  setM3Variant: (variant: M3Variant) => void;
  setFontFamily: (fontFamily: FontFamilyPreference) => void;
  setCustomCss: (customCss: string) => void;
  applyThemePatch: (patch: Partial<DotfilesThemeConfig>) => void;
  setTokenOverride: (token: ThemeCssVar, value: string | null) => void;
  setTokenOverrides: (overrides: ThemeTokenOverrides) => void;
  resetTokenOverrides: () => void;
  upsertElementStyle: (rule: ElementStyleRule) => void;
  removeElementStyle: (id: string) => void;
  toggleElementStyle: (id: string, enabled?: boolean) => void;
  clearElementStyles: () => void;
  applyStylePack: (pack: StylePackDocument) => void;
}

export function syncThemeSideEffects(
  nextTheme: DotfilesThemeConfig,
): DotfilesThemeConfig {
  applyAndPersistTheme(nextTheme);
  return nextTheme;
}

function sanitizeTokenOverrides(overrides: ThemeTokenOverrides): ThemeTokenOverrides {
  const cleaned: ThemeTokenOverrides = {};
  for (const [key, raw] of Object.entries(overrides)) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (!trimmed || trimmed.length > 256 || UNSAFE_CSS_VALUE_RE.test(trimmed)) continue;
    cleaned[key as ThemeCssVar] = trimmed;
  }
  return cleaned;
}

type SetThemeSlice = (
  partial:
    | Partial<ThemeStyleSlice>
    | ((state: ThemeStyleSlice) => Partial<ThemeStyleSlice>),
) => void;

export function createThemeStyleSlice(set: SetThemeSlice): ThemeStyleSlice {
  return {
    theme: {
      ...DEFAULT_DOTFILES.theme,
      tokenOverrides: {},
      elementStyles: [],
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
        theme: syncThemeSideEffects({
          ...state.theme,
          customCss: customCss.slice(0, MAX_CUSTOM_CSS_LENGTH),
        }),
      })),

    applyThemePatch: (patch) =>
      set((state) => ({
        theme: syncThemeSideEffects({
          ...state.theme,
          ...patch,
          customCss:
            patch.customCss !== undefined
              ? patch.customCss.slice(0, MAX_CUSTOM_CSS_LENGTH)
              : state.theme.customCss,
        }),
      })),

    setTokenOverride: (token, value) =>
      set((state) => {
        const current = { ...(state.theme.tokenOverrides ?? {}) };
        if (value === null || value.trim() === '') {
          delete current[token];
        } else {
          const trimmed = value.trim();
          if (trimmed.length > 256 || UNSAFE_CSS_VALUE_RE.test(trimmed)) {
            return state;
          }
          current[token] = trimmed;
        }
        return {
          theme: syncThemeSideEffects({
            ...state.theme,
            tokenOverrides: current,
          }),
        };
      }),

    setTokenOverrides: (overrides) =>
      set((state) => ({
        theme: syncThemeSideEffects({
          ...state.theme,
          tokenOverrides: sanitizeTokenOverrides(overrides),
        }),
      })),

    resetTokenOverrides: () =>
      set((state) => ({
        theme: syncThemeSideEffects({
          ...state.theme,
          tokenOverrides: {},
        }),
      })),

    upsertElementStyle: (rule) =>
      set((state) => {
        const list = state.theme.elementStyles ?? [];
        const exists = list.some((r) => r.id === rule.id);
        const nextList = exists
          ? list.map((r) => (r.id === rule.id ? { ...rule } : r))
          : [...list, { ...rule }].slice(0, 64);
        return {
          theme: syncThemeSideEffects({
            ...state.theme,
            elementStyles: nextList,
          }),
        };
      }),

    removeElementStyle: (id) =>
      set((state) => ({
        theme: syncThemeSideEffects({
          ...state.theme,
          elementStyles: (state.theme.elementStyles ?? []).filter((r) => r.id !== id),
        }),
      })),

    toggleElementStyle: (id, enabled) =>
      set((state) => ({
        theme: syncThemeSideEffects({
          ...state.theme,
          elementStyles: (state.theme.elementStyles ?? []).map((r) =>
            r.id === id ? { ...r, enabled: enabled ?? !(r.enabled ?? true) } : r,
          ),
        }),
      })),

    clearElementStyles: () =>
      set((state) => ({
        theme: syncThemeSideEffects({
          ...state.theme,
          elementStyles: [],
        }),
      })),

    applyStylePack: (pack) =>
      set((state) => ({
        theme: syncThemeSideEffects({
          ...state.theme,
          ...pack.theme,
          tokenOverrides: sanitizeTokenOverrides(pack.theme.tokenOverrides ?? {}),
          elementStyles: (pack.theme.elementStyles ?? []).slice(0, 64),
          customCss: pack.theme.customCss.slice(0, MAX_CUSTOM_CSS_LENGTH),
        }),
      })),
  };
}
