import * as v from 'valibot';
import { LOCALE_PREFERENCES } from '@/i18n/registry';
import {
  COMMAND_IDS,
  DEFAULT_BGM_CONFIG,
  DEFAULT_DEVELOPER_OPTIONS,
  DEFAULT_DOCK_CONFIG,
  DEFAULT_ECOSYSTEM_ENDPOINTS,
  DEFAULT_OMNIBAR_CONFIG,
  DOCK_ITEM_IDS,
  isSafeSearchTemplate,
  type OhMyTabDotfiles,
  type ParseDotfilesResult,
  sanitizeDotfilesForShare,
} from './dotfiles-defaults';
import { ThemeConfigSchema } from './theme-style';
import { BgmSchema, WallpaperConfigSchema } from './wallpaper';
import {
  DesktopItemSchema,
  DeveloperOptionsSchema,
  EcosystemEndpointsSchema,
  OptionalHttpsUrlSchema,
  SafeHttpUrlSchema,
} from './widgets-and-dev';

export * from './dotfiles-defaults';
export {
  decodeStylePackCode,
  ElementStyleRuleSchema,
  encodeStylePackCode,
  isSafeCssValue,
  type ParseStylePackResult,
  parseStylePackJson,
  StylePackDocumentSchema,
  ThemeConfigSchema,
  ThemeTokenOverridesSchema,
} from './theme-style';
export {
  BgmSchema,
  WallpaperConfigSchema,
  WallpaperFocalPointSchema,
  WallpaperShowcaseConfigSchema,
} from './wallpaper';
export {
  DesktopAppItemSchema,
  DesktopDeclarativeWidgetItemSchema,
  DesktopItemSchema,
  DesktopSandboxJsWidgetItemSchema,
  DeveloperOptionsSchema,
  DeveloperSecurityLevelSchema,
  EcosystemEndpointsSchema,
  HexColorSchema,
  LegacyWidgetIdPicklist,
  OptionalHttpsUrlSchema,
  SafeHttpUrlSchema,
  WidgetInstanceConfigSchema,
  WidgetTileSizeSchema,
} from './widgets-and-dev';

const SearchEngineSchema = v.object({
  id: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(32)),
  label: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(32)),
  prefix: v.pipe(
    v.string(),
    v.trim(),
    v.regex(/^[a-z0-9]{1,8}$/i, 'Prefix must be 1-8 alphanumeric chars'),
  ),
  searchUrlTemplate: v.pipe(
    v.string(),
    v.trim(),
    v.maxLength(512),
    v.check(isSafeSearchTemplate, 'URL template must be http(s) and contain {query}'),
  ),
});

export const OmniBarConfigSchema = v.object({
  suggestionsEnabled: v.optional(
    v.boolean(),
    DEFAULT_OMNIBAR_CONFIG.suggestionsEnabled,
  ),
  suggestProvider: v.optional(
    v.picklist(['auto', 'google', 'bing', 'duckduckgo', 'baidu']),
    DEFAULT_OMNIBAR_CONFIG.suggestProvider,
  ),
  historyEnabled: v.optional(v.boolean(), DEFAULT_OMNIBAR_CONFIG.historyEnabled),
  openInNewTab: v.optional(v.boolean(), DEFAULT_OMNIBAR_CONFIG.openInNewTab),
});

export const QuickLinkGroupSchema = v.object({
  id: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(32)),
  name: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(24)),
});

export const QuickLinkSchema = v.object({
  id: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(64)),
  title: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(48)),
  url: SafeHttpUrlSchema,
  groupId: v.optional(v.pipe(v.string(), v.maxLength(32))),
});

const ScratchNoteSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
  title: v.pipe(v.string(), v.maxLength(48)),
  content: v.pipe(v.string(), v.maxLength(16384)),
  updatedAt: v.number(),
});

const TodoItemSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
  text: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(200)),
  done: v.boolean(),
  createdAt: v.number(),
});

const CountdownItemSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
  title: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(64)),
  targetDate: v.pipe(v.string(), v.regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD')),
});

const WorldClockItemSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
  label: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(32)),
  timeZone: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(64)),
});

export const DockConfigSchema = v.object({
  visibility: v.optional(
    v.picklist(['always', 'auto-hide', 'hidden']),
    DEFAULT_DOCK_CONFIG.visibility,
  ),
  position: v.optional(
    v.picklist(['bottom-center', 'bottom-left', 'bottom-right']),
    DEFAULT_DOCK_CONFIG.position,
  ),
  density: v.optional(
    v.picklist(['compact', 'comfortable']),
    DEFAULT_DOCK_CONFIG.density,
  ),
  items: v.optional(
    v.pipe(v.array(v.picklist(DOCK_ITEM_IDS)), v.maxLength(16)),
    DEFAULT_DOCK_CONFIG.items,
  ),
});

