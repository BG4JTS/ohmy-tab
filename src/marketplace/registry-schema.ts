import * as v from 'valibot';

export function isSafeHttpsUrl(candidate: string): boolean {
  try {
    const parsed = new URL(candidate.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const SafeHttpsUrlSchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(8),
  v.maxLength(2048),
  v.check(isSafeHttpsUrl, 'Only valid https:// URLs are permitted'),
);

const LocaleTextSchema = v.object({
  en: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(240)),
  zh: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(240)),
});

const WidgetSizeSchema = v.picklist(['2x1', '2x2', '4x2', '4x3']);

const MetricMappingSchema = v.object({
  label: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(32)),
  value: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(160)),
});

const DeclarativeSourceSchema = v.variant('kind', [
  v.object({
    kind: v.literal('computed'),
    preset: v.picklist(['year-progress']),
  }),
  v.object({
    kind: v.picklist(['json', 'rss']),
    url: SafeHttpsUrlSchema,
    refreshMinutes: v.optional(
      v.pipe(v.number(), v.integer(), v.minValue(5), v.maxValue(1440)),
      30,
    ),
  }),
]);

const DeclarativeMappingSchema = v.object({
  itemsPath: v.optional(v.pipe(v.string(), v.maxLength(120))),
  title: v.optional(v.pipe(v.string(), v.maxLength(160))),
  subtitle: v.optional(v.pipe(v.string(), v.maxLength(160))),
  url: v.optional(v.pipe(v.string(), v.maxLength(160))),
  primaryValue: v.optional(v.pipe(v.string(), v.maxLength(240))),
  progress: v.optional(v.pipe(v.string(), v.maxLength(64))),
  metrics: v.optional(v.pipe(v.array(MetricMappingSchema), v.maxLength(8))),
  secondaryMetrics: v.optional(v.pipe(v.array(MetricMappingSchema), v.maxLength(4))),
});

export const DeclarativeWidgetManifestSchema = v.object({
  id: v.pipe(v.string(), v.regex(/^[a-z0-9-]{2,48}$/, 'Invalid widget id')),
  runtime: v.literal('declarative'),
  name: LocaleTextSchema,
  description: LocaleTextSchema,
  category: v.picklist(['productivity', 'developer', 'reading', 'time', 'finance']),
  author: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(64)),
  defaultSize: WidgetSizeSchema,
  supportedSizes: v.pipe(v.array(WidgetSizeSchema), v.minLength(1), v.maxLength(4)),
  template: v.picklist(['feed-list', 'metric-grid', 'progress-card']),
  source: DeclarativeSourceSchema,
  mapping: DeclarativeMappingSchema,
});

export const EmbedWidgetManifestSchema = v.object({
  id: v.pipe(v.string(), v.regex(/^[a-z0-9-]{2,48}$/, 'Invalid widget id')),
  runtime: v.literal('embed'),
  name: LocaleTextSchema,
  description: LocaleTextSchema,
  category: v.picklist(['productivity', 'developer', 'reading', 'time', 'finance']),
  author: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(64)),
  defaultSize: WidgetSizeSchema,
  supportedSizes: v.pipe(v.array(WidgetSizeSchema), v.minLength(1), v.maxLength(4)),
  embedUrl: SafeHttpsUrlSchema,
});

export const OnlineWidgetManifestSchema = v.variant('runtime', [
  DeclarativeWidgetManifestSchema,
  EmbedWidgetManifestSchema,
]);

export const OnlineCuratedAppSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
  title: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(48)),
  url: SafeHttpsUrlSchema,
  category: v.picklist(['developer', 'ai', 'media']),
  accentColor: v.pipe(v.string(), v.regex(/^#[0-9a-fA-F]{6}$/)),
  description: LocaleTextSchema,
});

export const OnlineRegistryCatalogSchema = v.object({
  schemaVersion: v.literal(1),
  updatedAt: v.string(),
  widgets: v.pipe(v.array(OnlineWidgetManifestSchema), v.maxLength(120)),
  curatedApps: v.optional(
    v.pipe(v.array(OnlineCuratedAppSchema), v.maxLength(120)),
    [],
  ),
});

export type DeclarativeWidgetManifest = v.InferOutput<
  typeof DeclarativeWidgetManifestSchema
>;
export type EmbedWidgetManifest = v.InferOutput<typeof EmbedWidgetManifestSchema>;
export type OnlineWidgetManifest = v.InferOutput<typeof OnlineWidgetManifestSchema>;
export type OnlineCuratedApp = v.InferOutput<typeof OnlineCuratedAppSchema>;
export type OnlineRegistryCatalog = v.InferOutput<typeof OnlineRegistryCatalogSchema>;

export function parseOnlineWidgetManifest(
  rawJson: string,
): { ok: true; data: OnlineWidgetManifest } | { ok: false; error: string } {
  let parsedUnknown: unknown;
  try {
    parsedUnknown = JSON.parse(rawJson.trim());
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }
  const result = v.safeParse(OnlineWidgetManifestSchema, parsedUnknown);
  if (!result.success) {
    const first = result.issues[0];
    const path = first.path?.map((p) => String(p.key)).join('.');
    return {
      ok: false,
      error: path ? `${path}: ${first.message}` : first.message,
    };
  }
  return { ok: true, data: result.output };
}

export function buildCustomRssManifest(
  title: string,
  rssUrl: string,
): { ok: true; data: DeclarativeWidgetManifest } | { ok: false; error: string } {
  const cleanTitle = title.trim().slice(0, 48);
  const cleanUrl = rssUrl.trim();
  if (!cleanTitle) {
    return { ok: false, error: 'Feed title is required.' };
  }
  if (!isSafeHttpsUrl(cleanUrl)) {
    return { ok: false, error: 'RSS/Atom URL must use https://.' };
  }
  const slug = cleanTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);
  const id = `rss-${slug || 'feed'}-${Date.now().toString(36).slice(-4)}`;
  return {
    ok: true,
    data: {
      id,
      runtime: 'declarative',
      name: { en: cleanTitle, zh: cleanTitle },
      description: {
        en: `Custom RSS subscription (${new URL(cleanUrl).hostname})`,
        zh: `自定义 RSS 订阅（${new URL(cleanUrl).hostname}）`,
      },
      category: 'reading',
      author: 'Custom RSS',
      defaultSize: '4x2',
      supportedSizes: ['2x2', '4x2', '4x3'],
      template: 'feed-list',
      source: {
        kind: 'rss',
        url: cleanUrl,
        refreshMinutes: 30,
      },
      mapping: {
        title: '{{title}}',
        subtitle: '{{published}}',
        url: '{{link}}',
      },
    },
  };
}
