import * as v from 'valibot';
import {
  AllowedDomainSchema,
  hasPrototypePollutionKey,
  LocaleTextSchema,
  WidgetCategorySchema,
  WidgetConfigFieldSchema,
  WidgetSizeSchema,
  WidgetSurfaceStyleSchema,
} from '@/marketplace/registry-schema';

export const DECLARATIVE_SCHEMA_VERSION = 1 as const;
export const MAX_LAYOUT_DEPTH = 10;
export const MAX_LAYOUT_NODES = 120;

export const LocaleTextOrStringSchema = v.union([
  v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(240)),
  LocaleTextSchema,
]);

export type LocaleTextOrString = v.InferOutput<typeof LocaleTextOrStringSchema>;

export function resolveLocaleText(
  text: LocaleTextOrString | undefined,
  locale: string,
  fallback = '',
): string {
  if (!text) return fallback;
  if (typeof text === 'string') return text;
  return locale.toLowerCase().startsWith('zh') ? text.zh : text.en;
}

const SafeIdentifierSchema = v.pipe(
  v.string(),
  v.trim(),
  v.regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/, 'Invalid identifier'),
);

const SafeWidgetIdSchema = v.pipe(
  v.string(),
  v.trim(),
  v.regex(/^[a-z0-9][a-z0-9-]{1,63}$/, 'Invalid declarative widget id'),
);

const SafeUrlOrVirtualSchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(4),
  v.maxLength(2048),
  v.check((val) => {
    const lower = val.toLowerCase();
    return (
      lower.startsWith('https://') ||
      lower.startsWith('http://') ||
      lower.startsWith('rsshub://') ||
      lower.startsWith('dailyhot://') ||
      lower.startsWith('newsnow://') ||
      val.includes('{{')
    );
  }, 'URL must use https://, http:// (LAN allowlisted), virtual protocol, or template'),
);

export const DeclarativePermissionsSchema = v.object({
  storage: v.optional(v.boolean(), false),
  domains: v.optional(v.pipe(v.array(AllowedDomainSchema), v.maxLength(16)), []),
  browser: v.optional(
    v.pipe(v.array(v.picklist(['bookmarks', 'topSites'])), v.maxLength(4)),
    [],
  ),
  lan: v.optional(v.boolean(), false),
});

export type DeclarativePermissions = v.InferOutput<typeof DeclarativePermissionsSchema>;

export const DeclarativeDataSourceSchema = v.variant('type', [
  v.object({
    type: v.literal('static'),
    data: v.unknown(),
  }),
  v.object({
    type: v.literal('http-json'),
    url: SafeUrlOrVirtualSchema,
    headers: v.optional(v.record(v.string(), v.string())),
    refreshSeconds: v.optional(
      v.pipe(v.number(), v.integer(), v.minValue(15), v.maxValue(86400)),
      300,
    ),
    pick: v.optional(v.pipe(v.string(), v.maxLength(128))),
    fallback: v.optional(v.unknown()),
  }),
  v.object({
    type: v.literal('rss-atom'),
    url: SafeUrlOrVirtualSchema,
    limit: v.optional(
      v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(50)),
      12,
    ),
    refreshSeconds: v.optional(
      v.pipe(v.number(), v.integer(), v.minValue(60), v.maxValue(86400)),
      600,
    ),
    fallback: v.optional(v.unknown()),
  }),
  v.object({
    type: v.literal('ical'),
    url: SafeUrlOrVirtualSchema,
    daysAhead: v.optional(
      v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(90)),
      14,
    ),
    limit: v.optional(
      v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(30)),
      10,
    ),
    refreshSeconds: v.optional(
      v.pipe(v.number(), v.integer(), v.minValue(60), v.maxValue(86400)),
      900,
    ),
    fallback: v.optional(v.unknown()),
  }),
  v.object({
    type: v.literal('local-kv'),
    key: v.optional(SafeIdentifierSchema),
    defaultValue: v.optional(v.unknown()),
    builtinBinding: v.optional(
      v.picklist([
        'quickLinks',
        'todos',
        'notes',
        'countdowns',
        'pomodoro',
        'worldClocks',
        'weather',
      ]),
    ),
  }),
  v.object({
    type: v.literal('browser'),
    api: v.picklist(['bookmarks', 'topSites']),
    limit: v.optional(
      v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(48)),
      16,
    ),
  }),
  v.object({
    type: v.literal('system'),
    kind: v.picklist([
      'time',
      'year-progress',
      'context',
      'weather-context',
      'calendar-context',
      'daily-seed',
      'holiday-countdown',
    ]),
  }),
]);

