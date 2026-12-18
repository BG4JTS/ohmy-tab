import type { WidgetId } from '@/schemas/dotfiles-defaults';
import { type DeclarativeWidgetSpec, validateDeclarativeWidgetSpec } from './schema';

export const CUSTOM_DECLARATIVE_STORAGE_KEY = 'omt:l2:custom-declarative-specs';

export const CORE_BLUEPRINTS: readonly DeclarativeWidgetSpec[] = [
  {
    schemaVersion: 1,
    id: 'core-clock',
    version: '1.0.0',
    name: { en: 'Clock & World Time', zh: '时钟与世界时间' },
    description: {
      en: 'Live local clock with lunar date and world time zones.',
      zh: '实时本地时钟、农历日期与多时区世界时间。',
    },
    author: 'OhMyTab',
    category: 'time',
    icon: 'ph:Clock',
    defaultSize: '4x2',
    supportedSizes: ['2x1', '2x2', '4x2', '4x3'],
    surfaceStyle: 'card',
    permissions: { storage: false, domains: [], browser: [], lan: false },
    configSchema: [
      {
        key: 'showLunar',
        type: 'boolean',
        label: { en: 'Show Lunar Date', zh: '显示农历日期' },
        default: true,
      },
    ],
    sources: {},
    actions: {},
    layout: {
      type: 'stack',
      direction: 'vertical',
      gap: 'sm',
      children: [
        { type: 'header', title: 'Clock', icon: 'ph:Clock' },
        { type: 'live-clock', showDate: true, showLunar: true },
      ],
    },
  },
  {
    schemaVersion: 1,
    id: 'core-quick-links',
    version: '1.0.0',
    name: { en: 'Quick Links', zh: '快捷导航' },
    description: {
      en: 'Fast access grid bound to your saved Quick Links.',
      zh: '绑定内置快捷书签的网格启动卡片。',
    },
    author: 'OhMyTab',
    category: 'productivity',
    icon: 'ph:Link',
    defaultSize: '4x2',
    supportedSizes: ['2x2', '4x2', '4x3'],
    surfaceStyle: 'card',
    permissions: { storage: false, domains: [], browser: [], lan: false },
    configSchema: [
      {
        key: 'columns',
        type: 'number',
        label: { en: 'Columns', zh: '每行列数' },
        default: 3,
        min: 1,
        max: 6,
        step: 1,
      },
    ],
    sources: {
      links: { type: 'local-kv', builtinBinding: 'quickLinks' },
    },
    actions: {},
    layout: {
      type: 'stack',
      direction: 'vertical',
      gap: 'sm',
      children: [
        {
          type: 'header',
          title: 'Quick Links',
          icon: 'ph:Link',
          badge: '{{ data.links | length }}',
        },
        {
          type: 'link-grid',
          items: 'data.links',
          columns: 3,
          limit: 12,
          showFavicon: true,
        },
      ],
    },
  },
  {
    schemaVersion: 1,
    id: 'core-todo',
    version: '1.0.0',
    name: { en: 'Tasks', zh: '待办清单' },
    description: {
      en: 'Offline task checklist synced with your workspace.',
      zh: '离线待办清单，随时记录与勾选任务。',
    },
    author: 'OhMyTab',
    category: 'productivity',
    icon: 'ph:CheckSquare',
    defaultSize: '4x2',
    supportedSizes: ['2x2', '4x2', '4x3'],
    surfaceStyle: 'card',
    permissions: { storage: true, domains: [], browser: [], lan: false },
    configSchema: [],
    sources: {
      todos: { type: 'local-kv', builtinBinding: 'todos' },
    },
    actions: {},
    layout: {
      type: 'stack',
      direction: 'vertical',
      gap: 'sm',
      children: [
        {
          type: 'header',
          title: 'Tasks',
          icon: 'ph:CheckSquare',
          badge: '{{ data.todos | length }}',
        },
        {
          type: 'checklist-editor',
          source: 'todos',
          placeholder: 'Add a key task for today...',
        },
      ],
    },
  },
  {
    schemaVersion: 1,
    id: 'core-scratchpad',
    version: '1.0.0',
    name: { en: 'Scratchpad', zh: '灵感速记' },
    description: {
      en: 'Instant local notes pad with zero network footprint.',
      zh: '零网络依赖的本地速记便签卡片。',
    },
    author: 'OhMyTab',
    category: 'productivity',
    icon: 'ph:NotePencil',
    defaultSize: '4x2',
    supportedSizes: ['2x2', '4x2', '4x3'],
    surfaceStyle: 'card',
    permissions: { storage: true, domains: [], browser: [], lan: false },
    configSchema: [],
    sources: {
      notes: { type: 'local-kv', builtinBinding: 'notes' },
    },
    actions: {},
    layout: {
      type: 'stack',
      direction: 'vertical',
      gap: 'sm',
      children: [
        { type: 'header', title: '{{meta.title}}', icon: 'ph:NotePencil' },
        { type: 'note-pad', source: 'notes', placeholder: 'Write a quick note...' },
      ],
    },
  },
  {
    schemaVersion: 1,
    id: 'core-pomodoro',
    version: '1.0.0',
    name: { en: 'Pomodoro', zh: '番茄专注计时' },
    description: {
      en: 'Focused work & break timer with customizable durations.',
      zh: '可自定义专注与休息时长的番茄工作法计时器。',
    },
    author: 'OhMyTab',
    category: 'time',
    icon: 'ph:Timer',
    defaultSize: '2x2',
    supportedSizes: ['2x1', '2x2', '4x2'],
    surfaceStyle: 'card',
    permissions: { storage: false, domains: [], browser: [], lan: false },
    configSchema: [
      {
        key: 'focusMinutes',
        type: 'number',
        label: { en: 'Focus (min)', zh: '专注时长（分钟）' },
        default: 25,
        min: 5,
        max: 90,
        step: 5,
      },
      {
        key: 'breakMinutes',
        type: 'number',
        label: { en: 'Break (min)', zh: '休息时长（分钟）' },
        default: 5,
        min: 1,
        max: 30,
        step: 1,
      },
    ],
    sources: {},
    actions: {},
    layout: {
      type: 'stack',
      direction: 'vertical',
      gap: 'sm',
      children: [
        { type: 'header', title: 'Pomodoro', icon: 'ph:Timer' },
        { type: 'pomodoro-timer' },
      ],
    },
  },
  {
    schemaVersion: 1,
    id: 'core-countdown',
    version: '1.0.0',
    name: { en: 'Countdowns', zh: '倒数日' },
    description: {
      en: 'Track upcoming milestones and deadlines.',
      zh: '追踪重要节点与截止日期的倒数日卡片。',
    },
    author: 'OhMyTab',
    category: 'time',
    icon: 'ph:CalendarBlank',
    defaultSize: '2x2',
    supportedSizes: ['2x2', '4x2', '4x3'],
    surfaceStyle: 'card',
    permissions: { storage: true, domains: [], browser: [], lan: false },
    configSchema: [],
    sources: {
      countdowns: { type: 'local-kv', builtinBinding: 'countdowns' },
    },
    actions: {},
    layout: {
      type: 'stack',
      direction: 'vertical',
      gap: 'sm',
      children: [
        { type: 'header', title: 'Countdowns', icon: 'ph:CalendarBlank' },
        { type: 'countdown-view', source: 'countdowns' },
      ],
    },
  },
  {
    schemaVersion: 1,
    id: 'core-year-progress',
    version: '1.0.0',
    name: { en: 'Year Progress', zh: '年度进度' },
    description: {
      en: 'Visualizes how much of the current year has elapsed.',
      zh: '可视化展示本年度已过去的进度与剩余天数。',
    },
    author: 'OhMyTab',
    category: 'time',
    icon: 'ph:ChartLineUp',
    defaultSize: '2x1',
    supportedSizes: ['2x1', '2x2', '4x2'],
    surfaceStyle: 'card',
    permissions: { storage: false, domains: [], browser: [], lan: false },
    configSchema: [],
    sources: {
      year: { type: 'system', kind: 'year-progress' },
    },
    actions: {},
    layout: {
      type: 'stack',
      direction: 'vertical',
      gap: 'sm',
      children: [
        {
          type: 'header',
          title: '{{ data.year.year }} Progress',
          icon: 'ph:ChartLineUp',
          badge: '{{ data.year.daysRemaining }}d left',
        },
        {
          type: 'progress',
          value: '{{ data.year.percent }}',
          max: 100,
          label: 'Day {{ data.year.dayOfYear }} / {{ data.year.totalDays }}',
          showPercent: true,
          tone: 'primary',
        },
      ],
    },
  },
  {
    schemaVersion: 1,
    id: 'core-habit-heatmap',
    version: '1.0.0',
    name: { en: 'Habit Heatmap', zh: '习惯打卡热力图' },
    description: {
      en: 'GitHub-style daily habit check-in grid stored locally.',
      zh: '本地存储的 GitHub 风格每日习惯打卡热力图。',
    },
    author: 'OhMyTab',
    category: 'productivity',
    icon: 'ph:Flame',
    defaultSize: '4x2',
    supportedSizes: ['2x2', '4x2', '4x3'],
    surfaceStyle: 'card',
    permissions: { storage: true, domains: [], browser: [], lan: false },
    configSchema: [
      {
        key: 'habitName',
        type: 'string',
        label: { en: 'Habit Name', zh: '习惯名称' },
        default: 'Daily Focus',
      },
    ],
    sources: {
      habits: { type: 'local-kv', key: 'habits', defaultValue: {} },
    },
    actions: {},
    layout: {
      type: 'stack',
      direction: 'vertical',
      gap: 'sm',
      children: [
        {
          type: 'header',
          title: '{{ config.habitName | default:"Daily Focus" }}',
          icon: 'ph:Flame',
        },
        {
          type: 'heatmap',
          source: 'habits',
          weeks: 12,
          label: 'Last 12 weeks',
          interactive: true,
        },
      ],
    },
  },
  {
    schemaVersion: 1,
    id: 'core-bookmarks',
    version: '1.0.0',
    name: { en: 'Bookmarks', zh: '浏览器书签' },
    description: {
      en: 'Recent browser bookmarks via optional bookmarks permission.',
      zh: '按需授权读取浏览器最近添加的书签。',
    },
    author: 'OhMyTab',
    category: 'reading',
    icon: 'ph:BookmarkSimple',
    defaultSize: '4x2',
    supportedSizes: ['2x2', '4x2', '4x3'],
    surfaceStyle: 'card',
    permissions: { storage: false, domains: [], browser: ['bookmarks'], lan: false },
    configSchema: [],
    sources: {
      bm: { type: 'browser', api: 'bookmarks', limit: 16 },
    },
    actions: {},
    layout: {
      type: 'stack',
      direction: 'vertical',
      gap: 'sm',
      children: [
        {
          type: 'header',
          title: 'Bookmarks',
          icon: 'ph:BookmarkSimple',
          badge: '{{ data.bm.items | length }}',
        },
        {
          type: 'list',
          items: 'data.bm.items',
          titleField: 'title',
          urlField: 'url',
          emptyText: 'Grant Bookmarks permission to display your recent bookmarks.',
        },
      ],
    },
  },
];

