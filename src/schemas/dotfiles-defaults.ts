import type { LocalePreference } from '@/i18n/registry';
import type {
  SandboxedWidgetManifest,
  WidgetSurfaceStyle,
} from '@/marketplace/registry-schema';
import type { OmtPartId } from '@/themes/omt-parts';
import { DEFAULT_THEME_CONFIG } from '@/themes/presets';
import type { ThemeConfig, ThemeCssVar } from '@/themes/types';

export type SearchEngineId = string;

export interface SearchEnginePreset {
  id: string;
  label: string;
  prefix: string;
  searchUrlTemplate: string;
}

export const DEFAULT_SEARCH_ENGINES: SearchEnginePreset[] = [
  {
    id: 'google',
    label: 'Google',
    prefix: 'g',
    searchUrlTemplate: 'https://www.google.com/search?q={query}',
  },
  {
    id: 'bing',
    label: 'Bing',
    prefix: 'b',
    searchUrlTemplate: 'https://www.bing.com/search?q={query}',
  },
  {
    id: 'duckduckgo',
    label: 'DuckDuckGo',
    prefix: 'ddg',
    searchUrlTemplate: 'https://duckduckgo.com/?q={query}',
  },
  {
    id: 'github',
    label: 'GitHub',
    prefix: 'gh',
    searchUrlTemplate: 'https://github.com/search?q={query}',
  },
  {
    id: 'mdn',
    label: 'MDN',
    prefix: 'mdn',
    searchUrlTemplate: 'https://developer.mozilla.org/en-US/search?q={query}',
  },
];

export interface QuickLinkGroup {
  id: string;
  name: string;
}

export interface QuickLinkItem {
  id: string;
  title: string;
  url: string;
  groupId?: string;
}

export interface ClockSettings {
  use24Hour: boolean;
  showSeconds: boolean;
  showHeroClock?: boolean;
}

/* ── Theme & Style Customization Types ───────────────────────────────────── */

export const MAX_CUSTOM_CSS_LENGTH = 32_768;

export type ThemeTokenOverrides = Partial<Record<ThemeCssVar, string>>;

export interface ElementStyleRule {
  id: string;
  part: OmtPartId;
  selector?: string;
  label?: string;
  enabled?: boolean;
  styles: Record<string, string>;
}

export interface DotfilesThemeConfig extends ThemeConfig {
  tokenOverrides?: ThemeTokenOverrides;
  elementStyles?: ElementStyleRule[];
}

export interface StylePackDocument {
  format: 'omt-style1';
  version: 1;
  id?: string;
  name: string;
  author?: string;
  description?: string;
  createdAt?: number;
  theme: DotfilesThemeConfig;
}

/* ── Wallpaper & Showcase Types ──────────────────────────────────────────── */

export type WallpaperSource =
  | 'none'
  | 'preset'
  | 'bing'
  | 'online'
  | 'live'
  | 'local'
  | 'pack';
export type OnlineWallpaperCategory =
  | 'nature'
  | 'minimal'
  | 'architecture'
  | 'space'
  | 'dark'
  | 'custom';
export type LiveWallpaperId =
  | 'aurora'
  | 'starfield'
  | 'rain'
  | 'waves'
  | 'constellation'
  | 'mesh-flow'
  | 'matrix';
export type WallpaperRotation = 'off' | 'tab' | 'hourly' | 'daily';
export type BingMarket = 'zh-CN' | 'en-US' | 'ja-JP';
export type BingResolution = '1920' | 'UHD';
export type WallpaperFitMode = 'cover' | 'contain' | 'fill' | 'center';
export type WallpaperDarkModeOverride = 'auto' | 'force-dark' | 'force-light';

export interface WallpaperFocalPoint {
  x: number;
  y: number;
}

export interface WallpaperShowcaseConfig {
  enabled: boolean;
  autoIdleSeconds: number;
  hideClock: boolean;
  hideOmniBar: boolean;
  hideDesktopGrid: boolean;
  hideDock: boolean;
  hideFooter: boolean;
  showWallpaperCaption: boolean;
  exitOnPointerMove: boolean;
  exitOnKeyPress: boolean;
}