export type DeclarativeDataSource = v.InferOutput<typeof DeclarativeDataSourceSchema>;

export const DeclarativeActionSchema = v.variant('type', [
  v.object({
    type: v.literal('open-url'),
    url: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(2048)),
  }),
  v.object({
    type: v.literal('copy-text'),
    text: v.pipe(v.string(), v.maxLength(2048)),
  }),
  v.object({
    type: v.literal('refresh'),
    source: v.optional(SafeIdentifierSchema),
  }),
  v.object({
    type: v.literal('kv-set'),
    key: SafeIdentifierSchema,
    value: v.unknown(),
  }),
  v.object({
    type: v.literal('kv-toggle'),
    key: SafeIdentifierSchema,
    itemId: v.optional(v.string()),
  }),
  v.object({
    type: v.literal('kv-append'),
    key: SafeIdentifierSchema,
    item: v.unknown(),
    maxItems: v.optional(
      v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(200)),
      50,
    ),
  }),
  v.object({
    type: v.literal('kv-remove'),
    key: SafeIdentifierSchema,
    itemId: v.pipe(v.string(), v.minLength(1), v.maxLength(128)),
  }),
  v.object({
    type: v.literal('kv-cycle'),
    key: SafeIdentifierSchema,
    items: v.optional(v.pipe(v.array(v.unknown()), v.minLength(1), v.maxLength(128))),
    itemsTemplate: v.optional(v.pipe(v.string(), v.maxLength(1024))),
    step: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(16)), 1),
  }),
  v.object({
    type: v.literal('kv-random-pick'),
    key: SafeIdentifierSchema,
    items: v.optional(v.pipe(v.array(v.unknown()), v.minLength(1), v.maxLength(200))),
    itemsTemplate: v.optional(v.pipe(v.string(), v.maxLength(2048))),
    avoidRepeat: v.optional(v.boolean(), true),
  }),
  v.object({
    type: v.literal('open-config'),
  }),
]);

export type DeclarativeAction = v.InferOutput<typeof DeclarativeActionSchema>;

export type ActionRef = string | DeclarativeAction;

export type ToneToken =
  | 'default'
  | 'muted'
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'danger';

export interface DeclarativeBlockBase {
  when?: string;
  each?: string;
  as?: string;
  limit?: number;
  action?: ActionRef;
  className?: string;
}

export interface StackBlockNode extends DeclarativeBlockBase {
  type: 'stack';
  direction?: 'vertical' | 'horizontal';
  gap?: 'none' | 'xs' | 'sm' | 'md' | 'lg';
  align?: 'start' | 'center' | 'end' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'between';
  wrap?: boolean;
  children: DeclarativeBlockNode[];
}

export interface GridBlockNode extends DeclarativeBlockBase {
  type: 'grid';
  columns?: number;
  gap?: 'none' | 'xs' | 'sm' | 'md' | 'lg';
  children: DeclarativeBlockNode[];
}

export interface HeaderBlockNode extends DeclarativeBlockBase {
  type: 'header';
  title: string;
  subtitle?: string;
  icon?: string;
  badge?: string;
}

export interface DividerBlockNode extends DeclarativeBlockBase {
  type: 'divider';
}

export interface SpacerBlockNode extends DeclarativeBlockBase {
  type: 'spacer';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'flex';
}

export interface TextBlockNode extends DeclarativeBlockBase {
  type: 'text';
  value: string;
  tone?: ToneToken;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  weight?: 'normal' | 'medium' | 'semibold' | 'bold';
  truncate?: boolean;
  mono?: boolean;
  lines?: number;
}

export interface BadgeBlockNode extends DeclarativeBlockBase {
  type: 'badge';
  label: string;
  tone?: ToneToken;
  icon?: string;
}

export interface MetricBlockNode extends DeclarativeBlockBase {
  type: 'metric';
  label: string;
  value: string;
  unit?: string;
  delta?: string;
  trend?: 'up' | 'down' | 'neutral';
  icon?: string;
}

