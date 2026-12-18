import * as v from 'valibot';
import {
  isSafeHttpsUrl,
  SandboxedWidgetManifestSchema,
  WidgetSurfaceStyleSchema,
} from '@/marketplace/registry-schema';
import {
  DEFAULT_DEVELOPER_OPTIONS,
  DEFAULT_ECOSYSTEM_ENDPOINTS,
  FORBIDDEN_CONFIG_KEYS,
  isSafeHttpUrl,
  isSafeLanAllowlistEntry,
} from './dotfiles-defaults';

export {
  DEFAULT_DESKTOP_ITEMS,
  DEFAULT_DEVELOPER_OPTIONS,
  DEFAULT_ECOSYSTEM_ENDPOINTS,
  type DeclarativeWidgetSource,
  type DesktopAppItem,
  type DesktopDeclarativeWidgetItem,
  type DesktopItem,
  type DesktopOnlineWidgetItem,
  type DesktopSandboxJsWidgetItem,
  type DesktopTileSize,
  type DesktopWidgetItem,
  type DeveloperOptions,
  type DeveloperSecurityLevel,
  type EcosystemEndpoints,
  type PrimitiveConfigValue,
  type WidgetId,
  type WidgetInstanceConfig,
  type WidgetTileSize,
} from './dotfiles-defaults';

export const HexColorSchema = v.pipe(
  v.string(),
  v.trim(),
  v.regex(/^#[0-9a-fA-F]{6}$/, 'Expected 6-digit hex color (#RRGGBB)'),
);

export const SafeHttpUrlSchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(4),
  v.maxLength(2048),
  v.check(isSafeHttpUrl, 'Only valid http:// or https:// URLs are permitted'),
);

export const OptionalHttpsUrlSchema = v.pipe(
  v.string(),
  v.trim(),
  v.maxLength(512),
  v.check(
    (val) => val === '' || isSafeHttpsUrl(val),
    'Must be empty or a valid https:// URL',
  ),
);

export const WidgetTileSizeSchema = v.picklist(['2x1', '2x2', '4x2', '4x3']);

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

export const LegacyWidgetIdPicklist = v.picklist([
  'clock',
  'quick-links',
  'scratchpad',
  'todo',
  'pomodoro',
  'countdown',
  'weather',
  'bookmarks',
]);

export const DesktopAppItemSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
  kind: v.literal('app'),
  title: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(48)),
  url: SafeHttpUrlSchema,
  size: v.literal('1x1'),
  accentColor: v.optional(HexColorSchema),
});

export const DesktopDeclarativeWidgetItemSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
  kind: v.literal('declarative'),
  widgetId: v.pipe(
    v.string(),
    v.trim(),
    v.regex(/^[a-z0-9][a-z0-9-]{1,63}$/, 'Invalid declarative widgetId'),
  ),
  size: WidgetTileSizeSchema,
  source: v.optional(v.picklist(['builtin', 'registry', 'custom']), 'builtin'),
  title: v.optional(v.pipe(v.string(), v.trim(), v.maxLength(64))),
  manifestUrl: v.optional(OptionalHttpsUrlSchema),
  surfaceStyle: v.optional(WidgetSurfaceStyleSchema),
  instanceConfig: v.optional(WidgetInstanceConfigSchema),
});

export const DesktopSandboxJsWidgetItemSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
  kind: v.literal('sandbox-js'),
  size: WidgetTileSizeSchema,
  manifest: SandboxedWidgetManifestSchema,
  instanceConfig: v.optional(WidgetInstanceConfigSchema),
  trusted: v.optional(v.boolean(), false),
});

/**
 * Temporary Wave 0B/CP0 compatibility schema for legacy built-in TSX widgets.
 * Track A removes this variant in Wave 2 after migrating all 8 widgets.
 */
export const DesktopWidgetItemSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
  kind: v.literal('widget'),
  widgetId: LegacyWidgetIdPicklist,
  size: WidgetTileSizeSchema,
  instanceConfig: v.optional(WidgetInstanceConfigSchema),
});

/**
 * Temporary Wave 0B/CP0 compatibility schema for legacy online iframe widgets.
 */
export const DesktopOnlineWidgetItemSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
  kind: v.literal('online-widget'),
  size: WidgetTileSizeSchema,
  manifest: SandboxedWidgetManifestSchema,
  instanceConfig: v.optional(WidgetInstanceConfigSchema),
});

export const DesktopItemSchema = v.variant('kind', [
  DesktopAppItemSchema,
  DesktopDeclarativeWidgetItemSchema,
  DesktopSandboxJsWidgetItemSchema,
  DesktopWidgetItemSchema,
  DesktopOnlineWidgetItemSchema,
]);

export const DeveloperSecurityLevelSchema = v.picklist([
  'disabled',
  'strict-local',
  'allowlisted',
  'experimental',
]);

export const DeveloperOptionsSchema = v.object({
  enabled: v.optional(v.boolean(), DEFAULT_DEVELOPER_OPTIONS.enabled),
  securityLevel: v.optional(
    DeveloperSecurityLevelSchema,
    DEFAULT_DEVELOPER_OPTIONS.securityLevel,
  ),
  allowStorageRpc: v.optional(v.boolean(), DEFAULT_DEVELOPER_OPTIONS.allowStorageRpc),
  allowNetworkProxy: v.optional(
    v.boolean(),
    DEFAULT_DEVELOPER_OPTIONS.allowNetworkProxy,
  ),
  suspendOnBackground: v.optional(
    v.boolean(),
    DEFAULT_DEVELOPER_OPTIONS.suspendOnBackground,
  ),
  enableRpcInspector: v.optional(
    v.boolean(),
    DEFAULT_DEVELOPER_OPTIONS.enableRpcInspector,
  ),
  showWidgetBoundsDebug: v.optional(
    v.boolean(),
    DEFAULT_DEVELOPER_OPTIONS.showWidgetBoundsDebug,
  ),
  showSandboxSecurityBadge: v.optional(
    v.boolean(),
    DEFAULT_DEVELOPER_OPTIONS.showSandboxSecurityBadge,
  ),
});

const LanAllowlistEntrySchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(1),
  v.maxLength(253),
  v.check(
    isSafeLanAllowlistEntry,
    'LAN allowlist entry must be a safe host, IP, or CIDR without protocol or wildcards',
  ),
);

const FederatedCatalogUrlSchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(8),
  v.maxLength(512),
  v.check(isSafeHttpsUrl, 'Federated catalog URL must be a valid https:// URL'),
);

export const EcosystemEndpointsSchema = v.object({
  rsshubBaseUrl: v.optional(
    OptionalHttpsUrlSchema,
    DEFAULT_ECOSYSTEM_ENDPOINTS.rsshubBaseUrl,
  ),
  dailyHotBaseUrl: v.optional(
    OptionalHttpsUrlSchema,
    DEFAULT_ECOSYSTEM_ENDPOINTS.dailyHotBaseUrl,
  ),
  newsNowBaseUrl: v.optional(
    OptionalHttpsUrlSchema,
    DEFAULT_ECOSYSTEM_ENDPOINTS.newsNowBaseUrl,
  ),
  iconCdnBaseUrl: v.optional(
    OptionalHttpsUrlSchema,
    DEFAULT_ECOSYSTEM_ENDPOINTS.iconCdnBaseUrl,
  ),
  lanAllowlist: v.optional(
    v.pipe(v.array(LanAllowlistEntrySchema), v.maxLength(32)),
    [],
  ),
  federatedCatalogUrls: v.optional(
    v.pipe(v.array(FederatedCatalogUrlSchema), v.maxLength(16)),
    [],
  ),
});