export const DEFAULT_WALLPAPER_SHOWCASE: WallpaperShowcaseConfig = {
  enabled: false,
  autoIdleSeconds: 0,
  hideClock: false,
  hideOmniBar: true,
  hideDesktopGrid: true,
  hideDock: true,
  hideFooter: true,
  showWallpaperCaption: true,
  exitOnPointerMove: false,
  exitOnKeyPress: true,
};

export type PrimitiveConfigValue = string | number | boolean;
export type WidgetInstanceConfig = Record<string, PrimitiveConfigValue>;

export interface WallpaperConfig {
  source: WallpaperSource;
  presetId: string;
  bingIndex: number;
  bingDate?: string;
  bingMarket?: BingMarket;
  bingResolution?: BingResolution;
  onlineCategory: OnlineWallpaperCategory;
  customUrl: string;
  liveId: LiveWallpaperId;
  activeLocalId?: string;
  packId?: string;
  packProperties?: WidgetInstanceConfig;
  packPointerBridge?: boolean;
  packAudioSource?: 'off' | 'bgm';
  weAudioSensitivity?: number;
  weAudioSmoothing?: number;
  weFpsLimit?: number;
  wePauseOnHidden?: boolean;
  wePauseOnModal?: boolean;
  weContextMenuEnabled?: boolean;
  rotation?: WallpaperRotation;
  lastRotatedAt?: number;
  onlineTitle?: string;
  onlineAuthor?: string;
  onlineDominantColor?: string;
  fitMode?: WallpaperFitMode;
  focalPoint?: WallpaperFocalPoint;
  blur: number;
  dim: number;
  brightness?: number;
  contrast?: number;
  saturate?: number;
  vignette?: number;
  videoPlaybackRate?: number;
  darkModeOverride?: WallpaperDarkModeOverride;
  imageProxyBaseUrl?: string;
  registryMirrorUrl?: string;
  surfaceOpacity?: number;
  autoExtractM3: boolean;
  showcase?: WallpaperShowcaseConfig;
}

export const DEFAULT_WALLPAPER_CONFIG: WallpaperConfig = {
  source: 'preset',
  presetId: 'aurora-mist',
  bingIndex: 0,
  bingMarket: 'zh-CN',
  bingResolution: '1920',
  onlineCategory: 'nature',
  customUrl: '',
  liveId: 'aurora',
  packPointerBridge: true,
  packAudioSource: 'off',
  weAudioSensitivity: 1,
  weAudioSmoothing: 0.75,
  weFpsLimit: 60,
  wePauseOnHidden: true,
  wePauseOnModal: false,
  weContextMenuEnabled: true,
  rotation: 'off',
  fitMode: 'cover',
  focalPoint: { x: 50, y: 50 },
  blur: 0,
  dim: 0.12,
  brightness: 1,
  contrast: 1,
  saturate: 1,
  vignette: 0,
  videoPlaybackRate: 1,
  darkModeOverride: 'auto',
  imageProxyBaseUrl: '',
  registryMirrorUrl: '',
  surfaceOpacity: 1,
  autoExtractM3: true,
  showcase: { ...DEFAULT_WALLPAPER_SHOWCASE },
};

export type BgmSource = 'ambient' | 'local' | 'url';
export type AmbientSoundId = 'rain' | 'brown' | 'ocean' | 'wind';

export interface BgmConfig {
  source: BgmSource;
  ambientId: AmbientSoundId;
  streamUrl: string;
  localFileName: string;
  volume: number;
}

export const DEFAULT_BGM_CONFIG: BgmConfig = {
  source: 'ambient',
  ambientId: 'rain',
  streamUrl: '',
  localFileName: '',
  volume: 0.45,
};

/* ── Developer Options & Ecosystem Endpoints ─────────────────────────────── */

export type DeveloperSecurityLevel =
  | 'disabled'
  | 'strict-local'
  | 'allowlisted'
  | 'experimental';

export interface DeveloperOptions {
  enabled: boolean;
  securityLevel: DeveloperSecurityLevel;
  allowStorageRpc: boolean;
  allowNetworkProxy: boolean;
  suspendOnBackground: boolean;
  enableRpcInspector: boolean;
  showWidgetBoundsDebug: boolean;
  showSandboxSecurityBadge: boolean;
}

export const DEFAULT_DEVELOPER_OPTIONS: DeveloperOptions = {
  enabled: false,
  securityLevel: 'disabled',
  allowStorageRpc: false,
  allowNetworkProxy: false,
  suspendOnBackground: true,
  enableRpcInspector: false,
  showWidgetBoundsDebug: false,
  showSandboxSecurityBadge: true,
};

