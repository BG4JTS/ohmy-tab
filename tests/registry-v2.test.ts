import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import * as v from 'valibot';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OnlineMarketTab } from '@/components/store/OnlineMarketTab';
import {
  fetchFederatedCatalogs,
  fetchRegistryCatalog,
  OFFLINE_FALLBACK_CATALOG,
} from '@/marketplace/registry-client';
import {
  OnlineRegistryCatalogSchema,
  parseOnlineRegistryCatalog,
  parseSandboxedWidgetManifest,
} from '@/marketplace/registry-schema';
import {
  isSafePublicDomain,
  validateCatalogV2,
} from '../scripts/validate-registry.mjs';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Registry v2 Schema, Validation CI & Market UI (V040-P4-01 / P4-03)', () => {
  it('validates OFFLINE_FALLBACK_CATALOG against v3 schema with declarative and sandbox widgets', () => {
    const parsed = v.safeParse(OnlineRegistryCatalogSchema, OFFLINE_FALLBACK_CATALOG);
    expect(parsed.success).toBe(true);
    expect(OFFLINE_FALLBACK_CATALOG.schemaVersion).toBe(3);
    expect(
      (OFFLINE_FALLBACK_CATALOG.declarativeWidgets ?? []).length,
    ).toBeGreaterThanOrEqual(7);
    expect((OFFLINE_FALLBACK_CATALOG.widgets ?? []).length).toBeGreaterThanOrEqual(2);
  });

  it('ensures every archived developer-sandbox widget HTML declares dark-light color-scheme to prevent white iframe flash in dark mode', () => {
    const catalog = JSON.parse(
      readFileSync(join(process.cwd(), 'registry', 'catalog.json'), 'utf8'),
    ) as { widgets: Array<{ id: string }> };

    expect(catalog.widgets.map((w) => w.id)).toEqual([
      'pixel-pomodoro',
      'particle-clock',
    ]);

    for (const widget of catalog.widgets) {
      const html = readFileSync(
        join(process.cwd(), 'examples', 'developer-sandbox', widget.id, 'index.html'),
        'utf8',
      );
      expect(html).toContain('name="color-scheme"');
    }
  });

  it('validates registry/catalog.json on disk with both Valibot and validate-registry.mjs', () => {
    const raw = readFileSync(join(process.cwd(), 'registry', 'catalog.json'), 'utf8');
    const parsed = parseOnlineRegistryCatalog(raw);
    expect(parsed.ok).toBe(true);

    const errors: string[] = [];
    validateCatalogV2(JSON.parse(raw), errors);
    expect(errors).toEqual([]);
  });

  it('blocks prototype pollution keys in manifests and catalogs', () => {
    const pollutedManifest =
      '{"__proto__":{"isAdmin":true},"schemaVersion":2,"id":"evil"}';
    const mRes = parseSandboxedWidgetManifest(pollutedManifest);
    expect(mRes.ok).toBe(false);
    if (!mRes.ok) {
      expect(mRes.error).toMatch(/prototype/i);
    }

    const pollutedCatalog =
      '{"schemaVersion":2,"updatedAt":"2026-01-01","widgets":[],"constructor":{"polluted":1}}';
    const cRes = parseOnlineRegistryCatalog(pollutedCatalog);
    expect(cRes.ok).toBe(false);

    const ciErrors: string[] = [];
    validateCatalogV2(JSON.parse(pollutedCatalog), ciErrors);
    expect(ciErrors.some((e) => e.includes('forbidden prototype key'))).toBe(true);
  });

  it('enforces strict permissions.domains allowlist (forbids wildcards, private/loopback IPs, ports)', () => {
    expect(isSafePublicDomain('api.github.com')).toBe(true);
    expect(isSafePublicDomain('hnrss.org')).toBe(true);

    expect(isSafePublicDomain('*')).toBe(false);
    expect(isSafePublicDomain('*.github.com')).toBe(false);
    expect(isSafePublicDomain('localhost')).toBe(false);
    expect(isSafePublicDomain('app.local')).toBe(false);
    expect(isSafePublicDomain('127.0.0.1')).toBe(false);
    expect(isSafePublicDomain('10.0.0.1')).toBe(false);
    expect(isSafePublicDomain('172.16.0.5')).toBe(false);
    expect(isSafePublicDomain('192.168.1.1')).toBe(false);
    expect(isSafePublicDomain('169.254.169.254')).toBe(false);
    expect(isSafePublicDomain('::1')).toBe(false);
    expect(isSafePublicDomain('api.github.com:443')).toBe(false);
    expect(isSafePublicDomain('https://api.github.com')).toBe(false);

    const badCatalog = {
      schemaVersion: 2,
      updatedAt: '2026-12-13T00:00:00.000Z',
      widgets: [
        {
          ...OFFLINE_FALLBACK_CATALOG.widgets[0],
          permissions: { storage: false, domains: ['*.github.com', '127.0.0.1'] },
        },
      ],
    };
    const errors: string[] = [];
    validateCatalogV2(badCatalog, errors);
    expect(errors.length).toBeGreaterThanOrEqual(2);
    expect(errors.some((e) => e.includes('*.github.com'))).toBe(true);
    expect(errors.some((e) => e.includes('127.0.0.1'))).toBe(true);
  });

  it('falls back to OFFLINE_FALLBACK_CATALOG when remote fetch fails or returns polluted payload', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const offline = await fetchRegistryCatalog({ forceRefresh: true });
    expect(offline.source).toBe('offline-fallback');
    expect(offline.catalog.schemaVersion).toBe(3);

    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockImplementation(
          async () =>
            new Response(
              '{"schemaVersion":2,"updatedAt":"2026-01-01","widgets":[],"__proto__":{"bad":1}}',
              { status: 200, headers: { 'content-type': 'application/json' } },
            ),
        ),
    );
    const rejected = await fetchRegistryCatalog({ forceRefresh: true });
    expect(rejected.source).toBe('offline-fallback');
  });

  it('blocks private/loopback URLs and oversized payloads in fetchFederatedCatalogs via safeFetch', async () => {
    const fetchSpy = vi.fn().mockImplementation(
      async () =>
        new Response('{}', {
          status: 200,
          headers: {
            'content-type': 'application/json',
            'content-length': String(2 * 1024 * 1024),
          },
        }),
    );
    vi.stubGlobal('fetch', fetchSpy);

    const res = await fetchFederatedCatalogs([
      'https://127.0.0.1/catalog.json',
      'https://192.168.1.1/catalog.json',
      'https://example.com/oversized-catalog.json',
    ]);
    expect(res).toEqual([]);
    // Private/loopback URLs must be rejected before global fetch is ever called
    const calledUrls = fetchSpy.mock.calls.map((c) => String(c[0]));
    expect(calledUrls.some((u) => u.includes('127.0.0.1'))).toBe(false);
    expect(calledUrls.some((u) => u.includes('192.168.1.1'))).toBe(false);
  });

  it('renders style filters, badges, and portal consent modal in OnlineMarketTab', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const onInstallOnline = vi.fn();

    render(
      createElement(OnlineMarketTab, {
        search: '',
        justAddedId: null,
        onInstallOnline,
      }),
    );

    await waitFor(() => {
      expect(screen.getByText('GitHub Repo Pulse')).toBeInTheDocument();
    });
    expect(screen.getByText('Pixel Pomodoro')).toBeInTheDocument();

    // Category filter isolates finance widget
    fireEvent.click(screen.getByRole('button', { name: 'Finance' }));
    expect(screen.getByText('FX & Crypto Ticker')).toBeInTheDocument();
    expect(screen.queryByText('GitHub Repo Pulse')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'All' }));

    // Selecting a custom tile size on Pixel Pomodoro sandbox card before clicking Add passes that size through consent
    const card = screen.getByText('Pixel Pomodoro').closest('article');
    expect(card).not.toBeNull();
    if (card) {
      const btn4x2 = Array.from(card.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('4x2'),
      );
      expect(btn4x2).toBeDefined();
      if (btn4x2) fireEvent.click(btn4x2);
      const addBtn = Array.from(card.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Add',
      );
      expect(addBtn).toBeDefined();
      if (addBtn) fireEvent.click(addBtn);
    }
    expect(onInstallOnline).not.toHaveBeenCalled();

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText('Widget Permissions & Sandbox Review')).toBeInTheDocument();

    // Approving installs the widget with chosen size
    fireEvent.click(screen.getByRole('button', { name: 'Approve & Add to Desktop' }));
    expect(onInstallOnline).toHaveBeenCalledTimes(1);
    expect(onInstallOnline.mock.calls[0]?.[0]?.id).toBe('pixel-pomodoro');
    expect(onInstallOnline.mock.calls[0]?.[1]).toBe('4x2');
  });
});
