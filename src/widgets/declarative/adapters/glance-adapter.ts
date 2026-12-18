import type { DeclarativeWidgetSpec } from '../schema';
import { parseYaml } from '../yaml-codec';

export type AdapterResult =
  | { ok: true; specs: DeclarativeWidgetSpec[]; warnings: string[] }
  | { ok: false; error: string };

function slugify(raw: string, fallback: string): string {
  const s = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return s.length >= 2 ? s : fallback;
}

function extractDomain(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:') return parsed.hostname.toLowerCase();
  } catch {
    // ignore
  }
  return null;
}

function convertGlanceWidget(
  rawWidget: Record<string, unknown>,
  index: number,
  warnings: string[],
): DeclarativeWidgetSpec | null {
  const type = String(rawWidget.type ?? '').toLowerCase();
  const title = String(rawWidget.title ?? type ?? `Glance Widget ${index + 1}`).trim();
  const id = `glance-${slugify(title, `widget-${index + 1}`)}`;

  if (type === 'rss' || type === 'hacker-news') {
    const feeds = Array.isArray(rawWidget.feeds) ? rawWidget.feeds : [];
    const firstFeed = feeds[0] as Record<string, unknown> | undefined;
    const feedUrl =
      type === 'hacker-news'
        ? 'https://hnrss.org/frontpage?count=12'
        : String(firstFeed?.url ?? '').trim();
    if (!feedUrl) {
      warnings.push(`Skipped Glance "${title}": missing feed URL.`);
      return null;
    }
    const domain = extractDomain(feedUrl);
    return {
      schemaVersion: 1,
      id,
      version: '1.0.0',
      name: title,
      description: 'Imported from Glance YAML configuration',
      author: 'Glance Import',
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
          url: feedUrl,
          limit: Number(rawWidget.limit ?? 10) || 10,
          refreshSeconds: 600,
        },
      },
      actions: {},
      layout: {
        type: 'stack',
        direction: 'vertical',
        gap: 'sm',
        children: [
          { type: 'header', title, icon: 'ph:Rss' },
          { type: 'feed', items: 'data.feed.items', showDate: true, showSource: true },
        ],
      },
    };
  }

  if (type === 'bookmarks') {
    const groups = Array.isArray(rawWidget.groups) ? rawWidget.groups : [];
    const links: Array<{ title: string; url: string }> = [];
    for (const grp of groups) {
      const grpLinks = (grp as { links?: unknown[] })?.links;
      if (!Array.isArray(grpLinks)) continue;
      for (const l of grpLinks) {
        const rec = l as Record<string, unknown>;
        const lTitle = String(rec.title ?? '').trim();
        const lUrl = String(rec.url ?? '').trim();
        if (lTitle && /^https?:\/\//i.test(lUrl)) {
          links.push({ title: lTitle, url: lUrl });
        }
      }
    }
    return {
      schemaVersion: 1,
      id,
      version: '1.0.0',
      name: title,
      description: 'Imported Glance bookmarks',
      author: 'Glance Import',
      category: 'productivity',
      icon: 'ph:BookmarkSimple',
      defaultSize: '4x2',
      supportedSizes: ['2x2', '4x2', '4x3'],
      surfaceStyle: 'card',
      permissions: { storage: false, domains: [], browser: [], lan: false },
      configSchema: [],
      sources: { links: { type: 'static', data: links } },
      actions: {},
      layout: {
        type: 'stack',
        direction: 'vertical',
        gap: 'sm',
        children: [
          { type: 'header', title, icon: 'ph:BookmarkSimple' },
          { type: 'link-grid', items: 'data.links', columns: 3, showFavicon: true },
        ],
      },
    };
  }

  if (type === 'monitor') {
    const sites = Array.isArray(rawWidget.sites) ? rawWidget.sites : [];
    const items = sites
      .map((s) => s as Record<string, unknown>)
      .filter((s) => typeof s.title === 'string' && typeof s.url === 'string')
      .map((s) => ({
        title: String(s.title),
        url: String(s.url),
        icon: typeof s.icon === 'string' ? s.icon : 'ph:Globe',
      }));
    return {
      schemaVersion: 1,
      id,
      version: '1.0.0',
      name: title,
      description: 'Imported Glance service links',
      author: 'Glance Import',
      category: 'developer',
      icon: 'ph:Pulse',
      defaultSize: '4x2',
      supportedSizes: ['2x2', '4x2', '4x3'],
      surfaceStyle: 'card',
      permissions: { storage: false, domains: [], browser: [], lan: false },
      configSchema: [],
      sources: { sites: { type: 'static', data: items } },
      actions: {},
      layout: {
        type: 'stack',
        direction: 'vertical',
        gap: 'sm',
        children: [
          { type: 'header', title, icon: 'ph:Pulse' },
          {
            type: 'list',
            items: 'data.sites',
            titleField: 'title',
            urlField: 'url',
            iconField: 'icon',
          },
        ],
      },
    };
  }

  warnings.push(
    `Unsupported Glance widget type "${type}" for "${title}" (skipped safely; zero raw HTML executed).`,
  );
  return null;
}

/**
 * Converts Glance YAML (`widgets:` list or single widget object) into safe OhMyTab DeclarativeWidgetSpecs.
 */
export function adaptGlanceYaml(yamlSource: string): AdapterResult {
  const parsed = parseYaml(yamlSource);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }

  const root = parsed.data;
  const rawWidgets: Record<string, unknown>[] = [];
  if (Array.isArray(root)) {
    for (const item of root) {
      if (item && typeof item === 'object')
        rawWidgets.push(item as Record<string, unknown>);
    }
  } else if (root && typeof root === 'object') {
    const rec = root as Record<string, unknown>;
    if (Array.isArray(rec.widgets)) {
      for (const item of rec.widgets) {
        if (item && typeof item === 'object')
          rawWidgets.push(item as Record<string, unknown>);
      }
    } else if (typeof rec.type === 'string') {
      rawWidgets.push(rec);
    }
  }

  if (rawWidgets.length === 0) {
    return { ok: false, error: 'No Glance widget definitions found in YAML.' };
  }

  const warnings: string[] = [];
  const specs: DeclarativeWidgetSpec[] = [];
  rawWidgets.forEach((w, idx) => {
    const spec = convertGlanceWidget(w, idx, warnings);
    if (spec) specs.push(spec);
  });

  if (specs.length === 0) {
    return {
      ok: false,
      error: warnings[0] ?? 'No supported Glance widgets could be converted.',
    };
  }
  return { ok: true, specs, warnings };
}