export interface ProgressBlockNode extends DeclarativeBlockBase {
  type: 'progress';
  value: number | string;
  max?: number | string;
  label?: string;
  showPercent?: boolean;
  tone?: ToneToken;
}

export interface SparklineBlockNode extends DeclarativeBlockBase {
  type: 'sparkline';
  values: string | number[];
  tone?: ToneToken;
  height?: number;
  showArea?: boolean;
}

export interface HeatmapBlockNode extends DeclarativeBlockBase {
  type: 'heatmap';
  cells?: string;
  source?: string;
  weeks?: number;
  label?: string;
  interactive?: boolean;
}

export interface ListBlockNode extends DeclarativeBlockBase {
  type: 'list';
  items: string;
  emptyText?: string;
  titleField?: string;
  subtitleField?: string;
  metaField?: string;
  urlField?: string;
  iconField?: string;
}

export interface FeedBlockNode extends DeclarativeBlockBase {
  type: 'feed';
  items: string;
  emptyText?: string;
  showDate?: boolean;
  showSource?: boolean;
}

export interface LinkGridBlockNode extends DeclarativeBlockBase {
  type: 'link-grid';
  items: string;
  columns?: number;
  emptyText?: string;
  showFavicon?: boolean;
}

export interface LiveClockBlockNode extends DeclarativeBlockBase {
  type: 'live-clock';
  showSeconds?: boolean;
  use24Hour?: boolean;
  showDate?: boolean;
  showLunar?: boolean;
  worldClocksSource?: string;
}

export interface CountdownViewBlockNode extends DeclarativeBlockBase {
  type: 'countdown-view';
  source?: string;
  emptyText?: string;
}

export interface PomodoroTimerBlockNode extends DeclarativeBlockBase {
  type: 'pomodoro-timer';
  focusMinutes?: number | string;
  breakMinutes?: number | string;
}

export interface ChecklistEditorBlockNode extends DeclarativeBlockBase {
  type: 'checklist-editor';
  source?: string;
  placeholder?: string;
  maxItems?: number;
}

export interface NotePadBlockNode extends DeclarativeBlockBase {
  type: 'note-pad';
  source?: string;
  placeholder?: string;
}

export interface BreathingGuideBlockNode extends DeclarativeBlockBase {
  type: 'breathing-guide';
  inhaleSeconds?: number;
  holdSeconds?: number;
  exhaleSeconds?: number;
}

export type DeclarativeBlockNode =
  | StackBlockNode
  | GridBlockNode
  | HeaderBlockNode
  | DividerBlockNode
  | SpacerBlockNode
  | TextBlockNode
  | BadgeBlockNode
  | MetricBlockNode
  | ProgressBlockNode
  | SparklineBlockNode
  | HeatmapBlockNode
  | ListBlockNode
  | FeedBlockNode
  | LinkGridBlockNode
  | LiveClockBlockNode
  | CountdownViewBlockNode
  | PomodoroTimerBlockNode
  | ChecklistEditorBlockNode
  | NotePadBlockNode
  | BreathingGuideBlockNode;

const ToneSchema = v.picklist([
  'default',
  'muted',
  'primary',
  'secondary',
  'tertiary',
  'danger',
]);

const GapSchema = v.picklist(['none', 'xs', 'sm', 'md', 'lg']);

const ActionRefSchema = v.union([SafeIdentifierSchema, DeclarativeActionSchema]);

const SAFE_DECLARATIVE_CLASS_TOKENS = new Set([
  'text-left',
  'text-center',
  'text-right',
  'italic',
  'underline',
  'line-through',
  'uppercase',
  'lowercase',
  'capitalize',
  'tabular-nums',
  'truncate',
  'break-words',
  'select-text',
  'select-none',
  'opacity-50',
  'opacity-60',
  'opacity-70',
  'opacity-75',
  'opacity-80',
  'opacity-90',
  'opacity-100',
  'self-start',
  'self-center',
  'self-end',
  'self-stretch',
  'flex-1',
  'shrink-0',
  'min-w-0',
  'w-full',
  'h-full',
]);

/**
 * Strips any untrusted utility class from declarative block `className`
 * (preventing `fixed inset-0 z-50 w-screen h-screen` full-page hijacking).
 */
