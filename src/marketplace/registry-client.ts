import * as v from 'valibot';
import {
  isSafeHttpsUrl,
  type OnlineRegistryCatalog,
  OnlineRegistryCatalogSchema,
} from './registry-schema';

export const DEFAULT_REGISTRY_CDNS = [
  'https://cdn.jsdelivr.net/gh/BG4JTS/ohmy-tab@main/registry',
  'https://bg4jts.github.io/ohmy-tab/registry',
] as const;

const REGISTRY_CACHE_KEY = 'omt:cache:registry-catalog:v1';
const REGISTRY_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

interface CachedCatalogRecord {
  fetchedAt: number;
  etag?: string;
  sourceUrl: string;
  catalog: OnlineRegistryCatalog;
}

/**
 * Minimal offline built-in catalog so the Marketplace and installed declarative/embed
 * examples work seamlessly even when completely offline or on first install.
 */
export const OFFLINE_FALLBACK_CATALOG: OnlineRegistryCatalog = {
  schemaVersion: 1,
  updatedAt: '2026-12-13T00:00:00.000Z',
  widgets: [
    {
      id: 'year-progress',
      runtime: 'declarative',
      name: { en: 'Year Progress', zh: '年度进度条' },
      description: {
        en: 'Live percentage of the current year, month, and day computed 100% locally.',
        zh: '纯本地实时计算当年、当月与今日时间进度，零网络依赖。',
      },
      category: 'time',
      author: 'OhMyTab Registry',
      defaultSize: '2x2',
      supportedSizes: ['2x1', '2x2', '4x2'],
      template: 'progress-card',
      source: { kind: 'computed', preset: 'year-progress' },
      mapping: {
        primaryValue: '{{yearPercent}}%',
        subtitle: '{{yearLabel}} · {{daysRemaining}}d left',
        progress: 'yearProgress',
        secondaryMetrics: [
          { label: 'Month', value: '{{monthPercent}}%' },
          { label: 'Day', value: '{{dayPercent}}%' },
        ],
      },
    },
    {
      id: 'hacker-news-top',
      runtime: 'declarative',
      name: { en: 'Hacker News Front', zh: 'Hacker News 热门' },
      description: {
        en: 'Top engineering stories from Hacker News via Algolia public JSON API.',
        zh: '通过 Algolia 公开只读接口获取 Hacker News 首页热榜。',
      },
      category: 'developer',
      author: 'OhMyTab Registry',
      defaultSize: '4x2',
      supportedSizes: ['2x2', '4x2', '4x3'],
      template: 'feed-list',
      source: {
        kind: 'json',
        url: 'https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=8',
        refreshMinutes: 30,
      },
      mapping: {
        itemsPath: 'hits',
        title: '{{title}}',
        subtitle: '{{points}} pts · {{author}}',
        url: '{{url}}',
      },
    },
    {
      id: 'daily-quote',
      runtime: 'declarative',
      name: { en: 'Daily Quote', zh: '每日一言' },
      description: {
        en: 'Minimalist inspirational quote card via public Hitokoto API.',
        zh: '极简格言与文学摘录卡片（Hitokoto 公开只读接口）。',
      },
      category: 'reading',
      author: 'OhMyTab Registry',
      defaultSize: '2x2',
      supportedSizes: ['2x1', '2x2', '4x2'],
      template: 'progress-card',
      source: {
        kind: 'json',
        url: 'https://v1.hitokoto.cn/?encode=json',
        refreshMinutes: 120,
      },
      mapping: {
        primaryValue: '{{hitokoto}}',
        subtitle: '— {{from}}',
      },
    },
    {
      id: 'github-repo-pulse',
      runtime: 'declarative',
      name: { en: 'GitHub Repo Pulse', zh: 'GitHub 仓库看板' },
      description: {
        en: 'Track stars, forks, and open issues of a public GitHub repository.',
        zh: '实时追踪公开 GitHub 仓库的 Star、Fork 与 Issue 指标。',
      },
      category: 'developer',
      author: 'OhMyTab Registry',
      defaultSize: '2x2',
      supportedSizes: ['2x1', '2x2', '4x2'],
      template: 'metric-grid',
      source: {
        kind: 'json',
        url: 'https://api.github.com/repos/wxt-dev/wxt',
        refreshMinutes: 60,
      },
      mapping: {
        subtitle: '{{full_name}}',
        metrics: [
          { label: 'Stars', value: '{{stargazers_count}}' },
          { label: 'Forks', value: '{{forks_count}}' },
          { label: 'Issues', value: '{{open_issues_count}}' },
          { label: 'Lang', value: '{{language}}' },
        ],
      },
    },
    {
      id: 'custom-rss-reader',
      runtime: 'declarative',
      name: { en: 'RSS / Atom Feed', zh: '自定义 RSS 订阅' },
      description: {
        en: 'Subscribe to any public RSS 2.0 or Atom XML feed parsed locally via DOMParser.',
        zh: '基于原生 DOMParser 纯本地安全解析任意 RSS / Atom 订阅源。',
      },
      category: 'reading',
      author: 'OhMyTab Registry',
      defaultSize: '4x2',
      supportedSizes: ['2x2', '4x2', '4x3'],
      template: 'feed-list',
      source: {
        kind: 'rss',
        url: 'https://hnrss.org/frontpage?count=8',
        refreshMinutes: 30,
      },
      mapping: {
        title: '{{title}}',
        subtitle: '{{published}}',
        url: '{{link}}',
      },
    },
    {
      id: 'live-fx-rates',
      runtime: 'declarative',
      name: { en: 'Live FX Rates', zh: '实时汇率看板' },
      description: {
        en: 'Key USD reference exchange rates from ECB via Frankfurter API.',
        zh: '基于 Frankfurter 公开接口展示美元对人民币、欧元、日元与英镑参考汇率。',
      },
      category: 'finance',
      author: 'OhMyTab Registry',
      defaultSize: '2x2',
      supportedSizes: ['2x1', '2x2', '4x2'],
      template: 'metric-grid',
      source: {
        kind: 'json',
        url: 'https://api.frankfurter.app/latest?from=USD&to=CNY,EUR,JPY,GBP',
        refreshMinutes: 180,
      },
      mapping: {
        subtitle: 'USD · {{date}}',
        metrics: [
          { label: 'CNY', value: '{{rates.CNY}}' },
          { label: 'EUR', value: '{{rates.EUR}}' },
          { label: 'JPY', value: '{{rates.JPY}}' },
          { label: 'GBP', value: '{{rates.GBP}}' },
        ],
      },
    },
    {
      id: 'embed-excalidraw',
      runtime: 'embed',
      name: { en: 'Excalidraw Canvas', zh: 'Excalidraw 白板嵌入' },
      description: {
        en: 'Sandboxed HTTPS sketchpad iframe for quick architecture diagrams.',
        zh: '安全沙箱内嵌 Excalidraw 手绘白板，随时勾勒架构草图。',
      },
      category: 'productivity',
      author: 'OhMyTab Registry',
      defaultSize: '4x3',
      supportedSizes: ['4x2', '4x3'],
      embedUrl: 'https://excalidraw.com',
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
 * Fetches the online marketplace catalog with ETag + 6h TTL caching,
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
