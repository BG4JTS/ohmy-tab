import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearSandboxEvents,
  DEFAULT_DEVELOPER_OPTIONS,
  getSandboxEvents,
} from '@/developer/schema';
import type { SandboxedWidgetManifest } from '@/marketplace/registry-schema';
import { useSettingsStore } from '@/stores/use-settings-store';
import { SAFE_FETCH_MAX_TIMEOUT_MS } from '@/utils/safe-fetch';
import { WIDGET_FETCH_MAX_TIMEOUT_MS } from '@/widgets/sandbox/capabilities/widget-fetch-proxy';
import {
  buildWidgetKvKey,
  createWidgetStorageService,
  WIDGET_STORAGE_MAX_KEY_BYTES,
  WIDGET_STORAGE_MAX_KEYS,
  WIDGET_STORAGE_MAX_TOTAL_BYTES,
  type WidgetStorageBackend,
  type WidgetStorageError,
} from '@/widgets/sandbox/capabilities/widget-storage';
import {
  buildLifecycleMessage,
  getReducedMotionPreference,
  getWidgetSandboxUrl,
  handleSandboxRpcRequest,
  postSandboxPackLoad,
  WIDGET_SANDBOX_PATH,
} from '@/widgets/sandbox/host-bridge';
import {
  isOmtProtocolMessage,
  type OmtRpcRequestMessage,
  parseHostToSandboxMessage,
  parseSandboxToHostMessage,
} from '@/widgets/sandbox/protocol';
import {
  broadcastThemeToSandboxes,
  extractSandboxThemePayload,
  getActiveSandboxThemeTargetCount,
  registerSandboxThemeTarget,
} from '@/widgets/sandbox/theme-bridge';
import { WidgetSandboxHost } from '@/widgets/sandbox/WidgetSandboxHost';

function createMemoryBackend(): {
  backend: WidgetStorageBackend;
  store: Map<string, string>;
} {
  const store = new Map<string, string>();
  const backend: WidgetStorageBackend = {
    async get(key) {
      return store.get(key) ?? null;
    },
    async set(key, value) {
      store.set(key, value);
    },
    async remove(keys) {
      for (const k of keys) {
        store.delete(k);
      }
    },
  };
  return { backend, store };
}

function makeRemoteManifest(
  overrides: Partial<SandboxedWidgetManifest> = {},
): SandboxedWidgetManifest {
  return {
    schemaVersion: 2,
    id: 'demo-widget',
    version: '1.0.0',
    name: { en: 'Demo Widget', zh: '示例控件' },
    description: { en: 'Test sandbox widget', zh: '测试沙箱控件' },
    author: 'OhMyTab',
    category: 'productivity',
    defaultSize: '2x2',
    supportedSizes: ['2x1', '2x2', '4x2'],
    surfaceStyle: 'card',
    themeMode: 'adaptive',
    source: {
      kind: 'remote',
      entryUrl: 'https://widgets.ohmytab.dev/demo/index.html',
    },
    permissions: {
      storage: true,
      domains: ['api.github.com'],
    },
    configSchema: [
      {
        key: 'repo',
        type: 'string',
        label: { en: 'Repository', zh: '仓库' },
        default: 'ohmytab/ohmytab',
      },
    ],
    ...overrides,
  };
}

