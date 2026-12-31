import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  diffDeclarativeCatalogUpdates,
  OTA_STATE_CACHE_KEY,
  readCachedOtaPresets,
  readCachedOtaRuntimeConfig,
  readCachedOtaState,
  syncOtaContent,
} from '@/marketplace/ota-manager';
import {
  parseOtaManifest,
  parseOtaPresetsBundle,
  parseOtaRuntimeConfig,
} from '@/marketplace/ota-schema';
import { DEFAULT_REGISTRY_CDNS } from '@/marketplace/registry-client';
import { checkForExtensionUpdate } from '@/marketplace/update-checker';
import { resolveDeclarativeSpecById } from '@/widgets/declarative/core-blueprints';
import {
  readDeclarativeKv,
  writeDeclarativeKv,
} from '@/widgets/declarative/data-pipeline';
import type { DeclarativeWidgetSpec } from '@/widgets/declarative/schema';

function loadRegistryJson(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), 'registry', name), 'utf8'));
}

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('OTA Manager & Channel-Aware Update Checker', () => {
  it('validates ota-manifest.json, presets.json, and runtime-config.json on disk', () => {
    expect(parseOtaManifest(loadRegistryJson('ota-manifest.json')).ok).toBe(true);
    expect(parseOtaPresetsBundle(loadRegistryJson('presets.json')).ok).toBe(true);
    expect(parseOtaRuntimeConfig(loadRegistryJson('runtime-config.json')).ok).toBe(
      true,
    );
  });

  it('syncs OTA resources, supports ETag 304, and preserves previous valid cache on bad payload', async () => {
    const manifest = loadRegistryJson('ota-manifest.json') as { revision: number };
    const catalog = loadRegistryJson('catalog.json');
    const presets = loadRegistryJson('presets.json');
    const runtimeConfig = loadRegistryJson('runtime-config.json');

    const expectedEtag = `"rev-${manifest.revision}"`;
    const jsonResponse = (data: unknown, headers: Record<string, string> = {}) =>
      new Response(JSON.stringify(data), {
        status: 200,
        headers: { 'content-type': 'application/json', ...headers },
      });

    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      if (url.endsWith('/ota-manifest.json')) {
        if (headers.get('if-none-match') === expectedEtag) {
          return new Response(null, { status: 304 });
        }
        return jsonResponse(manifest, { etag: expectedEtag });
      }
      if (url.endsWith('/catalog.json')) {
        return jsonResponse(catalog);
      }
      if (url.endsWith('/presets.json')) {
        return jsonResponse(presets);
      }
      if (url.endsWith('/runtime-config.json')) {
        return jsonResponse(runtimeConfig);
      }
      return new Response(null, { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const first = await syncOtaContent({ forceRefresh: true });
    expect(first.status).toBe('updated');
    expect(first.presetsUpdated).toBe(true);
    expect(first.runtimeConfigUpdated).toBe(true);
    expect(readCachedOtaState()?.revision).toBe(manifest.revision);
    expect(readCachedOtaPresets()?.themeSeeds.length).toBeGreaterThanOrEqual(1);
    expect(readCachedOtaRuntimeConfig()?.mirrors.rsshub.length).toBeGreaterThanOrEqual(
      1,
    );

    // Second forced refresh hits ETag 304 zero-bandwidth path
    const second = await syncOtaContent({ forceRefresh: true });
    expect(second.status).toBe('up-to-date');

    // Polluted payload rolls back cleanly keeping previous valid state
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response('{"__proto__":{"polluted":true},"schemaVersion":1}', {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
      ),
    );
    const bad = await syncOtaContent({ forceRefresh: true });
    expect(bad.status).toBe('error');
    expect(readCachedOtaState()?.revision).toBe(manifest.revision);
    expect(localStorage.getItem(OTA_STATE_CACHE_KEY)).not.toBeNull();
  });

  it('hot-updates declarative widget specs without overwriting user local-kv data', async () => {
    const instanceId = 'inst-fortune-1';
    writeDeclarativeKv(instanceId, { lot: '用户自抽上上签' });

    const specV1: DeclarativeWidgetSpec = {
      schemaVersion: 1,
      id: 'hot-test-widget',
      version: '1.0.0',
      name: { en: 'Hot v1', zh: '热更 v1' },
      description: '',
      author: 'OhMyTab',
      category: 'creative',
      defaultSize: '2x2',
      supportedSizes: ['2x1', '2x2'],
      surfaceStyle: 'card',
      permissions: { storage: true, domains: [], browser: [], lan: false },
      configSchema: [],
      sources: {},
      actions: {},
      layout: { type: 'text', value: 'v1' },
    };
    const specV2: DeclarativeWidgetSpec = {
      ...specV1,
      version: '1.1.0',
      layout: { type: 'text', value: 'v2' },
    };

    const prevMap = new Map([[specV1.id, specV1]]);
    const diff = diffDeclarativeCatalogUpdates(prevMap, [specV2]);
    expect(diff.addedWidgetIds).toEqual([]);
    expect(diff.updatedWidgetIds).toEqual(['hot-test-widget']);

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/ota-manifest.json')) {
          return new Response(
            JSON.stringify({
              schemaVersion: 1,
              revision: 9,
              updatedAt: '2026-12-20T00:00:00.000Z',
              resources: {
                catalog: {
                  path: 'catalog.json',
                  revision: 9,
                  updatedAt: '2026-12-20T00:00:00.000Z',
                },
              },
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({
            schemaVersion: 3,
            updatedAt: '2026-12-20T00:00:00.000Z',
            declarativeWidgets: [specV2],
            widgets: [],
            curatedApps: [],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }),
    );

    const res = await syncOtaContent({ forceRefresh: true });
    expect(res.status).toBe('updated');
    expect(resolveDeclarativeSpecById('hot-test-widget')?.version).toBe('1.1.0');
    expect(readDeclarativeKv(instanceId).lot).toBe('用户自抽上上签');
  });

  it('prefers GitHub Pages mirror and uses cache: no-cache when probing OTA', async () => {
    expect(DEFAULT_REGISTRY_CDNS[0]).toContain('github.io');

    const observed: Array<{ url: string; cache?: RequestCache }> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        observed.push({ url, cache: init?.cache });
        return new Response(null, { status: 404 });
      }),
    );

    const res = await syncOtaContent({ forceRefresh: true });
    expect(res.status).toBe('error');
    expect(observed[0]?.url).toContain('bg4jts.github.io/ohmy-tab/registry');
    expect(observed[0]?.cache).toBe('no-cache');
  });

  it('retries failed OTA resources instead of locking in a 304 manifest revision', async () => {
    const manifest = {
      schemaVersion: 1,
      revision: 5,
      updatedAt: '2026-12-30T00:00:00.000Z',
      resources: {
        catalog: {
          path: 'catalog.json',
          revision: 5,
          updatedAt: '2026-12-30T00:00:00.000Z',
        },
      },
    };
    let catalogAvailable = false;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/ota-manifest.json')) {
          return new Response(JSON.stringify(manifest), {
            status: 200,
            headers: { 'content-type': 'application/json', etag: '"rev-5"' },
          });
        }
        if (url.endsWith('/catalog.json') && catalogAvailable) {
          return new Response(JSON.stringify(loadRegistryJson('catalog.json')), {
            status: 200,
            headers: { 'content-type': 'application/json', etag: '"cat-5"' },
          });
        }
        return new Response(null, { status: 500 });
      }),
    );

    const first = await syncOtaContent({ forceRefresh: true });
    expect(first.status).toBe('up-to-date');
    expect(readCachedOtaState()?.catalogRevision).toBe(0);
    expect(readCachedOtaState()?.etag).toBeUndefined();

    // Even without forceRefresh, pending resources bypass the 5h TTL and retry
    catalogAvailable = true;
    const second = await syncOtaContent();
    expect(second.status).toBe('updated');
    expect(readCachedOtaState()?.catalogRevision).toBe(5);
    expect(readCachedOtaState()?.etag).toBe('"rev-5"');
  });

  it('returns channel-aware advice when Edge is reviewing or Chrome Store is live', async () => {
    const manifestReviewing = {
      schemaVersion: 2,
      version: '1.1.0',
      releasedAt: '2026-12-25T00:00:00.000Z',
      releaseUrl: 'https://github.com/BG4JTS/ohmy-tab/releases/tag/v1.1.0',
      channels: {
        edge: { version: '1.0.0', status: 'reviewing', storeUrl: null },
        chrome: { version: '1.0.0', status: 'pending_developer', storeUrl: null },
      },
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify(manifestReviewing), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
      ),
    );

    const edgeRes = await checkForExtensionUpdate('1.0.0', {
      forceRefresh: true,
      channelOverride: 'edge',
    });
    expect(edgeRes.hasUpdate).toBe(true);
    expect(edgeRes.edgeReviewing).toBe(true);
    expect(edgeRes.channelAdvice).toBe('edge-reviewing');

    const manifestChromeLive = {
      ...manifestReviewing,
      channels: {
        edge: { version: '1.0.0', status: 'live', storeUrl: null },
        chrome: {
          version: '1.1.0',
          status: 'live',
          storeUrl: 'https://chromewebstore.google.com/detail/ohmytab/example',
        },
      },
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify(manifestChromeLive), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
      ),
    );
    const chromeOptionRes = await checkForExtensionUpdate('1.0.0', {
      forceRefresh: true,
      channelOverride: 'edge',
    });
    expect(chromeOptionRes.channelAdvice).toBe('chrome-store');
  });
});
