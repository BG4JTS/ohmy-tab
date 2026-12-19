import * as v from 'valibot';
import {
  DEFAULT_WALLPAPER_MODE_LINK,
  DEFAULT_WALLPAPER_SHOWCASE,
} from './dotfiles-defaults';
import {
  HexColorSchema,
  OptionalHttpsUrlSchema,
  WidgetInstanceConfigSchema,
} from './widgets-and-dev';

export {
  type AmbientSoundId,
  type BgmConfig,
  type BgmSource,
  type BingMarket,
  type BingResolution,
  DEFAULT_BGM_CONFIG,
  DEFAULT_WALLPAPER_CONFIG,
  DEFAULT_WALLPAPER_MODE_LINK,
  DEFAULT_WALLPAPER_SHOWCASE,
  type LiveWallpaperId,
  type OnlineWallpaperCategory,
  type WallpaperConfig,
  type WallpaperDarkModeOverride,
  type WallpaperFitMode,
  type WallpaperFocalPoint,
  type WallpaperModeLinkConfig,
  type WallpaperRotation,
  type WallpaperSceneBinding,
  type WallpaperShowcaseConfig,
  type WallpaperSource,
} from './dotfiles-defaults';

export const WallpaperFocalPointSchema = v.object({
  x: v.pipe(v.number(), v.minValue(0), v.maxValue(100)),
  y: v.pipe(v.number(), v.minValue(0), v.maxValue(100)),
});

export const WallpaperShowcaseConfigSchema = v.object({
  enabled: v.optional(v.boolean(), DEFAULT_WALLPAPER_SHOWCASE.enabled),
  autoIdleSeconds: v.optional(
    v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(600)),
    DEFAULT_WALLPAPER_SHOWCASE.autoIdleSeconds,
  ),
  hideClock: v.optional(v.boolean(), DEFAULT_WALLPAPER_SHOWCASE.hideClock),
  hideOmniBar: v.optional(v.boolean(), DEFAULT_WALLPAPER_SHOWCASE.hideOmniBar),
  hideDesktopGrid: v.optional(v.boolean(), DEFAULT_WALLPAPER_SHOWCASE.hideDesktopGrid),
  hideDock: v.optional(v.boolean(), DEFAULT_WALLPAPER_SHOWCASE.hideDock),
  hideFooter: v.optional(v.boolean(), DEFAULT_WALLPAPER_SHOWCASE.hideFooter),
  showWallpaperCaption: v.optional(
    v.boolean(),
    DEFAULT_WALLPAPER_SHOWCASE.showWallpaperCaption,
  ),
  exitOnPointerMove: v.optional(
    v.boolean(),
    DEFAULT_WALLPAPER_SHOWCASE.exitOnPointerMove,
  ),
  exitOnKeyPress: v.optional(v.boolean(), DEFAULT_WALLPAPER_SHOWCASE.exitOnKeyPress),
});

export const WallpaperSceneBindingSchema = v.object({
  source: v.picklist(['none', 'preset', 'bing', 'online', 'live', 'local', 'pack']),
  presetId: v.optional(v.pipe(v.string(), v.maxLength(48))),
  bingIndex: v.optional(v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(7))),
  onlineCategory: v.optional(
    v.picklist(['nature', 'minimal', 'architecture', 'space', 'dark', 'custom']),
  ),
  customUrl: v.optional(v.pipe(v.string(), v.maxLength(2048))),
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
  ),
  activeLocalId: v.optional(v.pipe(v.string(), v.maxLength(64))),
  packId: v.optional(v.pipe(v.string(), v.maxLength(64))),
  packProperties: v.optional(WidgetInstanceConfigSchema),
  onlineTitle: v.optional(v.pipe(v.string(), v.maxLength(160))),
  onlineAuthor: v.optional(v.pipe(v.string(), v.maxLength(120))),
  onlineDominantColor: v.optional(HexColorSchema),
  blur: v.optional(v.pipe(v.number(), v.minValue(0), v.maxValue(32))),
  dim: v.optional(v.pipe(v.number(), v.minValue(0), v.maxValue(0.85))),
  brightness: v.optional(v.pipe(v.number(), v.minValue(0.2), v.maxValue(2))),
  contrast: v.optional(v.pipe(v.number(), v.minValue(0.2), v.maxValue(2))),
  saturate: v.optional(v.pipe(v.number(), v.minValue(0), v.maxValue(2.5))),
  vignette: v.optional(v.pipe(v.number(), v.minValue(0), v.maxValue(1))),
  surfaceOpacity: v.optional(v.pipe(v.number(), v.minValue(0), v.maxValue(1))),
});