describe('widget-storage (instance-isolated KV)', () => {
  it('isolates keys strictly by instanceId under widget-kv:<instanceId>:<key>', async () => {
    const { backend, store } = createMemoryBackend();
    const svc = createWidgetStorageService(backend);

    await svc.set('inst-a', 'theme', { dark: true });
    await svc.set('inst-b', 'theme', { dark: false });

    expect(store.has(buildWidgetKvKey('inst-a', 'theme'))).toBe(true);
    expect(store.has(buildWidgetKvKey('inst-b', 'theme'))).toBe(true);
    expect(await svc.get('inst-a', 'theme')).toEqual({ dark: true });
    expect(await svc.get('inst-b', 'theme')).toEqual({ dark: false });

    await svc.clear('inst-a');
    expect(await svc.get('inst-a', 'theme')).toBeNull();
    expect(await svc.get('inst-b', 'theme')).toEqual({ dark: false });
  });

  it('rejects values exceeding 64 KB per key', async () => {
    const { backend } = createMemoryBackend();
    const svc = createWidgetStorageService(backend);
    const oversized = 'a'.repeat(WIDGET_STORAGE_MAX_KEY_BYTES + 10);

    await expect(svc.set('inst-1', 'big', oversized)).rejects.toMatchObject({
      name: 'WidgetStorageError',
      code: 'KEY_TOO_LARGE',
    } satisfies Partial<WidgetStorageError>);
  });

  it('enforces the 512 KB total quota per instance', async () => {
    const { backend } = createMemoryBackend();
    const svc = createWidgetStorageService(backend);
    const chunk = 'x'.repeat(60 * 1024); // ~60 KB per key

    // 8 keys * ~60 KB = ~480 KB (fits under 512 KB)
    for (let i = 0; i < 8; i += 1) {
      await svc.set('inst-quota', `k${i}`, chunk);
    }

    const usage = await svc.getUsage('inst-quota');
    expect(usage.totalBytes).toBeLessThanOrEqual(WIDGET_STORAGE_MAX_TOTAL_BYTES);
    expect(usage.keyCount).toBe(8);

    // 9th 60 KB key pushes total to ~540 KB > 512 KB
    await expect(svc.set('inst-quota', 'k8', chunk)).rejects.toMatchObject({
      code: 'QUOTA_EXCEEDED',
    });

    // Updating an existing key within quota succeeds
    await svc.set('inst-quota', 'k0', 'small');
    expect(await svc.get('inst-quota', 'k0')).toBe('small');
  });

  it('enforces max 100 keys and rejects non-JSON / prototype keys', async () => {
    const { backend } = createMemoryBackend();
    const svc = createWidgetStorageService(backend);

    for (let i = 0; i < WIDGET_STORAGE_MAX_KEYS; i += 1) {
      await svc.set('inst-keys', `k${i}`, i);
    }

    await expect(svc.set('inst-keys', 'overflow', 1)).rejects.toMatchObject({
      code: 'MAX_KEYS_EXCEEDED',
    });

    await expect(svc.set('inst-keys', '__proto__', 'bad')).rejects.toMatchObject({
      code: 'INVALID_KEY',
    });

    await expect(svc.set('inst-keys', 'k0', undefined)).rejects.toMatchObject({
      code: 'INVALID_VALUE',
    });
  });

  it('denies storage RPC when manifest.permissions.storage is false', async () => {
    const { backend } = createMemoryBackend();
    const svc = createWidgetStorageService(backend);

    const res = await handleSandboxRpcRequest(
      {
        type: 'omt:rpc',
        id: 'rpc-1',
        method: 'storage.set',
        params: { key: 'foo', value: 'bar' },
      },
      {
        instanceId: 'inst-denied',
        permissions: { storage: false, domains: [] },
        storage: svc,
      },
    );

    expect(res.ok).toBe(false);
    expect(res.error).toContain('permission');
  });
});

