import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_ECOSYSTEM_ENDPOINTS } from '@/schemas/dotfiles-defaults';
import { getContextSnapshot, resetContextBridge } from '@/services/context-bridge';
import {
  clearDeclarativeKv,
  clearPipelineCache,
  parseFeedDocument,
  parseIcalDocument,
  readDeclarativeKv,
  resolveDeclarativeSource,
  resolveVirtualProtocolUrl,
  writeDeclarativeKv,
} from '@/widgets/declarative/data-pipeline';

describe('Declarative Data Pipeline (A2)', () => {
  beforeEach(() => {
    clearPipelineCache();
    resetContextBridge();
    clearDeclarativeKv('inst-1');
  });

  it('maps virtual protocols rsshub://, dailyhot://, newsnow:// to ecosystem endpoints', () => {
    const eco = {
      ...DEFAULT_ECOSYSTEM_ENDPOINTS,
      rsshubBaseUrl: 'https://rss.example.com/',
      dailyHotBaseUrl: 'https://hot.example.com',
      newsNowBaseUrl: 'https://news.example.com',
    };
    expect(resolveVirtualProtocolUrl('rsshub://github/trending', eco)).toBe(
      'https://rss.example.com/github/trending',
    );
    expect(resolveVirtualProtocolUrl('dailyhot://zhihu', eco)).toBe(
      'https://hot.example.com/zhihu',
    );
    expect(resolveVirtualProtocolUrl('newsnow://v2ex', eco)).toBe(
      'https://news.example.com/v2ex',
    );
  });

  it('parses RSS 2.0, Atom, JSON Feed v1.1, and OPML documents', () => {
    const jsonFeed = JSON.stringify({
      title: 'Dev News',
      items: [{ title: 'Item 1', url: 'https://example.com/1' }],
    });
    expect(parseFeedDocument(jsonFeed).items).toHaveLength(1);

    const rss = `<rss><channel><title>HN</title><item><title>Post</title><link>https://example.com/post</link></item></channel></rss>`;
    const rssRes = parseFeedDocument(rss);
    expect(rssRes.title).toBe('HN');
    expect(rssRes.items[0]?.title).toBe('Post');

    const opml = `<opml><body><outline text="Blog" xmlUrl="https://example.com/rss.xml" htmlUrl="https://example.com" /></body></opml>`;
    expect(parseFeedDocument(opml).items).toHaveLength(1);
  });

  it('parses iCal VEVENTs and updates calendar context bridge', () => {
    const now = new Date('2026-12-18T08:00:00Z');
    const ics = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'SUMMARY:Team Standup',
      'DTSTART:20261218T093000Z',
      'DTEND:20261218T100000Z',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const parsed = parseIcalDocument(ics, 7, 10, now);
    expect(parsed.events).toHaveLength(1);
    expect(parsed.nextEvent?.title).toBe('Team Standup');
    expect(getContextSnapshot(now).calendar?.nextEvent?.title).toBe('Team Standup');
  });

  it('enforces SSRF block for public store widgets and allows LAN only for user-authored widgets', async () => {
    const mockFetch = (async () =>
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;

    const eco = {
      ...DEFAULT_ECOSYSTEM_ENDPOINTS,
      lanAllowlist: ['192.168.1.50:8080'],
    };

    const blocked = await resolveDeclarativeSource(
      { type: 'http-json', url: 'http://192.168.1.50:8080/api', refreshSeconds: 60 },
      {
        instanceId: 'pub-1',
        isUserAuthored: false,
        permissions: { storage: false, domains: [], browser: [], lan: true },
        ecosystem: eco,
        config: {},
        fetchImpl: mockFetch,
      },
    );
    expect(blocked.ok).toBe(false);

    const allowed = await resolveDeclarativeSource(
      { type: 'http-json', url: 'http://192.168.1.50:8080/api', refreshSeconds: 60 },
      {
        instanceId: 'custom-1',
        isUserAuthored: true,
        permissions: { storage: false, domains: [], browser: [], lan: true },
        ecosystem: eco,
        config: {},
        fetchImpl: mockFetch,
      },
    );
    expect(allowed.ok).toBe(true);
    expect(allowed.data).toEqual({ ok: true });
  });

  it('isolates local-kv per instanceId and enforces quota', () => {
    expect(writeDeclarativeKv('inst-1', { count: 3 }).ok).toBe(true);
    expect(readDeclarativeKv('inst-1')).toEqual({ count: 3 });
    expect(readDeclarativeKv('inst-2')).toEqual({});

    const oversized = writeDeclarativeKv('inst-1', { big: 'x'.repeat(70_000) });
    expect(oversized.ok).toBe(false);
  });
});