export interface EcosystemEndpoints {
  rsshubBaseUrl: string;
  dailyHotBaseUrl: string;
  newsNowBaseUrl: string;
  iconCdnBaseUrl: string;
  lanAllowlist: string[];
  federatedCatalogUrls: string[];
}

export const DEFAULT_ECOSYSTEM_ENDPOINTS: EcosystemEndpoints = {
  rsshubBaseUrl: '',
  dailyHotBaseUrl: '',
  newsNowBaseUrl: '',
  iconCdnBaseUrl: '',
  lanAllowlist: [],
  federatedCatalogUrls: [],
};

/* ── Built-in Widget Data & Desktop Items ────────────────────────────────── */

export interface ScratchNote {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
  createdAt: number;
}

export interface PomodoroSettings {
  focusMinutes: number;
  breakMinutes: number;
}

export interface CountdownItem {
  id: string;
  title: string;
  targetDate: string; // YYYY-MM-DD
}

export interface WorldClockItem {
  id: string;
  label: string;
  timeZone: string;
}

export interface WeatherSettings {
  enabled: boolean;
  city: string;
  unit: 'c' | 'f';
}

export type WidgetId =
  | 'clock'
  | 'quick-links'
  | 'scratchpad'
  | 'todo'
  | 'pomodoro'
  | 'countdown'
  | 'weather'
  | 'bookmarks';

export type WidgetTileSize = '2x1' | '2x2' | '4x2' | '4x3';
export type DesktopTileSize = '1x1' | WidgetTileSize;
export type DeclarativeWidgetSource = 'builtin' | 'registry' | 'custom';

export interface DesktopAppItem {
  id: string;
  kind: 'app';
  title: string;
  url: string;
  size: '1x1';
  accentColor?: string;
}

export interface DesktopDeclarativeWidgetItem {
  id: string;
  kind: 'declarative';
  widgetId: string;
  size: WidgetTileSize;
  source?: DeclarativeWidgetSource;
  title?: string;
  manifestUrl?: string;
  surfaceStyle?: WidgetSurfaceStyle;
  instanceConfig?: WidgetInstanceConfig;
}

export interface DesktopSandboxJsWidgetItem {
  id: string;
  kind: 'sandbox-js';
  size: WidgetTileSize;
  manifest: SandboxedWidgetManifest;
  instanceConfig?: WidgetInstanceConfig;
  trusted?: boolean;
}

/**
 * Legacy built-in TSX widget item. Retained temporarily for Wave 0B/CP0
 * compatibility until Track A completes declarative widget migration in Wave 2.
 */
export interface DesktopWidgetItem {
  id: string;
  kind: 'widget';
  widgetId: WidgetId;
  size: WidgetTileSize;
  instanceConfig?: WidgetInstanceConfig;
}

/**
 * Legacy online iframe widget item. Retained temporarily for Wave 0B/CP0
 * compatibility until Track A migrates online widgets to declarative/sandbox-js.
 */
export interface DesktopOnlineWidgetItem {
  id: string;
  kind: 'online-widget';
  size: WidgetTileSize;
  manifest: SandboxedWidgetManifest;
  instanceConfig?: WidgetInstanceConfig;
}

export type DesktopItem =
  | DesktopAppItem
  | DesktopDeclarativeWidgetItem
  | DesktopSandboxJsWidgetItem
  | DesktopWidgetItem
  | DesktopOnlineWidgetItem;

export interface LayoutConfig {
  zenMode: boolean;
  useFavicons: boolean;
  desktopItems: DesktopItem[];
}

export interface OhMyTabDotfiles {
  version: 2;
  locale: LocalePreference;
  registryBaseUrl?: string;
  theme: DotfilesThemeConfig;
  wallpaper: WallpaperConfig;
  bgm: BgmConfig;
  developer?: DeveloperOptions;
  ecosystem?: EcosystemEndpoints;
  defaultEngine: SearchEngineId;
  searchEngines: SearchEnginePreset[];
  clock: ClockSettings;
  quickLinkGroups: QuickLinkGroup[];
  quickLinks: QuickLinkItem[];
  notes: ScratchNote[];
  activeNoteId: string;
  todos: TodoItem[];
  pomodoro: PomodoroSettings;
  countdowns: CountdownItem[];
  worldClocks: WorldClockItem[];
  weather: WeatherSettings;
  layout: LayoutConfig;
}