export function sanitizeDeclarativeClassName(raw: string | undefined): string {
  if (!raw) return '';
  return raw
    .trim()
    .split(/\s+/)
    .filter((token) => SAFE_DECLARATIVE_CLASS_TOKENS.has(token))
    .join(' ');
}

const BaseFields = {
  when: v.optional(v.pipe(v.string(), v.maxLength(256))),
  each: v.optional(v.pipe(v.string(), v.maxLength(128))),
  as: v.optional(SafeIdentifierSchema),
  limit: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(100))),
  action: v.optional(ActionRefSchema),
  className: v.optional(
    v.pipe(
      v.string(),
      v.maxLength(120),
      v.transform((raw) => sanitizeDeclarativeClassName(raw)),
    ),
  ),
};

export const DeclarativeBlockNodeSchema: v.GenericSchema<
  unknown,
  DeclarativeBlockNode
> = v.lazy(() =>
  v.variant('type', [
    v.object({
      ...BaseFields,
      type: v.literal('stack'),
      direction: v.optional(v.picklist(['vertical', 'horizontal']), 'vertical'),
      gap: v.optional(GapSchema, 'sm'),
      align: v.optional(v.picklist(['start', 'center', 'end', 'stretch'])),
      justify: v.optional(v.picklist(['start', 'center', 'end', 'between'])),
      wrap: v.optional(v.boolean()),
      children: v.pipe(v.array(DeclarativeBlockNodeSchema), v.maxLength(40)),
    }),
    v.object({
      ...BaseFields,
      type: v.literal('grid'),
      columns: v.optional(
        v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(6)),
        2,
      ),
      gap: v.optional(GapSchema, 'sm'),
      children: v.pipe(v.array(DeclarativeBlockNodeSchema), v.maxLength(40)),
    }),
    v.object({
      ...BaseFields,
      type: v.literal('header'),
      title: v.pipe(v.string(), v.maxLength(240)),
      subtitle: v.optional(v.pipe(v.string(), v.maxLength(240))),
      icon: v.optional(v.pipe(v.string(), v.maxLength(96))),
      badge: v.optional(v.pipe(v.string(), v.maxLength(64))),
    }),
    v.object({
      ...BaseFields,
      type: v.literal('divider'),
    }),
    v.object({
      ...BaseFields,
      type: v.literal('spacer'),
      size: v.optional(v.picklist(['xs', 'sm', 'md', 'lg', 'flex']), 'sm'),
    }),
    v.object({
      ...BaseFields,
      type: v.literal('text'),
      value: v.pipe(v.string(), v.maxLength(1024)),
      tone: v.optional(ToneSchema, 'default'),
      size: v.optional(v.picklist(['xs', 'sm', 'md', 'lg', 'xl']), 'sm'),
      weight: v.optional(v.picklist(['normal', 'medium', 'semibold', 'bold'])),
      truncate: v.optional(v.boolean()),
      mono: v.optional(v.boolean()),
      lines: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(8))),
    }),
    v.object({
      ...BaseFields,
      type: v.literal('badge'),
      label: v.pipe(v.string(), v.maxLength(120)),
      tone: v.optional(ToneSchema, 'secondary'),
      icon: v.optional(v.pipe(v.string(), v.maxLength(96))),
    }),
    v.object({
      ...BaseFields,
      type: v.literal('metric'),
      label: v.pipe(v.string(), v.maxLength(120)),
      value: v.pipe(v.string(), v.maxLength(120)),
      unit: v.optional(v.pipe(v.string(), v.maxLength(32))),
      delta: v.optional(v.pipe(v.string(), v.maxLength(64))),
      trend: v.optional(v.picklist(['up', 'down', 'neutral'])),
      icon: v.optional(v.pipe(v.string(), v.maxLength(96))),
    }),
    v.object({
      ...BaseFields,
      type: v.literal('progress'),
      value: v.union([v.number(), v.pipe(v.string(), v.maxLength(128))]),
      max: v.optional(v.union([v.number(), v.pipe(v.string(), v.maxLength(128))]), 100),
      label: v.optional(v.pipe(v.string(), v.maxLength(120))),
      showPercent: v.optional(v.boolean(), true),
      tone: v.optional(ToneSchema, 'primary'),
    }),
    v.object({
      ...BaseFields,
      type: v.literal('sparkline'),
      values: v.union([
        v.pipe(v.string(), v.maxLength(128)),
        v.pipe(v.array(v.number()), v.maxLength(64)),
      ]),
      tone: v.optional(ToneSchema, 'primary'),
      height: v.optional(
        v.pipe(v.number(), v.integer(), v.minValue(20), v.maxValue(120)),
        40,
      ),
      showArea: v.optional(v.boolean(), true),
    }),
    v.object({
      ...BaseFields,
      type: v.literal('heatmap'),
      cells: v.optional(v.pipe(v.string(), v.maxLength(128))),
      source: v.optional(SafeIdentifierSchema),
      weeks: v.optional(
        v.pipe(v.number(), v.integer(), v.minValue(4), v.maxValue(26)),
        12,
      ),
      label: v.optional(v.pipe(v.string(), v.maxLength(120))),
      interactive: v.optional(v.boolean(), false),
    }),
    v.object({
      ...BaseFields,
      type: v.literal('list'),
      items: v.pipe(v.string(), v.maxLength(128)),
      emptyText: v.optional(v.pipe(v.string(), v.maxLength(160))),
      titleField: v.optional(v.pipe(v.string(), v.maxLength(64)), 'title'),
      subtitleField: v.optional(v.pipe(v.string(), v.maxLength(64))),
      metaField: v.optional(v.pipe(v.string(), v.maxLength(64))),
      urlField: v.optional(v.pipe(v.string(), v.maxLength(64)), 'url'),
      iconField: v.optional(v.pipe(v.string(), v.maxLength(64))),
    }),
    v.object({
      ...BaseFields,
      type: v.literal('feed'),
      items: v.pipe(v.string(), v.maxLength(128)),
      emptyText: v.optional(v.pipe(v.string(), v.maxLength(160))),
      showDate: v.optional(v.boolean(), true),
      showSource: v.optional(v.boolean(), true),
    }),
    v.object({
      ...BaseFields,
      type: v.literal('link-grid'),
      items: v.pipe(v.string(), v.maxLength(128)),
      columns: v.optional(
        v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(6)),
        3,
      ),
      emptyText: v.optional(v.pipe(v.string(), v.maxLength(160))),
      showFavicon: v.optional(v.boolean(), true),
    }),
    v.object({
      ...BaseFields,
      type: v.literal('live-clock'),
      showSeconds: v.optional(v.boolean()),
      use24Hour: v.optional(v.boolean()),
      showDate: v.optional(v.boolean(), true),
      showLunar: v.optional(v.boolean(), false),
      worldClocksSource: v.optional(SafeIdentifierSchema),
    }),
    v.object({
      ...BaseFields,
      type: v.literal('countdown-view'),
      source: v.optional(SafeIdentifierSchema),
      emptyText: v.optional(v.pipe(v.string(), v.maxLength(160))),
    }),
    v.object({
      ...BaseFields,
      type: v.literal('pomodoro-timer'),
      focusMinutes: v.optional(v.union([v.number(), v.string()]), 25),
      breakMinutes: v.optional(v.union([v.number(), v.string()]), 5),
    }),
    v.object({
      ...BaseFields,
      type: v.literal('checklist-editor'),
      source: v.optional(SafeIdentifierSchema),
      placeholder: v.optional(v.pipe(v.string(), v.maxLength(120))),
      maxItems: v.optional(
        v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(100)),
        50,
      ),
    }),
    v.object({
      ...BaseFields,
      type: v.literal('note-pad'),
      source: v.optional(SafeIdentifierSchema),
      placeholder: v.optional(v.pipe(v.string(), v.maxLength(120))),
    }),
    v.object({
      ...BaseFields,
      type: v.literal('breathing-guide'),
      inhaleSeconds: v.optional(
        v.pipe(v.number(), v.integer(), v.minValue(2), v.maxValue(10)),
        4,
      ),
      holdSeconds: v.optional(
        v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(10)),
        4,
      ),
      exhaleSeconds: v.optional(
        v.pipe(v.number(), v.integer(), v.minValue(2), v.maxValue(12)),
        6,
      ),
    }),
  ]),
);

