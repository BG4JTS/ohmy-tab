import { render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fetchRegistryCatalog,
  OFFLINE_FALLBACK_CATALOG,
} from '@/marketplace/registry-client';
import {
  buildCustomRssManifest,
  parseOnlineWidgetManifest,
} from '@/marketplace/registry-schema';
import { DEFAULT_DOTFILES, parseDotfilesJson } from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';
import DeclarativeWidget from '@/widgets/declarative/DeclarativeWidget';
import { parseRssOrAtomXml } from '@/widgets/declarative/rss-parser';
import {
  computeYearProgressData,
  getSafePath,
  interpolateTemplate,
} from '@/widgets/declarative/safe-path';
import EmbedWidget from '@/widgets/embed/EmbedWidget';

describe('Phase 4: Online Marketplace, Declarative Engine & Safe Embed', () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.getState().resetDefaults();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('blocks prototype pollution paths in getSafePath and interpolateTemplate', () => {
    const data = {
      user: { name: 'Ada', stats: { stars: 42 } },
      items: [{ title: 'First' }],
    };

    expect(getSafePath(data, 'user.stats.stars')).toBe(42);
    expect(getSafePath(data, 'items.0.title')).toBe('First');
    expect(getSafePath(data, '__proto__.polluted')).toBeUndefined();
    expect(getSafePath(data, 'user.constructor.prototype')).toBeUndefined();
    expect(getSafePath(data, 'toString')).toBeUndefined();

    expect(
      interpolateTemplate('{{user.name}} ({{user.stats.stars}}) {{constructor}}', data),
    ).toBe('Ada (42) ');
  });

  it('parses RSS 2.0 and Atom XML safely while stripping HTML tags and non-https links', () => {
    const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
      <rss version="2.0">
        <channel>
          <item>
            <title><![CDATA[<b>Safe</b> Story]]></title>
            <link>https://example.com/story-1</link>
            <pubDate>Sun, 13 Dec 2026 08:00:00 GMT</pubDate>
          </item>
          <item>
            <title>Malicious Link</title>
            <link>javascript:alert(1)</link>
          </item>
        </channel>
      </rss>`;

    const items = parseRssOrAtomXml(rssXml);
    expect(items).toHaveLength(2);
    expect(items[0]?.title).toBe('Safe Story');
    expect(items[0]?.link).toBe('https://example.com/story-1');
    expect(items[1]?.link).toBe('');

    const atomXml = `<?xml version="1.0" encoding="utf-8"?>
      <feed xmlns="http://www.w3.org/2005/Atom">
        <entry>
          <title>Atom Release</title>
          <link rel="alternate" href="https://wxt.dev/blog" />
          <updated>2026-12-13T00:00:00Z</updated>
        </entry>
      </feed>`;
    const atomItems = parseRssOrAtomXml(atomXml);
    expect(atomItems).toHaveLength(1);
    expect(atomItems[0]?.title).toBe('Atom Release');
    expect(atomItems[0]?.link).toBe('https://wxt.dev/blog');
  });

  it('rejects non-https URLs in Declarative & Embed manifests and custom RSS builder', () => {
    const badEmbed = parseOnlineWidgetManifest(
      JSON.stringify({
        id: 'bad-embed',
        runtime: 'embed',
        name: { en: 'Bad', zh: '坏' },
        description: { en: 'Insecure', zh: '不安全' },
        category: 'developer',
        author: 'Test',
        defaultSize: '4x2',
        supportedSizes: ['4x2'],
        embedUrl: 'http://insecure.example.com',
      }),
    );
    expect(badEmbed.ok).toBe(false);

    const jsRss = buildCustomRssManifest('XSS Feed', 'javascript:alert(1)');
    expect(jsRss.ok).toBe(false);

    const goodRss = buildCustomRssManifest(
      'Engineering Blog',
      'https://example.com/feed.xml',
    );
    expect(goodRss.ok).toBe(true);
  });

  it('falls back seamlessly to OFFLINE_FALLBACK_CATALOG when all CDNs are unreachable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline'));
    const res = await fetchRegistryCatalog({ forceRefresh: true });
    expect(res.source).toBe('offline-fallback');
    expect(res.catalog.widgets.length).toBeGreaterThanOrEqual(6);
  });

  it('renders local computed DeclarativeWidget offline and enforces sandboxed https EmbedWidget', () => {
    const yearManifest = OFFLINE_FALLBACK_CATALOG.widgets.find(
      (w) => w.id === 'year-progress' && w.runtime === 'declarative',
    );
    expect(yearManifest).toBeDefined();
    if (yearManifest && yearManifest.runtime === 'declarative') {
      const progress = computeYearProgressData(new Date(2026, 6, 1));
      expect(Number(progress.yearPercent)).toBeGreaterThan(45);

      const { unmount } = render(
        createElement(DeclarativeWidget, { manifest: yearManifest }),
      );
      expect(screen.getByText('Year Progress')).toBeInTheDocument();
      unmount();
    }

    const embedManifest = OFFLINE_FALLBACK_CATALOG.widgets.find(
      (w) => w.runtime === 'embed',
    );
    expect(embedManifest).toBeDefined();
    if (embedManifest && embedManifest.runtime === 'embed') {
      render(createElement(EmbedWidget, { manifest: embedManifest }));
      const iframe = screen.getByTitle(embedManifest.name.en);
      expect(iframe.getAttribute('sandbox')).toContain('allow-scripts');
      expect(iframe.getAttribute('referrerpolicy')).toBe('no-referrer');
    }
  });

  it('round-trips installed online-widget items cleanly through Dotfiles export & parse', () => {
    const yearManifest = OFFLINE_FALLBACK_CATALOG.widgets[0];
    expect(yearManifest).toBeDefined();
    if (!yearManifest) return;

    useSettingsStore.getState().addOnlineDesktopWidget(yearManifest, '2x2');
    const json = useSettingsStore.getState().exportDotfilesJson();
    const parsed = parseDotfilesJson(json);

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      const found = parsed.data.layout.desktopItems.find(
        (item) => item.kind === 'online-widget' && item.manifest.id === yearManifest.id,
      );
      expect(found).toBeDefined();
    }

    // Rejects invalid registryBaseUrl
    const badRegistry = parseDotfilesJson(
      JSON.stringify({ ...DEFAULT_DOTFILES, registryBaseUrl: 'http://evil.local' }),
    );
    expect(badRegistry.ok).toBe(false);
  });
});
