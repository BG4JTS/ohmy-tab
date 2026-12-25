import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  isSafeHttpsUrl,
  type SandboxedWidgetManifest,
} from '@/marketplace/registry-schema';
import type { WidgetInstanceConfig, WidgetTileSize } from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import {
  buildLifecycleMessage,
  getReducedMotionPreference,
  getWidgetSandboxUrl,
  handleSandboxRpcRequest,
  postSandboxPackLoad,
} from '@/widgets/sandbox/host-bridge';
import {
  type OmtConfigMessage,
  type OmtInitMessage,
  type OmtResizeMessage,
  parseSandboxToHostMessage,
} from '@/widgets/sandbox/protocol';
import {
  extractSandboxThemePayload,
  registerSandboxThemeTarget,
} from '@/widgets/sandbox/theme-bridge';
import { buildResolvedWidgetConfig } from '@/widgets/sandbox/WidgetConfigModal';
import {
  LOCAL_WIDGET_PACK_UPDATED_EVENT,
  loadLocalWidgetPackFiles,
} from '@/widgets/sandbox/widget-pack-storage';

const LOAD_TIMEOUT_MS = 12_000;

export interface UseWidgetSandboxRuntimeParams {
  manifest: SandboxedWidgetManifest;
  instanceId: string;
  size: WidgetTileSize;
  resolvedLocale: 'zh-CN' | 'en-US';
  instanceConfig?: WidgetInstanceConfig;
}

