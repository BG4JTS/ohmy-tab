import * as v from 'valibot';
import {
  hasPrototypePollutionKey,
  isSafeHttpsUrl,
  type OnlineRegistryCatalog,
  OnlineRegistryCatalogSchema,
} from './registry-schema';

export const DEFAULT_REGISTRY_CDNS = [
  'https://cdn.jsdelivr.net/gh/BG4JTS/ohmy-tab@main/registry',
  'https://bg4jts.github.io/ohmy-tab/registry',
] as const;

const REGISTRY_CACHE_KEY = 'omt:cache:registry-catalog:v2';
const REGISTRY_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

interface CachedCatalogRecord {
  fetchedAt: number;
  etag?: string;
  sourceUrl: string;
  catalog: OnlineRegistryCatalog;
}

/**
 * Offline built-in Registry v2 catalog referencing the 11 official dual-style
 * widgets so the Marketplace works seamlessly even when offline.
 */
export const OFFLINE_FALLBACK_CATALOG: OnlineRegistryCatalog = {
  schemaVersion: 2,
  updatedAt: '2026-12-13T00:00:00.000Z',
  widgets: [
    {
      schemaVersion: 2,
      id: 'year-progress',
      version: '1.0.0',
      name: { en: 'Year Progress', zh: '年度进度条' },
      description: {
        en: 'Offline live progress of the year, quarter, month, and day adapting to M3, Zen Bento, and all tile sizes.',
        zh: '纯离线实时计算年度、季度、月度与今日进度，完整适配 M3 / Zen Bento 主题与四档尺寸。',
      },
      author: 'OhMyTab Official',
      category: 'time',
      defaultSize: '2x2',
      supportedSizes: ['2x1', '2x2', '4x2', '4x3'],
      surfaceStyle: 'card',
      themeMode: 'adaptive',
      source: {
        kind: 'remote',
        entryUrl:
          'https://bg4jts.github.io/ohmy-tab/registry/widgets/year-progress/index.html',
      },
      permissions: { storage: false, domains: [] },
      configSchema: [
        {
          key: 'precision',
          type: 'number',
          label: { en: 'Decimal Places', zh: '小数位数' },
          default: 2,
          min: 0,
          max: 4,
          step: 1,
        },
      ],
    },
    {
      schemaVersion: 2,
      id: 'github-repo-pulse',
      version: '1.0.0',
      name: { en: 'GitHub Repo Pulse', zh: 'GitHub 仓库看板' },
      description: {
        en: 'Track stars, forks, open issues, and language of any public GitHub repository via allowlisted omt.fetch.',
        zh: '追踪任意公开 GitHub 仓库的 Star、Fork、Issue 与主要语言，示范域名白名单代理与离线缓存。',
      },
      author: 'OhMyTab Official',
      category: 'developer',
      defaultSize: '2x2',
      supportedSizes: ['2x1', '2x2', '4x2', '4x3'],
      surfaceStyle: 'card',
      themeMode: 'adaptive',
      source: {
        kind: 'remote',
        entryUrl:
          'https://bg4jts.github.io/ohmy-tab/registry/widgets/github-repo-pulse/index.html',
      },
      permissions: { storage: true, domains: ['api.github.com'] },
      configSchema: [
        {
          key: 'owner',
          type: 'string',
          label: { en: 'Repository Owner', zh: '仓库所有者' },
          default: 'wxt-dev',
          placeholder: { en: 'e.g. wxt-dev', zh: '例如 wxt-dev' },
          maxLength: 64,
        },
        {
          key: 'repo',
          type: 'string',
          label: { en: 'Repository Name', zh: '仓库名称' },
          default: 'wxt',
          placeholder: { en: 'e.g. wxt', zh: '例如 wxt' },
          maxLength: 100,
        },
      ],
    },
    {
      schemaVersion: 2,
      id: 'rss-reader',
      version: '1.0.0',
      name: { en: 'RSS Reader', zh: '轻量 RSS 阅读器' },
      description: {
        en: 'Adaptive RSS/Atom feed reader with instance-isolated read and starred persistence via omt.storage.',
        zh: '主题融合型 RSS / Atom 阅读卡，基于 omt.storage 持久化已读与星标状态。',
      },
      author: 'OhMyTab Official',
      category: 'reading',
      defaultSize: '4x2',
      supportedSizes: ['2x2', '4x2', '4x3'],
      surfaceStyle: 'card',
      themeMode: 'adaptive',
      source: {
        kind: 'remote',
        entryUrl:
          'https://bg4jts.github.io/ohmy-tab/registry/widgets/rss-reader/index.html',
      },
      permissions: { storage: true, domains: ['hnrss.org'] },
      configSchema: [
        {
          key: 'feedUrl',
          type: 'string',
          label: { en: 'Feed URL (hnrss.org)', zh: '订阅地址（hnrss.org）' },
          default: 'https://hnrss.org/frontpage?count=12',
          maxLength: 256,
        },
        {
          key: 'maxItems',
          type: 'number',
          label: { en: 'Max Items', zh: '最大条数' },
          default: 8,
          min: 3,
          max: 20,
          step: 1,
        },
      ],
    },
    {
      schemaVersion: 2,
      id: 'pixel-pomodoro',
      version: '1.0.0',
      name: { en: 'Pixel Pomodoro', zh: '像素番茄钟' },
      description: {
        en: 'Retro CRT pixel-art focus timer with custom frameless aesthetics and session persistence.',
        zh: '复古像素终端风专注计时器，采用无边框独立视觉风格并持久化专注次数。',
      },
      author: 'OhMyTab Official',
      category: 'productivity',
      defaultSize: '2x2',
      supportedSizes: ['2x1', '2x2', '4x2'],
      surfaceStyle: 'frameless',
      themeMode: 'custom',
      source: {
        kind: 'remote',
        entryUrl:
          'https://bg4jts.github.io/ohmy-tab/registry/widgets/pixel-pomodoro/index.html',
      },
      permissions: { storage: true, domains: [] },
      configSchema: [
        {
          key: 'workMinutes',
          type: 'number',
          label: { en: 'Focus (min)', zh: '专注时长（分钟）' },
          default: 25,
          min: 5,
          max: 90,
          step: 1,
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
    },
    {
      schemaVersion: 2,
      id: 'particle-clock',
      version: '1.0.0',
      name: { en: 'Particle Orbital Clock', zh: '粒子轨道时钟' },
      description: {
        en: 'Frameless interactive Canvas orbital clock that automatically pauses animation when backgrounded or under reduced-motion.',
        zh: '无边框交互式 Canvas 粒子轨道时钟，后台标签页与减弱动态模式下自动休眠节能。',
      },
      author: 'OhMyTab Official',
      category: 'creative',
      defaultSize: '2x2',
      supportedSizes: ['2x1', '2x2', '4x2', '4x3'],
      surfaceStyle: 'frameless',
      themeMode: 'custom',
      source: {
        kind: 'remote',
        entryUrl:
          'https://bg4jts.github.io/ohmy-tab/registry/widgets/particle-clock/index.html',
      },
      permissions: { storage: false, domains: [] },
      configSchema: [
        {
          key: 'showSeconds',
          type: 'boolean',
          label: { en: 'Show Seconds', zh: '显示秒数' },
          default: true,
        },
        {
          key: 'density',
          type: 'select',
          label: { en: 'Particle Density', zh: '粒子密度' },
          default: 'medium',
          options: [
            { value: 'low', label: { en: 'Low (24)', zh: '低 (24)' } },
            { value: 'medium', label: { en: 'Medium (44)', zh: '中 (44)' } },
            { value: 'high', label: { en: 'High (72)', zh: '高 (72)' } },
          ],
        },
      ],
    },
    {
      schemaVersion: 2,
      id: 'crypto-fx-ticker',
      version: '1.0.0',
      name: { en: 'FX & Crypto Ticker', zh: '汇率与加密行情' },
      description: {
        en: 'Live global fiat FX rates and Bitcoin/Ethereum/Solana prices via allowlisted omt.fetch with offline cache.',
        zh: '通过白名单代理实时查看主流外汇汇率与 BTC/ETH/SOL 行情，支持基准货币切换与离线缓存。',
      },
      author: 'OhMyTab Official',
      category: 'finance',
      defaultSize: '2x2',
      supportedSizes: ['2x1', '2x2', '4x2', '4x3'],
      surfaceStyle: 'card',
      themeMode: 'adaptive',
      source: {
        kind: 'remote',
        entryUrl:
          'https://bg4jts.github.io/ohmy-tab/registry/widgets/crypto-fx-ticker/index.html',
      },
      permissions: {
        storage: true,
        domains: ['api.frankfurter.app', 'api.coingecko.com'],
      },
      configSchema: [
        {
          key: 'baseCurrency',
          type: 'select',
          label: { en: 'Base Currency', zh: '基准货币' },
          default: 'USD',
          options: [
            { value: 'USD', label: { en: 'USD ($)', zh: '美元 (USD)' } },
            { value: 'CNY', label: { en: 'CNY (¥)', zh: '人民币 (CNY)' } },
            { value: 'EUR', label: { en: 'EUR (€)', zh: '欧元 (EUR)' } },
            { value: 'JPY', label: { en: 'JPY (¥)', zh: '日元 (JPY)' } },
            { value: 'GBP', label: { en: 'GBP (£)', zh: '英镑 (GBP)' } },
          ],
        },
        {
          key: 'showCrypto',
          type: 'boolean',
          label: { en: 'Show Crypto Prices', zh: '显示加密货币行情' },
          default: true,
        },
      ],
    },
    {
      schemaVersion: 2,
      id: 'habit-heatmap',
      version: '1.0.0',
      name: { en: 'Habit Heatmap', zh: '习惯打卡热力图' },
      description: {
        en: 'Offline daily habit check-in tracker with contribution heatmap, streak counter, and omt.storage persistence.',
        zh: '纯离线每日习惯打卡与贡献热力图，实时统计连续坚持天数并持久化至实例隔离存储。',
      },
      author: 'OhMyTab Official',
      category: 'productivity',
      defaultSize: '4x2',
      supportedSizes: ['2x2', '4x2', '4x3'],
      surfaceStyle: 'card',
      themeMode: 'adaptive',
      source: {
        kind: 'remote',
        entryUrl:
          'https://bg4jts.github.io/ohmy-tab/registry/widgets/habit-heatmap/index.html',
      },
      permissions: { storage: true, domains: [] },
      configSchema: [
        {
          key: 'habitName',
          type: 'string',
          label: { en: 'Habit Name', zh: '习惯名称' },
          default: 'Deep Work',
          placeholder: { en: 'e.g. Reading / Coding', zh: '例如 阅读 / 编码' },
          maxLength: 40,
        },
        {
          key: 'dailyGoal',
          type: 'number',
          label: { en: 'Daily Check-in Goal', zh: '每日目标次数' },
          default: 1,
          min: 1,
          max: 10,
          step: 1,
        },
      ],
    },
    {
      schemaVersion: 2,
      id: 'daily-quote',
      version: '1.0.0',
      name: { en: 'Daily Reflection', zh: '每日一句' },
      description: {
        en: 'Minimalist bilingual quotes for engineering, design, and calm focus with favorite saving.',
        zh: '极简无标题栏卡片，精选编程、设计与哲思双语金句，支持收藏与一键复制。',
      },
      author: 'OhMyTab Official',
      category: 'reading',
      defaultSize: '4x2',
      supportedSizes: ['2x1', '2x2', '4x2', '4x3'],
      surfaceStyle: 'minimal',
      themeMode: 'adaptive',
      source: {
        kind: 'remote',
        entryUrl:
          'https://bg4jts.github.io/ohmy-tab/registry/widgets/daily-quote/index.html',
      },
      permissions: { storage: true, domains: [] },
      configSchema: [
        {
          key: 'topic',
          type: 'select',
          label: { en: 'Topic', zh: '主题分类' },
          default: 'all',
          options: [
            { value: 'all', label: { en: 'All Topics', zh: '全部主题' } },
            { value: 'engineering', label: { en: 'Engineering', zh: '工程思维' } },
            { value: 'design', label: { en: 'Design', zh: '设计美学' } },
            { value: 'mindfulness', label: { en: 'Mindfulness', zh: '心流专注' } },
          ],
        },
      ],
    },
    {
      schemaVersion: 2,
      id: 'dev-toolbox',
      version: '1.0.0',
      name: { en: 'Dev Toolbox', zh: '开发者工具箱' },
      description: {
        en: 'Offline Unix timestamp converter, JSON formatter, UTF-8 Base64 codec, and UUID v4 generator.',
        zh: '纯离线开发瑞士军刀：Unix 时间戳互转、JSON 格式化校验、Base64 编解码与 UUID v4 生成。',
      },
      author: 'OhMyTab Official',
      category: 'developer',
      defaultSize: '4x2',
      supportedSizes: ['2x2', '4x2', '4x3'],
      surfaceStyle: 'card',
      themeMode: 'adaptive',
      source: {
        kind: 'remote',
        entryUrl:
          'https://bg4jts.github.io/ohmy-tab/registry/widgets/dev-toolbox/index.html',
      },
      permissions: { storage: true, domains: [] },
      configSchema: [
        {
          key: 'defaultTool',
          type: 'select',
          label: { en: 'Default Tab', zh: '默认工具页' },
          default: 'time',
          options: [
            { value: 'time', label: { en: 'Timestamp', zh: '时间戳' } },
            { value: 'json', label: { en: 'JSON', zh: 'JSON' } },
            { value: 'base64', label: { en: 'Base64', zh: 'Base64' } },
            { value: 'uuid', label: { en: 'UUID', zh: 'UUID' } },
          ],
        },
      ],
    },
    {
      schemaVersion: 2,
      id: 'breathing-orb',
      version: '1.0.0',
      name: { en: 'Breathing Orb', zh: '正念呼吸光环' },
      description: {
        en: 'Frameless atmospheric mindfulness breathing guide (Box 4-4-4-4 / 4-7-8 / Coherent) with lifecycle auto-pause.',
        zh: '无边框氛围感呼吸冥想引导器（4-4-4-4 方盒呼吸 / 4-7-8 助眠），后台自动休眠。',
      },
      author: 'OhMyTab Official',
      category: 'creative',
      defaultSize: '2x2',
      supportedSizes: ['2x1', '2x2', '4x2', '4x3'],
      surfaceStyle: 'frameless',
      themeMode: 'custom',
      source: {
        kind: 'remote',
        entryUrl:
          'https://bg4jts.github.io/ohmy-tab/registry/widgets/breathing-orb/index.html',
      },
      permissions: { storage: false, domains: [] },
      configSchema: [
        {
          key: 'pattern',
          type: 'select',
          label: { en: 'Breathing Rhythm', zh: '呼吸节律' },
          default: 'box',
          options: [
            {
              value: 'box',
              label: { en: 'Box Breathing (4-4-4-4)', zh: '方盒呼吸 (4-4-4-4)' },
            },
            { value: '478', label: { en: '4-7-8 Relaxing', zh: '4-7-8 舒缓助眠' } },
            {
              value: 'coherent',
              label: { en: 'Coherent (5-5)', zh: '平衡共振 (5-5)' },
            },
          ],
        },
      ],
    },
    {
      schemaVersion: 2,
      id: 'flip-clock',
      version: '1.0.0',
      name: { en: 'Mechanical Flip Clock', zh: '机械翻页时钟' },
      description: {
        en: 'Frameless retro split-flap mechanical clock with dual Light/Dark palettes and 12h/24h support.',
        zh: '无边框复古机械翻页时钟，深浅双色质感面板，支持 12/24 小时制与秒数开关。',
      },
      author: 'OhMyTab Official',
      category: 'time',
      defaultSize: '4x2',
      supportedSizes: ['2x1', '2x2', '4x2', '4x3'],
      surfaceStyle: 'frameless',
      themeMode: 'custom',
      source: {
        kind: 'remote',
        entryUrl:
          'https://bg4jts.github.io/ohmy-tab/registry/widgets/flip-clock/index.html',
      },
      permissions: { storage: false, domains: [] },
      configSchema: [
        {
          key: 'use24Hour',
          type: 'boolean',
          label: { en: '24-Hour Format', zh: '24 小时制' },
          default: true,
        },
        {
          key: 'showSeconds',
          type: 'boolean',
          label: { en: 'Show Seconds', zh: '显示秒数' },
          default: true,
        },
      ],
    },
  ],
  curatedApps: [],
};

function readCachedCatalog(): CachedCatalogRecord | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(REGISTRY_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedCatalogRecord;
    if (hasPrototypePollutionKey(parsed.catalog)) return null;
    const validated = v.safeParse(OnlineRegistryCatalogSchema, parsed.catalog);
    if (!validated.success) return null;
    return { ...parsed, catalog: validated.output };
  } catch {
    return null;
  }
}

function writeCachedCatalog(record: CachedCatalogRecord): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(REGISTRY_CACHE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage quota errors
  }
}

