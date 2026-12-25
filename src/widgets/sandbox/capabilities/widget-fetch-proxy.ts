import {
  isPrivateOrLocalHost,
  SAFE_FETCH_DEFAULT_TIMEOUT_MS,
  SAFE_FETCH_MAX_RESPONSE_BYTES,
  SAFE_FETCH_MAX_TIMEOUT_MS,
  SafeFetchError,
  type SafeFetchErrorCode,
  type SafeFetchRequest,
  safeFetch,
  validateSafeFetchUrl,
} from '@/utils/safe-fetch';

export const WIDGET_FETCH_DEFAULT_TIMEOUT_MS = SAFE_FETCH_DEFAULT_TIMEOUT_MS;
export const WIDGET_FETCH_MAX_TIMEOUT_MS = SAFE_FETCH_MAX_TIMEOUT_MS;
export const WIDGET_FETCH_MAX_RESPONSE_BYTES = SAFE_FETCH_MAX_RESPONSE_BYTES;

export { isPrivateOrLocalHost };

export class WidgetFetchError extends SafeFetchError {
  constructor(code: SafeFetchErrorCode, message: string) {
    super(code, message);
    this.name = 'WidgetFetchError';
  }
}

export type WidgetFetchRequest = SafeFetchRequest;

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

function wrapSafeFetchError(err: unknown): never {
  if (err instanceof WidgetFetchError) {
    throw err;
  }
  if (err instanceof SafeFetchError) {
    const message =
      err.code === 'DOMAIN_NOT_ALLOWED'
        ? err.message.replace('allowedDomains.', 'manifest.permissions.domains.')
        : err.message;
    throw new WidgetFetchError(err.code, message);
  }
  throw new WidgetFetchError(
    'NETWORK_ERROR',
    err instanceof Error ? err.message : 'Network request failed.',
  );
}

export function validateWidgetFetchUrl(
  rawUrl: string,
  allowedDomains: readonly string[],
): URL {
  try {
    return validateSafeFetchUrl(rawUrl, { allowedDomains });
  } catch (err) {
    wrapSafeFetchError(err);
  }
}

export async function proxyWidgetFetch(
  request: WidgetFetchRequest,
  options: WidgetFetchOptions,
): Promise<WidgetFetchResponse> {
  try {
    const result = await safeFetch(request, {
      allowedDomains: options.allowedDomains,
      fetchImpl: options.fetchImpl,
      maxResponseBytes: options.maxResponseBytes ?? WIDGET_FETCH_MAX_RESPONSE_BYTES,
      maxTimeoutMs: options.maxTimeoutMs ?? WIDGET_FETCH_MAX_TIMEOUT_MS,
    });
    return {
      status: result.status,
      statusText: result.statusText,
      headers: result.headers,
      body: result.body,
      contentType: result.contentType,
    };
  } catch (err) {
    wrapSafeFetchError(err);
  }
}
