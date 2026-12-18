import {
  type DeveloperOptions,
  evaluateSandboxPolicy,
  recordSandboxEvent,
} from '@/developer/schema';
import type { WidgetPermissions } from '@/marketplace/registry-schema';
import {
  proxyWidgetFetch,
  WidgetFetchError,
} from '@/widgets/sandbox/capabilities/widget-fetch-proxy';
import {
  defaultWidgetStorage,
  WidgetStorageError,
  type WidgetStorageService,
} from '@/widgets/sandbox/capabilities/widget-storage';
import type {
  OmtLifecycleMessage,
  OmtRpcRequestMessage,
  OmtRpcResponseMessage,
} from '@/widgets/sandbox/protocol';
import type { StoredWidgetPackFile } from '@/widgets/sandbox/widget-pack-storage';

export const WIDGET_SANDBOX_PATH = '/widget-sandbox.html';

export function getWidgetSandboxUrl(): string {
  try {
    const rt = (
      globalThis as unknown as {
        chrome?: { runtime?: { getURL?: (path: string) => string } };
      }
    ).chrome?.runtime;
    if (rt?.getURL) {
      return rt.getURL(WIDGET_SANDBOX_PATH);
    }
  } catch {
    // Web preview fallback
  }
  return WIDGET_SANDBOX_PATH;
}

export function postSandboxPackLoad(
  target: Window,
  entryFile: string,
  files: StoredWidgetPackFile[],
): void {
  const transferables: Transferable[] = [];
  const payloadFiles = files.map((file) => {
    const cloned = file.data.slice(0);
    transferables.push(cloned);
    return {
      path: file.path,
      mimeType: file.mimeType,
      buffer: cloned,
    };
  });

  target.postMessage(
    {
      type: 'omt:sandbox:load',
      entryFile,
      files: payloadFiles,
    },
    '*',
    transferables,
  );
}

export function getReducedMotionPreference(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function buildLifecycleMessage(
  visible: boolean,
  reducedMotion: boolean,
): OmtLifecycleMessage {
  return {
    type: 'omt:lifecycle',
    visible,
    reducedMotion,
  };
}

export interface SandboxRpcContext {
  instanceId: string;
  permissions: WidgetPermissions;
  storage?: WidgetStorageService;
  fetchImpl?: typeof fetch;
  developerOptions?: DeveloperOptions;
  sourceKind?: 'local-pack' | 'remote';
}

export async function handleSandboxRpcRequest(
  request: OmtRpcRequestMessage,
  ctx: SandboxRpcContext,
): Promise<OmtRpcResponseMessage> {
  const storage = ctx.storage ?? defaultWidgetStorage;

  if (ctx.developerOptions) {
    const policy = evaluateSandboxPolicy(
      ctx.developerOptions,
      ctx.sourceKind ?? 'local-pack',
    );
    if (!policy.allowed) {
      const reason = policy.reason ?? 'Sandbox execution blocked by Developer Options.';
      recordSandboxEvent({
        instanceId: ctx.instanceId,
        method: request.method,
        kind: 'violation',
        detail: reason,
      });
      return {
        type: 'omt:rpc:res',
        id: request.id,
        ok: false,
        error: reason,
      };
    }

    if (request.method.startsWith('storage.') && !policy.effectiveStorageRpc) {
      const detail = 'Storage RPC is disabled in Developer Options.';
      recordSandboxEvent({
        instanceId: ctx.instanceId,
        method: request.method,
        kind: 'violation',
        detail,
      });
      return { type: 'omt:rpc:res', id: request.id, ok: false, error: detail };
    }

    if (request.method === 'fetch' && !policy.effectiveNetworkProxy) {
      const detail = 'Network proxy RPC is disabled in Developer Options.';
      recordSandboxEvent({
        instanceId: ctx.instanceId,
        method: request.method,
        kind: 'violation',
        detail,
      });
      return { type: 'omt:rpc:res', id: request.id, ok: false, error: detail };
    }
  }

  try {
    if (request.method === 'storage.get') {
      if (!ctx.permissions.storage) {
        return {
          type: 'omt:rpc:res',
          id: request.id,
          ok: false,
          error: 'Storage permission is not granted in manifest.permissions.',
        };
      }
      const data = await storage.get(ctx.instanceId, request.params.key);
      return { type: 'omt:rpc:res', id: request.id, ok: true, data };
    }

    if (request.method === 'storage.set') {
      if (!ctx.permissions.storage) {
        return {
          type: 'omt:rpc:res',
          id: request.id,
          ok: false,
          error: 'Storage permission is not granted in manifest.permissions.',
        };
      }
      await storage.set(ctx.instanceId, request.params.key, request.params.value);
      return { type: 'omt:rpc:res', id: request.id, ok: true, data: true };
    }

    if (request.method === 'storage.remove') {
      if (!ctx.permissions.storage) {
        return {
          type: 'omt:rpc:res',
          id: request.id,
          ok: false,
          error: 'Storage permission is not granted in manifest.permissions.',
        };
      }
      await storage.remove(ctx.instanceId, request.params.key);
      return { type: 'omt:rpc:res', id: request.id, ok: true, data: true };
    }

    if (request.method === 'storage.clear') {
      if (!ctx.permissions.storage) {
        return {
          type: 'omt:rpc:res',
          id: request.id,
          ok: false,
          error: 'Storage permission is not granted in manifest.permissions.',
        };
      }
      await storage.clear(ctx.instanceId);
      return { type: 'omt:rpc:res', id: request.id, ok: true, data: true };
    }

    if (request.method === 'fetch') {
      const response = await proxyWidgetFetch(
        {
          url: request.params.url,
          method: request.params.method,
          headers: request.params.headers,
          timeoutMs: request.params.timeoutMs,
        },
        {
          allowedDomains: ctx.permissions.domains,
          fetchImpl: ctx.fetchImpl,
        },
      );
      return {
        type: 'omt:rpc:res',
        id: request.id,
        ok: true,
        status: response.status,
        headers: response.headers,
        body: response.body,
        data: {
          status: response.status,
          statusText: response.statusText,
          contentType: response.contentType,
        },
      };
    }

    return {
      type: 'omt:rpc:res',
      id: (request as { id: string }).id,
      ok: false,
      error: 'Unsupported RPC method.',
    };
  } catch (err) {
    if (err instanceof WidgetStorageError || err instanceof WidgetFetchError) {
      return {
        type: 'omt:rpc:res',
        id: request.id,
        ok: false,
        error: `${err.code}: ${err.message}`.slice(0, 512),
      };
    }
    return {
      type: 'omt:rpc:res',
      id: request.id,
      ok: false,
      error: (err instanceof Error ? err.message : 'RPC failed').slice(0, 512),
    };
  }
}
