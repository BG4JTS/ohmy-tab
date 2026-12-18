import {
  DEFAULT_DOTFILES,
  type DotfilesThemeConfig,
  type ElementStyleRule,
  MAX_CUSTOM_CSS_LENGTH,
  type StylePackDocument,
  type ThemeTokenOverrides,
} from '@/schemas/dotfiles-defaults';
import { applyAndPersistTheme } from '@/themes/apply-theme';
import {
  isValidCssPropertyName,
  sanitizeCssValue,
  sanitizeCustomCss,
} from '@/themes/css-sanitizer';
import { encodeScopedTokenKey, parseScopedTokenKey } from '@/themes/style-compiler';
import type {
  ColorMode,
  FontFamilyPreference,
  M3Variant,
  StyleTokenVar,
  ThemeCssVar,
  ThemeParadigm,
  TokenOverrideScope,
} from '@/themes/types';

export interface ThemeStyleSlice {
  theme: DotfilesThemeConfig;
  setParadigm: (paradigm: ThemeParadigm) => void;
  setColorMode: (mode: ColorMode) => void;
  setSeedColor: (seedColor: string) => void;
  setM3Variant: (variant: M3Variant) => void;
  setFontFamily: (fontFamily: FontFamilyPreference) => void;
  setCustomCss: (customCss: string) => void;
  applyThemePatch: (patch: Partial<DotfilesThemeConfig>) => void;
  setTokenOverride: (
    token: ThemeCssVar,
    value: string | null,
    scope?: TokenOverrideScope,
  ) => void;
  setTokenOverrides: (overrides: ThemeTokenOverrides) => void;
  resetTokenOverrides: (
    tokens?: readonly StyleTokenVar[],
    scope?: TokenOverrideScope,
  ) => void;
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
    if (!parseScopedTokenKey(key)) continue;
    const safeVal = sanitizeCssValue(raw);
    if (!safeVal) continue;
    cleaned[key as ThemeCssVar] = safeVal;
  }
  return cleaned;
}

function sanitizeElementRule(rule: ElementStyleRule): ElementStyleRule {
  const cleanedStyles: Record<string, string> = {};
  for (const [prop, val] of Object.entries(rule.styles)) {
    if (!isValidCssPropertyName(prop)) continue;
    const safeVal = sanitizeCssValue(val);
    if (!safeVal) continue;
    cleanedStyles[prop.trim()] = safeVal;
  }
  return {
    ...rule,
    styles: cleanedStyles,
  };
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

    setTokenOverride: (token, value, scope) =>
      set((state) => {
        const parsed = parseScopedTokenKey(token);
        if (!parsed) return state;
        const resolvedKey = scope ? encodeScopedTokenKey(parsed.token, scope) : token;
        const current = { ...(state.theme.tokenOverrides ?? {}) };
        if (value === null || value.trim() === '') {
          delete current[resolvedKey];
        } else {
          const safeVal = sanitizeCssValue(value);
          if (!safeVal) return state;
          current[resolvedKey] = safeVal;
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

    resetTokenOverrides: (tokens, scope) =>
      set((state) => {
        if (!tokens && !scope) {
          return {
            theme: syncThemeSideEffects({
              ...state.theme,
              tokenOverrides: {},
            }),
          };
        }
        const current = { ...(state.theme.tokenOverrides ?? {}) };
        const tokenSet = tokens ? new Set<string>(tokens) : null;
        for (const key of Object.keys(current)) {
          const parsed = parseScopedTokenKey(key);
          if (!parsed) continue;
          const matchesToken = !tokenSet || tokenSet.has(parsed.token);
          const matchesScope = !scope || parsed.scope === scope;
          if (matchesToken && matchesScope) {
            delete current[key as ThemeCssVar];
          }
        }
        return {
          theme: syncThemeSideEffects({
            ...state.theme,
            tokenOverrides: current,
          }),
        };
      }),

    upsertElementStyle: (rule) =>
      set((state) => {
        const sanitized = sanitizeElementRule(rule);
        const list = state.theme.elementStyles ?? [];
        const exists = list.some((r) => r.id === sanitized.id);
        const nextList = exists
          ? list.map((r) => (r.id === sanitized.id ? sanitized : r))
          : [...list, sanitized].slice(0, 64);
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
          elementStyles: (pack.theme.elementStyles ?? [])
            .slice(0, 64)
            .map(sanitizeElementRule),
          customCss: sanitizeCustomCss(pack.theme.customCss),
        }),
      })),
  };
}
