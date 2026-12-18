import { parseFeedDocument } from '../data-pipeline';
import type { DeclarativeWidgetSpec } from '../schema';
import type { AdapterResult } from './glance-adapter';

function slugify(raw: string, fallback: string): string {
  const s = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 44);
  return s.length >= 2 ? s : fallback;
}

/**
 * Builds a declarative RSS / Atom / RSSHub / DailyHot / NewsNow feed widget from a single URL.
 */
export function buildFeedWidgetSpec(
  rawUrl: string,
  title?: string,
  limit = 10,
): { ok: true; spec: DeclarativeWidgetSpec } | { ok: false; error: string } {
  const url = rawUrl.trim();
  const lower = url.toLowerCase();
  const isVirtual =
    lower.startsWith('rsshub://') ||
    lower.startsWith('dailyhot://') ||
    lower.startsWith('newsnow://');

  let domain: string | null = null;
  if (!isVirtual) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:') {
        return {
          ok: false,
          error: 'Feed URL must use https:// or rsshub:// / dailyhot:// / newsnow://.',
        };
      }
      domain = parsed.hostname.toLowerCase();
    } catch {
      return { ok: false, error: 'Invalid feed URL.' };
    }
  }

  const widgetTitle = title?.trim() || domain || url.split('://')[0] || 'Feed';
  const id = `feed-${slugify(widgetTitle, 'custom')}`;

  return {
    ok: true,
    spec: {
      schemaVersion: 1,
      id,
      version: '1.0.0',
      name: widgetTitle,
      description: `Live feed from ${url}`,
      author: 'User Subscription',
      category: 'reading',
      icon: 'ph:Rss',
      defaultSize: '4x2',
      supportedSizes: ['2x2', '4x2', '4x3'],
      surfaceStyle: 'card',
      permissions: {
        storage: false,
        domains: domain ? [domain] : [],
        browser: [],
        lan: false,
      },
      configSchema: [],
      sources: {
        feed: {
          type: 'rss-atom',
          url,
          limit: Math.max(3, Math.min(30, limit)),
          refreshSeconds: 600,
        },
      },
      actions: {},
      layout: {
        type: 'stack',
        direction: 'vertical',
        gap: 'sm',
        children: [
          { type: 'header', title: widgetTitle, icon: 'ph:Rss' },
          { type: 'feed', items: 'data.feed.items', showDate: true, showSource: true },
        ],
      },
    },
  };
}

/**
 * Converts an OPML XML subscription file into DeclarativeWidgetSpecs (one per feed, up to 12).
 */
export function adaptOpmlXml(opmlSource: string): AdapterResult {
  const parsed = parseFeedDocument(opmlSource, 12);
  if (parsed.items.length === 0) {
    return { ok: false, error: 'No valid RSS/Atom outlines found in OPML document.' };
  }

  const specs: DeclarativeWidgetSpec[] = [];
  const warnings: string[] = [];

  for (const item of parsed.items) {
    const feedUrl = item.source || item.url;
    const built = buildFeedWidgetSpec(feedUrl, item.title);
    if (built.ok) {
      specs.push(built.spec);
    } else {
      warnings.push(`Skipped "${item.title}": ${built.error}`);
    }
  }

  if (specs.length === 0) {
    return { ok: false, error: warnings[0] ?? 'No HTTPS feeds found in OPML.' };
  }
  return { ok: true, specs, warnings };
}