describe('theme-bridge (omt:theme extraction & broadcast)', () => {
  beforeEach(() => {
    document.documentElement.dataset.paradigm = 'material-you-m3';
    document.documentElement.dataset.mode = 'dark';
    document.documentElement.style.setProperty('--omt-bg', 'rgb(15, 18, 20)');
    document.documentElement.style.setProperty('--omt-primary', 'rgb(59, 143, 119)');
    document.documentElement.style.setProperty(
      '--omt-on-surface',
      'rgb(230, 236, 234)',
    );
    document.documentElement.style.setProperty('--omt-surface-low', 'rgb(22, 27, 31)');
  });

  it('extracts allowlisted --omt-* tokens with canonical fallbacks', () => {
    const payload = extractSandboxThemePayload(document);
    expect(payload.paradigm).toBe('material-you-m3');
    expect(payload.mode).toBe('dark');
    expect(payload.tokens['--omt-bg']).toBe('rgb(15, 18, 20)');
    expect(payload.tokens['--omt-primary']).toBe('rgb(59, 143, 119)');
    // Fallback alias mapping
    expect(payload.tokens['--omt-text']).toBe('rgb(230, 236, 234)');
    expect(payload.tokens['--omt-surface-container']).toBe('rgb(22, 27, 31)');
    expect(payload.tokens['--omt-font-mono']).toBeTruthy();

    // When --omt-surface is present (normal runtime), --omt-surface-container elevates above --omt-surface-low
    document.documentElement.style.setProperty('--omt-surface', 'rgb(33, 31, 38)');
    const elevated = extractSandboxThemePayload(document);
    expect(elevated.tokens['--omt-surface-container']).toBe('rgb(33, 31, 38)');
    document.documentElement.style.removeProperty('--omt-surface');
  });

  it('broadcasts omt:theme to active targets on store theme update', async () => {
    const postTheme = vi.fn();
    const unregister = registerSandboxThemeTarget({ postTheme });
    expect(getActiveSandboxThemeTargetCount()).toBe(1);

    broadcastThemeToSandboxes(document);
    expect(postTheme).toHaveBeenCalledTimes(1);
    expect(postTheme.mock.calls[0]?.[0]).toMatchObject({
      type: 'omt:theme',
      payload: {
        paradigm: 'material-you-m3',
        mode: 'dark',
      },
    });

    useSettingsStore.getState().setParadigm('terminal-mono');
    await waitFor(() => {
      expect(postTheme.mock.calls.length).toBeGreaterThanOrEqual(2);
    });

    unregister();
    expect(getActiveSandboxThemeTargetCount()).toBe(0);
  });
});