export function useWidgetSandboxRuntime({
  manifest,
  instanceId,
  size,
  resolvedLocale,
  instanceConfig,
}: UseWidgetSandboxRuntimeParams) {
  const isZh = resolvedLocale === 'zh-CN';
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const sandboxReadyRef = useRef(false);
  const rpcEpochRef = useRef(0);

  const [loading, setLoading] = useState(true);
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const resolvedConfig = useMemo(
    () => buildResolvedWidgetConfig(manifest.configSchema, instanceConfig),
    [manifest.configSchema, instanceConfig],
  );
  const resolvedConfigRef = useRef(resolvedConfig);
  resolvedConfigRef.current = resolvedConfig;

  const isLocalPack = manifest.source.kind === 'local-pack';
  const remoteUrl =
    manifest.source.kind === 'remote' && isSafeHttpsUrl(manifest.source.entryUrl)
      ? manifest.source.entryUrl
      : null;
  const iframeSrc = isLocalPack ? getWidgetSandboxUrl() : remoteUrl;
  const remoteHostname = remoteUrl ? new URL(remoteUrl).hostname : null;

  const postToIframe = useCallback((message: unknown) => {
    try {
      iframeRef.current?.contentWindow?.postMessage(message, '*');
    } catch {
      // Ignore disconnected iframe
    }
  }, []);

  const loadLocalPackIntoSandbox = useCallback(async () => {
    if (manifest.source.kind !== 'local-pack') return;
    const target = iframeRef.current?.contentWindow;
    if (!target) return;
    const files = await loadLocalWidgetPackFiles(manifest.source.packId);
    if (!files || files.length === 0) {
      setLoading(false);
      setFallbackReason(
        isZh
          ? '未找到本地控件包文件，请重新导入。'
          : 'Local widget pack files were not found. Please re-import the pack.',
      );
      return;
    }
    rpcEpochRef.current += 1;
    postSandboxPackLoad(target, manifest.source.entryFile, files);
  }, [isZh, manifest.source]);

  const sendInitPayload = useCallback(() => {
    const rect = stageContainerRef.current?.getBoundingClientRect();
    const initMsg: OmtInitMessage = {
      type: 'omt:init',
      instanceId,
      size: {
        tileSize: size,
        width: Math.round(rect?.width ?? 0),
        height: Math.round(rect?.height ?? 0),
      },
      locale: resolvedLocale,
      theme: extractSandboxThemePayload(),
      config: resolvedConfigRef.current,
      lifecycle: {
        visible: typeof document !== 'undefined' ? !document.hidden : true,
        reducedMotion: getReducedMotionPreference(),
      },
    };
    postToIframe(initMsg);
  }, [instanceId, postToIframe, resolvedLocale, size]);

  // Timeout watchdog for unresponsive remote/local sandboxes
  useEffect(() => {
    void reloadNonce;
    if (!iframeSrc || fallbackReason) return;
    setLoading(true);
    const timer = setTimeout(() => {
      setLoading((stillLoading) => {
        if (stillLoading) {
          setFallbackReason(
            isZh
              ? '控件加载超时，目标站点可能设置了 X-Frame-Options 或网络不可达。'
              : 'Widget timed out. The remote site may block framing (X-Frame-Options) or be unreachable.',
          );
        }
        return false;
      });
    }, LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [fallbackReason, iframeSrc, isZh, reloadNonce]);

  // Listen for postMessage from this iframe (ready + RPC + local sandbox loader)
  useEffect(() => {
    let cancelled = false;
    const onMessage = (event: MessageEvent) => {
      const win = iframeRef.current?.contentWindow;
      if (!win || event.source !== win) return;
      const raw = event.data;
      if (!raw || typeof raw !== 'object') return;

      const msgType = (raw as { type?: unknown }).type;
      if (msgType === 'omt:sandbox:ready' && isLocalPack) {
        sandboxReadyRef.current = true;
        void loadLocalPackIntoSandbox();
        return;
      }
      if (msgType === 'omt:sandbox:error') {
        const msg = (raw as { message?: unknown }).message;
        setLoading(false);
        setFallbackReason(
          typeof msg === 'string' && msg.length > 0
            ? msg
            : isZh
              ? '本地控件沙箱加载失败。'
              : 'Local widget sandbox failed to load.',
        );
        return;
      }

      const parsed = parseSandboxToHostMessage(raw);
      if (!parsed.ok) return;

      if (parsed.data.type === 'omt:ready') {
        setLoading(false);
        setFallbackReason(null);
        sendInitPayload();
        return;
      }

      if (parsed.data.type === 'omt:rpc') {
        const sourceWin = win;
        const requestEpoch = rpcEpochRef.current;
        void handleSandboxRpcRequest(parsed.data, {
          instanceId,
          permissions: manifest.permissions,
          developerOptions: useSettingsStore.getState().developer,
          sourceKind: manifest.source.kind,
        }).then((response) => {
          if (
            cancelled ||
            rpcEpochRef.current !== requestEpoch ||
            iframeRef.current?.contentWindow !== sourceWin
          ) {
            return;
          }
          postToIframe(response);
        });
      }
    };

    window.addEventListener('message', onMessage);
    return () => {
      cancelled = true;
      window.removeEventListener('message', onMessage);
    };
  }, [
    instanceId,
    isLocalPack,
    isZh,
    loadLocalPackIntoSandbox,
    manifest.permissions,
    manifest.source.kind,
    postToIframe,
    sendInitPayload,
  ]);

  // Reload local pack when developer triggers reload in store UI
  useEffect(() => {
    if (manifest.source.kind !== 'local-pack') return;
    const packId = manifest.source.packId;
    const onPackUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent<{ packId?: string }>).detail;
      if (detail?.packId !== packId) return;
      rpcEpochRef.current += 1;
      setFallbackReason(null);
      setLoading(true);
      if (sandboxReadyRef.current) {
        void loadLocalPackIntoSandbox();
      } else {
        setReloadNonce((n) => n + 1);
      }
    };
    window.addEventListener(LOCAL_WIDGET_PACK_UPDATED_EVENT, onPackUpdated);
    return () =>
      window.removeEventListener(LOCAL_WIDGET_PACK_UPDATED_EVENT, onPackUpdated);
  }, [loadLocalPackIntoSandbox, manifest.source]);

  // Register real-time theme broadcast target
  useEffect(() => {
    return registerSandboxThemeTarget({
      postTheme: (msg) => postToIframe(msg),
    });
  }, [postToIframe]);

  // Observe container size & notify sandbox via omt:resize
  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el) return;
    const emitSize = (width: number, height: number) => {
      const msg: OmtResizeMessage = {
        type: 'omt:resize',
        payload: {
          tileSize: size,
          width: Math.round(width),
          height: Math.round(height),
        },
      };
      postToIframe(msg);
    };

    const rect = el.getBoundingClientRect();
    emitSize(rect.width, rect.height);

    if (typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      emitSize(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [postToIframe, size]);

  // Broadcast visibilitychange & prefers-reduced-motion lifecycle updates
  useEffect(() => {
    const emitLifecycle = () => {
      const visible = typeof document !== 'undefined' ? !document.hidden : true;
      const reducedMotion = getReducedMotionPreference();
      postToIframe(buildLifecycleMessage(visible, reducedMotion));
    };

    document.addEventListener('visibilitychange', emitLifecycle);
    const mq =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    mq?.addEventListener?.('change', emitLifecycle);
    return () => {
      document.removeEventListener('visibilitychange', emitLifecycle);
      mq?.removeEventListener?.('change', emitLifecycle);
    };
  }, [postToIframe]);

  const postConfigUpdate = useCallback(
    (next: WidgetInstanceConfig) => {
      const msg: OmtConfigMessage = { type: 'omt:config', config: next };
      postToIframe(msg);
    },
    [postToIframe],
  );

  const handleRetry = useCallback(() => {
    rpcEpochRef.current += 1;
    sandboxReadyRef.current = false;
    setFallbackReason(null);
    setLoading(true);
    setReloadNonce((n) => n + 1);
  }, []);

  const handleIframeLoad = useCallback(() => {
    if (!isLocalPack) {
      setLoading(false);
    }
  }, [isLocalPack]);

  const handleIframeError = useCallback(() => {
    setLoading(false);
    setFallbackReason(
      isZh
        ? '控件页面加载失败，可能被目标站点的安全策略拒绝嵌入。'
        : 'Failed to load widget frame. The remote host may block embedding.',
    );
  }, [isZh]);

  return {
    iframeRef,
    stageContainerRef,
    isLocalPack,
    remoteUrl,
    remoteHostname,
    iframeSrc,
    loading,
    fallbackReason,
    reloadNonce,
    resolvedConfig,
    postConfigUpdate,
    handleRetry,
    handleIframeLoad,
    handleIframeError,
  };
}
