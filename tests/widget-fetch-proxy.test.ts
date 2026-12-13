import { describe, expect, it, vi } from 'vitest';
import {
  isPrivateOrLocalHost,
  proxyWidgetFetch,
  validateWidgetFetchUrl,
  WIDGET_FETCH_MAX_RESPONSE_BYTES,
  WidgetFetchError,
} from '@/widgets/sandbox/capabilities/widget-fetch-proxy';

describe('widget-fetch-proxy (allowlist, protocol, SSRF, timeout & size caps)', () => {
  it('allows exact matching https:// domains from manifest.permissions.domains', () => {
    const url = validateWidgetFetchUrl('https://api.github.com/repos/a/b', [
      'api.github.com',
    ]);
    expect(url.hostname).toBe('api.github.com');
  });

  it('rejects unlisted domains, subdomains, and wildcard "*" entries', () => {
    expect(() =>
      validateWidgetFetchUrl('https://evil.example.com/data', ['api.github.com']),
    ).toThrowError(WidgetFetchError);

    expect(() =>
      validateWidgetFetchUrl('https://sub.api.github.com/data', ['api.github.com']),
    ).toThrowError(WidgetFetchError);

    expect(() =>
      validateWidgetFetchUrl('https://api.github.com/data', ['*', '*.github.com']),
    ).toThrowError(WidgetFetchError);
  });

  it('strictly blocks non-HTTPS protocols', () => {
    const forbidden = [
      'http://api.github.com/repos',
      'file:///etc/passwd',
      'chrome-extension://abcdef/manifest.json',
      'data:text/plain;base64,SGVsbG8=',
      'javascript:alert(1)',
    ];
    for (const candidate of forbidden) {
      expect(() => validateWidgetFetchUrl(candidate, ['api.github.com'])).toThrowError(
        WidgetFetchError,
      );
    }
  });

  it('blocks localhost, .local, IPv4 private/loopback/link-local, and IPv6 private/loopback hosts', () => {
    const ssrfHosts = [
      'localhost',
      'sub.localhost',
      'printer.local',
      'service.internal',
      '127.0.0.1',
      '127.255.255.254',
      '10.0.0.1',
      '10.255.255.255',
      '172.16.0.1',
      '172.31.255.254',
      '192.168.0.1',
      '192.168.1.42',
      '169.254.169.254',
      '0.0.0.0',
      '::1',
      '[::1]',
      'fc00::1',
      'fd12:3456:789a::1',
      'fe80::1',
      '::ffff:127.0.0.1',
      '::ffff:169.254.169.254',
      '::ffff:7f00:1',
    ];

    for (const host of ssrfHosts) {
      expect(isPrivateOrLocalHost(host), `Expected ${host} to be blocked`).toBe(true);
    }

    expect(isPrivateOrLocalHost('api.github.com')).toBe(false);
    expect(isPrivateOrLocalHost('172.15.0.1')).toBe(false);
    expect(isPrivateOrLocalHost('172.32.0.1')).toBe(false);

    // Even if a malicious manifest tries to list a private IP, SSRF check still blocks it
    expect(() =>
      validateWidgetFetchUrl('https://127.0.0.1/secret', ['127.0.0.1']),
    ).toThrowError(WidgetFetchError);
    expect(() =>
      validateWidgetFetchUrl('https://[::1]/secret', ['[::1]', '::1']),
    ).toThrowError(WidgetFetchError);
  });

  it('enforces GET/HEAD methods only and omits credentials + forbidden headers', async () => {
    const fetchMock = vi.fn(
      async (_input: string | URL | Request, _init?: RequestInit) =>
        new Response('{"ok":true}', {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    );

    await expect(
      proxyWidgetFetch(
        { url: 'https://api.github.com/repos', method: 'POST' },
        { allowedDomains: ['api.github.com'], fetchImpl: fetchMock as typeof fetch },
      ),
    ).rejects.toMatchObject({ code: 'METHOD_FORBIDDEN' });

    const result = await proxyWidgetFetch(
      {
        url: 'https://api.github.com/repos',
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Cookie: 'session=secret',
          Authorization: 'Bearer secret',
        },
      },
      { allowedDomains: ['api.github.com'], fetchImpl: fetchMock as typeof fetch },
    );

    expect(result.status).toBe(200);
    expect(result.body).toBe('{"ok":true}');
    const [, init] = fetchMock.mock.calls[0] ?? [];
    expect(init?.credentials).toBe('omit');
    expect(init?.referrerPolicy).toBe('no-referrer');
    expect(init?.headers).toEqual({ accept: 'application/json' });
  });

  it('blocks open-redirect SSRF when final response.url points to an unapproved host', async () => {
    const redirectedResponse = new Response('secret', { status: 200 });
    Object.defineProperty(redirectedResponse, 'url', {
      value: 'https://169.254.169.254/latest/meta-data/',
    });
    const fetchMock = vi.fn(async () => redirectedResponse);

    await expect(
      proxyWidgetFetch(
        { url: 'https://api.github.com/redirect' },
        { allowedDomains: ['api.github.com'], fetchImpl: fetchMock as typeof fetch },
      ),
    ).rejects.toMatchObject({ code: 'SSRF_BLOCKED' });
  });

  it('rejects responses exceeding 1 MB via Content-Length or streamed body size', async () => {
    const declaredHugeMock = vi.fn(
      async () =>
        new Response('x', {
          status: 200,
          headers: {
            'content-length': String(WIDGET_FETCH_MAX_RESPONSE_BYTES + 1),
          },
        }),
    );

    await expect(
      proxyWidgetFetch(
        { url: 'https://api.github.com/huge' },
        {
          allowedDomains: ['api.github.com'],
          fetchImpl: declaredHugeMock as typeof fetch,
        },
      ),
    ).rejects.toMatchObject({ code: 'RESPONSE_TOO_LARGE' });

    const streamedOversizedMock = vi.fn(async () => {
      const chunk = new Uint8Array(600 * 1024);
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(chunk);
          controller.enqueue(chunk);
          controller.close();
        },
      });
      return new Response(stream, { status: 200 });
    });

    await expect(
      proxyWidgetFetch(
        { url: 'https://api.github.com/stream' },
        {
          allowedDomains: ['api.github.com'],
          fetchImpl: streamedOversizedMock as typeof fetch,
        },
      ),
    ).rejects.toMatchObject({ code: 'RESPONSE_TOO_LARGE' });
  });

  it('aborts and returns TIMEOUT error when request exceeds timeoutMs', async () => {
    const slowFetchMock = vi.fn((_url: string | URL | Request, init?: RequestInit) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const abortErr = new Error('The operation was aborted');
          abortErr.name = 'AbortError';
          reject(abortErr);
        });
      });
    });

    await expect(
      proxyWidgetFetch(
        { url: 'https://api.github.com/slow', timeoutMs: 120 },
        {
          allowedDomains: ['api.github.com'],
          fetchImpl: slowFetchMock as typeof fetch,
        },
      ),
    ).rejects.toMatchObject({ code: 'TIMEOUT' });
  });
});