export interface RegistryFetchResult {
  catalog: OnlineRegistryCatalog;
  source: 'remote' | 'cache' | 'offline-fallback';
  sourceUrl?: string;
}

/**
 * Fetches the online marketplace v2 catalog with ETag + 6h TTL caching,
 * jsDelivr + GitHub Pages dual-CDN failover, and seamless offline fallback.
 */
export async function fetchRegistryCatalog(
  options: { registryBaseUrl?: string; forceRefresh?: boolean } = {},
): Promise<RegistryFetchResult> {
  const cached = readCachedCatalog();
  if (
    cached &&
    !options.forceRefresh &&
    Date.now() - cached.fetchedAt < REGISTRY_TTL_MS
  ) {
    return {
      catalog: cached.catalog,
      source: 'cache',
      sourceUrl: cached.sourceUrl,
    };
  }

  const candidateBases: string[] = [];
  if (options.registryBaseUrl && isSafeHttpsUrl(options.registryBaseUrl)) {
    candidateBases.push(options.registryBaseUrl.replace(/\/+$/, ''));
  }
  for (const cdn of DEFAULT_REGISTRY_CDNS) {
    if (!candidateBases.includes(cdn)) {
      candidateBases.push(cdn);
    }
  }

  for (const base of candidateBases) {
    const url = `${base}/catalog.json`;
    try {
      const headers: Record<string, string> = {};
      if (cached?.etag && cached.sourceUrl === url) {
        headers['If-None-Match'] = cached.etag;
      }
      const res = await fetch(url, { headers });
      if (res.status === 304 && cached) {
        writeCachedCatalog({ ...cached, fetchedAt: Date.now() });
        return { catalog: cached.catalog, source: 'cache', sourceUrl: url };
      }
      if (!res.ok) continue;

      const json: unknown = await res.json();
      if (hasPrototypePollutionKey(json)) continue;
      const validated = v.safeParse(OnlineRegistryCatalogSchema, json);
      if (!validated.success) continue;

      const etag = res.headers.get('etag') ?? undefined;
      writeCachedCatalog({
        fetchedAt: Date.now(),
        etag,
        sourceUrl: url,
        catalog: validated.output,
      });
      return {
        catalog: validated.output,
        source: 'remote',
        sourceUrl: url,
      };
    } catch {
      // Fail over to next CDN
    }
  }

  if (cached) {
    return {
      catalog: cached.catalog,
      source: 'cache',
      sourceUrl: cached.sourceUrl,
    };
  }

  return {
    catalog: OFFLINE_FALLBACK_CATALOG,
    source: 'offline-fallback',
  };
}