export const CORE_BLUEPRINTS_MAP: Record<string, DeclarativeWidgetSpec> =
  Object.fromEntries(CORE_BLUEPRINTS.map((bp) => [bp.id, bp]));

const registryBlueprintsCache = new Map<string, DeclarativeWidgetSpec>();

export function registerRegistryDeclarativeSpecs(
  specs: readonly DeclarativeWidgetSpec[],
): void {
  for (const spec of specs) {
    registryBlueprintsCache.set(spec.id, spec);
  }
}

export function mapLegacyWidgetIdToCore(widgetId: WidgetId): string {
  switch (widgetId) {
    case 'clock':
      return 'core-clock';
    case 'quick-links':
      return 'core-quick-links';
    case 'scratchpad':
      return 'core-scratchpad';
    case 'todo':
      return 'core-todo';
    case 'pomodoro':
      return 'core-pomodoro';
    case 'countdown':
      return 'core-countdown';
    case 'bookmarks':
      return 'core-bookmarks';
    case 'weather':
      return 'weather-open-meteo';
  }
}

export function loadCustomDeclarativeSpecs(): DeclarativeWidgetSpec[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(CUSTOM_DECLARATIVE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const valid: DeclarativeWidgetSpec[] = [];
    for (const item of parsed) {
      const check = validateDeclarativeWidgetSpec(item);
      if (check.ok) valid.push(check.data);
    }
    return valid;
  } catch {
    return [];
  }
}

export function saveCustomDeclarativeSpec(spec: DeclarativeWidgetSpec): {
  ok: boolean;
  error?: string;
} {
  const check = validateDeclarativeWidgetSpec(spec);
  if (!check.ok) return check;
  try {
    const existing = loadCustomDeclarativeSpecs().filter((s) => s.id !== check.data.id);
    const next = [check.data, ...existing].slice(0, 32);
    localStorage.setItem(CUSTOM_DECLARATIVE_STORAGE_KEY, JSON.stringify(next));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to save custom widget',
    };
  }
}

export function deleteCustomDeclarativeSpec(id: string): void {
  try {
    const next = loadCustomDeclarativeSpecs().filter((s) => s.id !== id);
    localStorage.setItem(CUSTOM_DECLARATIVE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function resolveDeclarativeSpecById(
  widgetId: string,
): DeclarativeWidgetSpec | null {
  if (CORE_BLUEPRINTS_MAP[widgetId]) {
    return CORE_BLUEPRINTS_MAP[widgetId] ?? null;
  }
  const reg = registryBlueprintsCache.get(widgetId);
  if (reg) return reg;
  const custom = loadCustomDeclarativeSpecs().find((s) => s.id === widgetId);
  return custom ?? null;
}