describe('WidgetSandboxHost component & protocol handshake', () => {
  beforeEach(() => {
    useSettingsStore.getState().setDeveloperSecurityLevel('allowlisted');
  });

  afterEach(() => {
    cleanup();
    useSettingsStore.getState().resetDefaults();
    vi.restoreAllMocks();
  });

  it('renders strict sandbox attributes and edit-mode pointer shield', () => {
    const manifest = makeRemoteManifest({ surfaceStyle: 'card' });
    const { container, rerender } = render(
      createElement(WidgetSandboxHost, {
        manifest,
        instanceId: 'ow-1',
        size: '2x2',
        editMode: false,
      }),
    );

    const iframe = container.querySelector('iframe');
    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute('sandbox')).toBe(
      'allow-scripts allow-forms allow-popups',
    );
    expect(iframe?.getAttribute('sandbox')).not.toContain('allow-same-origin');
    expect(iframe?.getAttribute('sandbox')).not.toContain('allow-top-navigation');
    expect(iframe?.getAttribute('referrerpolicy')).toBe('no-referrer');
    expect(iframe?.getAttribute('loading')).toBe('lazy');
    expect(container.querySelector('[data-sandbox-edit-shield="true"]')).toBeNull();

    rerender(
      createElement(WidgetSandboxHost, {
        manifest,
        instanceId: 'ow-1',
        size: '2x2',
        editMode: true,
      }),
    );

    expect(container.querySelector('[data-sandbox-edit-shield="true"]')).not.toBeNull();
    expect(iframe?.className).toContain('pointer-events-none');
  });

  it('supports minimal and frameless surfaceStyle modes', () => {
    const { container, rerender } = render(
      createElement(WidgetSandboxHost, {
        manifest: makeRemoteManifest({ surfaceStyle: 'frameless' }),
        instanceId: 'ow-frameless',
        size: '2x2',
        editMode: false,
      }),
    );

    const framelessSection = container.querySelector(
      '[data-surface-style="frameless"]',
    );
    expect(framelessSection).not.toBeNull();
    expect(framelessSection?.className).toContain('bg-transparent');

    rerender(
      createElement(WidgetSandboxHost, {
        manifest: makeRemoteManifest({ surfaceStyle: 'minimal' }),
        instanceId: 'ow-minimal',
        size: '2x2',
        editMode: false,
      }),
    );

    const minimalSection = container.querySelector('[data-surface-style="minimal"]');
    expect(minimalSection).not.toBeNull();
    expect(minimalSection?.className).toContain('omt-card');
  });

  it('completes omt:ready -> omt:init handshake and broadcasts omt:lifecycle', async () => {
    const manifest = makeRemoteManifest();
    const { container } = render(
      createElement(WidgetSandboxHost, {
        manifest,
        instanceId: 'ow-handshake',
        size: '4x2',
        editMode: false,
        instanceConfig: { repo: 'ohmytab/widgets' },
      }),
    );

    const iframe = container.querySelector('iframe') as HTMLIFrameElement;
    const postMessageSpy = vi.fn();
    const fakeWin = { postMessage: postMessageSpy } as unknown as Window;
    Object.defineProperty(iframe, 'contentWindow', {
      configurable: true,
      value: fakeWin,
    });

    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          source: fakeWin,
          data: { type: 'omt:ready', sdkVersion: 1 },
        }),
      );
    });

    await waitFor(() => {
      expect(postMessageSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'omt:init',
          instanceId: 'ow-handshake',
          config: { repo: 'ohmytab/widgets' },
          size: expect.objectContaining({ tileSize: '4x2' }),
        }),
        '*',
      );
    });

    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));

    expect(postMessageSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'omt:lifecycle',
        visible: false,
      }),
      '*',
    );
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
  });

  it('opens configSchema modal via portal and sends omt:config on save', async () => {
    const manifest = makeRemoteManifest();
    const { container } = render(
      createElement(WidgetSandboxHost, {
        manifest,
        instanceId: 'ow-cfg',
        size: '2x2',
        editMode: false,
      }),
    );

    const iframe = container.querySelector('iframe') as HTMLIFrameElement;
    const postMessageSpy = vi.fn();
    Object.defineProperty(iframe, 'contentWindow', {
      configurable: true,
      value: { postMessage: postMessageSpy },
    });

    const configBtn = screen.getByRole('button', { name: /Configure|配置/i });
    fireEvent.click(configBtn);

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();

    const input = screen.getByLabelText(/Repository|仓库/i) as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'octocat/hello-world' } });

    const saveBtn = screen.getByRole('button', { name: /Save|保存配置/i });
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(postMessageSpy).toHaveBeenCalledWith(
        { type: 'omt:config', config: { repo: 'octocat/hello-world' } },
        '*',
      );
    });
  });

  it('transfers cloned ArrayBuffers when posting local pack load payload', () => {
    const postMessage = vi.fn();
    const target = { postMessage } as unknown as Window;
    const htmlBuf = new TextEncoder().encode('<html></html>').buffer;

    postSandboxPackLoad(target, 'index.html', [
      { path: 'index.html', mimeType: 'text/html', data: htmlBuf },
    ]);

    expect(postMessage).toHaveBeenCalledTimes(1);
    const [payload, origin, transferables] = postMessage.mock.calls[0] ?? [];
    expect(origin).toBe('*');
    expect(payload.type).toBe('omt:sandbox:load');
    expect(payload.entryFile).toBe('index.html');
    expect(Array.isArray(transferables)).toBe(true);
    expect(transferables).toHaveLength(1);
    expect(transferables[0]).not.toBe(htmlBuf);
  });

  it('aligns protocol fetch timeoutMs with WIDGET_FETCH_MAX_TIMEOUT_MS / SAFE_FETCH_MAX_TIMEOUT_MS (SLOP-P2-02)', () => {
    expect(WIDGET_FETCH_MAX_TIMEOUT_MS).toBe(SAFE_FETCH_MAX_TIMEOUT_MS);

    const ok = parseSandboxToHostMessage({
      type: 'omt:rpc',
      id: 'rpc-timeout-ok',
      method: 'fetch',
      params: {
        url: 'https://api.github.com/zen',
        timeoutMs: WIDGET_FETCH_MAX_TIMEOUT_MS,
      },
    });
    expect(ok.ok).toBe(true);

    const tooHigh = parseSandboxToHostMessage({
      type: 'omt:rpc',
      id: 'rpc-timeout-bad',
      method: 'fetch',
      params: {
        url: 'https://api.github.com/zen',
        timeoutMs: WIDGET_FETCH_MAX_TIMEOUT_MS + 1,
      },
    });
    expect(tooHigh.ok).toBe(false);
  });

  it('drops stale async RPC responses when unmounted before completion (SLOP-P1-05)', async () => {
    const manifest = makeRemoteManifest();
    const { container, unmount } = render(
      createElement(WidgetSandboxHost, {
        manifest,
        instanceId: 'ow-stale-rpc',
        size: '2x2',
        editMode: false,
      }),
    );

    const iframe = container.querySelector('iframe') as HTMLIFrameElement;
    const postMessageSpy = vi.fn();
    const fakeWin = { postMessage: postMessageSpy };
    Object.defineProperty(iframe, 'contentWindow', {
      configurable: true,
      value: fakeWin,
    });

    const hostBridge = await import('@/widgets/sandbox/host-bridge');
    const deferred: {
      resolve?: (res: {
        type: 'omt:rpc:res';
        id: string;
        ok: boolean;
        data: string;
      }) => void;
    } = {};
    vi.spyOn(hostBridge, 'handleSandboxRpcRequest').mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          deferred.resolve = resolve;
        }),
    );

    const rpcEvent = new MessageEvent('message', {
      data: {
        type: 'omt:rpc',
        id: 'rpc-stale',
        method: 'storage.get',
        params: { key: 'k' },
      },
    });
    Object.defineProperty(rpcEvent, 'source', { value: fakeWin });
    act(() => {
      window.dispatchEvent(rpcEvent);
    });

    unmount();
    deferred.resolve?.({
      type: 'omt:rpc:res',
      id: 'rpc-stale',
      ok: true,
      data: 'late',
    });
    await Promise.resolve();
    await Promise.resolve();

    expect(postMessageSpy).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: 'omt:rpc:res', id: 'rpc-stale' }),
      '*',
    );
  });
});

