import { describe, expect, it, vi } from 'vitest';
import {
  isPrivateOrLocalHost,
  normalizeLanAllowlistEntry,
  SAFE_FETCH_MAX_RESPONSE_BYTES,
  SafeFetchError,
  safeFetch,
  validateSafeFetchUrl,
} from '@/utils/safe-fetch';

describe('safe-fetch (HTTPS, allowlist, SSRF, LAN opt-in, timeout & size caps)', () => {
  it('allows public HTTPS URLs matching allowedDomains or any public domain when omitted', () => {
    const strictUrl = validateSafeFetchUrl('https://api.github.com/repos/a/b', {
      allowedDomains: ['api.github.com'],
    });
    expect(strictUrl.hostname).toBe('api.github.com');

    const openPublicUrl = validateSafeFetchUrl(
      'https://cn.bing.com/HPImageArchive.aspx',
    );
    expect(openPublicUrl.hostname).toBe('cn.bing.com');
  });

  it('rejects unlisted domains, wildcards, embedded credentials, and non-HTTPS protocols', () => {
    expect(() =>
      validateSafeFetchUrl('https://evil.example.com/data', {
        allowedDomains: ['api.github.com'],
      }),
    ).toThrowError(SafeFetchError);

    expect(() =>
      validateSafeFetchUrl('https://api.github.com/data', {
        allowedDomains: ['*', '*.github.com'],
      }),
    ).toThrowError(SafeFetchError);

    expect(() =>
      validateSafeFetchUrl('https://user:pass@api.github.com/data', {
        allowedDomains: ['api.github.com'],
      }),
    ).toThrowError(SafeFetchError);

    for (const url of [
      'http://api.github.com/repos',
      'file:///etc/passwd',
      'chrome-extension://abcdef/manifest.json',
      'data:text/plain;base64,SGVsbG8=',
      'javascript:alert(1)',
    ]) {
      expect(() =>
        validateSafeFetchUrl(url, { allowedDomains: ['api.github.com'] }),
      ).toThrowError(SafeFetchError);
    }
  });

  it('blocks private, loopback, link-local IPv4/IPv6 and local hostnames by default', () => {
    const blockedHosts = [
      'localhost',
      'sub.localhost',
      'nas.local',
      'service.internal',
      '127.0.0.1',
      '10.0.0.5',
      '100.64.0.1',
      '172.16.0.1',
      '192.168.1.10',
      '169.254.169.254',
      '0.0.0.0',
      '::1',
      '[::1]',
      'fc00::1',
      'fd12::1',
      'fe80::1',
      '::ffff:127.0.0.1',
      '::ffff:7f00:1',
    ];

    for (const host of blockedHosts) {
      expect(isPrivateOrLocalHost(host), `Expected ${host} blocked`).toBe(true);
    }

    expect(() =>
      validateSafeFetchUrl('https://192.168.1.10/api', {
        allowedDomains: ['192.168.1.10'],
      }),
    ).toThrowError(SafeFetchError);
  });

  it('allows explicitly opted-in Homelab LAN host:port entries over HTTP/HTTPS', () => {
    const nasUrl = validateSafeFetchUrl('http://192.168.1.10:61208/api/4/cpu', {
      allowedDomains: [],
      lanAllowlist: ['192.168.1.10:61208'],
    });
    expect(nasUrl.href).toBe('http://192.168.1.10:61208/api/4/cpu');

    const localHostUrl = validateSafeFetchUrl('http://sonarr.local/api/v3/queue', {
      allowedDomains: [],
      lanAllowlist: ['sonarr.local'],
    });
    expect(localHostUrl.hostname).toBe('sonarr.local');

    const ipv6LanUrl = validateSafeFetchUrl('http://[fd00::10]:8080/status', {
      allowedDomains: [],
      lanAllowlist: ['[fd00::10]:8080'],
    });
    expect(ipv6LanUrl.port).toBe('8080');

    // Wrong port on an allowed LAN host must still be blocked
    expect(() =>
      validateSafeFetchUrl('http://192.168.1.10:22/', {
        lanAllowlist: ['192.168.1.10:61208'],
      }),
    ).toThrowError(SafeFetchError);

    // Portless entry must not allow non-default ports
    expect(() =>
      validateSafeFetchUrl('http://sonarr.local:8989/', {
        lanAllowlist: ['sonarr.local'],
      }),
    ).toThrowError(SafeFetchError);
  });

  it('rejects malformed, public, wildcard, or metadata entries in lanAllowlist', () => {
    expect(normalizeLanAllowlistEntry('192.168.1.10:61208')).toEqual({
      hostname: '192.168.1.10',
      port: '61208',
    });
    expect(normalizeLanAllowlistEntry('sonarr.local')).toEqual({
      hostname: 'sonarr.local',
      port: null,
    });
    expect(normalizeLanAllowlistEntry('api.github.com:80')).toBeNull();
    expect(normalizeLanAllowlistEntry('169.254.169.254:80')).toBeNull();
    expect(normalizeLanAllowlistEntry('0.0.0.0:8080')).toBeNull();
    expect(normalizeLanAllowlistEntry('192.168.1.*:8080')).toBeNull();
    expect(normalizeLanAllowlistEntry('192.168.1.10/api')).toBeNull();

    // Public domain HTTP must never be unlocked via lanAllowlist
    expect(() =>
      validateSafeFetchUrl('http://api.github.com/repos', {
        lanAllowlist: ['api.github.com:80'],
      }),
    ).toThrowError(SafeFetchError);

    // Cloud metadata IP must remain blocked even if placed in lanAllowlist
    expect(() =>
      validateSafeFetchUrl('http://169.254.169.254/latest/meta-data/', {
        lanAllowlist: ['169.254.169.254', '169.254.169.254:80'],
      }),
    ).toThrowError(SafeFetchError);
  });

  it('executes safeFetch with sanitized headers, redirect validation, timeout, and size limits', async () => {
    const fetchMock = vi.fn(
      async (_input: string | URL | Request, _init?: RequestInit) =>
        new Response('{"status":"ok"}', {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    );

    const res = await safeFetch(
      {
        url: 'http://192.168.1.10:61208/api/4/cpu',
        headers: {
          Accept: 'application/json',
          Authorization: 'Bearer nope',
          Cookie: 'a=b',
        },
      },
      {
        lanAllowlist: ['192.168.1.10:61208'],
        fetchImpl: fetchMock as typeof fetch,
      },
    );

    expect(res.status).toBe(200);
    expect(res.body).toBe('{"status":"ok"}');
    expect(res.finalUrl).toBe('http://192.168.1.10:61208/api/4/cpu');
    const [, init] = fetchMock.mock.calls[0] ?? [];
    expect(init?.credentials).toBe('omit');
    expect(init?.referrerPolicy).toBe('no-referrer');
    expect(init?.headers).toEqual({ accept: 'application/json' });

    // Rejects forbidden method
    await expect(
      safeFetch(
        { url: 'https://api.github.com/repos', method: 'DELETE' },
        { allowedDomains: ['api.github.com'], fetchImpl: fetchMock as typeof fetch },
      ),
    ).rejects.toMatchObject({ code: 'METHOD_FORBIDDEN' });

    // Rejects open redirect to private IP
    const redirected = new Response('secret', { status: 200 });
    Object.defineProperty(redirected, 'url', { value: 'https://127.0.0.1/admin' });
    await expect(
      safeFetch(
        { url: 'https://api.github.com/redirect' },
        {
          allowedDomains: ['api.github.com'],
          fetchImpl: vi.fn(async () => redirected) as typeof fetch,
        },
      ),
    ).rejects.toMatchObject({ code: 'SSRF_BLOCKED' });

    // Rejects oversized response
    await expect(
      safeFetch(
        { url: 'https://api.github.com/large' },
        {
          allowedDomains: ['api.github.com'],
          fetchImpl: vi.fn(
            async () =>
              new Response('x', {
                status: 200,
                headers: {
                  'content-length': String(SAFE_FETCH_MAX_RESPONSE_BYTES + 10),
                },
              }),
          ) as typeof fetch,
        },
      ),
    ).rejects.toMatchObject({ code: 'RESPONSE_TOO_LARGE' });

    // Aborts on timeout
    const hangingFetch = vi.fn(
      (_url: string | URL | Request, reqInit?: RequestInit) => {
        return new Promise<Response>((_resolve, reject) => {
          reqInit?.signal?.addEventListener('abort', () => {
            const err = new Error('aborted');
            err.name = 'AbortError';
            reject(err);
          });
        });
      },
    );

    await expect(
      safeFetch(
        { url: 'https://api.github.com/slow', timeoutMs: 110 },
        {
          allowedDomains: ['api.github.com'],
          fetchImpl: hangingFetch as typeof fetch,
        },
      ),
    ).rejects.toMatchObject({ code: 'TIMEOUT' });
  });

  it('uses redirect: manual and blocks 302 blind SSRF before issuing hop request (RT-SEC-02)', async () => {
    const fetchMock = vi.fn(
      async (input: string | URL | Request, init?: RequestInit) => {
        expect(init?.redirect).toBe('manual');
        const url = String(input);
        if (url === 'https://api.github.com/hop-to-private') {
          return new Response('', {
            status: 302,
            headers: { location: 'https://127.0.0.1/internal-admin' },
          });
        }
        if (url === 'https://api.github.com/hop-to-unlisted') {
          return new Response('', {
            status: 302,
            headers: { location: 'https://evil.example.com/steal' },
          });
        }
        if (url === 'https://api.github.com/hop-safe') {
          return new Response('', {
            status: 302,
            headers: { location: '/v2/data' },
          });
        }
        return new Response('{"ok":true}', {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      },
    );

    // 1. Blocks 302 to private IP before calling fetch a second time
    await expect(
      safeFetch(
        { url: 'https://api.github.com/hop-to-private' },
        { allowedDomains: ['api.github.com'], fetchImpl: fetchMock as typeof fetch },
      ),
    ).rejects.toMatchObject({ code: 'SSRF_BLOCKED' });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // 2. Blocks 302 to unlisted public domain before calling fetch a second time
    fetchMock.mockClear();
    await expect(
      safeFetch(
        { url: 'https://api.github.com/hop-to-unlisted' },
        { allowedDomains: ['api.github.com'], fetchImpl: fetchMock as typeof fetch },
      ),
    ).rejects.toMatchObject({ code: 'DOMAIN_NOT_ALLOWED' });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // 3. Follows valid same-domain relative redirect
    fetchMock.mockClear();
    const okRes = await safeFetch(
      { url: 'https://api.github.com/hop-safe' },
      { allowedDomains: ['api.github.com'], fetchImpl: fetchMock as typeof fetch },
    );
    expect(okRes.status).toBe(200);
    expect(okRes.finalUrl).toBe('https://api.github.com/v2/data');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