function inspectLayoutBounds(
  node: DeclarativeBlockNode,
  depth = 1,
  counter = { count: 0 },
): string | null {
  counter.count += 1;
  if (depth > MAX_LAYOUT_DEPTH) {
    return `Layout exceeds maximum nesting depth of ${MAX_LAYOUT_DEPTH}.`;
  }
  if (counter.count > MAX_LAYOUT_NODES) {
    return `Layout exceeds maximum node count of ${MAX_LAYOUT_NODES}.`;
  }
  if (node.type === 'stack' || node.type === 'grid') {
    for (const child of node.children) {
      const err = inspectLayoutBounds(child, depth + 1, counter);
      if (err) return err;
    }
  }
  return null;
}

export const DeclarativeWidgetSpecSchema = v.pipe(
  v.object({
    schemaVersion: v.literal(DECLARATIVE_SCHEMA_VERSION),
    id: SafeWidgetIdSchema,
    version: v.optional(
      v.pipe(
        v.string(),
        v.regex(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/, 'Expected semver version'),
      ),
      '1.0.0',
    ),
    name: LocaleTextOrStringSchema,
    description: v.optional(
      v.union([v.pipe(v.string(), v.trim(), v.maxLength(240)), LocaleTextSchema]),
      '',
    ),
    author: v.optional(v.pipe(v.string(), v.trim(), v.maxLength(64)), 'OhMyTab'),
    category: v.optional(WidgetCategorySchema, 'productivity'),
    icon: v.optional(v.pipe(v.string(), v.trim(), v.maxLength(96))),
    defaultSize: v.optional(WidgetSizeSchema, '2x2'),
    supportedSizes: v.optional(
      v.pipe(v.array(WidgetSizeSchema), v.minLength(1), v.maxLength(4)),
      ['2x1', '2x2', '4x2', '4x3'],
    ),
    surfaceStyle: v.optional(WidgetSurfaceStyleSchema, 'card'),
    permissions: v.optional(DeclarativePermissionsSchema, {
      storage: false,
      domains: [],
      browser: [],
      lan: false,
    }),
    configSchema: v.optional(
      v.pipe(v.array(WidgetConfigFieldSchema), v.maxLength(24)),
      [],
    ),
    sources: v.optional(
      v.record(SafeIdentifierSchema, DeclarativeDataSourceSchema),
      {},
    ),
    actions: v.optional(v.record(SafeIdentifierSchema, DeclarativeActionSchema), {}),
    layout: DeclarativeBlockNodeSchema,
  }),
  v.check(
    (spec) => Object.keys(spec.sources).length <= 8,
    'At most 8 data sources are allowed per declarative widget',
  ),
  v.check(
    (spec) => Object.keys(spec.actions).length <= 16,
    'At most 16 named actions are allowed per declarative widget',
  ),
  v.check(
    (spec) => inspectLayoutBounds(spec.layout) === null,
    'Layout tree exceeds depth or node budget',
  ),
);

