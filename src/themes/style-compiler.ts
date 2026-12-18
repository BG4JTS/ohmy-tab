import type {
  DotfilesThemeConfig,
  ElementStyleRule,
  ThemeTokenOverrides,
} from '@/schemas/dotfiles-defaults';
import {
  isValidCssPropertyName,
  sanitizeCssValue,
  sanitizeCustomCss,
} from './css-sanitizer';
import type { OmtPartId } from './omt-parts';
import {
  ALL_STYLE_TOKEN_VARS,
  type CoreThemeCssVar,
  type ResolvedColorMode,
  type StyleTokenVar,
  THEME_CSS_VARS,
  type ThemeCssVar,
  type ThemeTokens,
  type TokenOverrideScope,
} from './types';

export type ElementStyleScope = 'part' | 'widget-type' | 'item';
export type ElementPseudoState = 'default' | ':hover' | ':focus-within' | ':active';

export interface ParsedElementRuleMeta {
  scope: ElementStyleScope;
  targetId?: string;
  pseudo: ElementPseudoState;
  mode: TokenOverrideScope;
}

export interface CompiledStyleResult {
  effectiveTokens: ThemeTokens;
  effectiveOverrides: Record<string, string>;
  elementCss: string;
  sanitizedCustomCss: string;
  compiledCss: string;
  hasOverrides: boolean;
}

const VALID_STYLE_TOKEN_SET: ReadonlySet<string> = new Set(ALL_STYLE_TOKEN_VARS);
const CORE_TOKEN_SET: ReadonlySet<string> = new Set(THEME_CSS_VARS);
const SAFE_ATTR_VALUE_RE = /^[a-zA-Z0-9_-]{1,64}$/;
const CHROME_GUARD = ':not([data-omt-chrome="true"]):not([data-omt-protected="true"])';

const SCOPE_ORDER: Record<ElementStyleScope, number> = {
  part: 0,
  'widget-type': 1,
  item: 2,
};

export function encodeScopedTokenKey(
  token: StyleTokenVar,
  scope: TokenOverrideScope = 'all',
): ThemeCssVar {
  if (scope === 'light') return `light:${token}`;
  if (scope === 'dark') return `dark:${token}`;
  return token;
}

export function parseScopedTokenKey(
  rawKey: string,
): { scope: TokenOverrideScope; token: StyleTokenVar } | null {
  if (rawKey.startsWith('light:')) {
    const token = rawKey.slice(6);
    if (VALID_STYLE_TOKEN_SET.has(token)) {
      return { scope: 'light', token: token as StyleTokenVar };
    }
    return null;
  }
  if (rawKey.startsWith('dark:')) {
    const token = rawKey.slice(5);
    if (VALID_STYLE_TOKEN_SET.has(token)) {
      return { scope: 'dark', token: token as StyleTokenVar };
    }
    return null;
  }
  if (VALID_STYLE_TOKEN_SET.has(rawKey)) {
    return { scope: 'all', token: rawKey as StyleTokenVar };
  }
  return null;
}

/**
 * Tier 3 (`all`) + Tier 4 (`light|dark`) token override resolution.
 * Mode-specific overrides always take precedence over `all`-scope overrides.
 */
export function resolveEffectiveTokenOverrides(
  overrides: ThemeTokenOverrides | undefined,
  resolvedMode: ResolvedColorMode,
): Record<string, string> {
  if (!overrides) return {};

  const allTier: Record<string, string> = {};
  const modeTier: Record<string, string> = {};

  for (const [rawKey, rawVal] of Object.entries(overrides)) {
    if (typeof rawVal !== 'string') continue;
    const parsed = parseScopedTokenKey(rawKey);
    if (!parsed) continue;
    const safeVal = sanitizeCssValue(rawVal);
    if (!safeVal) continue;

    if (parsed.scope === 'all') {
      allTier[parsed.token] = safeVal;
    } else if (parsed.scope === resolvedMode) {
      modeTier[parsed.token] = safeVal;
    }
  }

  return { ...allTier, ...modeTier };
}

export function mergeEffectiveTokens(
  baseTokens: ThemeTokens,
  effectiveOverrides: Record<string, string>,
): ThemeTokens {
  const merged: ThemeTokens = { ...baseTokens };
  for (const [key, value] of Object.entries(effectiveOverrides)) {
    if (CORE_TOKEN_SET.has(key)) {
      merged[key as CoreThemeCssVar] = value;
    }
  }
  return merged;
}

/**
 * Encodes structured L2 targeting metadata into `ElementStyleRule.selector`
 * using a clean, human-readable CSS selector string compatible with Valibot.
 */
export function buildElementRuleSelector(params: {
  part: OmtPartId;
  scope?: ElementStyleScope;
  targetId?: string;
  pseudo?: ElementPseudoState;
  mode?: TokenOverrideScope;
}): string {
  const scope = params.scope ?? 'part';
  const pseudo = params.pseudo ?? 'default';
  const mode = params.mode ?? 'all';
  const safeId =
    params.targetId && SAFE_ATTR_VALUE_RE.test(params.targetId)
      ? params.targetId
      : undefined;

  const modePrefix = mode === 'all' ? '' : `:root[data-mode="${mode}"] `;
  const partAttr = `[data-omt-part="${params.part}"]`;
  const pseudoSuffix = pseudo === 'default' ? '' : pseudo;

  if (scope === 'item' && safeId) {
    return `${modePrefix}[data-omt-item-id="${safeId}"]${partAttr}${pseudoSuffix}`;
  }
  if (scope === 'widget-type' && safeId) {
    return `${modePrefix}[data-omt-widget-id="${safeId}"]${partAttr}${pseudoSuffix}`;
  }
  return `${modePrefix}${partAttr}${pseudoSuffix}`;
}

