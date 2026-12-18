import type { ResolvedLocale } from '@/i18n/registry';
import type { WidgetId, WidgetTileSize } from '@/schemas/dotfiles';

export type WidgetStoreCategory = 'all' | 'productivity' | 'time' | 'navigation';
export type AppStoreCategory = 'all' | 'developer' | 'ai' | 'media' | 'custom';

export interface LocalizedText {
  'en-US': string;
  'zh-CN': string;
}

export interface WidgetStoreItem {
  id: WidgetId;
  category: Exclude<WidgetStoreCategory, 'all'>;
  defaultSize: WidgetTileSize;
  sizes: readonly WidgetTileSize[];
  tagline: LocalizedText;
  description: LocalizedText;
  keywords: string;
  badge?: 'popular' | 'local' | 'opt-in' | 'permission';
}

export interface CuratedAppItem {
  id: string;
  title: string;
  url: string;
  domain: string;
  accentColor: string;
  category: Exclude<AppStoreCategory, 'all' | 'custom'>;
  description: LocalizedText;
  keywords: string;
}

export const WIDGET_STORE_ITEMS: readonly WidgetStoreItem[] = [
  {
    id: 'clock',
    category: 'time',
    defaultSize: '4x2',
    sizes: ['2x1', '2x2', '4x2', '4x3'],
    tagline: { 'en-US': 'Movable Bento Clock', 'zh-CN': '可拖拽桌面时钟卡片' },
    description: {
      'en-US':
        'Place, resize, or hide the clock freely—ideal when pairing with live wallpapers that include their own clock.',
      'zh-CN':
        '自由摆放、缩放或移除的时间控件；搭配自带时间的动态壁纸时可隐藏顶部主时钟。',
    },
    keywords: 'clock time date greeting 12h 24h seconds 时钟 时间 日期 问候',
    badge: 'popular',
  },
  {
    id: 'todo',
    category: 'productivity',
    defaultSize: '4x2',
    sizes: ['2x2', '4x2', '4x3'],
    tagline: { 'en-US': 'Daily Priorities', 'zh-CN': '每日核心待办' },
    description: {
      'en-US':
        'Lightweight checklist with instant completion tracking for your key tasks today.',
      'zh-CN': '极简任务清单与实时进度统计，打开新标签页即刻聚焦今日要事。',
    },
    keywords: 'todo task checklist focus daily 待办 清单 任务 效率',
    badge: 'popular',
  },
  {
    id: 'scratchpad',
    category: 'productivity',
    defaultSize: '4x2',
    sizes: ['2x2', '4x2', '4x3'],
    tagline: { 'en-US': 'Multi-Note Markdown', 'zh-CN': '多页 Markdown 速记' },
    description: {
      'en-US':
        'Local-first scratchpad with multi-note tabs, interactive checklists, and .md export.',
      'zh-CN': '纯本地自动保存的多便签编辑器，支持 Markdown 预览与一键导出。',
    },
    keywords: 'notes scratchpad markdown memo write 笔记 便签 速记 灵感',
    badge: 'local',
  },
  {
    id: 'pomodoro',
    category: 'productivity',
    defaultSize: '2x2',
    sizes: ['2x2', '4x2'],
    tagline: { 'en-US': 'Deep Work Timer', 'zh-CN': '心流番茄计时器' },
    description: {
      'en-US': 'Isolated focus & break countdown timer with zero sibling re-renders.',
      'zh-CN': '专注与休息双阶段计时，独立叶节点刷新，轻量零卡顿。',
    },
    keywords: 'pomodoro timer focus clock work break 番茄钟 专注 计时器',
    badge: 'popular',
  },
  {
    id: 'weather',
    category: 'time',
    defaultSize: '2x1',
    sizes: ['2x1', '2x2', '4x2'],
    tagline: { 'en-US': 'Zero-Tracking Forecast', 'zh-CN': '零追踪极简天气' },
    description: {
      'en-US':
        'Opt-in city weather powered by Open-Meteo with °C/°F toggle and local caching.',
      'zh-CN': '基于 Open-Meteo 免 Key 获取本地温度、体感与湿度，支持摄氏/华氏切换。',
    },
    keywords: 'weather forecast temperature climate rain sun 天气 温度 预报',
    badge: 'opt-in',
  },
  {
    id: 'countdown',
    category: 'time',
    defaultSize: '2x2',
    sizes: ['2x2', '4x2', '4x3'],
    tagline: { 'en-US': 'Timezones & Milestones', 'zh-CN': '跨时区与倒数日' },
    description: {
      'en-US':
        'Track global team time zones alongside upcoming launch dates and holidays.',
      'zh-CN': '同时掌控全球主要城市时间与重要发版日、纪念日倒计时。',
    },
    keywords: 'world clock timezone countdown date event 世界时钟 时区 倒数日 日期',
  },
  {
    id: 'quick-links',
    category: 'navigation',
    defaultSize: '4x2',
    sizes: ['2x2', '4x2', '4x3'],
    tagline: { 'en-US': 'Grouped Workspace Links', 'zh-CN': '分组快捷导航卡片' },
    description: {
      'en-US':
        'Organize work & reading links into groups with drag-reorder and optional favicons.',
      'zh-CN': '按分组管理高频工作站链接，支持拖拽排序与书签批量导入。',
    },
    keywords: 'links shortcuts navigation bookmarks group 导航 快捷 链接 分组',
  },
  {
    id: 'bookmarks',
    category: 'navigation',
    defaultSize: '4x2',
    sizes: ['2x2', '4x2', '4x3'],
    tagline: { 'en-US': 'Browser Bookmarks Shelf', 'zh-CN': '浏览器书签速览' },
    description: {
      'en-US':
        'Search and launch browser bookmarks on demand via optional read-only permission.',
      'zh-CN': '按需授予只读权限后即可实时检索并直达浏览器收藏夹书签。',
    },
    keywords: 'bookmarks chrome edge favorites browser 书签 收藏夹 浏览器',
    badge: 'permission',
  },
];

