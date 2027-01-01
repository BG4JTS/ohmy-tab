export const SAFE_FETCH_DEFAULT_TIMEOUT_MS = 10_000;
export const SAFE_FETCH_MAX_TIMEOUT_MS = 15_000;
export const SAFE_FETCH_MAX_RESPONSE_BYTES = 1024 * 1024; // 1 MB
export const SAFE_FETCH_MAX_REDIRECTS = 5;

const DEFAULT_ALLOWED_METHODS = new Set(['GET', 'HEAD']);
const DEFAULT_ALLOWED_REQUEST_HEADERS = new Set([
  'accept',
  'accept-language',
  'cache-control',
  'if-modified-since',
  'if-none-match',
]);

export type SafeFetchErrorCode =
  | 'INVALID_URL'
  | 'PROTOCOL_FORBIDDEN'
  | 'METHOD_FORBIDDEN'
  | 'SSRF_BLOCKED'
  | 'DOMAIN_NOT_ALLOWED'
  | 'TIMEOUT'
  | 'RESPONSE_TOO_LARGE'
  | 'NETWORK_ERROR';

export class SafeFetchError extends Error {
  readonly code: SafeFetchErrorCode;

  constructor(code: SafeFetchErrorCode, message: string) {
    super(message);
    this.name = 'SafeFetchError';
    this.code = code;
  }
}

export interface SafeFetchRequest {
  url: string;
  method?: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
  cache?: RequestCache;
}

export interface SafeFetchResponse {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  contentType: string;
  finalUrl: string;
}

export interface SafeFetchUrlOptions {
  /**
   * Exact public hostnames permitted for HTTPS requests.
   * When provided (even empty), the hostname must match an entry unless
   * matched by an explicit `lanAllowlist` entry.
   * When omitted, any non-private public HTTPS host is allowed.
   */
  allowedDomains?: readonly string[];
  /**
   * Explicit opt-in Homelab LAN allowlist (`host` or `host:port` entries).
   * Only use for user-authored/user-imported widgets — never for public store
   * or sandboxed widgets.
   */
  lanAllowlist?: readonly string[];
}

export interface SafeFetchOptions extends SafeFetchUrlOptions {
  fetchImpl?: typeof fetch;
  maxResponseBytes?: number;
  maxTimeoutMs?: number;
  maxRedirects?: number;
  allowedMethods?: readonly string[];
  extraAllowedHeaders?: readonly string[];
}