describe('host-bridge helpers & RPC security boundaries (SLOP-P0-04)', () => {
  afterEach(() => {
    clearSandboxEvents();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('resolves sandbox URL via chrome.runtime.getURL with safe fallbacks', () => {
    expect(getWidgetSandboxUrl()).toBe(WIDGET_SANDBOX_PATH);

    vi.stubGlobal('chrome', {
      runtime: {
        getURL: (p: string) => `chrome-extension://abc123${p}`,
      },
    });
    expect(getWidgetSandboxUrl()).toBe(
      `chrome-extension://abc123${WIDGET_SANDBOX_PATH}`,
    );

    vi.stubGlobal('chrome', {
      runtime: {
        getURL: () => {
          throw new Error('runtime unavailable');
        },
      },
    });
    expect(getWidgetSandboxUrl()).toBe(WIDGET_SANDBOX_PATH);
  });

  it('reads reduced-motion preference and builds lifecycle payload', () => {
    const origMatchMedia = window.matchMedia;
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: undefined,
    });
    expect(getReducedMotionPreference()).toBe(false);

    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: () => ({ matches: true }),
    });
    expect(getReducedMotionPreference()).toBe(true);
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: origMatchMedia,
    });

    expect(buildLifecycleMessage(false, true)).toEqual({
      type: 'omt:lifecycle',
      visible: false,
      reducedMotion: true,
    });
  });

  it('enforces Developer Options kill switch, storage RPC toggle, and network proxy toggle', async () => {
    const { backend } = createMemoryBackend();
    const svc = createWidgetStorageService(backend);

    // Sandbox disabled
    const blocked = await handleSandboxRpcRequest(
      {
        type: 'omt:rpc',
        id: 'pol-1',
        method: 'storage.get',
        params: { key: 'k' },
      },
      {
        instanceId: 'inst-pol',
        permissions: { storage: true, domains: [] },
        storage: svc,
        developerOptions: {
          ...DEFAULT_DEVELOPER_OPTIONS,
          enabled: false,
          securityLevel: 'disabled',
        },
      },
    );
    expect(blocked).toMatchObject({ ok: false, id: 'pol-1' });
    expect(blocked.error).toContain('disabled');

    // Remote blocked under strict-local
    const remoteBlocked = await handleSandboxRpcRequest(
      {
        type: 'omt:rpc',
        id: 'pol-2',
        method: 'fetch',
        params: { url: 'https://api.github.com/zen', method: 'GET' },
      },
      {
        instanceId: 'inst-pol',
        permissions: { storage: true, domains: ['api.github.com'] },
        storage: svc,
        sourceKind: 'remote',
        developerOptions: {
          ...DEFAULT_DEVELOPER_OPTIONS,
          enabled: true,
          securityLevel: 'strict-local',
          allowStorageRpc: true,
          allowNetworkProxy: true,
        },
      },
    );
    expect(remoteBlocked).toMatchObject({ ok: false, id: 'pol-2' });
    expect(remoteBlocked.error).toContain('strict-local');

    // Storage RPC disabled
    const storageOff = await handleSandboxRpcRequest(
      {
        type: 'omt:rpc',
        id: 'pol-3',
        method: 'storage.get',
        params: { key: 'k' },
      },
      {
        instanceId: 'inst-pol',
        permissions: { storage: true, domains: [] },
        storage: svc,
        developerOptions: {
          ...DEFAULT_DEVELOPER_OPTIONS,
          enabled: true,
          securityLevel: 'allowlisted',
          allowStorageRpc: false,
          allowNetworkProxy: true,
        },
      },
    );
    expect(storageOff).toMatchObject({
      ok: false,
      id: 'pol-3',
      error: 'Storage RPC is disabled in Developer Options.',
    });

    // Network proxy disabled
    const netOff = await handleSandboxRpcRequest(
      {
        type: 'omt:rpc',
        id: 'pol-4',
        method: 'fetch',
        params: { url: 'https://api.github.com/zen', method: 'GET' },
      },
      {
        instanceId: 'inst-pol',
        permissions: { storage: true, domains: ['api.github.com'] },
        storage: svc,
        developerOptions: {
          ...DEFAULT_DEVELOPER_OPTIONS,
          enabled: true,
          securityLevel: 'allowlisted',
          allowStorageRpc: true,
          allowNetworkProxy: false,
        },
      },
    );
    expect(netOff).toMatchObject({
      ok: false,
      id: 'pol-4',
      error: 'Network proxy RPC is disabled in Developer Options.',
    });

    expect(getSandboxEvents().filter((e) => e.kind === 'violation')).toHaveLength(4);
  });

  it('handles storage.get/set/remove/clear permissions and happy paths', async () => {
    const { backend } = createMemoryBackend();
    const svc = createWidgetStorageService(backend);
    const deniedCtx = {
      instanceId: 'inst-kv',
      permissions: { storage: false, domains: [] as string[] },
      storage: svc,
    };
    const allowedCtx = {
      instanceId: 'inst-kv',
      permissions: { storage: true, domains: [] as string[] },
      storage: svc,
    };

    for (const req of [
      { type: 'omt:rpc', id: 'd-get', method: 'storage.get', params: { key: 'a' } },
      {
        type: 'omt:rpc',
        id: 'd-rm',
        method: 'storage.remove',
        params: { key: 'a' },
      },
      { type: 'omt:rpc', id: 'd-clr', method: 'storage.clear' },
    ] satisfies OmtRpcRequestMessage[]) {
      const res = await handleSandboxRpcRequest(req, deniedCtx);
      expect(res.ok).toBe(false);
      expect(res.error).toContain('permission');
    }

    expect(
      await handleSandboxRpcRequest(
        {
          type: 'omt:rpc',
          id: 'ok-set',
          method: 'storage.set',
          params: { key: 'a', value: { count: 42 } },
        },
        allowedCtx,
      ),
    ).toEqual({ type: 'omt:rpc:res', id: 'ok-set', ok: true, data: true });

    expect(
      await handleSandboxRpcRequest(
        { type: 'omt:rpc', id: 'ok-get', method: 'storage.get', params: { key: 'a' } },
        allowedCtx,
      ),
    ).toEqual({ type: 'omt:rpc:res', id: 'ok-get', ok: true, data: { count: 42 } });

    expect(
      await handleSandboxRpcRequest(
        {
          type: 'omt:rpc',
          id: 'ok-rm',
          method: 'storage.remove',
          params: { key: 'a' },
        },
        allowedCtx,
      ),
    ).toEqual({ type: 'omt:rpc:res', id: 'ok-rm', ok: true, data: true });

    expect(
      await handleSandboxRpcRequest(
        { type: 'omt:rpc', id: 'ok-get2', method: 'storage.get', params: { key: 'a' } },
        allowedCtx,
      ),
    ).toEqual({ type: 'omt:rpc:res', id: 'ok-get2', ok: true, data: null });

    await svc.set('inst-kv', 'b', 'val');
    expect(
      await handleSandboxRpcRequest(
        { type: 'omt:rpc', id: 'ok-clr', method: 'storage.clear' },
        allowedCtx,
      ),
    ).toEqual({ type: 'omt:rpc:res', id: 'ok-clr', ok: true, data: true });
    expect(await svc.get('inst-kv', 'b')).toBeNull();
  });

  it('proxies allowed fetch requests and maps storage/fetch/generic/unknown errors', async () => {
    const mockFetch: typeof fetch = vi.fn<typeof fetch>(
      async () =>
        new Response('zen output', {
          status: 200,
          statusText: 'OK',
          headers: { 'content-type': 'text/plain' },
        }),
    );

    const fetchOk = await handleSandboxRpcRequest(
      {
        type: 'omt:rpc',
        id: 'f-ok',
        method: 'fetch',
        params: { url: 'https://api.github.com/zen', method: 'GET' },
      },
      {
        instanceId: 'inst-f',
        permissions: { storage: false, domains: ['api.github.com'] },
        fetchImpl: mockFetch,
      },
    );
    expect(fetchOk).toMatchObject({
      ok: true,
      status: 200,
      body: 'zen output',
      data: {
        status: 200,
        statusText: 'OK',
        contentType: 'text/plain',
      },
    });

    // WidgetFetchError mapping (disallowed domain)
    const fetchErr = await handleSandboxRpcRequest(
      {
        type: 'omt:rpc',
        id: 'f-err',
        method: 'fetch',
        params: { url: 'https://evil.example/data', method: 'GET' },
      },
      {
        instanceId: 'inst-f',
        permissions: { storage: false, domains: ['api.github.com'] },
        fetchImpl: mockFetch,
      },
    );
    expect(fetchErr.ok).toBe(false);
    expect(fetchErr.error).toContain('DOMAIN_NOT_ALLOWED:');

    // WidgetStorageError mapping (invalid key)
    const { backend } = createMemoryBackend();
    const svc = createWidgetStorageService(backend);
    const storageErr = await handleSandboxRpcRequest(
      {
        type: 'omt:rpc',
        id: 's-err',
        method: 'storage.set',
        params: { key: 'k', value: undefined },
      },
      {
        instanceId: 'inst-f',
        permissions: { storage: true, domains: [] },
        storage: svc,
      },
    );
    expect(storageErr.ok).toBe(false);
    expect(storageErr.error).toContain('INVALID_VALUE:');

    // Generic Error mapping (truncated to 512 chars)
    const throwingStorage = {
      ...svc,
      get: vi.fn().mockRejectedValueOnce(new Error('X'.repeat(600))),
      remove: vi.fn().mockRejectedValueOnce('raw-string-failure'),
    };
    const genericErr = await handleSandboxRpcRequest(
      {
        type: 'omt:rpc',
        id: 'g-err',
        method: 'storage.get',
        params: { key: 'k' },
      },
      {
        instanceId: 'inst-f',
        permissions: { storage: true, domains: [] },
        storage: throwingStorage,
      },
    );
    expect(genericErr.ok).toBe(false);
    expect(genericErr.error).toHaveLength(512);

    const nonError = await handleSandboxRpcRequest(
      {
        type: 'omt:rpc',
        id: 'n-err',
        method: 'storage.remove',
        params: { key: 'k' },
      },
      {
        instanceId: 'inst-f',
        permissions: { storage: true, domains: [] },
        storage: throwingStorage,
      },
    );
    expect(nonError).toEqual({
      type: 'omt:rpc:res',
      id: 'n-err',
      ok: false,
      error: 'RPC failed',
    });

    // Unsupported method
    const unsupportedReq = JSON.parse(
      '{"type":"omt:rpc","id":"u-err","method":"shell.exec"}',
    ) as OmtRpcRequestMessage;
    const unsupported = await handleSandboxRpcRequest(unsupportedReq, {
      instanceId: 'inst-f',
      permissions: { storage: true, domains: [] },
      storage: svc,
    });
    expect(unsupported).toEqual({
      type: 'omt:rpc:res',
      id: 'u-err',
      ok: false,
      error: 'Unsupported RPC method.',
    });
  });
});

