import * as v from 'valibot';
import { OMT_PARTS } from '@/themes/omt-parts';
import { THEME_CSS_VARS, type ThemeCssVar } from '@/themes/types';
import {
  FORBIDDEN_CONFIG_KEYS,
  MAX_CUSTOM_CSS_LENGTH,
  type StylePackDocument,
} from './dotfiles-defaults';
import { HexColorSchema } from './widgets-and-dev';

export {
  type DotfilesThemeConfig,
  type ElementStyleRule,
  MAX_CUSTOM_CSS_LENGTH,
  type StylePackDocument,
  type ThemeTokenOverrides,
} from './dotfiles-defaults';

const THEME_CSS_VAR_SET: ReadonlySet<string> = new Set(THEME_CSS_VARS);
const CSS_PROP_KEY_REGEX = /^(?:--omt-[a-z0-9-]{1,48}|[a-z][a-z-]{1,47})$/;
const UNSAFE_CSS_VALUE_REGEX =
  /(?:<\/style|@import|url\s*\(|expression\s*\(|javascript:|behavior\s*:|[{};])/i;

export function isSafeCssValue(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 256) return false;
  return !UNSAFE_CSS_VALUE_REGEX.test(trimmed);
}

const SafeCssValueSchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(1),
  v.maxLength(256),
  v.check(isSafeCssValue, 'Unsafe or invalid CSS value'),
);

export const ThemeTokenOverridesSchema = v.pipe(
  v.unknown(),
  v.check((val): val is Record<string, unknown> => {
    if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
    const keys = Object.keys(val as Record<string, unknown>);
    if (keys.length > THEME_CSS_VARS.length) return false;
    return keys.every((k) => !FORBIDDEN_CONFIG_KEYS.has(k) && THEME_CSS_VAR_SET.has(k));
  }, 'Token overrides must only reference valid --omt-* theme variables'),
  v.record(
    v.picklist(THEME_CSS_VARS as unknown as [ThemeCssVar, ...ThemeCssVar[]]),
    SafeCssValueSchema,
  ),
);

const ElementStyleMapSchema = v.pipe(
  v.unknown(),
  v.check((val): val is Record<string, unknown> => {
    if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
    const keys = Object.keys(val as Record<string, unknown>);
    if (keys.length > 32) return false;
    return keys.every(
      (k) => !FORBIDDEN_CONFIG_KEYS.has(k) && CSS_PROP_KEY_REGEX.test(k),
    );
  }, 'Invalid CSS property key in element style rule'),
  v.record(
    v.pipe(
      v.string(),
      v.check(
        (k) => !FORBIDDEN_CONFIG_KEYS.has(k) && CSS_PROP_KEY_REGEX.test(k),
        'Invalid CSS property name',
      ),
    ),
    SafeCssValueSchema,
  ),
);

export const ElementStyleRuleSchema = v.object({
  id: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(64)),
  part: v.picklist(OMT_PARTS),
  selector: v.optional(
    v.pipe(
      v.string(),
      v.trim(),
      v.maxLength(160),
      v.check(
        (val) => !/[{};<>]/.test(val),
        'Selector cannot contain braces, semicolons, or HTML brackets',
      ),
    ),
  ),
  label: v.optional(v.pipe(v.string(), v.trim(), v.maxLength(64))),
  enabled: v.optional(v.boolean(), true),
  styles: ElementStyleMapSchema,
});

export const ThemeConfigSchema = v.object({
  paradigm: v.picklist(['zen-bento', 'material-you-m3', 'terminal-mono']),
  mode: v.picklist(['system', 'light', 'dark']),
  seedColor: HexColorSchema,
  m3Variant: v.picklist(['tonal-spot', 'vibrant', 'expressive', 'monochrome']),
  fontFamily: v.optional(v.picklist(['sans', 'serif', 'mono']), 'sans'),
  tokenOverrides: v.optional(ThemeTokenOverridesSchema, {}),
  elementStyles: v.optional(
    v.pipe(v.array(ElementStyleRuleSchema), v.maxLength(64)),
    [],
  ),
  customCss: v.pipe(v.string(), v.maxLength(MAX_CUSTOM_CSS_LENGTH)),
});

export const StylePackDocumentSchema = v.object({
  format: v.literal('omt-style1'),
  version: v.literal(1),
  id: v.optional(v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(64))),
  name: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(64)),
  author: v.optional(v.pipe(v.string(), v.trim(), v.maxLength(64))),
  description: v.optional(v.pipe(v.string(), v.trim(), v.maxLength(240))),
  createdAt: v.optional(v.number()),
  theme: ThemeConfigSchema,
});

export type ParseStylePackResult =
  | { ok: true; data: StylePackDocument }
  | { ok: false; error: string };

const STYLE_PACK_PREFIX = 'omt-style1:';

export function parseStylePackJson(raw: string): ParseStylePackResult {
  const trimmed = raw.trim();
  if (trimmed.startsWith(STYLE_PACK_PREFIX)) {
    return decodeStylePackCode(trimmed);
  }

  let parsedUnknown: unknown;
  try {
    parsedUnknown = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: 'Invalid style pack JSON syntax.' };
  }

  const result = v.safeParse(StylePackDocumentSchema, parsedUnknown);
  if (!result.success) {
    const firstIssue = result.issues[0];
    const pathLabel = firstIssue.path?.map((segment) => String(segment.key)).join('.');
    return {
      ok: false,
      error: pathLabel ? `${pathLabel}: ${firstIssue.message}` : firstIssue.message,
    };
  }

  return { ok: true, data: result.output };
}

export function encodeStylePackCode(pack: StylePackDocument): string {
  const json = JSON.stringify(pack);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  const base64 = btoa(binary)
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
  return `${STYLE_PACK_PREFIX}${base64}`;
}

export function decodeStylePackCode(code: string): ParseStylePackResult {
  const trimmed = code.trim();
  if (!trimmed.startsWith(STYLE_PACK_PREFIX)) {
    return { ok: false, error: 'Invalid style pack prefix (expected omt-style1:).' };
  }
  try {
    const payload = trimmed
      .slice(STYLE_PACK_PREFIX.length)
      .replaceAll('-', '+')
      .replaceAll('_', '/');
    const padded = payload + '='.repeat((4 - (payload.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    return parseStylePackJson(json);
  } catch {
    return { ok: false, error: 'Corrupted style pack share code.' };
  }
}