interface ParsedLanEntry {
  hostname: string;
  port: string | null;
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

function isAlwaysForbiddenLanHost(hostname: string): boolean {
  const ipv4 = parseIpv4Octets(hostname);
  if (ipv4) {
    const [a, b, c, d] = ipv4;
    // Always block 0.0.0.0/8 and cloud metadata 169.254.169.254 even with LAN opt-in
    if (a === 0) return true;
    if (a === 169 && b === 254 && c === 169 && d === 254) return true;
  }
  const stripped = hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (stripped === '::' || stripped === '0:0:0:0:0:0:0:0') {
    return true;
  }
  const mappedV4 = parseMappedIpv4FromIpv6(stripped);
  if (mappedV4) {
    const [a, b, c, d] = mappedV4;
    if (a === 0) return true;
    if (a === 169 && b === 254 && c === 169 && d === 254) return true;
  }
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

/**
 * Parses a single LAN allowlist entry (`host` or `host:port`, including `[ipv6]:port`).
 * Returns null if the entry is malformed, contains wildcards/paths, targets a public
 * internet host, or points to an always-forbidden host (0.0.0.0/8, 169.254.169.254).
 */
export function normalizeLanAllowlistEntry(raw: string): ParsedLanEntry | null {
  const trimmed = raw.trim().toLowerCase();
  if (
    !trimmed ||
    trimmed.includes('*') ||
    trimmed.includes('/') ||
    trimmed.includes('@') ||
    trimmed.includes('?') ||
    trimmed.includes('#') ||
    /\s/.test(trimmed)
  ) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(`http://${trimmed}`);
  } catch {
    return null;
  }

  if (parsed.username || parsed.password || parsed.pathname !== '/') {
    return null;
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (
    !hostname ||
    !isPrivateOrLocalHost(hostname) ||
    isAlwaysForbiddenLanHost(hostname)
  ) {
    return null;
  }

  // Detect whether the caller explicitly specified a port (including `:80`)
  const bracketEnd = trimmed.lastIndexOf(']');
  const colonIdx = trimmed.lastIndexOf(':');
  const hasExplicitPort = bracketEnd !== -1 ? colonIdx > bracketEnd : colonIdx !== -1;

  if (hasExplicitPort) {
    const portStr = trimmed.slice(colonIdx + 1);
    if (!/^\d{1,5}$/.test(portStr)) return null;
    const portNum = Number(portStr);
    if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) return null;
    return { hostname, port: String(portNum) };
  }

  return { hostname, port: null };
}

function matchesLanAllowlist(parsed: URL, lanAllowlist?: readonly string[]): boolean {
  if (!lanAllowlist || lanAllowlist.length === 0) return false;
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (isAlwaysForbiddenLanHost(hostname)) return false;

  const effectivePort = parsed.port || (parsed.protocol === 'https:' ? '443' : '80');

  for (const rawEntry of lanAllowlist) {
    const entry = normalizeLanAllowlistEntry(rawEntry);
    if (!entry) continue;
    if (entry.hostname !== hostname) continue;
    if (entry.port !== null) {
      if (entry.port === effectivePort) return true;
    } else if (parsed.port === '') {
      // Portless LAN allowlist entry only matches default HTTP/HTTPS ports
      return true;
    }
  }
  return false;
}

export function validateSafeFetchUrl(
  rawUrl: string,
  options: SafeFetchUrlOptions = {},
): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new SafeFetchError('INVALID_URL', 'Invalid request URL.');
  }

  if (parsed.username || parsed.password) {
    throw new SafeFetchError(
      'INVALID_URL',
      'URLs with embedded credentials are forbidden.',
    );
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new SafeFetchError(
      'PROTOCOL_FORBIDDEN',
      `Protocol "${parsed.protocol}" is forbidden. Only https:// is allowed.`,
    );
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, '');

  // Check explicit Homelab LAN allowlist first (allows http:// or https:// on opted-in LAN host:port)
  if (matchesLanAllowlist(parsed, options.lanAllowlist)) {
    return parsed;
  }

  if (parsed.protocol !== 'https:') {
    throw new SafeFetchError(
      'PROTOCOL_FORBIDDEN',
      `Protocol "${parsed.protocol}" is forbidden. Only https:// is allowed.`,
    );
  }

  if (isPrivateOrLocalHost(hostname)) {
    throw new SafeFetchError(
      'SSRF_BLOCKED',
      `Access to private or local host "${hostname}" is blocked.`,
    );
  }

  if (options.allowedDomains !== undefined) {
    const normalizedAllowed = normalizeAllowedDomains(options.allowedDomains);
    if (!normalizedAllowed.has(hostname)) {
      throw new SafeFetchError(
        'DOMAIN_NOT_ALLOWED',
        `Domain "${hostname}" is not declared in allowedDomains.`,
      );
    }
  }

  return parsed;
}