export const CURATED_APPS: readonly CuratedAppItem[] = [
  {
    id: 'curated-github',
    title: 'GitHub',
    url: 'https://github.com',
    domain: 'github.com',
    accentColor: '#334155',
    category: 'developer',
    description: { 'en-US': 'Code hosting & issues', 'zh-CN': '代码托管与协作平台' },
    keywords: 'github git code repo dev 代码 开源',
  },
  {
    id: 'curated-mdn',
    title: 'MDN Docs',
    url: 'https://developer.mozilla.org',
    domain: 'developer.mozilla.org',
    accentColor: '#0284c7',
    category: 'developer',
    description: { 'en-US': 'Web platform reference', 'zh-CN': '权威 Web 技术文档' },
    keywords: 'mdn mozilla docs web html css js 文档',
  },
  {
    id: 'curated-stackoverflow',
    title: 'Stack Overflow',
    url: 'https://stackoverflow.com',
    domain: 'stackoverflow.com',
    accentColor: '#ea580c',
    category: 'developer',
    description: { 'en-US': 'Developer Q&A community', 'zh-CN': '开发者问答社区' },
    keywords: 'stackoverflow qa programming dev 问答 开发',
  },
  {
    id: 'curated-vercel',
    title: 'Vercel',
    url: 'https://vercel.com',
    domain: 'vercel.com',
    accentColor: '#1e293b',
    category: 'developer',
    description: { 'en-US': 'Frontend cloud deployments', 'zh-CN': '前端云部署平台' },
    keywords: 'vercel deploy nextjs cloud 部署',
  },
  {
    id: 'curated-chatgpt',
    title: 'ChatGPT',
    url: 'https://chatgpt.com',
    domain: 'chatgpt.com',
    accentColor: '#0f766e',
    category: 'ai',
    description: { 'en-US': 'OpenAI assistant', 'zh-CN': 'OpenAI 智能对话助手' },
    keywords: 'chatgpt openai ai assistant 人工智能',
  },
  {
    id: 'curated-claude',
    title: 'Claude',
    url: 'https://claude.ai',
    domain: 'claude.ai',
    accentColor: '#c25e3e',
    category: 'ai',
    description: {
      'en-US': 'Anthropic AI workspace',
      'zh-CN': 'Anthropic AI 协作助手',
    },
    keywords: 'claude anthropic ai writing code 人工智能',
  },
  {
    id: 'curated-gemini',
    title: 'Gemini',
    url: 'https://gemini.google.com',
    domain: 'gemini.google.com',
    accentColor: '#2563eb',
    category: 'ai',
    description: { 'en-US': 'Google AI assistant', 'zh-CN': 'Google 多模态 AI 助手' },
    keywords: 'gemini google ai assistant 人工智能',
  },
  {
    id: 'curated-figma',
    title: 'Figma',
    url: 'https://www.figma.com',
    domain: 'figma.com',
    accentColor: '#7c3aed',
    category: 'ai',
    description: { 'en-US': 'Collaborative UI design', 'zh-CN': '协同界面设计工具' },
    keywords: 'figma design ui ux prototype 设计',
  },
  {
    id: 'curated-linear',
    title: 'Linear',
    url: 'https://linear.app',
    domain: 'linear.app',
    accentColor: '#4f46e5',
    category: 'ai',
    description: { 'en-US': 'Issue & sprint tracking', 'zh-CN': '极速项目管理与迭代' },
    keywords: 'linear issue project sprint 协作 项目',
  },
  {
    id: 'curated-notion',
    title: 'Notion',
    url: 'https://www.notion.so',
    domain: 'notion.so',
    accentColor: '#475569',
    category: 'ai',
    description: {
      'en-US': 'Docs, wikis & databases',
      'zh-CN': '知识库与全能工作空间',
    },
    keywords: 'notion wiki notes docs workspace 笔记 知识库',
  },
  {
    id: 'curated-youtube',
    title: 'YouTube',
    url: 'https://www.youtube.com',
    domain: 'youtube.com',
    accentColor: '#b91c1c',
    category: 'media',
    description: {
      'en-US': 'Video streaming & learning',
      'zh-CN': '全球视频与学习平台',
    },
    keywords: 'youtube video stream music 视频',
  },
  {
    id: 'curated-bilibili',
    title: 'Bilibili',
    url: 'https://www.bilibili.com',
    domain: 'bilibili.com',
    accentColor: '#db2777',
    category: 'media',
    description: {
      'en-US': 'Tech, anime & creator videos',
      'zh-CN': '哔哩哔哩视频社区',
    },
    keywords: 'bilibili b站 video anime 视频',
  },
  {
    id: 'curated-hn',
    title: 'Hacker News',
    url: 'https://news.ycombinator.com',
    domain: 'news.ycombinator.com',
    accentColor: '#c2410c',
    category: 'media',
    description: { 'en-US': 'Tech & startup frontpage', 'zh-CN': '极客科技资讯头条' },
    keywords: 'hacker news yc tech reading 科技 资讯',
  },
  {
    id: 'curated-excalidraw',
    title: 'Excalidraw',
    url: 'https://excalidraw.com',
    domain: 'excalidraw.com',
    accentColor: '#6d28d9',
    category: 'media',
    description: { 'en-US': 'Hand-drawn whiteboard', 'zh-CN': '手绘风在线架构白板' },
    keywords: 'excalidraw whiteboard diagram sketch 白板 画图',
  },
];

