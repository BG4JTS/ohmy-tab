import * as v from 'valibot';
import {
  DEFAULT_DESKTOP_ITEMS,
  DEFAULT_DOTFILES,
  isSafeHttpUrl,
  isSafeSearchTemplate,
  type OhMyTabDotfiles,
  type ParseDotfilesResult,
} from './dotfiles-defaults';

export * from './dotfiles-defaults';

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

export const QuickLinkGroupSchema = v.object({
  id: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(32)),
  name: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(24)),
});

export const QuickLinkSchema = v.object({
  id: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(64)),
  title: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(48)),
  url: SafeUrlSchema,
  groupId: v.optional(v.pipe(v.string(), v.maxLength(32))),
});

const ThemeConfigV1Schema = v.object({
  paradigm: v.picklist(['zen-bento', 'material-you-m3']),
  mode: v.picklist(['system', 'light', 'dark']),
  seedColor: HexColorSchema,
  m3Variant: v.picklist(['tonal-spot', 'vibrant', 'expressive', 'monochrome']),
  customCss: v.pipe(v.string(), v.maxLength(16384)),
});

export const ThemeConfigSchema = v.object({
  paradigm: v.picklist(['zen-bento', 'material-you-m3', 'terminal-mono']),
  mode: v.picklist(['system', 'light', 'dark']),
  seedColor: HexColorSchema,
  m3Variant: v.picklist(['tonal-spot', 'vibrant', 'expressive', 'monochrome']),
  fontFamily: v.optional(v.picklist(['sans', 'serif', 'mono']), 'sans'),
  customCss: v.pipe(v.string(), v.maxLength(16384)),
});

const WallpaperSchema = v.object({
  source: v.picklist(['none', 'preset', 'bing', 'online', 'live', 'local']),
  presetId: v.pipe(v.string(), v.maxLength(48)),
  bingIndex: v.optional(
    v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(7)),
    0,
  ),
  onlineCategory: v.optional(
    v.picklist(['nature', 'minimal', 'architecture', 'space', 'dark', 'custom']),
    'nature',
  ),
  customUrl: v.optional(v.pipe(v.string(), v.maxLength(2048)), ''),
  liveId: v.optional(v.picklist(['aurora', 'starfield', 'rain', 'waves']), 'aurora'),
  blur: v.pipe(v.number(), v.minValue(0), v.maxValue(32)),
  dim: v.pipe(v.number(), v.minValue(0), v.maxValue(0.85)),
  autoExtractM3: v.boolean(),
});

const BgmSchema = v.object({
  source: v.picklist(['ambient', 'local', 'url']),
  ambientId: v.picklist(['rain', 'brown', 'ocean', 'wind']),
  streamUrl: v.pipe(v.string(), v.maxLength(2048)),
  localFileName: v.pipe(v.string(), v.maxLength(128)),
  volume: v.pipe(v.number(), v.minValue(0), v.maxValue(1)),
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

const WidgetIdPicklist = v.picklist([
  'quick-links',
  'scratchpad',
  'todo',
  'pomodoro',
  'countdown',
  'weather',
  'bookmarks',
]);

const WidgetLayoutItemSchema = v.object({
  id: WidgetIdPicklist,
  enabled: v.boolean(),
  colSpan: v.picklist([4, 6, 8, 12]),
});

const DesktopAppItemSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
  kind: v.literal('app'),
  title: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(48)),
  url: SafeUrlSchema,
  size: v.literal('1x1'),
  accentColor: v.optional(HexColorSchema),
});

const DesktopWidgetItemSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
  kind: v.literal('widget'),
  widgetId: WidgetIdPicklist,
  size: v.picklist(['2x1', '2x2', '4x2', '4x3']),
});

const DesktopItemSchema = v.variant('kind', [
  DesktopAppItemSchema,
  DesktopWidgetItemSchema,
]);

export const DotfilesV1Schema = v.object({
  version: v.literal(1),
  theme: ThemeConfigV1Schema,
  defaultEngine: v.picklist(['google', 'bing', 'duckduckgo', 'github', 'mdn']),
  clock: v.object({
    use24Hour: v.boolean(),
    showSeconds: v.boolean(),
  }),
  quickLinks: v.pipe(v.array(QuickLinkSchema), v.maxLength(36)),
  scratchpad: v.pipe(v.string(), v.maxLength(8192)),
});

export const DotfilesV2Schema = v.object({
  version: v.literal(2),
  locale: v.picklist(['auto', 'zh-CN', 'en-US']),
  theme: ThemeConfigSchema,
  wallpaper: WallpaperSchema,
  bgm: v.optional(BgmSchema, {
    source: 'ambient',
    ambientId: 'rain',
    streamUrl: '',
    localFileName: '',
    volume: 0.45,
  }),
  defaultEngine: v.pipe(v.string(), v.minLength(1), v.maxLength(32)),
  searchEngines: v.pipe(v.array(SearchEngineSchema), v.minLength(1), v.maxLength(16)),
  clock: v.object({
    use24Hour: v.boolean(),
    showSeconds: v.boolean(),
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
    widgets: v.pipe(v.array(WidgetLayoutItemSchema), v.minLength(1), v.maxLength(12)),
    desktopItems: v.optional(v.pipe(v.array(DesktopItemSchema), v.maxLength(64))),
  }),
});

export const DotfilesSchema = DotfilesV2Schema;

export function migrateV1ToV2(
  v1: v.InferOutput<typeof DotfilesV1Schema>,
): OhMyTabDotfiles {
  return {
    ...DEFAULT_DOTFILES,
    theme: {
      ...v1.theme,
      fontFamily: 'sans',
    },
    defaultEngine: v1.defaultEngine,
    clock: v1.clock,
    quickLinks: v1.quickLinks,
    notes: [
      {
        id: 'note-1',
        title: 'Quick Note',
        content: v1.scratchpad,
        updatedAt: Date.now(),
      },
    ],
    activeNoteId: 'note-1',
  };
}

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

  if (
    typeof parsedUnknown === 'object' &&
    parsedUnknown !== null &&
    (parsedUnknown as { version?: unknown }).version === 1
  ) {
    const v1Result = v.safeParse(DotfilesV1Schema, parsedUnknown);
    if (!v1Result.success) {
      const firstIssue = v1Result.issues[0];
      const pathLabel = firstIssue.path
        ?.map((segment) => String(segment.key))
        .join('.');
      return {
        ok: false,
        error: pathLabel ? `${pathLabel}: ${firstIssue.message}` : firstIssue.message,
      };
    }
    return { ok: true, data: migrateV1ToV2(v1Result.output) };
  }

  const result = v.safeParse(DotfilesV2Schema, parsedUnknown);
  if (!result.success) {
    const firstIssue = result.issues[0];
    const pathLabel = firstIssue.path?.map((segment) => String(segment.key)).join('.');
    return {
      ok: false,
      error: pathLabel ? `${pathLabel}: ${firstIssue.message}` : firstIssue.message,
    };
  }

  return {
    ok: true,
    data: {
      ...result.output,
      layout: {
        ...result.output.layout,
        desktopItems: result.output.layout.desktopItems ?? DEFAULT_DESKTOP_ITEMS,
      },
    },
  };
}

export function encodeShareCode(dotfiles: OhMyTabDotfiles): string {
  const json = JSON.stringify(dotfiles);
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
