import * as v from 'valibot';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const HOSTNAME_REGEX =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
const IPV4_LITERAL_REGEX = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const RELATIVE_HTML_ENTRY_REGEX = /^[a-zA-Z0-9._/-]+\.html?$/;

export function isSafeHttpsUrl(candidate: string): boolean {
  try {
    const parsed = new URL(candidate.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidAllowedDomain(candidate: string): boolean {
  const normalized = candidate.trim().toLowerCase();
  if (!normalized || normalized.length > 253) return false;
  if (normalized.includes('*') || normalized.includes(':')) return false;
  if (
    normalized === 'localhost' ||
    normalized.endsWith('.localhost') ||
    normalized.endsWith('.local') ||
    normalized.endsWith('.internal')
  ) {
    return false;
  }
  if (IPV4_LITERAL_REGEX.test(normalized)) return false;
  return HOSTNAME_REGEX.test(normalized);
}

export function isSafeRelativeEntryFile(candidate: string): boolean {
  const trimmed = candidate.trim();
  if (!trimmed || trimmed.length > 160) return false;
  if (trimmed.startsWith('/') || trimmed.includes('\\')) return false;
  if (!RELATIVE_HTML_ENTRY_REGEX.test(trimmed)) return false;
  const segments = trimmed.split('/');
  return segments.every((seg) => seg !== '' && seg !== '.' && seg !== '..');
}

export function hasPrototypePollutionKey(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasPrototypePollutionKey(item));
  }
  for (const key of Object.keys(value as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(key)) return true;
    if (hasPrototypePollutionKey((value as Record<string, unknown>)[key])) {
      return true;
    }
  }
  return false;
}

export const SafeHttpsUrlSchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(8),
  v.maxLength(2048),
  v.check(isSafeHttpsUrl, 'Only valid https:// URLs are permitted'),
);

export const AllowedDomainSchema = v.pipe(
  v.string(),
  v.trim(),
  v.toLowerCase(),
  v.minLength(3),
  v.maxLength(253),
  v.check(
    isValidAllowedDomain,
    'Domain must be a public hostname without wildcards, ports, or private ranges',
  ),
);

export const LocaleTextSchema = v.object({
  en: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(240)),
  zh: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(240)),
});

export const WidgetSizeSchema = v.picklist(['2x1', '2x2', '4x2', '4x3']);

export const WidgetCategorySchema = v.picklist([
  'productivity',
  'developer',
  'reading',
  'time',
  'finance',
  'creative',
]);

export const WidgetSurfaceStyleSchema = v.picklist(['card', 'minimal', 'frameless']);

export const WidgetThemeModeSchema = v.picklist(['adaptive', 'custom']);

export const WidgetSourceSchema = v.variant('kind', [
  v.object({
    kind: v.literal('remote'),
    entryUrl: SafeHttpsUrlSchema,
  }),
  v.object({
    kind: v.literal('local-pack'),
    packId: v.pipe(
      v.string(),
      v.regex(/^[a-z0-9_-]{2,64}$/, 'Invalid local-pack packId'),
    ),
    entryFile: v.pipe(
      v.string(),
      v.trim(),
      v.minLength(1),
      v.maxLength(160),
      v.check(isSafeRelativeEntryFile, 'entryFile must be a safe relative HTML path'),
    ),
  }),
]);

export const WidgetPermissionsSchema = v.object({
  storage: v.optional(v.boolean(), false),
  domains: v.optional(v.pipe(v.array(AllowedDomainSchema), v.maxLength(16)), []),
});

const ConfigKeySchema = v.pipe(
  v.string(),
  v.trim(),
  v.regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,47}$/, 'Invalid config field key'),
  v.check((k) => !FORBIDDEN_KEYS.has(k), 'Forbidden config key'),
);

export const WidgetConfigFieldSchema = v.variant('type', [
  v.object({
    key: ConfigKeySchema,
    type: v.literal('string'),
    label: LocaleTextSchema,
    default: v.optional(v.pipe(v.string(), v.maxLength(256)), ''),
    placeholder: v.optional(LocaleTextSchema),
    maxLength: v.optional(
      v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(256)),
    ),
  }),
  v.object({
    key: ConfigKeySchema,
    type: v.literal('number'),
    label: LocaleTextSchema,
    default: v.optional(v.number(), 0),
    min: v.optional(v.number()),
    max: v.optional(v.number()),
    step: v.optional(v.pipe(v.number(), v.minValue(0.01))),
  }),
  v.object({
    key: ConfigKeySchema,
    type: v.literal('boolean'),
    label: LocaleTextSchema,
    default: v.optional(v.boolean(), false),
  }),
  v.object({
    key: ConfigKeySchema,
    type: v.literal('select'),
    label: LocaleTextSchema,
    default: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
    options: v.pipe(
      v.array(
        v.object({
          value: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
          label: LocaleTextSchema,
        }),
      ),
      v.minLength(1),
      v.maxLength(32),
    ),
  }),
]);