export const STORE_COPY = {
  'en-US': {
    storeSubtitle:
      'Browse interactive widgets & clean app icons — zero ads or tracking',
    searchWidgets: 'Search widgets by name or capability...',
    searchApps: 'Search curated apps or create a custom icon...',
    onDesktop: 'On Desktop',
    addedJustNow: 'Added',
    getWidget: 'Add',
    addAnother: 'Add copy',
    removeWidget: 'Remove',
    sizeLabel: 'Size',
    catAll: 'All',
    catProductivity: 'Productivity',
    catTime: 'Time & Weather',
    catNavigation: 'Navigation',
    appCatAll: 'Featured',
    appCatDeveloper: 'Developer',
    appCatAi: 'AI & Design',
    appCatMedia: 'Media & Read',
    appCatCustom: 'Custom URL',
    customCardTitle: 'Create Custom App Icon',
    customCardDesc: 'Pin any website as a frameless squircle tile on your desktop.',
    livePreview: 'Live Preview',
    emptySearch: 'No matching items found. Try another keyword.',
    badgePopular: 'Popular',
    badgeLocal: 'Local-first',
    badgeOptIn: 'Opt-in API',
    badgePermission: 'Optional Perm',
    installedCount: '{count} active on desktop',
    doneBtn: 'Done',
    addedAppBadge: 'On Desktop',
  },
  'zh-CN': {
    storeSubtitle: '像逛应用商店一样挑选桌面小组件与纯净应用图标，零广告零追踪',
    searchWidgets: '搜索小组件名称或功能...',
    searchApps: '搜索精选应用，或自定义任意网站图标...',
    onDesktop: '已在桌面',
    addedJustNow: '已添加',
    getWidget: '获取',
    addAnother: '再添一个',
    removeWidget: '移除',
    sizeLabel: '卡片尺寸',
    catAll: '全部组件',
    catProductivity: '专注效率',
    catTime: '时间天气',
    catNavigation: '导航书签',
    appCatAll: '热门精选',
    appCatDeveloper: '开发工具',
    appCatAi: 'AI 与设计',
    appCatMedia: '影音阅读',
    appCatCustom: '自定义网址',
    customCardTitle: '自定义应用图标',
    customCardDesc: '将任意常用网站制作成桌面圆角图标，支持实时预览。',
    livePreview: '桌面效果预览',
    emptySearch: '没有找到匹配的组件或应用，换个关键词试试吧。',
    badgePopular: '热门',
    badgeLocal: '纯本地',
    badgeOptIn: '按需联网',
    badgePermission: '可选权限',
    installedCount: '桌面已安装 {count} 项',
    doneBtn: '完成',
    addedAppBadge: '已在桌面',
  },
} as const;

export const APP_ACCENT_SWATCHES: readonly string[] = [
  '#2563eb',
  '#0f766e',
  '#ea580c',
  '#7c3aed',
  '#db2777',
  '#16a34a',
  '#ca8a04',
  '#475569',
];

export function pickLocaleText(locale: ResolvedLocale, text: LocalizedText): string {
  return text[locale] ?? text['en-US'];
}
