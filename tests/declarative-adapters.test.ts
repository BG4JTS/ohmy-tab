import { describe, expect, it } from 'vitest';
import { adaptAdaptiveCardJson } from '@/widgets/declarative/adapters/adaptive-card-adapter';
import {
  adaptOpmlXml,
  buildFeedWidgetSpec,
} from '@/widgets/declarative/adapters/feed-and-opml-builder';
import { adaptGlanceYaml } from '@/widgets/declarative/adapters/glance-adapter';
import { adaptHomepageYaml } from '@/widgets/declarative/adapters/homepage-adapter';
import { validateDeclarativeWidgetSpec } from '@/widgets/declarative/schema';

describe('4+1 Ecosystem Adapters (A6)', () => {
  it('converts Glance YAML RSS and bookmarks safely with zero raw HTML', () => {
    const yaml = `
widgets:
  - type: rss
    title: Tech Feeds
    feeds:
      - url: https://hnrss.org/frontpage
  - type: custom-api
    title: Unsupported HTML
`;
    const res = adaptGlanceYaml(yaml);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.specs).toHaveLength(1);
      expect(res.warnings.length).toBeGreaterThan(0);
      expect(validateDeclarativeWidgetSpec(res.specs[0]).ok).toBe(true);
    }
  });

  it('converts Homepage services.yaml with icon URI normalization', () => {
    const yaml = `
- Homelab:
    - Portainer:
        href: https://portainer.example.com
        icon: portainer.svg
        description: Container UI
`;
    const res = adaptHomepageYaml(yaml);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.specs).toHaveLength(1);
      expect(validateDeclarativeWidgetSpec(res.specs[0]).ok).toBe(true);
    }
  });

  it('converts Microsoft Adaptive Card JSON into valid DeclarativeWidgetSpec', () => {
    const card = JSON.stringify({
      type: 'AdaptiveCard',
      version: '1.5',
      body: [
        {
          type: 'TextBlock',
          text: 'Deployment Ready',
          size: 'Large',
          weight: 'Bolder',
        },
        {
          type: 'FactSet',
          facts: [
            { title: 'Env', value: 'Prod' },
            { title: 'Region', value: 'US-East' },
          ],
        },
      ],
      actions: [
        { type: 'Action.OpenUrl', title: 'View Logs', url: 'https://example.com/logs' },
      ],
    });
    const res = adaptAdaptiveCardJson(card, 'Deploy Status');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(validateDeclarativeWidgetSpec(res.specs[0]).ok).toBe(true);
    }
  });

  it('builds feed specs for rsshub:// and converts OPML XML', () => {
    const rsshub = buildFeedWidgetSpec('rsshub://github/trending', 'GitHub Trending');
    expect(rsshub.ok).toBe(true);
    if (rsshub.ok) {
      expect(validateDeclarativeWidgetSpec(rsshub.spec).ok).toBe(true);
    }

    const opml = `<opml><body><outline text="HN" xmlUrl="https://hnrss.org/frontpage" /></body></opml>`;
    const opmlRes = adaptOpmlXml(opml);
    expect(opmlRes.ok).toBe(true);
    if (opmlRes.ok) {
      expect(opmlRes.specs).toHaveLength(1);
    }
  });
});
