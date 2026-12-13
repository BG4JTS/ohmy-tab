export const WIDGET_FETCH_DEFAULT_TIMEOUT_MS = 10_000;
export const WIDGET_FETCH_MAX_TIMEOUT_MS = 10_000;
export const WIDGET_FETCH_MAX_RESPONSE_BYTES = 1024 * 1024; // 1 MB

const ALLOWED_METHODS = new Set(['GET', 'HEAD']);
const ALLOWED_REQUEST_HEADERS = new Set([
  'accept',
  'accept-language',
  'cache-control',
  'if-modified-since',
  'if-none-match',
]);

export class WidgetFetchError extends Error {
  readonly code:
    | 'INVALID_URL'
    | 'PROTOCOL_FORBIDDEN'
    | 'METHOD_FORBIDDEN'
    | 'SSRF_BLOCKED'
    | 'DOMAIN_NOT_ALLOWED'
    | 'TIMEOUT'
    | 'RESPONSE_TOO_LARGE'
    | 'NETWORK_ERROR';

  constructor(code: WidgetFetchError['code'], message: string) {
    super(message);
    this.name = 'WidgetFetchError';
    this.code = code;
  }
}

export interface WidgetFetchRequest {
  url: string;
  method?: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
}

export interface WidgetFetchResponse {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  contentType: string;
}

export interface WidgetFetchOptions {
  allowedDomains: readonly string[];
  fetchImpl?: typeof fetch;
  maxResponseBytes?: number;
  maxTimeoutMs?: number;
}

function parseIpv4Octets(hostname: string): [number, number, number, number] | null {
  const parts = hostname.split('.');
  if (parts.length !== 4) return null;
  const nums: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (!Number.isInteger(n) || n < 0 || n > 255) return null;
    nums.push(n);
  }
  return [nums[0] ?? 0, nums[1] ?? 0, nums[2] ?? 0, nums[3] ?? 0];
}

function isBlockedIpv4(octets: [number, number, number, number]): boolean {
  const [a, b] = octets;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function parseMappedIpv4FromIpv6(ip: string): [number, number, number, number] | null {
  const lower = ip.toLowerCase();
  if (!lower.startsWith('::ffff:')) return null;
  const rest = lower.slice('::ffff:'.length);
  const dotted = parseIpv4Octets(rest);
  if (dotted) return dotted;
  const hexMatch = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(rest);
  if (!hexMatch) return null;
  const hi = Number.parseInt(hexMatch[1] ?? '0', 16);
  const lo = Number.parseInt(hexMatch[2] ?? '0', 16);
  return [(hi >> 8) & 0xff, hi & 0xff, (lo >> 8) & 0xff, lo & 0xff];
}

function isBlockedIpv6(rawHost: string): boolean {
  const ip = rawHost.replace(/^\[|\]$/g, '').toLowerCase();
  if (
    ip === '::1' ||
    ip === '::' ||
    ip === '0:0:0:0:0:0:0:1' ||
    ip === '0:0:0:0:0:0:0:0'
  ) {
    return true;
  }
  const mappedV4 = parseMappedIpv4FromIpv6(ip);
  if (mappedV4) {
    return isBlockedIpv4(mappedV4);
  }
  // fc00::/7 (unique local: fc00:: - fdff::)
  if (/^f[cd][0-9a-f]{2}:/.test(ip)) return true;
  // fe80::/10 (link-local: fe80:: - febf::)
  if (/^fe[89ab][0-9a-f]:/.test(ip)) return true;
  // ff00::/8 (multicast)
  if (/^ff[0-9a-f]{2}:/.test(ip)) return true;
  return false;
}

export function isPrivateOrLocalHost(rawHostname: string): boolean {
  const host = rawHostname.trim().toLowerCase().replace(/\.$/, '');
  if (!host) return true;

  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  // Block pure integer / hex IPv4 aliases if any slip past URL parsing
  if (/^(?:0x[0-9a-f]+|\d+)$/i.test(host)) {
    return true;
  }

  if (host.includes(':')) {
    return isBlockedIpv6(host);
  }

  const ipv4 = parseIpv4Octets(host);
  if (ipv4) {
    return isBlockedIpv4(ipv4);
  }

  return false;
}

function normalizeAllowedDomains(domains: readonly string[]): Set<string> {
  const allowed = new Set<string>();
  for (const raw of domains) {
    const trimmed = raw.trim().toLowerCase().replace(/\.$/, '');
    if (!trimmed || trimmed.includes('*') || trimmed.includes('/')) {
      continue;
    }
    if (isPrivateOrLocalHost(trimmed)) {
      continue;
    }
    allowed.add(trimmed);
  }
  return allowed;
}

export function validateWidgetFetchUrl(
  rawUrl: string,
  allowedDomains: readonly string[],
): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new WidgetFetchError('INVALID_URL', 'Invalid request URL.');
  }

  if (parsed.protocol !== 'https:') {
    throw new WidgetFetchError(
      'PROTOCOL_FORBIDDEN',
      `Protocol "${parsed.protocol}" is forbidden. Only https:// is allowed.`,
    );
  }

  if (parsed.username || parsed.password) {
    throw new WidgetFetchError(
      'INVALID_URL',
      'URLs with embedded credentials are forbidden.',
    );
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (isPrivateOrLocalHost(hostname)) {
    throw new WidgetFetchError(
      'SSRF_BLOCKED',
      `Access to private or local host "${hostname}" is blocked.`,
    );
  }

  const normalizedAllowed = normalizeAllowedDomains(allowedDomains);
  if (!normalizedAllowed.has(hostname)) {
    throw new WidgetFetchError(
      'DOMAIN_NOT_ALLOWED',
      `Domain "${hostname}" is not declared in manifest.permissions.domains.`,
    );
  }

  return parsed;
}

