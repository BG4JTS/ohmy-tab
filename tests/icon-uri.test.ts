import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_ICON_CDN_BASE_URL,
  getLocalPhosphorIcon,
  parseIconUri,
  registerIconCacheResolver,
  resolveIconUri,
  resolveIconUriAsync,
} from '@/utils/icon-uri';

describe('icon-uri (ph: / si: / sh: / di: parsing, resolution & cache contract)', () => {
  afterEach(() => {
    registerIconCacheResolver(null);
  });

  it('parses ph:, si:, sh:, di: URIs and bare Phosphor names cleanly', () => {
    expect(parseIconUri('ph:Clock')).toEqual({
      scheme: 'ph',
      slug: 'clock',
      iconName: 'Clock',
      raw: 'ph:Clock',
    });

    expect(parseIconUri('ph:github-logo')).toEqual({
      scheme: 'ph',
      slug: 'github-logo',
      iconName: 'GithubLogo',
      raw: 'ph:github-logo',
    });

    expect(parseIconUri('GithubLogo')).toEqual({
      scheme: 'ph',
      slug: 'github-logo',
      iconName: 'GithubLogo',
      raw: 'GithubLogo',
    });

    expect(parseIconUri('si:bilibili')).toEqual({
      scheme: 'si',
      slug: 'bilibili',
      raw: 'si:bilibili',
    });

    expect(parseIconUri('sh:sonarr')).toEqual({
      scheme: 'sh',
      slug: 'sonarr',
      raw: 'sh:sonarr',
    });

    expect(parseIconUri('di:sonarr.png')).toEqual({
      scheme: 'di',
      slug: 'sonarr',
      raw: 'di:sonarr.png',
    });
  });

  it('rejects empty, unsupported-scheme, and path-traversal inputs', () => {
    const invalid = [
      '',
      '   ',
      'http://example.com/icon.svg',
      'https://example.com/icon.svg',
      'javascript:alert(1)',
      'data:image/svg+xml;base64,abc',
      'unknown:foo',
      'si:../secret',
      'di:foo/bar',
      'ph:Clock?evil=1',
    ];

    for (const candidate of invalid) {
      expect(parseIconUri(candidate), `Expected "${candidate}" to be null`).toBeNull();
    }
  });

  it('resolves local ph: icons to real Phosphor components and unknown ph: names safely', () => {
    const clock = resolveIconUri('ph:Clock');
    expect(clock.kind).toBe('phosphor');
    if (clock.kind === 'phosphor') {
      expect(clock.iconName).toBe('Clock');
      expect(clock.component).toBe(getLocalPhosphorIcon('Clock'));
      expect(clock.component).not.toBeNull();
    }

    const unknown = resolveIconUri('ph:NonExistentCustomIcon');
    expect(unknown.kind).toBe('phosphor');
    if (unknown.kind === 'phosphor') {
      expect(unknown.component).toBeNull();
      expect(unknown.fallbackLabel).toBe('NO');
    }
  });

  it('resolves si:, sh: (light/dark adaptive), and di: with custom CDN mirror & safe fallback', () => {
    const si = resolveIconUri('si:github');
    expect(si.kind).toBe('remote-svg');
    if (si.kind === 'remote-svg') {
      expect(si.url).toBe(
        `${DEFAULT_ICON_CDN_BASE_URL}/npm/simple-icons@latest/icons/github.svg`,
      );
      expect(si.tintMode).toBe('monochrome');
      expect(si.fromCache).toBe(false);
    }

    const shDark = resolveIconUri('sh:plex', { mode: 'dark' });
    expect(shDark.kind).toBe('remote-svg');
    if (shDark.kind === 'remote-svg') {
      expect(shDark.url).toBe(
        `${DEFAULT_ICON_CDN_BASE_URL}/gh/selfhst/icons@main/svg/plex-light.svg`,
      );
      expect(shDark.fallbackUrl).toBe(
        `${DEFAULT_ICON_CDN_BASE_URL}/gh/selfhst/icons@main/svg/plex.svg`,
      );
      expect(shDark.tintMode).toBe('adaptive');
    }

    const shLight = resolveIconUri('sh:plex', {
      mode: 'light',
      iconCdnBaseUrl: 'https://fastly.jsdelivr.net/',
    });
    expect(shLight.kind).toBe('remote-svg');
    if (shLight.kind === 'remote-svg') {
      expect(shLight.url).toBe(
        'https://fastly.jsdelivr.net/gh/selfhst/icons@main/svg/plex-dark.svg',
      );
    }

    // Non-HTTPS CDN mirror is ignored in favor of default HTTPS CDN
    const di = resolveIconUri('di:docker.svg', {
      iconCdnBaseUrl: 'http://insecure.example.com',
    });
    expect(di.kind).toBe('remote-svg');
    if (di.kind === 'remote-svg') {
      expect(di.url).toBe(
        `${DEFAULT_ICON_CDN_BASE_URL}/gh/homarr-labs/dashboard-icons@main/svg/docker.svg`,
      );
      expect(di.fallbackUrl).toBe(
        `${DEFAULT_ICON_CDN_BASE_URL}/gh/homarr-labs/dashboard-icons@main/png/docker.png`,
      );
      expect(di.tintMode).toBe('original');
    }

    const invalidFallback = resolveIconUri('javascript:alert(1)', {
      fallbackLabel: 'Demo',
    });
    expect(invalidFallback).toEqual({
      kind: 'fallback',
      scheme: null,
      slug: '',
      fallbackLabel: 'DE',
      fallbackIconName: 'SquaresFour',
    });
  });

  it('supports L3 cache hook via registerIconCacheResolver in resolveIconUriAsync', async () => {
    const cacheResolver = vi.fn(async () => 'blob:cached-icon-123');
    const unregister = registerIconCacheResolver(cacheResolver);

    const resolved = await resolveIconUriAsync('si:github');
    expect(cacheResolver).toHaveBeenCalledTimes(1);
    expect(resolved.kind).toBe('remote-svg');
    if (resolved.kind === 'remote-svg') {
      expect(resolved.url).toBe('blob:cached-icon-123');
      expect(resolved.fromCache).toBe(true);
      expect(resolved.fallbackUrl).toBe(
        `${DEFAULT_ICON_CDN_BASE_URL}/npm/simple-icons@latest/icons/github.svg`,
      );
    }

    // ph: icons stay zero-network and bypass remote cache resolver
    const localPh = await resolveIconUriAsync('ph:Clock');
    expect(localPh.kind).toBe('phosphor');
    expect(cacheResolver).toHaveBeenCalledTimes(1);

    unregister();

    const uncached = await resolveIconUriAsync('si:github');
    expect(uncached.kind).toBe('remote-svg');
    if (uncached.kind === 'remote-svg') {
      expect(uncached.fromCache).toBe(false);
    }
  });
});