export type DeclarativeWidgetSpec = v.InferOutput<typeof DeclarativeWidgetSpecSchema>;

export type ValidateDeclarativeSpecResult =
  | { ok: true; data: DeclarativeWidgetSpec }
  | { ok: false; error: string };

export function validateDeclarativeWidgetSpec(
  input: unknown,
): ValidateDeclarativeSpecResult {
  if (hasPrototypePollutionKey(input)) {
    return { ok: false, error: 'Forbidden prototype pollution key detected.' };
  }
  const parsed = v.safeParse(DeclarativeWidgetSpecSchema, input);
  if (!parsed.success) {
    const issue = parsed.issues[0];
    const path = issue.path?.map((p) => String(p.key)).join('.');
    return {
      ok: false,
      error: path ? `${path}: ${issue.message}` : issue.message,
    };
  }
  const boundsErr = inspectLayoutBounds(parsed.output.layout);
  if (boundsErr) {
    return { ok: false, error: boundsErr };
  }
  return { ok: true, data: parsed.output };
}

export function parseDeclarativeWidgetJson(raw: string): ValidateDeclarativeSpecResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.trim());
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? `Invalid JSON: ${err.message}` : 'Invalid JSON.',
    };
  }
  return validateDeclarativeWidgetSpec(parsed);
}
