import { registerRegistryDeclarativeSpecs } from '@/widgets/declarative/core-blueprints';
import type { DeclarativeWidgetSpec } from '@/widgets/declarative/schema';

export const OFFICIAL_DECLARATIVE_BLUEPRINTS: readonly DeclarativeWidgetSpec[] = [
  {
    schemaVersion: 1,
    id: 'weather-open-meteo',
    version: '1.0.0',
    name: { en: 'Weather (Open-Meteo)', zh: '实时天气 (Open-Meteo)' },
    description: {
      en: 'Privacy-first live weather via Open-Meteo with zero API key required.',
      zh: '免 API Key 的隐私优先实时天气卡片，并自动同步上下文天气桥。',
    },
    author: 'OhMyTab Official',
    category: 'time',
    icon: 'ph:Sun',
    defaultSize: '2x1',
    supportedSizes: ['2x1', '2x2', '4x2'],
    surfaceStyle: 'card',
    permissions: {
      storage: false,
      domains: ['api.open-meteo.com'],
      browser: [],
      lan: false,
    },
    configSchema: [
      {
        key: 'city',
        type: 'string',
        label: { en: 'City Label', zh: '城市名称' },
        default: 'Tokyo',
      },
      {
        key: 'lat',
        type: 'number',
        label: { en: 'Latitude', zh: '纬度' },
        default: 35.68,
      },
      {
        key: 'lon',
        type: 'number',
        label: { en: 'Longitude', zh: '经度' },
        default: 139.69,
      },
    ],
    sources: {
      meteo: {
        type: 'http-json',
        url: 'https://api.open-meteo.com/v1/forecast?latitude={{config.lat}}&longitude={{config.lon}}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code',
        refreshSeconds: 900,
        fallback: {
          current: {
            temperature_2m: 22,
            relative_humidity_2m: 55,
            wind_speed_10m: 8,
          },
        },
      },
    },
    actions: {},
    layout: {
      type: 'stack',
      direction: 'vertical',
      gap: 'sm',
      children: [
        {
          type: 'header',
          title: '{{config.city | default:"Weather"}}',
          icon: 'ph:Sun',
          badge: '{{data.meteo.current.relative_humidity_2m | default:"--"}}%',
        },
        {
          type: 'metric',
          label: 'Temperature',
          value: '{{data.meteo.current.temperature_2m | fixed:1}}',
          unit: '°C',
          delta: 'Wind {{data.meteo.current.wind_speed_10m | fixed:0}} km/h',
        },
      ],
    },
  },
  {
    schemaVersion: 1,
    id: 'github-repo-pulse',
    version: '1.0.0',
    name: { en: 'GitHub Repo Pulse', zh: 'GitHub 仓库看板' },
    description: {
      en: 'Live stars, forks, and open issues for any public GitHub repository.',
      zh: '实时追踪任意公开 GitHub 仓库的 Star、Fork 与 Issue 数据。',
    },
    author: 'OhMyTab Official',
    category: 'developer',
    icon: 'si:github',
    defaultSize: '2x2',
    supportedSizes: ['2x1', '2x2', '4x2'],
    surfaceStyle: 'card',
    permissions: {
      storage: false,
      domains: ['api.github.com'],
      browser: [],
      lan: false,
    },
    configSchema: [
      {
        key: 'owner',
        type: 'string',
        label: { en: 'Owner', zh: '仓库所有者' },
        default: 'wxt-dev',
      },
      {
        key: 'repo',
        type: 'string',
        label: { en: 'Repository', zh: '仓库名称' },
        default: 'wxt',
      },
    ],
    sources: {
      repo: {
        type: 'http-json',
        url: 'https://api.github.com/repos/{{config.owner}}/{{config.repo}}',
        refreshSeconds: 600,
        fallback: {
          full_name: 'wxt-dev/wxt',
          stargazers_count: 6800,
          forks_count: 420,
          language: 'TypeScript',
        },
      },
    },
    actions: {},
    layout: {
      type: 'stack',
      direction: 'vertical',
      gap: 'sm',
      children: [
        {
          type: 'header',
          title: '{{data.repo.full_name | default:"GitHub"}}',
          icon: 'si:github',
          badge: '{{data.repo.language | default:"Code"}}',
        },
        {
          type: 'grid',
          columns: 2,
          gap: 'sm',
          children: [
            {
              type: 'metric',
              label: 'Stars',
              value: '{{data.repo.stargazers_count | compactNumber}}',
              icon: 'ph:Star',
            },
            {
              type: 'metric',
              label: 'Forks',
              value: '{{data.repo.forks_count | compactNumber}}',
              icon: 'ph:Code',
            },
          ],
        },
      ],
    },
  },
  {
    schemaVersion: 1,
    id: 'rss-feed-reader',
    version: '1.0.0',
    name: { en: 'RSS Feed Reader', zh: '轻量 RSS 阅读器' },
    description: {
      en: 'Native zero-iframe RSS 2.0, Atom, and JSON Feed reader.',
      zh: '零 iframe 原生渲染的 RSS / Atom / JSON Feed 阅读卡片。',
    },
    author: 'OhMyTab Official',
    category: 'reading',
    icon: 'ph:Rss',
    defaultSize: '4x2',
    supportedSizes: ['2x2', '4x2', '4x3'],
    surfaceStyle: 'card',
    permissions: { storage: false, domains: ['hnrss.org'], browser: [], lan: false },
    configSchema: [
      {
        key: 'feedUrl',
        type: 'string',
        label: { en: 'Feed URL', zh: '订阅地址' },
        default: 'https://hnrss.org/frontpage?count=12',
      },
    ],
    sources: {
      feed: {
        type: 'rss-atom',
        url: '{{config.feedUrl}}',
        limit: 10,
        refreshSeconds: 600,
      },
    },
    actions: {},
    layout: {
      type: 'stack',
      direction: 'vertical',
      gap: 'sm',
      children: [
        {
          type: 'header',
          title: '{{data.feed.title | default:"RSS Reader"}}',
          icon: 'ph:Rss',
          badge: '{{data.feed.items | length}}',
        },
        { type: 'feed', items: 'data.feed.items', showDate: true, showSource: true },
      ],
    },
  },
  {
    schemaVersion: 1,
    id: 'fx-crypto-ticker',
    version: '1.0.0',
    name: { en: 'FX & Crypto Ticker', zh: '汇率与加密行情' },
    description: {
      en: 'Live fiat exchange rates powered by Frankfurter open API.',
      zh: '基于开源 Frankfurter API 的实时外汇汇率卡片。',
    },
    author: 'OhMyTab Official',
    category: 'finance',
    icon: 'ph:CurrencyDollar',
    defaultSize: '2x2',
    supportedSizes: ['2x1', '2x2', '4x2'],
    surfaceStyle: 'card',
    permissions: {
      storage: false,
      domains: ['api.frankfurter.app'],
      browser: [],
      lan: false,
    },
    configSchema: [
      {
        key: 'base',
        type: 'select',
        label: { en: 'Base Currency', zh: '基准货币' },
        default: 'USD',
        options: [
          { value: 'USD', label: { en: 'USD', zh: '美元' } },
          { value: 'EUR', label: { en: 'EUR', zh: '欧元' } },
          { value: 'CNY', label: { en: 'CNY', zh: '人民币' } },
        ],
      },
    ],
    sources: {
      fx: {
        type: 'http-json',
        url: 'https://api.frankfurter.app/latest?from={{config.base}}&to=EUR,CNY,JPY,GBP',
        refreshSeconds: 1800,
        fallback: {
          base: 'USD',
          rates: { CNY: 7.24, EUR: 0.92, JPY: 152.1 },
        },
      },
    },
    actions: {},
    layout: {
      type: 'stack',
      direction: 'vertical',
      gap: 'sm',
      children: [
        {
          type: 'header',
          title: 'FX · {{config.base | default:"USD"}}',
          icon: 'ph:CurrencyDollar',
        },
        {
          type: 'grid',
          columns: 2,
          gap: 'sm',
          children: [
            { type: 'metric', label: 'CNY', value: '{{data.fx.rates.CNY | fixed:2}}' },
            { type: 'metric', label: 'EUR', value: '{{data.fx.rates.EUR | fixed:3}}' },
          ],
        },
      ],
    },
  },
  {
    schemaVersion: 1,
    id: 'daily-reflection',
    version: '1.0.0',
    name: { en: 'Daily Reflection', zh: '每日一句' },
    description: {
      en: 'Minimalist calm reflection card with zero network calls.',
      zh: '极简无边框每日一句卡片，纯离线零网络请求。',
    },
    author: 'OhMyTab Official',
    category: 'reading',
    icon: 'ph:Sparkle',
    defaultSize: '4x2',
    supportedSizes: ['2x1', '2x2', '4x2'],
    surfaceStyle: 'minimal',
    permissions: { storage: false, domains: [], browser: [], lan: false },
    configSchema: [
      {
        key: 'quote',
        type: 'string',
        label: { en: 'Custom Mantra', zh: '自定义格言' },
        default: 'Simplicity is prerequisite for reliability.',
      },
      {
        key: 'author',
        type: 'string',
        label: { en: 'Attribution', zh: '作者署名' },
        default: 'Edsger W. Dijkstra',
      },
    ],
    sources: {},
    actions: {},
    layout: {
      type: 'stack',
      direction: 'vertical',
      gap: 'sm',
      justify: 'center',
      children: [
        {
          type: 'text',
          value:
            '{{config.quote | default:"Simplicity is prerequisite for reliability."}}',
          size: 'lg',
          weight: 'medium',
        },
        {
          type: 'text',
          value: '— {{config.author | default:"Edsger W. Dijkstra"}}',
          size: 'xs',
          tone: 'muted',
        },
      ],
    },
  },
  {
    schemaVersion: 1,
    id: 'breathing-mindfulness',
    version: '1.0.0',
    name: { en: 'Breathing Mindfulness', zh: '正念呼吸引导' },
    description: {
      en: 'Native breathing guide honoring tab visibility and prefers-reduced-motion.',
      zh: '原生正念呼吸引导卡片，自动响应标签页可见性与减弱动态偏好。',
    },
    author: 'OhMyTab Official',
    category: 'creative',
    icon: 'ph:Wind',
    defaultSize: '2x2',
    supportedSizes: ['2x1', '2x2', '4x2'],
    surfaceStyle: 'card',
    permissions: { storage: false, domains: [], browser: [], lan: false },
    configSchema: [],
    sources: {},
    actions: {},
    layout: {
      type: 'stack',
      direction: 'vertical',
      gap: 'sm',
      children: [
        { type: 'header', title: 'Breathe', icon: 'ph:Wind' },
        {
          type: 'breathing-guide',
          inhaleSeconds: 4,
          holdSeconds: 4,
          exhaleSeconds: 6,
        },
      ],
    },
  },
  {
    schemaVersion: 1,
    id: 'hot-trends-rsshub',
    version: '1.0.0',
    name: { en: 'Hot Trends (RSSHub)', zh: '全网热榜 (RSSHub)' },
    description: {
      en: 'Virtual rsshub:// protocol feed routed through your configured RSSHub mirror.',
      zh: '使用 rsshub:// 虚拟协议的热榜订阅卡片，自动映射至自定义 RSSHub 镜像。',
    },
    author: 'OhMyTab Official',
    category: 'reading',
    icon: 'ph:Fire',
    defaultSize: '4x2',
    supportedSizes: ['2x2', '4x2', '4x3'],
    surfaceStyle: 'card',
    permissions: { storage: false, domains: ['rsshub.app'], browser: [], lan: false },
    configSchema: [
      {
        key: 'route',
        type: 'string',
        label: { en: 'RSSHub Route', zh: 'RSSHub 路由' },
        default: 'hackernews/best',
      },
    ],
    sources: {
      trends: {
        type: 'rss-atom',
        url: 'rsshub://{{config.route}}',
        limit: 10,
        refreshSeconds: 600,
      },
    },
    actions: {},
    layout: {
      type: 'stack',
      direction: 'vertical',
      gap: 'sm',
      children: [
        {
          type: 'header',
          title: 'Hot Trends',
          icon: 'ph:Fire',
          badge: '{{data.trends.items | length}}',
        },
        { type: 'feed', items: 'data.trends.items', showDate: true, showSource: false },
      ],
    },
  },
];

// Register official blueprints into runtime resolver so DeclarativeWidgetHost works offline
registerRegistryDeclarativeSpecs(OFFICIAL_DECLARATIVE_BLUEPRINTS);