export const SandboxedWidgetManifestSchema = v.object({
  schemaVersion: v.literal(2),
  id: v.pipe(v.string(), v.regex(/^[a-z0-9-]{2,48}$/, 'Invalid widget id')),
  version: v.pipe(
    v.string(),
    v.regex(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/, 'Expected semver version'),
  ),
  name: LocaleTextSchema,
  description: LocaleTextSchema,
  author: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(64)),
  category: WidgetCategorySchema,
  defaultSize: WidgetSizeSchema,
  supportedSizes: v.pipe(v.array(WidgetSizeSchema), v.minLength(1), v.maxLength(4)),
  surfaceStyle: v.optional(WidgetSurfaceStyleSchema, 'card'),
  themeMode: v.optional(WidgetThemeModeSchema, 'adaptive'),
  thumbnailUrl: v.optional(SafeHttpsUrlSchema),
  source: WidgetSourceSchema,
  permissions: v.optional(WidgetPermissionsSchema, { storage: false, domains: [] }),
  configSchema: v.optional(
    v.pipe(v.array(WidgetConfigFieldSchema), v.maxLength(24)),
    [],
  ),
});

export const OnlineCuratedAppSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
  title: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(48)),
  url: SafeHttpsUrlSchema,
  category: v.picklist(['developer', 'ai', 'media']),
  accentColor: v.pipe(v.string(), v.regex(/^#[0-9a-fA-F]{6}$/)),
  description: LocaleTextSchema,
});

export const OnlineRegistryCatalogSchema = v.object({
  schemaVersion: v.union([v.literal(2), v.literal(3)]),
  updatedAt: v.string(),
  declarativeWidgets: v.optional(v.pipe(v.array(v.unknown()), v.maxLength(120)), []),
  widgets: v.optional(
    v.pipe(v.array(SandboxedWidgetManifestSchema), v.maxLength(120)),
    [],
  ),
  curatedApps: v.optional(
    v.pipe(v.array(OnlineCuratedAppSchema), v.maxLength(120)),
    [],
  ),
});

export type WidgetSurfaceStyle = v.InferOutput<typeof WidgetSurfaceStyleSchema>;
export type WidgetThemeMode = v.InferOutput<typeof WidgetThemeModeSchema>;
export type WidgetCategory = v.InferOutput<typeof WidgetCategorySchema>;
export type WidgetSource = v.InferOutput<typeof WidgetSourceSchema>;
export type WidgetPermissions = v.InferOutput<typeof WidgetPermissionsSchema>;
export type WidgetConfigField = v.InferOutput<typeof WidgetConfigFieldSchema>;
export type SandboxedWidgetManifest = v.InferOutput<
  typeof SandboxedWidgetManifestSchema
>;
export type OnlineWidgetManifest = SandboxedWidgetManifest;
export type OnlineCuratedApp = v.InferOutput<typeof OnlineCuratedAppSchema>;
export type OnlineRegistryCatalog = v.InferOutput<typeof OnlineRegistryCatalogSchema>;

function formatValibotIssue(issue: v.BaseIssue<unknown>): string {
  const path = issue.path?.map((p) => String(p.key)).join('.');
  return path ? `${path}: ${issue.message}` : issue.message;
}

export function parseSandboxedWidgetManifest(
  rawJson: string,
): { ok: true; data: SandboxedWidgetManifest } | { ok: false; error: string } {
  let parsedUnknown: unknown;
  try {
    parsedUnknown = JSON.parse(rawJson.trim());
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }
  if (hasPrototypePollutionKey(parsedUnknown)) {
    return { ok: false, error: 'Forbidden prototype key detected.' };
  }
  const result = v.safeParse(SandboxedWidgetManifestSchema, parsedUnknown);
  if (!result.success) {
    return { ok: false, error: formatValibotIssue(result.issues[0]) };
  }
  return { ok: true, data: result.output };
}

export const parseOnlineWidgetManifest = parseSandboxedWidgetManifest;

export function parseOnlineRegistryCatalog(
  rawJson: string,
): { ok: true; data: OnlineRegistryCatalog } | { ok: false; error: string } {
  let parsedUnknown: unknown;
  try {
    parsedUnknown = JSON.parse(rawJson.trim());
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }
  if (hasPrototypePollutionKey(parsedUnknown)) {
    return { ok: false, error: 'Forbidden prototype key detected.' };
  }
  const result = v.safeParse(OnlineRegistryCatalogSchema, parsedUnknown);
  if (!result.success) {
    return { ok: false, error: formatValibotIssue(result.issues[0]) };
  }
  return { ok: true, data: result.output };
}