export const WallpaperModeLinkConfigSchema = v.object({
  enabled: v.optional(v.boolean(), DEFAULT_WALLPAPER_MODE_LINK.enabled),
  syncAdjustments: v.optional(v.boolean(), DEFAULT_WALLPAPER_MODE_LINK.syncAdjustments),
  autoExtractM3OnSwitch: v.optional(
    v.boolean(),
    DEFAULT_WALLPAPER_MODE_LINK.autoExtractM3OnSwitch,
  ),
  light: v.optional(WallpaperSceneBindingSchema),
  dark: v.optional(WallpaperSceneBindingSchema),
});

export const WallpaperConfigSchema = v.object({
  source: v.picklist(['none', 'preset', 'bing', 'online', 'live', 'local', 'pack']),
  presetId: v.pipe(v.string(), v.maxLength(48)),
  bingIndex: v.optional(
    v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(7)),
    0,
  ),
  bingDate: v.optional(
    v.pipe(
      v.string(),
      v.trim(),
      v.regex(/^(?:\d{8}|\d{4}-\d{2}-\d{2})?$/, 'Expected YYYYMMDD or YYYY-MM-DD'),
    ),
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
  packAudioSource: v.optional(v.picklist(['off', 'bgm', 'mic']), 'off'),
  weAudioSensitivity: v.optional(v.pipe(v.number(), v.minValue(0), v.maxValue(3)), 1),
  weAudioSmoothing: v.optional(
    v.pipe(v.number(), v.minValue(0), v.maxValue(0.98)),
    0.75,
  ),
  weFpsLimit: v.optional(
    v.pipe(v.number(), v.integer(), v.minValue(10), v.maxValue(120)),
    60,
  ),
  wePauseOnHidden: v.optional(v.boolean(), true),
  wePauseOnModal: v.optional(v.boolean(), false),
  weContextMenuEnabled: v.optional(v.boolean(), true),
  rotation: v.optional(v.picklist(['off', 'tab', 'hourly', 'daily']), 'off'),
  lastRotatedAt: v.optional(v.number()),
  onlineTitle: v.optional(v.pipe(v.string(), v.maxLength(160))),
  onlineAuthor: v.optional(v.pipe(v.string(), v.maxLength(120))),
  onlineDominantColor: v.optional(HexColorSchema),
  fitMode: v.optional(v.picklist(['cover', 'contain', 'fill', 'center']), 'cover'),
  focalPoint: v.optional(WallpaperFocalPointSchema, { x: 50, y: 50 }),
  blur: v.pipe(v.number(), v.minValue(0), v.maxValue(32)),
  dim: v.pipe(v.number(), v.minValue(0), v.maxValue(0.85)),
  brightness: v.optional(v.pipe(v.number(), v.minValue(0.2), v.maxValue(2)), 1),
  contrast: v.optional(v.pipe(v.number(), v.minValue(0.2), v.maxValue(2)), 1),
  saturate: v.optional(v.pipe(v.number(), v.minValue(0), v.maxValue(2.5)), 1),
  vignette: v.optional(v.pipe(v.number(), v.minValue(0), v.maxValue(1)), 0),
  videoPlaybackRate: v.optional(v.pipe(v.number(), v.minValue(0.25), v.maxValue(2)), 1),
  darkModeOverride: v.optional(
    v.picklist(['auto', 'force-dark', 'force-light']),
    'auto',
  ),
  imageProxyBaseUrl: v.optional(OptionalHttpsUrlSchema, ''),
  registryMirrorUrl: v.optional(OptionalHttpsUrlSchema, ''),
  surfaceOpacity: v.optional(v.pipe(v.number(), v.minValue(0), v.maxValue(1)), 1),
  autoExtractM3: v.boolean(),
  showcase: v.optional(WallpaperShowcaseConfigSchema, {
    ...DEFAULT_WALLPAPER_SHOWCASE,
  }),
  modeLink: v.optional(WallpaperModeLinkConfigSchema, {
    ...DEFAULT_WALLPAPER_MODE_LINK,
  }),
});

export const BgmSchema = v.object({
  source: v.picklist(['ambient', 'local', 'url']),
  ambientId: v.picklist(['rain', 'brown', 'ocean', 'wind']),
  streamUrl: v.pipe(v.string(), v.maxLength(2048)),
  localFileName: v.pipe(v.string(), v.maxLength(128)),
  volume: v.pipe(v.number(), v.minValue(0), v.maxValue(1)),
});
