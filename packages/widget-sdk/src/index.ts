export type WidgetTileSize = '2x1' | '2x2' | '4x2' | '4x3';
export type ThemeMode = 'light' | 'dark';
export type ThemeParadigm = 'zen-bento' | 'material-you-m3' | 'terminal-mono';

export interface OmtThemePayload {
  paradigm: ThemeParadigm;
  mode: ThemeMode;
  tokens: Record<string, string>;
}

export interface OmtSizePayload {
  tileSize: WidgetTileSize;
  width: number;
  height: number;
}

export interface OmtLifecyclePayload {
  visible: boolean;
  reducedMotion: boolean;
}

export type OmtConfigPayload = Record<string, string | number | boolean>;

export interface OmtContext {
  instanceId: string;
  size: OmtSizePayload;
  locale: 'zh-CN' | 'en-US' | (string & {});
  theme: OmtThemePayload;
  config: OmtConfigPayload;
  lifecycle: OmtLifecyclePayload;
}

export interface OmtFetchInit {
  method?: 'GET' | 'HEAD';
  headers?: Record<string, string>;
  timeoutMs?: number;
}

export interface OmtFetchResponse {
  status: number;
  ok: boolean;
  headers: Record<string, string>;
  body: string;
  json<T = unknown>(): T;
}

export interface OmtInitOptions {
  timeoutMs?: number;
}

type Unsubscribe = () => void;
type RpcResponseFrame = {
  type: 'omt:rpc:res';
  id: string;
  ok: boolean;
  data?: unknown;
  error?: string;
  status?: number;
  headers?: Record<string, string>;
  body?: string;
};

