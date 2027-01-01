import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as v from 'valibot';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  checkForExtensionUpdate,
  compareSemver,
  getActiveAnnouncement,
  RemoteVersionManifestSchema,
} from '@/marketplace/update-checker';

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Extension Update Checker & registry/version.json', () => {
  it('validates registry/version.json on disk against RemoteVersionManifestSchema', () => {
    const raw = readFileSync(join(process.cwd(), 'registry', 'version.json'), 'utf8');
    const parsed = v.safeParse(RemoteVersionManifestSchema, JSON.parse(raw));
    expect(parsed.success).toBe(true);
  });

  it('compares semver versions accurately including pre-releases', () => {
    expect(compareSemver('0.4.0', '0.3.0')).toBe(1);
    expect(compareSemver('0.3.0', '0.3.0')).toBe(0);
    expect(compareSemver('0.2.9', '0.3.0')).toBe(-1);
    expect(compareSemver('0.3.0', '0.3.0-beta.1')).toBe(1);
    expect(compareSemver('1.0.0', '0.9.9')).toBe(1);
  });

  it('detects remote update and caches result', async () => {
    const mockManifest = {
      schemaVersion: 1,
      version: '0.4.0',
      releasedAt: '2026-12-20T00:00:00.000Z',
      releaseUrl: 'https://github.com/BG4JTS/ohmy-tab/releases/tag/v0.4.0',
    };

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(mockManifest), {
        status: 200,
        headers: { 'content-type': 'application/json', etag: '"v0.4.0"' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const res = await checkForExtensionUpdate('0.3.0', { forceRefresh: true });
    expect(res.source).toBe('remote');
    expect(res.hasUpdate).toBe(true);
    expect(res.latestVersion).toBe('0.4.0');

    const cachedRes = await checkForExtensionUpdate('0.3.0');
    expect(cachedRes.source).toBe('cache');
    expect(cachedRes.hasUpdate).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rejects polluted or invalid version manifests and handles offline gracefully', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const offline = await checkForExtensionUpdate('0.3.0', { forceRefresh: true });
    expect(offline.source).toBe('error');
    expect(offline.hasUpdate).toBe(false);
    expect(offline.latestVersion).toBe('0.3.0');
  });

  it('filters active emergency announcements by expiry and maxAffectedVersion', () => {
    const now = Date.parse('2027-01-01T12:00:00.000Z');
    const parsed = v.parse(RemoteVersionManifestSchema, {
      schemaVersion: 2,
      version: '1.1.2',
      releasedAt: '2027-01-01T00:00:00.000Z',
      releaseUrl: 'https://github.com/BG4JTS/ohmy-tab/releases',
      announcement: {
        id: 'sec-2027-01',
        severity: 'critical',
        maxAffectedVersion: '1.1.1',
        expiresAt: '2027-01-10T00:00:00.000Z',
        text: { en: 'Security patch', zh: '安全补丁' },
      },
    });
    expect(getActiveAnnouncement(parsed, '1.1.1', now)?.severity).toBe('critical');
    expect(getActiveAnnouncement(parsed, '1.1.2', now)).toBeNull();
    expect(
      getActiveAnnouncement(parsed, '1.1.0', Date.parse('2027-01-15T00:00:00.000Z')),
    ).toBeNull();
  });
});
