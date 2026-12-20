import * as v from 'valibot';
import {
  hasPrototypePollutionKey,
  LocaleTextSchema,
  SafeHttpsUrlSchema,
  WidgetSizeSchema,
} from './registry-schema';

const SemverSchema = v.pipe(
  v.string(),
  v.trim(),
  v.regex(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/, 'Expected semver version'),
);

const SafeRelativeJsonPathSchema = v.pipe(
  v.string(),
  v.trim(),
  v.regex(/^[a-zA-Z0-9._-]+\.json$/, 'Expected safe relative JSON filename'),
);

export const OtaResourceEntrySchema = v.object({
  path: SafeRelativeJsonPathSchema,
  revision: v.pipe(v.number(), v.integer(), v.minValue(1)),
  updatedAt: v.string(),
  minAppVersion: v.optional(SemverSchema, '1.0.0'),
});

export const OtaManifestSchema = v.object({
  schemaVersion: v.literal(1),
  revision: v.pipe(v.number(), v.integer(), v.minValue(1)),
  updatedAt: v.string(),
  minAppVersion: v.optional(SemverSchema, '1.0.0'),
  resources: v.object({
    catalog: OtaResourceEntrySchema,
    presets: v.optional(OtaResourceEntrySchema),
    runtimeConfig: v.optional(OtaResourceEntrySchema),
    version: v.optional(OtaResourceEntrySchema),
  }),
});

export const OtaThemeSeedSchema = v.object({
  id: v.pipe(v.string(), v.regex(/^[a-z0-9-]{2,64}$/)),
  name: LocaleTextSchema,
  paradigm: v.picklist(['zen-bento', 'material-you-m3', 'terminal-mono']),
  seedColor: v.pipe(v.string(), v.regex(/^#[0-9a-fA-F]{6}$/)),
  tags: v.optional(
    v.pipe(v.array(v.pipe(v.string(), v.maxLength(32))), v.maxLength(8)),
    [],
  ),
});

export const OtaWorkspaceTemplateSchema = v.object({
  id: v.pipe(v.string(), v.regex(/^[a-z0-9-]{2,64}$/)),
  name: LocaleTextSchema,
  description: LocaleTextSchema,
  paradigm: v.picklist(['zen-bento', 'material-you-m3', 'terminal-mono']),
  widgets: v.pipe(
    v.array(
      v.object({
        widgetId: v.pipe(v.string(), v.regex(/^[a-z0-9-]{2,64}$/)),
        size: WidgetSizeSchema,
      }),
    ),
    v.minLength(1),
    v.maxLength(16),
  ),
});

export const OtaPresetsBundleSchema = v.object({
  schemaVersion: v.literal(1),
  revision: v.pipe(v.number(), v.integer(), v.minValue(1)),
  updatedAt: v.string(),
  themeSeeds: v.optional(v.pipe(v.array(OtaThemeSeedSchema), v.maxLength(64)), []),
  workspaceTemplates: v.optional(
    v.pipe(v.array(OtaWorkspaceTemplateSchema), v.maxLength(32)),
    [],
  ),
});

export const OtaRuntimeConfigSchema = v.object({
  schemaVersion: v.literal(1),
  revision: v.pipe(v.number(), v.integer(), v.minValue(1)),
  updatedAt: v.string(),
  mirrors: v.optional(
    v.object({
      rsshub: v.optional(v.pipe(v.array(SafeHttpsUrlSchema), v.maxLength(12)), []),
      dailyHot: v.optional(v.pipe(v.array(SafeHttpsUrlSchema), v.maxLength(12)), []),
      newsNow: v.optional(v.pipe(v.array(SafeHttpsUrlSchema), v.maxLength(12)), []),
      iconCdn: v.optional(v.pipe(v.array(SafeHttpsUrlSchema), v.maxLength(12)), []),
    }),
    { rsshub: [], dailyHot: [], newsNow: [], iconCdn: [] },
  ),
  recommendedSearchEngines: v.optional(
    v.pipe(
      v.array(
        v.object({
          id: v.pipe(v.string(), v.regex(/^[a-z0-9-]{1,32}$/)),
          name: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(40)),
          prefix: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(12)),
          urlTemplate: SafeHttpsUrlSchema,
        }),
      ),
      v.maxLength(24),
    ),
    [],
  ),
  fallbackQuotes: v.optional(
    v.pipe(
      v.array(
        v.object({
          text: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(280)),
          author: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(80)),
        }),
      ),
      v.maxLength(120),
    ),
    [],
  ),
});

export type OtaManifest = v.InferOutput<typeof OtaManifestSchema>;
export type OtaPresetsBundle = v.InferOutput<typeof OtaPresetsBundleSchema>;
export type OtaRuntimeConfig = v.InferOutput<typeof OtaRuntimeConfigSchema>;

export function parseOtaManifest(
  input: unknown,
): { ok: true; data: OtaManifest } | { ok: false; error: string } {
  if (hasPrototypePollutionKey(input)) {
    return { ok: false, error: 'Forbidden prototype key detected.' };
  }
  const res = v.safeParse(OtaManifestSchema, input);
  if (!res.success) {
    return { ok: false, error: res.issues[0]?.message ?? 'Invalid OTA manifest.' };
  }
  return { ok: true, data: res.output };
}

export function parseOtaPresetsBundle(
  input: unknown,
): { ok: true; data: OtaPresetsBundle } | { ok: false; error: string } {
  if (hasPrototypePollutionKey(input)) {
    return { ok: false, error: 'Forbidden prototype key detected.' };
  }
  const res = v.safeParse(OtaPresetsBundleSchema, input);
  if (!res.success) {
    return {
      ok: false,
      error: res.issues[0]?.message ?? 'Invalid OTA presets bundle.',
    };
  }
  return { ok: true, data: res.output };
}

export function parseOtaRuntimeConfig(
  input: unknown,
): { ok: true; data: OtaRuntimeConfig } | { ok: false; error: string } {
  if (hasPrototypePollutionKey(input)) {
    return { ok: false, error: 'Forbidden prototype key detected.' };
  }
  const res = v.safeParse(OtaRuntimeConfigSchema, input);
  if (!res.success) {
    return {
      ok: false,
      error: res.issues[0]?.message ?? 'Invalid OTA runtime config.',
    };
  }
  return { ok: true, data: res.output };
}