type PendingRpc = {
  resolve: (frame: RpcResponseFrame) => void;
  reject: (reason: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

const SDK_VERSION = 1;
const RPC_TIMEOUT_MS = 12_000;

let context: OmtContext | null = null;
let initialized = false;
let listening = false;
let rpcSeq = 0;

const initWaiters: Array<(ctx: OmtContext) => void> = [];
const themeListeners = new Set<(theme: OmtThemePayload) => void>();
const resizeListeners = new Set<(size: OmtSizePayload) => void>();
const lifecycleListeners = new Set<(lifecycle: OmtLifecyclePayload) => void>();
const configListeners = new Set<(config: OmtConfigPayload) => void>();
const pendingRpcs = new Map<string, PendingRpc>();

function applyThemeToRoot(theme: OmtThemePayload | undefined): void {
  if (!theme || typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme.paradigm) root.dataset.paradigm = theme.paradigm;
  if (theme.mode) {
    root.dataset.mode = theme.mode;
    root.style.colorScheme = theme.mode;
  }
  if (theme.tokens && typeof theme.tokens === 'object') {
    for (const [key, value] of Object.entries(theme.tokens)) {
      if (key.startsWith('--omt-') && typeof value === 'string') {
        root.style.setProperty(key, value);
      }
    }
  }
}

function normalizeSize(raw: unknown, fallback?: OmtSizePayload): OmtSizePayload {
  if (raw && typeof raw === 'object') {
    const r = raw as Record<string, unknown>;
    return {
      tileSize: (r.tileSize as WidgetTileSize) ?? fallback?.tileSize ?? '2x2',
      width: Number(r.width ?? fallback?.width ?? 0),
      height: Number(r.height ?? fallback?.height ?? 0),
    };
  }
  return {
    tileSize:
      typeof raw === 'string' ? (raw as WidgetTileSize) : (fallback?.tileSize ?? '2x2'),
    width: typeof window !== 'undefined' ? window.innerWidth : 0,
    height: typeof window !== 'undefined' ? window.innerHeight : 0,
  };
}

function createFallbackContext(): OmtContext {
  const prefersDark =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lang =
    typeof navigator !== 'undefined' ? navigator.language || 'en-US' : 'en-US';
  return {
    instanceId: 'standalone-preview',
    size: {
      tileSize: '2x2',
      width: typeof window !== 'undefined' ? window.innerWidth : 320,
      height: typeof window !== 'undefined' ? window.innerHeight : 320,
    },
    locale: lang.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en-US',
    theme: {
      paradigm: 'zen-bento',
      mode: prefersDark ? 'dark' : 'light',
      tokens: {},
    },
    config: {},
    lifecycle: {
      visible: typeof document !== 'undefined' ? !document.hidden : true,
      reducedMotion,
    },
  };
}

function resolveInit(nextCtx: OmtContext): void {
  context = nextCtx;
  initialized = true;
  applyThemeToRoot(nextCtx.theme);
  while (initWaiters.length > 0) {
    initWaiters.shift()?.(nextCtx);
  }
  for (const cb of themeListeners) cb(nextCtx.theme);
  for (const cb of resizeListeners) cb(nextCtx.size);
  for (const cb of lifecycleListeners) cb(nextCtx.lifecycle);
  for (const cb of configListeners) cb(nextCtx.config);
}

function handleMessage(event: MessageEvent): void {
  const msg = event.data;
  if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return;

  switch (msg.type) {
    case 'omt:init': {
      const nextCtx: OmtContext = {
        instanceId: String(msg.instanceId ?? 'widget'),
        size: normalizeSize(msg.size),
        locale: String(msg.locale ?? 'en-US'),
        theme: (msg.theme as OmtThemePayload) ?? {
          paradigm: 'zen-bento',
          mode: 'light',
          tokens: {},
        },
        config:
          msg.config && typeof msg.config === 'object'
            ? (msg.config as OmtConfigPayload)
            : {},
        lifecycle: {
          visible: Boolean(msg.lifecycle?.visible ?? true),
          reducedMotion: Boolean(msg.lifecycle?.reducedMotion ?? false),
        },
      };
      resolveInit(nextCtx);
      break;
    }
    case 'omt:theme': {
      const payload = (msg.payload ?? msg.theme ?? msg) as OmtThemePayload;
      if (context) {
        context = { ...context, theme: payload };
      }
      applyThemeToRoot(payload);
      for (const cb of themeListeners) cb(payload);
      break;
    }
    case 'omt:resize': {
      const payload = normalizeSize(msg.payload ?? msg, context?.size);
      if (context) {
        context = { ...context, size: payload };
      }
      for (const cb of resizeListeners) cb(payload);
      break;
    }
    case 'omt:lifecycle': {
      const payload: OmtLifecyclePayload = {
        visible: Boolean(msg.visible ?? true),
        reducedMotion: Boolean(msg.reducedMotion ?? false),
      };
      if (context) {
        context = { ...context, lifecycle: payload };
      }
      for (const cb of lifecycleListeners) cb(payload);
      break;
    }
    case 'omt:config': {
      const nextConfig: OmtConfigPayload =
        msg.config && typeof msg.config === 'object'
          ? (msg.config as OmtConfigPayload)
          : {};
      if (context) {
        context = { ...context, config: nextConfig };
      }
      for (const cb of configListeners) cb(nextConfig);
      break;
    }
    case 'omt:rpc:res': {
      const id = typeof msg.id === 'string' ? msg.id : '';
      const entry = pendingRpcs.get(id);
      if (!entry) return;
      pendingRpcs.delete(id);
      clearTimeout(entry.timer);
      if (msg.ok) {
        entry.resolve(msg as RpcResponseFrame);
      } else {
        entry.reject(new Error(String(msg.error ?? 'RPC request failed')));
      }
      break;
    }
    default:
      break;
  }
}

function ensureListening(): void {
  if (listening || typeof window === 'undefined') return;
  window.addEventListener('message', handleMessage);
  listening = true;
}

function postToHost(frame: Record<string, unknown>): void {
  if (typeof window === 'undefined' || window.parent === window) return;
  window.parent.postMessage(frame, '*');
}

function sendRpc(
  method: string,
  params?: Record<string, unknown>,
  timeoutMs = RPC_TIMEOUT_MS,
): Promise<RpcResponseFrame> {
  ensureListening();
  if (typeof window === 'undefined' || window.parent === window) {
    return Promise.reject(new Error(`Host unavailable for RPC "${method}"`));
  }
  const id = `rpc_${++rpcSeq}_${Date.now().toString(36)}`;
  return new Promise<RpcResponseFrame>((resolve, reject) => {
    const timer = setTimeout(() => {
      pendingRpcs.delete(id);
      reject(new Error(`RPC "${method}" timed out`));
    }, timeoutMs);

    pendingRpcs.set(id, { resolve, reject, timer });
    postToHost(
      params === undefined
        ? { type: 'omt:rpc', id, method }
        : { type: 'omt:rpc', id, method, params },
    );
  });
}

export const omt = {
  init(options?: OmtInitOptions): Promise<OmtContext> {
    ensureListening();
    if (initialized && context) {
      return Promise.resolve(context);
    }
    const isEmbedded = typeof window !== 'undefined' && window.parent !== window;
    const timeoutMs = options?.timeoutMs ?? (isEmbedded ? 4000 : 120);

    return new Promise<OmtContext>((resolve) => {
      let settled = false;
      const done = (ctx: OmtContext) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(ctx);
      };

      const timer = setTimeout(() => {
        if (!initialized) {
          resolveInit(createFallbackContext());
        }
        done(context ?? createFallbackContext());
      }, timeoutMs);

      initWaiters.push(done);
      postToHost({ type: 'omt:ready', sdkVersion: SDK_VERSION });
    });
  },

  getContext(): OmtContext | null {
    return context;
  },

  onTheme(cb: (theme: OmtThemePayload) => void): Unsubscribe {
    ensureListening();
    themeListeners.add(cb);
    if (context?.theme) cb(context.theme);
    return () => {
      themeListeners.delete(cb);
    };
  },

  onResize(cb: (size: OmtSizePayload) => void): Unsubscribe {
    ensureListening();
    resizeListeners.add(cb);
    if (context?.size) cb(context.size);
    return () => {
      resizeListeners.delete(cb);
    };
  },

  onLifecycle(cb: (lifecycle: OmtLifecyclePayload) => void): Unsubscribe {
    ensureListening();
    lifecycleListeners.add(cb);
    if (context?.lifecycle) cb(context.lifecycle);
    return () => {
      lifecycleListeners.delete(cb);
    };
  },

  onConfig(cb: (config: OmtConfigPayload) => void): Unsubscribe {
    ensureListening();
    configListeners.add(cb);
    if (context?.config) cb(context.config);
    return () => {
      configListeners.delete(cb);
    };
  },

  storage: {
    get<T = unknown>(key: string): Promise<T | null> {
      return sendRpc('storage.get', { key }).then((res) =>
        res.data === undefined ? null : (res.data as T | null),
      );
    },
    set(key: string, value: unknown): Promise<void> {
      return sendRpc('storage.set', { key, value }).then(() => undefined);
    },
    remove(key: string): Promise<void> {
      return sendRpc('storage.remove', { key }).then(() => undefined);
    },
    clear(): Promise<void> {
      return sendRpc('storage.clear', {}).then(() => undefined);
    },
  },

  async fetch(url: string, init?: OmtFetchInit): Promise<OmtFetchResponse> {
    const params: Record<string, unknown> = {
      url,
      method: init?.method ?? 'GET',
    };
    if (init?.headers) params.headers = init.headers;
    if (init?.timeoutMs !== undefined) params.timeoutMs = init.timeoutMs;

    const frame = await sendRpc(
      'fetch',
      params,
      Math.max(RPC_TIMEOUT_MS, (init?.timeoutMs ?? 10_000) + 2000),
    );
    const nested =
      frame.data && typeof frame.data === 'object'
        ? (frame.data as Record<string, unknown>)
        : undefined;
    const status = Number(frame.status ?? nested?.status ?? 200);
    const body =
      typeof frame.body === 'string'
        ? frame.body
        : typeof nested?.body === 'string'
          ? nested.body
          : '';
    const headers =
      frame.headers ?? (nested?.headers as Record<string, string> | undefined) ?? {};

    return {
      status,
      ok: status >= 200 && status < 300,
      headers,
      body,
      json<T = unknown>(): T {
        return JSON.parse(body) as T;
      },
    };
  },
};
