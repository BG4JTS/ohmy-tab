import {
  DEFAULT_LOCALE,
  isSupportedLocale,
  type LocalePreference,
  matchBcp47Locale,
  type ResolvedLocale,
} from './registry';

export type { LocalePreference, ResolvedLocale };

export const L1_LOCALE_KEY = 'omt:l1:locale';

export function resolveLocale(pref: LocalePreference): ResolvedLocale {
  if (pref !== 'auto' && isSupportedLocale(pref)) {
    return pref;
  }
  if (typeof localStorage !== 'undefined') {
    try {
      const cached = localStorage.getItem(L1_LOCALE_KEY);
      if (cached && isSupportedLocale(cached)) {
        return cached;
      }
    } catch {
      // Ignore storage restrictions
    }
  }
  if (typeof navigator !== 'undefined' && navigator.language) {
    return matchBcp47Locale(navigator.language);
  }
  return DEFAULT_LOCALE;
}

export function persistLocaleL1(pref: LocalePreference): void {
  if (typeof localStorage === 'undefined') return;
  try {
    if (pref === 'auto') {
      localStorage.removeItem(L1_LOCALE_KEY);
    } else {
      localStorage.setItem(L1_LOCALE_KEY, pref);
    }
  } catch {
    // Ignore storage restrictions
  }
}

export function formatNumber(
  value: number,
  locale: ResolvedLocale = DEFAULT_LOCALE,
  options?: Intl.NumberFormatOptions,
): string {
  try {
    return new Intl.NumberFormat(locale, options).format(value);
  } catch {
    return String(value);
  }
}

export function formatRelativeTime(
  value: number,
  unit: Intl.RelativeTimeFormatUnit,
  locale: ResolvedLocale = DEFAULT_LOCALE,
  options?: Intl.RelativeTimeFormatOptions,
): string {
  try {
    return new Intl.RelativeTimeFormat(locale, {
      numeric: 'auto',
      ...options,
    }).format(value, unit);
  } catch {
    return `${value} ${unit}`;
  }
}

export function formatDateTime(
  date: Date | number,
  locale: ResolvedLocale = DEFAULT_LOCALE,
  options?: Intl.DateTimeFormatOptions,
): string {
  try {
    return new Intl.DateTimeFormat(locale, options).format(date);
  } catch {
    return new Date(date).toISOString();
  }
}

function parsePluralForms(body: string): Map<string, string> {
  const forms = new Map<string, string>();
  let idx = 0;
  const len = body.length;

  while (idx < len) {
    while (idx < len && /\s/.test(body[idx] ?? '')) idx += 1;
    if (idx >= len) break;

    const keyStart = idx;
    while (idx < len && !/\s|\{/.test(body[idx] ?? '')) idx += 1;
    const selector = body.slice(keyStart, idx).trim();

    while (idx < len && /\s/.test(body[idx] ?? '')) idx += 1;
    if (body[idx] !== '{') break;

    idx += 1; // skip '{'
    const valStart = idx;
    let depth = 1;
    while (idx < len && depth > 0) {
      const ch = body[idx];
      if (ch === '{') depth += 1;
      else if (ch === '}') depth -= 1;
      if (depth > 0) idx += 1;
    }
    const content = body.slice(valStart, idx);
    if (body[idx] === '}') idx += 1;

    if (selector) {
      forms.set(selector, content);
    }
  }

  return forms;
}

export function formatPlural(
  count: number,
  formsBody: string,
  locale: ResolvedLocale = DEFAULT_LOCALE,
): string {
  const forms = parsePluralForms(formsBody);
  const exactKey = `=${count}`;
  let selected = forms.get(exactKey);

  if (selected === undefined) {
    let category: Intl.LDMLPluralRule = count === 1 ? 'one' : 'other';
    try {
      category = new Intl.PluralRules(locale).select(count);
    } catch {
      // Fallback to simple English rule
    }
    selected = forms.get(category) ?? forms.get('other') ?? '';
  }

  return selected.replaceAll('#', formatNumber(count, locale));
}

function resolvePluralBlocks(
  template: string,
  params: Record<string, string | number>,
  locale: ResolvedLocale,
): string {
  let out = '';
  let i = 0;

  while (i < template.length) {
    const openIdx = template.indexOf('{', i);
    if (openIdx === -1) {
      out += template.slice(i);
      break;
    }

    out += template.slice(i, openIdx);

    // Find matching closing brace for this top-level '{'
    let depth = 1;
    let j = openIdx + 1;
    while (j < template.length && depth > 0) {
      const ch = template[j];
      if (ch === '{') depth += 1;
      else if (ch === '}') depth -= 1;
      j += 1;
    }

    if (depth !== 0) {
      out += template.slice(openIdx);
      break;
    }

    const inner = template.slice(openIdx + 1, j - 1);
    const pluralMatch = /^\s*([a-zA-Z0-9_]+)\s*,\s*plural\s*,([\s\S]*)$/.exec(inner);
    if (pluralMatch) {
      const varName = pluralMatch[1];
      const formsBody = pluralMatch[2] ?? '';
      const rawVal = varName ? params[varName] : undefined;
      const numeric = typeof rawVal === 'number' ? rawVal : Number(rawVal ?? 0);
      out += formatPlural(Number.isFinite(numeric) ? numeric : 0, formsBody, locale);
    } else {
      out += template.slice(openIdx, j);
    }

    i = j;
  }

  return out;
}

export function formatMessage(
  template: string,
  params?: Record<string, string | number>,
  locale: ResolvedLocale = DEFAULT_LOCALE,
): string {
  if (!params) return template;
  let result = template.includes(', plural,')
    ? resolvePluralBlocks(template, params, locale)
    : template;

  for (const [k, v] of Object.entries(params)) {
    result = result.replaceAll(`{${k}}`, String(v));
  }
  return result;
}
