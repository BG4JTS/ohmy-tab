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
 * Offline built-in Registry v2 catalog referencing the 5 official dual-style
 * demo widgets so the Marketplace works seamlessly even when offline.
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