export const ShortcutOverridesSchema = v.record(
  v.picklist(COMMAND_IDS),
  v.nullable(v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(32))),
);

export const DotfilesSchema = v.object({
  version: v.literal(2),
  locale: v.picklist(LOCALE_PREFERENCES),
  registryBaseUrl: v.optional(OptionalHttpsUrlSchema),
  theme: ThemeConfigSchema,
  wallpaper: WallpaperConfigSchema,
  bgm: v.optional(BgmSchema, { ...DEFAULT_BGM_CONFIG }),
  developer: v.optional(DeveloperOptionsSchema, { ...DEFAULT_DEVELOPER_OPTIONS }),
  ecosystem: v.optional(EcosystemEndpointsSchema, {
    ...DEFAULT_ECOSYSTEM_ENDPOINTS,
    lanAllowlist: [],
    federatedCatalogUrls: [],
  }),
  shortcuts: v.optional(ShortcutOverridesSchema, {}),
  defaultEngine: v.pipe(v.string(), v.minLength(1), v.maxLength(32)),
  searchEngines: v.pipe(v.array(SearchEngineSchema), v.minLength(1), v.maxLength(16)),
  omnibar: v.optional(OmniBarConfigSchema, { ...DEFAULT_OMNIBAR_CONFIG }),
  clock: v.object({
    use24Hour: v.boolean(),
    showSeconds: v.boolean(),
    showHeroClock: v.optional(v.boolean(), true),
  }),
  quickLinkGroups: v.pipe(v.array(QuickLinkGroupSchema), v.maxLength(12)),
  quickLinks: v.pipe(v.array(QuickLinkSchema), v.maxLength(64)),
  notes: v.pipe(v.array(ScratchNoteSchema), v.minLength(1), v.maxLength(12)),
  activeNoteId: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
  todos: v.pipe(v.array(TodoItemSchema), v.maxLength(50)),
  pomodoro: v.object({
    focusMinutes: v.pipe(v.number(), v.minValue(1), v.maxValue(120)),
    breakMinutes: v.pipe(v.number(), v.minValue(1), v.maxValue(60)),
  }),
  countdowns: v.pipe(v.array(CountdownItemSchema), v.maxLength(12)),
  worldClocks: v.pipe(v.array(WorldClockItemSchema), v.maxLength(8)),
  weather: v.object({
    enabled: v.boolean(),
    city: v.pipe(v.string(), v.maxLength(64)),
    unit: v.picklist(['c', 'f']),
  }),
  layout: v.object({
    zenMode: v.boolean(),
    useFavicons: v.boolean(),
    desktopItems: v.pipe(v.array(DesktopItemSchema), v.maxLength(64)),
    dock: v.optional(DockConfigSchema, {
      ...DEFAULT_DOCK_CONFIG,
      items: [...DEFAULT_DOCK_CONFIG.items],
    }),
    showOmniBar: v.optional(v.boolean(), true),
    showFooter: v.optional(v.boolean(), true),
    footerText: v.optional(v.pipe(v.string(), v.maxLength(80)), ''),
  }),
});

export function parseDotfilesJson(rawJson: string): ParseDotfilesResult {
  const trimmed = rawJson.trim();
  if (trimmed.startsWith('omt2:')) {
    return decodeShareCode(trimmed);
  }

  let parsedUnknown: unknown;
  try {
    parsedUnknown = JSON.parse(trimmed);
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

export function encodeShareCode(dotfiles: OhMyTabDotfiles): string {
  const sanitized = sanitizeDotfilesForShare(dotfiles);
  const json = JSON.stringify(sanitized);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  const base64 = btoa(binary)
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
  return `omt2:${base64}`;
}

export function decodeShareCode(code: string): ParseDotfilesResult {
  const trimmed = code.trim();
  if (!trimmed.startsWith('omt2:')) {
    return { ok: false, error: 'Invalid share code prefix (expected omt2:).' };
  }
  try {
    const payload = trimmed.slice(5).replaceAll('-', '+').replaceAll('_', '/');
    const padded = payload + '='.repeat((4 - (payload.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    return parseDotfilesJson(json);
  } catch {
    return { ok: false, error: 'Corrupted share code.' };
  }
}
