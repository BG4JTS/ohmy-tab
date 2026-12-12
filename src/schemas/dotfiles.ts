import * as v from 'valibot';
import { DEFAULT_THEME_CONFIG } from '@/themes/presets';
import type { ThemeConfig } from '@/themes/types';

export type SearchEngineId = 'google' | 'bing' | 'duckduckgo' | 'github' | 'mdn';

export interface SearchEnginePreset {
  id: SearchEngineId;
  label: string;
  prefix: string;
  searchUrlTemplate: string;
  placeholder: string;
}

export const SEARCH_ENGINES = [
  {
    id: 'google',
    label: 'Google',
    prefix: 'g',
    searchUrlTemplate: 'https://www.google.com/search?q={query}',
    placeholder: 'Search Google or type b / gh / ddg + space...',
  },
  {
    id: 'bing',
    label: 'Bing',
    prefix: 'b',
    searchUrlTemplate: 'https://www.bing.com/search?q={query}',
    placeholder: 'Search Microsoft Bing...',
  },
  {
    id: 'duckduckgo',
    label: 'DuckDuckGo',
    prefix: 'ddg',
    searchUrlTemplate: 'https://duckduckgo.com/?q={query}',
    placeholder: 'Search DuckDuckGo privately...',
  },
  {
    id: 'github',
    label: 'GitHub',
    prefix: 'gh',
    searchUrlTemplate: 'https://github.com/search?q={query}',
    placeholder: 'Search GitHub repositories & code...',
  },
  {
    id: 'mdn',
    label: 'MDN',
    prefix: 'mdn',
    searchUrlTemplate: 'https://developer.mozilla.org/en-US/search?q={query}',
    placeholder: 'Search MDN Web Docs...',
  },
] as const satisfies readonly [SearchEnginePreset, ...SearchEnginePreset[]];

export interface QuickLinkItem {
  id: string;
  title: string;
  url: string;
}

export interface ClockSettings {
  use24Hour: boolean;
  showSeconds: boolean;
}

export interface OhMyTabDotfiles {
  version: 1;
  theme: ThemeConfig;
  defaultEngine: SearchEngineId;
  clock: ClockSettings;
  quickLinks: QuickLinkItem[];
  scratchpad: string;
}

export function isSafeHttpUrl(candidate: string): boolean {
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const HexColorSchema = v.pipe(
  v.string(),
  v.trim(),
  v.regex(/^#[0-9a-fA-F]{6}$/, 'Expected 6-digit hex color (#RRGGBB)'),
);

const SafeUrlSchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(4),
  v.maxLength(2048),
  v.check(isSafeHttpUrl, 'Only valid http:// or https:// URLs are permitted'),
);

export const QuickLinkSchema = v.object({
  id: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(64)),
  title: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(48)),
  url: SafeUrlSchema,
});

export const ThemeConfigSchema = v.object({
  paradigm: v.picklist(['zen-bento', 'material-you-m3']),
  mode: v.picklist(['system', 'light', 'dark']),
  seedColor: HexColorSchema,
  m3Variant: v.picklist(['tonal-spot', 'vibrant', 'expressive', 'monochrome']),
  customCss: v.pipe(v.string(), v.maxLength(16384)),
});

export const DotfilesSchema = v.object({
  version: v.literal(1),
  theme: ThemeConfigSchema,
  defaultEngine: v.picklist(['google', 'bing', 'duckduckgo', 'github', 'mdn']),
  clock: v.object({
    use24Hour: v.boolean(),
    showSeconds: v.boolean(),
  }),
  quickLinks: v.pipe(v.array(QuickLinkSchema), v.maxLength(36)),
  scratchpad: v.pipe(v.string(), v.maxLength(8192)),
});

export const DEFAULT_QUICK_LINKS: QuickLinkItem[] = [
  { id: 'github', title: 'GitHub', url: 'https://github.com' },
  { id: 'mdn', title: 'MDN Docs', url: 'https://developer.mozilla.org' },
  { id: 'm3', title: 'Material 3', url: 'https://m3.material.io' },
  { id: 'typescript', title: 'TypeScript', url: 'https://www.typescriptlang.org' },
  { id: 'wxt', title: 'WXT Dev', url: 'https://wxt.dev' },
  { id: 'hn', title: 'Hacker News', url: 'https://news.ycombinator.com' },
];

export const DEFAULT_DOTFILES: OhMyTabDotfiles = {
  version: 1,
  theme: DEFAULT_THEME_CONFIG,
  defaultEngine: 'google',
  clock: {
    use24Hour: true,
    showSeconds: false,
  },
  quickLinks: DEFAULT_QUICK_LINKS,
  scratchpad: '',
};

export type ParseDotfilesResult =
  | { ok: true; data: OhMyTabDotfiles }
  | { ok: false; error: string };

export function parseDotfilesJson(rawJson: string): ParseDotfilesResult {
  let parsedUnknown: unknown;
  try {
    parsedUnknown = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }

  const result = v.safeParse(DotfilesSchema, parsedUnknown);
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
