import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearBingGalleryCache,
  clearNetworkProbeCache,
  FALLBACK_BING_ITEMS,
  fetchBingGallery,
  fetchBingYearlyArchive,
  filterAndRankWallpapers,
  filterBingOnThisDay,
  normalizeBingDate,
  pickRandomBingItem,
  probeConnectivity,
  resolveProxiedImageUrl,
} from '@/wallpapers';

describe('Network Router, Bing Archive & WallpaperQuery v2', () => {
  beforeEach(() => {
    clearNetworkProbeCache();
    localStorage.clear();
  });

  it('uses CN-accessible fallback URLs with zero broken Unsplash links', () => {
    expect(FALLBACK_BING_ITEMS.length).toBeGreaterThanOrEqual(3);
    for (const item of FALLBACK_BING_ITEMS) {
      expect(item.fullUrl).toContain('cn.bing.com');
      expect(item.fullUrl).not.toContain('unsplash.com');
    }
  });

  it('caches connectivity probe profile and prioritizes CN when global fails', async () => {
    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('cn.bing.com')) {
        return new Response(null, { status: 200 });
      }
      throw new Error('Network blocked');
    }) as unknown as typeof fetch;

    const first = await probeConnectivity({ fetchImpl: mockFetch, force: true });
    expect(first.tier).toBe('cn-priority');
    expect(first.cnReachable).toBe(true);
    expect(first.globalReachable).toBe(false);

    // Second call uses 30-min cache without calling fetch again
    const callsBefore = (mockFetch as unknown as ReturnType<typeof vi.fn>).mock.calls
      .length;
    const second = await probeConnectivity({ fetchImpl: mockFetch });
    expect(second.tier).toBe('cn-priority');
    expect((mockFetch as unknown as ReturnType<typeof vi.fn>).mock.calls.length).toBe(
      callsBefore,
    );
  });

  it('rewrites image URLs safely with imageProxyBaseUrl', () => {
    const proxied = resolveProxiedImageUrl(
      'https://cn.bing.com/test.jpg',
      'https://img-proxy.example.com/fetch',
    );
    expect(proxied).toBe(
      'https://img-proxy.example.com/fetch?url=https%3A%2F%2Fcn.bing.com%2Ftest.jpg',
    );
    // Rejects private/localhost SSRF proxy
    const blocked = resolveProxiedImageUrl(
      'https://cn.bing.com/test.jpg',
      'http://127.0.0.1:8080/proxy',
    );
    expect(blocked).toBe('https://cn.bing.com/test.jpg');
  });

  it('loads lazy yearly Bing archive, filters On This Day, and picks random blind-box', async () => {
    expect(normalizeBingDate('2025-04-12')).toBe('20250412');
    const mockFetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            items: [
              {
                date: '20250412',
                title: 'Spring Blossoms',
                urlbase: '/th?id=OHR.SpringBlossom',
                dominantColor: '#e879f9',
              },
              {
                date: '20251001',
                title: 'Autumn Forest',
                urlbase: '/th?id=OHR.AutumnForest',
                dominantColor: '#d97706',
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
    ) as unknown as typeof fetch;

    const archive = await fetchBingYearlyArchive(2025, {
      resolution: 'UHD',
      registryMirrorUrl: 'https://mirror.example.com/bing',
      fetchImpl: mockFetch,
    });
    expect(archive).toHaveLength(2);
    expect(archive[0]?.fullUrl).toContain('_UHD.jpg');
    expect(archive[0]?.resolution).toBe('3840×2160');

    const onThisDay = filterBingOnThisDay(archive, new Date(2026, 3, 12)); // April 12
    expect(onThisDay).toHaveLength(1);
    expect(onThisDay[0]?.title).toBe('Spring Blossoms');

    const picked = pickRandomBingItem(archive, () => 0.75);
    expect(picked?.title).toBe('Autumn Forest');
  });

  it('ranks wallpapers by M3 seedColor harmony and filters by tags', () => {
    const ranked = filterAndRankWallpapers(FALLBACK_BING_ITEMS, {
      harmonySeedHex: '#b45309',
    });
    expect(ranked[0]?.id).toBe('bing-fallback-2');

    const tagged = filterAndRankWallpapers(FALLBACK_BING_ITEMS, {
      tags: ['aurora'],
    });
    expect(tagged).toHaveLength(1);
    expect(tagged[0]?.id).toBe('bing-fallback-1');
  });

  it('skips official Bing HPImageArchive when extension optional host permission is not granted', async () => {
    clearBingGalleryCache();
    const prevChrome = (globalThis as { chrome?: unknown }).chrome;
    const calledUrls: string[] = [];
    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      calledUrls.push(url);
      if (url.includes('bing.biturl.top')) {
        return new Response(
          JSON.stringify({
            url: 'https://cn.bing.com/th?id=OHR.Test_1920x1080.jpg',
            copyright: 'Test Biturl (© Bing)',
            start_date: '20261219',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      throw new Error(`Unexpected fetch: ${url}`);
    }) as unknown as typeof fetch;

    (globalThis as { chrome?: unknown }).chrome = {
      permissions: {
        contains: vi.fn(async () => false),
        request: vi.fn(async () => false),
      },
    };

    try {
      const res = await fetchBingGallery(
        { bingMarket: 'zh-CN', bingResolution: '1920' },
        { fetchImpl: mockFetch },
      );
      expect(calledUrls.some((u) => u.includes('HPImageArchive.aspx'))).toBe(false);
      expect(res.requiresPermissionOrigin).toMatch(
        /^https:\/\/(cn|www)\.bing\.com\/\*$/,
      );
      expect(res.items.length).toBeGreaterThan(0);
    } finally {
      (globalThis as { chrome?: unknown }).chrome = prevChrome;
    }
  });
});