export type ParseDotfilesResult =
  | { ok: true; data: OhMyTabDotfiles }
  | { ok: false; error: string };

/* ── Safety Validators & Share-Code Sanitization ─────────────────────────── */

export const FORBIDDEN_CONFIG_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const PRIVATE_KV_KEY_PATTERN =
  /^(?:_private|_local|localKv|privateData|secret|token|apiKey|api_key|password|auth)/i;

const LAN_ALLOWLIST_ENTRY_REGEX = /^[a-zA-Z0-9._:/-]{1,253}$/;

export function isSafeHttpUrl(candidate: string): boolean {
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeHttpsUrl(candidate: string): boolean {
  try {
    const parsed = new URL(candidate.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isSafeSearchTemplate(candidate: string): boolean {
  if (!candidate.includes('{query}')) {
    return false;
  }
  return isSafeHttpUrl(candidate.replaceAll('{query}', 'test'));
}

export function isSafeLanAllowlistEntry(candidate: string): boolean {
  const trimmed = candidate.trim();
  if (!trimmed || trimmed.length > 253) return false;
  if (trimmed.includes('://') || trimmed.includes('..') || trimmed.includes('*')) {
    return false;
  }
  return LAN_ALLOWLIST_ENTRY_REGEX.test(trimmed);
}

function stripPrivateInstanceConfig(
  config: WidgetInstanceConfig | undefined,
): WidgetInstanceConfig | undefined {
  if (!config) return undefined;
  const cleaned: WidgetInstanceConfig = {};
  for (const [key, value] of Object.entries(config)) {
    if (FORBIDDEN_CONFIG_KEYS.has(key) || PRIVATE_KV_KEY_PATTERN.test(key)) {
      continue;
    }
    cleaned[key] = value;
  }
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

function sanitizeDesktopItemForShare(item: DesktopItem): DesktopItem {
  if (item.kind === 'app') {
    return { ...item };
  }
  const cleanedConfig = stripPrivateInstanceConfig(item.instanceConfig);
  const { instanceConfig: _dropped, ...rest } = item;
  return cleanedConfig
    ? ({ ...rest, instanceConfig: cleanedConfig } as DesktopItem)
    : (rest as DesktopItem);
}

/**
 * Strips sensitive or machine-local fields before exporting a shareable `omt2:`
 * payload: resets `developer` options to disabled defaults, clears
 * `ecosystem.lanAllowlist`, clears `wallpaper.imageProxyBaseUrl`, and removes
 * any private local KV keys from widget instance configs.
 */
export function sanitizeDotfilesForShare(dotfiles: OhMyTabDotfiles): OhMyTabDotfiles {
  const sanitizedWallpaper: WallpaperConfig = {
    ...dotfiles.wallpaper,
    imageProxyBaseUrl: '',
  };
  const sanitizedEcosystem: EcosystemEndpoints = {
    ...DEFAULT_ECOSYSTEM_ENDPOINTS,
    ...(dotfiles.ecosystem ?? {}),
    lanAllowlist: [],
  };

  return {
    ...dotfiles,
    developer: { ...DEFAULT_DEVELOPER_OPTIONS },
    ecosystem: sanitizedEcosystem,
    wallpaper: sanitizedWallpaper,
    layout: {
      ...dotfiles.layout,
      desktopItems: dotfiles.layout.desktopItems.map(sanitizeDesktopItemForShare),
    },
  };
}

/* ── Default Data Presets ────────────────────────────────────────────────── */

export const DEFAULT_QUICK_LINK_GROUPS: QuickLinkGroup[] = [
  { id: 'dev', name: 'Dev' },
  { id: 'read', name: 'Read' },
];

export const DEFAULT_QUICK_LINKS: QuickLinkItem[] = [
  { id: 'github', title: 'GitHub', url: 'https://github.com', groupId: 'dev' },
  {
    id: 'mdn',
    title: 'MDN Docs',
    url: 'https://developer.mozilla.org',
    groupId: 'dev',
  },
  { id: 'm3', title: 'Material 3', url: 'https://m3.material.io', groupId: 'dev' },
  {
    id: 'typescript',
    title: 'TypeScript',
    url: 'https://www.typescriptlang.org',
    groupId: 'dev',
  },
  { id: 'wxt', title: 'WXT Dev', url: 'https://wxt.dev', groupId: 'dev' },
  {
    id: 'hn',
    title: 'Hacker News',
    url: 'https://news.ycombinator.com',
    groupId: 'read',
  },
];

export const DEFAULT_DESKTOP_ITEMS: DesktopItem[] = [
  {
    id: 'app-github',
    kind: 'app',
    title: 'GitHub',
    url: 'https://github.com',
    size: '1x1',
    accentColor: '#334155',
  },
  {
    id: 'app-mdn',
    kind: 'app',
    title: 'MDN',
    url: 'https://developer.mozilla.org',
    size: '1x1',
    accentColor: '#0284c7',
  },
  {
    id: 'app-m3',
    kind: 'app',
    title: 'Material 3',
    url: 'https://m3.material.io',
    size: '1x1',
    accentColor: '#0f766e',
  },
  {
    id: 'app-ts',
    kind: 'app',
    title: 'TypeScript',
    url: 'https://www.typescriptlang.org',
    size: '1x1',
    accentColor: '#3178c6',
  },
  {
    id: 'app-wxt',
    kind: 'app',
    title: 'WXT Dev',
    url: 'https://wxt.dev',
    size: '1x1',
    accentColor: '#15803d',
  },
  {
    id: 'app-hn',
    kind: 'app',
    title: 'Hacker News',
    url: 'https://news.ycombinator.com',
    size: '1x1',
    accentColor: '#c2410c',
  },
  {
    id: 'app-wiki',
    kind: 'app',
    title: 'Wikipedia',
    url: 'https://www.wikipedia.org',
    size: '1x1',
    accentColor: '#475569',
  },
  {
    id: 'app-youtube',
    kind: 'app',
    title: 'YouTube',
    url: 'https://www.youtube.com',
    size: '1x1',
    accentColor: '#b91c1c',
  },
  { id: 'w-todo', kind: 'widget', widgetId: 'todo', size: '4x2' },
  { id: 'w-scratchpad', kind: 'widget', widgetId: 'scratchpad', size: '4x2' },
];

export const DEFAULT_NOTES: ScratchNote[] = [
  {
    id: 'note-1',
    title: 'Quick Note',
    content: '',
    updatedAt: 0,
  },
];

export const DEFAULT_WORLD_CLOCKS: WorldClockItem[] = [
  { id: 'wc-utc', label: 'UTC', timeZone: 'UTC' },
  { id: 'wc-tokyo', label: 'Tokyo', timeZone: 'Asia/Tokyo' },
  { id: 'wc-sf', label: 'San Francisco', timeZone: 'America/Los_Angeles' },
];

export const DEFAULT_DOTFILES: OhMyTabDotfiles = {
  version: 2,
  locale: 'auto',
  theme: {
    ...DEFAULT_THEME_CONFIG,
    tokenOverrides: {},
    elementStyles: [],
  },
  wallpaper: {
    ...DEFAULT_WALLPAPER_CONFIG,
    focalPoint: { x: 50, y: 50 },
    showcase: { ...DEFAULT_WALLPAPER_SHOWCASE },
  },
  bgm: { ...DEFAULT_BGM_CONFIG },
  developer: { ...DEFAULT_DEVELOPER_OPTIONS },
  ecosystem: {
    ...DEFAULT_ECOSYSTEM_ENDPOINTS,
    lanAllowlist: [],
    federatedCatalogUrls: [],
  },
  defaultEngine: 'google',
  searchEngines: DEFAULT_SEARCH_ENGINES,
  clock: {
    use24Hour: true,
    showSeconds: false,
    showHeroClock: true,
  },
  quickLinkGroups: DEFAULT_QUICK_LINK_GROUPS,
  quickLinks: DEFAULT_QUICK_LINKS,
  notes: DEFAULT_NOTES,
  activeNoteId: 'note-1',
  todos: [],
  pomodoro: {
    focusMinutes: 25,
    breakMinutes: 5,
  },
  countdowns: [],
  worldClocks: DEFAULT_WORLD_CLOCKS,
  weather: {
    enabled: false,
    city: '',
    unit: 'c',
  },
  layout: {
    zenMode: false,
    useFavicons: false,
    desktopItems: DEFAULT_DESKTOP_ITEMS,
  },
};