function sanitizeHeaders(rawHeaders?: Record<string, string>): Record<string, string> {
  if (!rawHeaders) return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(rawHeaders)) {
    const lower = key.toLowerCase().trim();
    if (!ALLOWED_REQUEST_HEADERS.has(lower)) continue;
    if (typeof value === 'string' && value.length <= 512) {
      out[lower] = value;
    }
  }
  return out;
}

async function readBoundedText(response: Response, maxBytes: number): Promise<string> {
  const contentLengthHeader = response.headers.get('content-length');
  if (contentLengthHeader) {
    const declared = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(declared) && declared > maxBytes) {
      throw new WidgetFetchError(
        'RESPONSE_TOO_LARGE',
        `Response exceeds maximum allowed size of ${maxBytes} bytes.`,
      );
    }
  }

  if (response.body && typeof response.body.getReader === 'function') {
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > maxBytes) {
            await reader.cancel().catch(() => {});
            throw new WidgetFetchError(
              'RESPONSE_TOO_LARGE',
              `Response exceeds maximum allowed size of ${maxBytes} bytes.`,
            );
          }
          chunks.push(value);
        }
      }
    } finally {
      reader.releaseLock();
    }

    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return new TextDecoder().decode(merged);
  }

  const buf = await response.arrayBuffer();
  if (buf.byteLength > maxBytes) {
    throw new WidgetFetchError(
      'RESPONSE_TOO_LARGE',
      `Response exceeds maximum allowed size of ${maxBytes} bytes.`,
    );
  }
  return new TextDecoder().decode(new Uint8Array(buf));
}

export async function proxyWidgetFetch(
  request: WidgetFetchRequest,
  options: WidgetFetchOptions,
): Promise<WidgetFetchResponse> {
  const method = (request.method ?? 'GET').toUpperCase();
  if (!ALLOWED_METHODS.has(method)) {
    throw new WidgetFetchError(
      'METHOD_FORBIDDEN',
      `HTTP method "${method}" is forbidden. Only GET and HEAD are allowed.`,
    );
  }

  const parsedUrl = validateWidgetFetchUrl(request.url, options.allowedDomains);
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  const maxBytes = options.maxResponseBytes ?? WIDGET_FETCH_MAX_RESPONSE_BYTES;
  const maxTimeout = options.maxTimeoutMs ?? WIDGET_FETCH_MAX_TIMEOUT_MS;
  const requestedTimeout =
    typeof request.timeoutMs === 'number' && Number.isFinite(request.timeoutMs)
      ? Math.max(100, Math.min(request.timeoutMs, maxTimeout))
      : Math.min(WIDGET_FETCH_DEFAULT_TIMEOUT_MS, maxTimeout);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), requestedTimeout);

  try {
    const response = await fetchFn(parsedUrl.toString(), {
      method,
      headers: sanitizeHeaders(request.headers),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
    });

    // Re-validate final URL after any redirects to prevent open-redirect SSRF
    if (response.url && response.url !== parsedUrl.toString()) {
      validateWidgetFetchUrl(response.url, options.allowedDomains);
    }

    const body = method === 'HEAD' ? '' : await readBoundedText(response, maxBytes);
    const headers: Record<string, string> = {};
    response.headers.forEach((val, key) => {
      headers[key.toLowerCase()] = val;
    });

    return {
      status: response.status,
      statusText: response.statusText,
      headers,
      body,
      contentType: response.headers.get('content-type') ?? '',
    };
  } catch (err) {
    if (err instanceof WidgetFetchError) {
      throw err;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new WidgetFetchError(
        'TIMEOUT',
        `Request timed out after ${requestedTimeout}ms.`,
      );
    }
    throw new WidgetFetchError(
      'NETWORK_ERROR',
      err instanceof Error ? err.message : 'Network request failed.',
    );
  } finally {
    clearTimeout(timer);
  }
}
