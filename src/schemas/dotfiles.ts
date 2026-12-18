import * as v from 'valibot';
import { LOCALE_PREFERENCES } from '@/i18n/registry';
import {
  isSafeHttpsUrl,
  SandboxedWidgetManifestSchema,
} from '@/marketplace/registry-schema';
import {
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

export const ThemeConfigSchema = v.object({
  paradigm: v.picklist(['zen-bento', 'material-you-m3', 'terminal-mono']),
  mode: v.picklist(['system', 'light', 'dark']),
  seedColor: HexColorSchema,
  m3Variant: v.picklist(['tonal-spot', 'vibrant', 'expressive', 'monochrome']),
  fontFamily: v.optional(v.picklist(['sans', 'serif', 'mono']), 'sans'),
  customCss: v.pipe(v.string(), v.maxLength(16384)),
});

const FORBIDDEN_CONFIG_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export const WidgetInstanceConfigSchema = v.pipe(
  v.unknown(),
  v.check((val): val is Record<string, unknown> => {
    if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
    const keys = Object.keys(val as Record<string, unknown>);
    if (keys.length > 48) return false;
    return keys.every((k) => !FORBIDDEN_CONFIG_KEYS.has(k));
  }, 'Invalid or forbidden instanceConfig keys'),
  v.record(
    v.pipe(
      v.string(),
      v.minLength(1),
      v.maxLength(64),
      v.check((k) => !FORBIDDEN_CONFIG_KEYS.has(k), 'Forbidden property key'),
    ),
    v.union([v.pipe(v.string(), v.maxLength(256)), v.number(), v.boolean()]),
  ),
);

const WallpaperSchema = v.object({
  source: v.picklist(['none', 'preset', 'bing', 'online', 'live', 'local', 'pack']),
  presetId: v.pipe(v.string(), v.maxLength(48)),
  bingIndex: v.optional(
    v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(7)),
    0,
  ),
  bingMarket: v.optional(v.picklist(['zh-CN', 'en-US', 'ja-JP']), 'zh-CN'),
  bingResolution: v.optional(v.picklist(['1920', 'UHD']), '1920'),
  onlineCategory: v.optional(
    v.picklist(['nature', 'minimal', 'architecture', 'space', 'dark', 'custom']),
    'nature',
  ),
  customUrl: v.optional(v.pipe(v.string(), v.maxLength(2048)), ''),
  liveId: v.optional(
    v.picklist([
      'aurora',
      'starfield',
      'rain',
      'waves',
      'constellation',
      'mesh-flow',
      'matrix',
    ]),
    'aurora',
  ),
  activeLocalId: v.optional(v.pipe(v.string(), v.maxLength(64))),
  packId: v.optional(v.pipe(v.string(), v.maxLength(64))),
  packProperties: v.optional(WidgetInstanceConfigSchema),
  packPointerBridge: v.optional(v.boolean(), true),
  packAudioSource: v.optional(v.picklist(['off', 'bgm']), 'off'),
  rotation: v.optional(v.picklist(['off', 'tab', 'hourly', 'daily']), 'off'),
  lastRotatedAt: v.optional(v.number()),
  onlineTitle: v.optional(v.pipe(v.string(), v.maxLength(160))),
  onlineAuthor: v.optional(v.pipe(v.string(), v.maxLength(120))),
  onlineDominantColor: v.optional(HexColorSchema),
  blur: v.pipe(v.number(), v.minValue(0), v.maxValue(32)),
  dim: v.pipe(v.number(), v.minValue(0), v.maxValue(0.85)),
  surfaceOpacity: v.optional(v.pipe(v.number(), v.minValue(0), v.maxValue(1)), 1),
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
  'clock',
  'quick-links',
  'scratchpad',
  'todo',
  'pomodoro',
  'countdown',
  'weather',
  'bookmarks',
]);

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
  instanceConfig: v.optional(WidgetInstanceConfigSchema),
});

const DesktopOnlineWidgetItemSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
  kind: v.literal('online-widget'),
  size: v.picklist(['2x1', '2x2', '4x2', '4x3']),
  manifest: SandboxedWidgetManifestSchema,
  instanceConfig: v.optional(WidgetInstanceConfigSchema),
});

const DesktopItemSchema = v.variant('kind', [
  DesktopAppItemSchema,
  DesktopWidgetItemSchema,
  DesktopOnlineWidgetItemSchema,
]);

export const DotfilesSchema = v.object({
  version: v.literal(2),
  locale: v.picklist(LOCALE_PREFERENCES),
  registryBaseUrl: v.optional(
    v.pipe(
      v.string(),
      v.trim(),
      v.maxLength(512),
      v.check(
        (val) => val === '' || isSafeHttpsUrl(val),
        'registryBaseUrl must be empty or a valid https:// URL',
      ),
    ),
  ),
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