describe('protocol runtime validators (SLOP-P0-04)', () => {
  it('validates isOmtProtocolMessage guards', () => {
    expect(isOmtProtocolMessage(null)).toBe(false);
    expect(isOmtProtocolMessage('omt:ready')).toBe(false);
    expect(isOmtProtocolMessage([])).toBe(false);
    expect(isOmtProtocolMessage({ type: 123 })).toBe(false);
    expect(isOmtProtocolMessage({ type: 'other:msg' })).toBe(false);
    expect(isOmtProtocolMessage({ type: 'omt:ready' })).toBe(true);
  });

  it('parses and rejects Sandbox -> Host messages including prototype keys and schema errors', () => {
    expect(parseSandboxToHostMessage({ type: 'not-omt' })).toEqual({
      ok: false,
      error: 'Not an omt:* protocol message.',
    });

    const protoMsg = JSON.parse(
      '{"type":"omt:rpc","id":"1","method":"storage.set","params":{"key":"k","value":{"__proto__":{"polluted":true}}}}',
    );
    expect(parseSandboxToHostMessage(protoMsg)).toEqual({
      ok: false,
      error: 'Forbidden prototype key detected.',
    });

    const badKey = parseSandboxToHostMessage({
      type: 'omt:rpc',
      id: '1',
      method: 'storage.get',
      params: { key: 'invalid key with spaces!' },
    });
    expect(badKey.ok).toBe(false);
    if (!badKey.ok) {
      expect(badKey.error).toContain('params.key');
    }

    expect(parseSandboxToHostMessage({ type: 'omt:ready', sdkVersion: 1 }).ok).toBe(
      true,
    );
    expect(
      parseSandboxToHostMessage({ type: 'omt:rpc', id: 'c1', method: 'storage.clear' })
        .ok,
    ).toBe(true);
    expect(parseSandboxToHostMessage({ type: 'omt:ready', sdkVersion: 99 }).ok).toBe(
      false,
    );
  });

  it('parses and rejects Host -> Sandbox messages including forbidden config keys', () => {
    expect(parseHostToSandboxMessage(null)).toEqual({
      ok: false,
      error: 'Not an omt:* protocol message.',
    });

    const protoHost = JSON.parse('{"type":"omt:config","config":{"__proto__":"evil"}}');
    expect(parseHostToSandboxMessage(protoHost)).toEqual({
      ok: false,
      error: 'Forbidden prototype key detected.',
    });

    const badStatus = parseHostToSandboxMessage({
      type: 'omt:rpc:res',
      id: 'r1',
      ok: true,
      status: 999,
    });
    expect(badStatus.ok).toBe(false);
    if (!badStatus.ok) {
      expect(badStatus.error).toContain('status');
    }

    const okInit = parseHostToSandboxMessage({
      type: 'omt:init',
      instanceId: 'ow-1',
      size: { tileSize: '2x2', width: 320, height: 240 },
      locale: 'en-US',
      theme: {
        paradigm: 'zen-bento',
        mode: 'dark',
        tokens: { '--omt-bg': '#111111' },
      },
      config: { city: 'Tokyo', refresh: 60, enabled: true },
      lifecycle: { visible: true, reducedMotion: false },
    });
    expect(okInit.ok).toBe(true);

    const okConfig = parseHostToSandboxMessage({
      type: 'omt:config',
      config: { city: 'Osaka' },
    });
    expect(okConfig.ok).toBe(true);

    expect(
      parseHostToSandboxMessage({
        type: 'omt:config',
        config: { constructor: 'bad' },
      }),
    ).toEqual({
      ok: false,
      error: 'Forbidden prototype key detected.',
    });

    // Format issue without path (root-level variant error)
    const badVariant = parseHostToSandboxMessage({ type: 'omt:unknown' });
    expect(badVariant.ok).toBe(false);
  });
});