function sanitizeHeaders(
  rawHeaders?: Record<string, string>,
  extraAllowedHeaders?: readonly string[],
): Record<string, string> {
  if (!rawHeaders) return {};
  const allowed = extraAllowedHeaders?.length
    ? new Set([
        ...DEFAULT_ALLOWED_REQUEST_HEADERS,
        ...extraAllowedHeaders.map((h) => h.toLowerCase().trim()),
      ])
    : DEFAULT_ALLOWED_REQUEST_HEADERS;

  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(rawHeaders)) {
    const lower = key.toLowerCase().trim();
    if (!allowed.has(lower)) continue;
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
      throw new SafeFetchError(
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
            throw new SafeFetchError(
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
    throw new SafeFetchError(
      'RESPONSE_TOO_LARGE',
      `Response exceeds maximum allowed size of ${maxBytes} bytes.`,
    );
  }
  return new TextDecoder().decode(new Uint8Array(buf));
}

export async function safeFetch(
  request: SafeFetchRequest,
  options: SafeFetchOptions = {},
): Promise<SafeFetchResponse> {
  const method = (request.method ?? 'GET').toUpperCase();
  const allowedMethods = options.allowedMethods
    ? new Set(options.allowedMethods.map((m) => m.toUpperCase()))
    : DEFAULT_ALLOWED_METHODS;

  if (!allowedMethods.has(method)) {
    throw new SafeFetchError(
      'METHOD_FORBIDDEN',
      `HTTP method "${method}" is forbidden. Only ${[...allowedMethods].join(' and ')} are allowed.`,
    );
  }

  const urlOptions: SafeFetchUrlOptions = {
    allowedDomains: options.allowedDomains,
    lanAllowlist: options.lanAllowlist,
  };
  const parsedUrl = validateSafeFetchUrl(request.url, urlOptions);
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  const maxBytes = options.maxResponseBytes ?? SAFE_FETCH_MAX_RESPONSE_BYTES;
  const maxTimeout = options.maxTimeoutMs ?? SAFE_FETCH_MAX_TIMEOUT_MS;
  const maxRedirects = Math.max(
    0,
    Math.min(options.maxRedirects ?? SAFE_FETCH_MAX_REDIRECTS, 10),
  );
  const requestedTimeout =
    typeof request.timeoutMs === 'number' && Number.isFinite(request.timeoutMs)
      ? Math.max(100, Math.min(request.timeoutMs, maxTimeout))
      : Math.min(SAFE_FETCH_DEFAULT_TIMEOUT_MS, maxTimeout);

  const sanitizedHeaders = sanitizeHeaders(
    request.headers,
    options.extraAllowedHeaders,
  );
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), requestedTimeout);

  try {
    let currentUrl = parsedUrl;
    let currentMethod = method;
    let response: Response | undefined;

    for (let redirectCount = 0; ; redirectCount += 1) {
      response = await fetchFn(currentUrl.toString(), {
        method: currentMethod,
        headers: sanitizedHeaders,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        redirect: 'manual',
        ...(request.cache ? { cache: request.cache } : {}),
        signal: controller.signal,
      });

      if (response.type === 'opaqueredirect') {
        throw new SafeFetchError(
          'SSRF_BLOCKED',
          'Opaque redirect blocked because target URL cannot be verified.',
        );
      }

      const isRedirectStatus =
        response.status === 301 ||
        response.status === 302 ||
        response.status === 303 ||
        response.status === 307 ||
        response.status === 308;

      if (isRedirectStatus) {
        const location = response.headers.get('location');
        if (!location) {
          throw new SafeFetchError(
            'SSRF_BLOCKED',
            `Redirect response (${response.status}) missing Location header.`,
          );
        }
        if (redirectCount >= maxRedirects) {
          throw new SafeFetchError(
            'NETWORK_ERROR',
            `Exceeded maximum redirect hops (${maxRedirects}).`,
          );
        }
        let resolvedLocation: string;
        try {
          resolvedLocation = new URL(location, currentUrl).toString();
        } catch {
          throw new SafeFetchError(
            'INVALID_URL',
            `Invalid redirect Location header: "${location}".`,
          );
        }
        // Validate the redirect target BEFORE issuing the next network request (prevents blind SSRF)
        currentUrl = validateSafeFetchUrl(resolvedLocation, urlOptions);
        if (response.body) {
          void response.body.cancel().catch(() => undefined);
        }
        if (
          response.status === 303 &&
          currentMethod !== 'GET' &&
          currentMethod !== 'HEAD'
        ) {
          currentMethod = 'GET';
        }
        continue;
      }

      break;
    }

    // Defense-in-depth: re-validate response.url if a custom fetchImpl followed redirects internally
    const finalUrl = response.url || currentUrl.toString();
    if (response.url && response.url !== currentUrl.toString()) {
      validateSafeFetchUrl(response.url, urlOptions);
    }

    const body =
      currentMethod === 'HEAD' ? '' : await readBoundedText(response, maxBytes);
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
      finalUrl,
    };
  } catch (err) {
    if (err instanceof SafeFetchError) {
      throw err;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new SafeFetchError(
        'TIMEOUT',
        `Request timed out after ${requestedTimeout}ms.`,
      );
    }
    throw new SafeFetchError(
      'NETWORK_ERROR',
      err instanceof Error ? err.message : 'Network request failed.',
    );
  } finally {
    clearTimeout(timer);
  }
}