export function parseElementRuleSelector(
  rule: ElementStyleRule,
): ParsedElementRuleMeta {
  const raw = rule.selector?.trim() ?? '';
  let mode: TokenOverrideScope = 'all';
  if (raw.includes('data-mode="light"')) mode = 'light';
  else if (raw.includes('data-mode="dark"')) mode = 'dark';

  let pseudo: ElementPseudoState = 'default';
  if (raw.endsWith(':focus-within')) pseudo = ':focus-within';
  else if (raw.endsWith(':hover')) pseudo = ':hover';
  else if (raw.endsWith(':active')) pseudo = ':active';

  const itemMatch = /\[data-omt-item-id="([a-zA-Z0-9_-]{1,64})"\]/.exec(raw);
  if (itemMatch?.[1]) {
    return { scope: 'item', targetId: itemMatch[1], pseudo, mode };
  }

  const widgetMatch = /\[data-omt-widget-id="([a-zA-Z0-9_-]{1,64})"\]/.exec(raw);
  if (widgetMatch?.[1]) {
    return { scope: 'widget-type', targetId: widgetMatch[1], pseudo, mode };
  }

  return { scope: 'part', pseudo, mode };
}

function compileRuleSelector(
  rule: ElementStyleRule,
  meta: ParsedElementRuleMeta,
): string {
  const modePrefix = meta.mode === 'all' ? '' : `:root[data-mode="${meta.mode}"] `;
  const partAttr = `[data-omt-part="${rule.part}"]`;
  const pseudoSuffix = meta.pseudo === 'default' ? '' : meta.pseudo;

  if (meta.scope === 'item' && meta.targetId) {
    return `${modePrefix}[data-omt-item-id="${meta.targetId}"] ${partAttr}${CHROME_GUARD}${pseudoSuffix}, ${modePrefix}[data-omt-item-id="${meta.targetId}"]${partAttr}${CHROME_GUARD}${pseudoSuffix}`;
  }

  if (meta.scope === 'widget-type' && meta.targetId) {
    return `${modePrefix}[data-omt-widget-id="${meta.targetId}"] ${partAttr}${CHROME_GUARD}${pseudoSuffix}, ${modePrefix}[data-omt-widget-id="${meta.targetId}"]${partAttr}${CHROME_GUARD}${pseudoSuffix}`;
  }

  return `${modePrefix}${partAttr}${CHROME_GUARD}${pseudoSuffix}`;
}

/**
 * Tier 5: Compiles L2 `elementStyles` deterministically ordered
 * `part < widget-type < item`, always guarded by `:not([data-omt-chrome="true"])`.
 */
export function compileElementStyleRules(
  rules: readonly ElementStyleRule[] | undefined,
  resolvedMode?: ResolvedColorMode,
): string {
  if (!rules || rules.length === 0) return '';

  const indexed = rules
    .map((rule, index) => ({
      rule,
      index,
      meta: parseElementRuleSelector(rule),
    }))
    .filter(({ rule, meta }) => {
      if (rule.enabled === false) return false;
      if (resolvedMode && meta.mode !== 'all' && meta.mode !== resolvedMode) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const diff = SCOPE_ORDER[a.meta.scope] - SCOPE_ORDER[b.meta.scope];
      return diff !== 0 ? diff : a.index - b.index;
    });

  const blocks: string[] = [];

  for (const { rule, meta } of indexed) {
    const declarations: string[] = [];
    for (const [prop, rawVal] of Object.entries(rule.styles)) {
      if (!isValidCssPropertyName(prop)) continue;
      const safeVal = sanitizeCssValue(rawVal);
      if (!safeVal) continue;
      declarations.push(`  ${prop.trim()}: ${safeVal};`);
    }
    if (declarations.length === 0) continue;

    const selector = compileRuleSelector(rule, meta);
    blocks.push(`${selector} {\n${declarations.join('\n')}\n}`);
  }

  return blocks.join('\n\n');
}

/**
 * Compiles the full 6-tier deterministic style cascade:
 * 1. globals.css + tokens-slots.css
 * 2. paradigm base tokens (`baseTokens`)
 * 3. `tokenOverrides[all]`
 * 4. `tokenOverrides[light|dark]`
 * 5. `elementStyles` (`part < widget-type < item`, chrome-guarded)
 * 6. `customCss` (sanitized)
 */
export function compileStyleSheet(
  baseTokens: ThemeTokens,
  config: Pick<DotfilesThemeConfig, 'tokenOverrides' | 'elementStyles' | 'customCss'>,
  resolvedMode: ResolvedColorMode,
): CompiledStyleResult {
  const effectiveOverrides = resolveEffectiveTokenOverrides(
    config.tokenOverrides,
    resolvedMode,
  );
  const effectiveTokens = mergeEffectiveTokens(baseTokens, effectiveOverrides);
  const elementCss = compileElementStyleRules(config.elementStyles, resolvedMode);
  const sanitizedCustomCss = sanitizeCustomCss(config.customCss);

  const parts: string[] = [];
  if (elementCss) parts.push(elementCss);
  if (sanitizedCustomCss.trim()) parts.push(sanitizedCustomCss);
  const compiledCss = parts.join('\n\n');

  const hasOverrides =
    Object.keys(effectiveOverrides).length > 0 || compiledCss.trim().length > 0;

  return {
    effectiveTokens,
    effectiveOverrides,
    elementCss,
    sanitizedCustomCss,
    compiledCss,
    hasOverrides,
  };
}
