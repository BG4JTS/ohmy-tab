import {
  ArrowClockwise,
  Key,
  SlidersHorizontal,
  WarningCircle,
} from '@phosphor-icons/react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { browser } from 'wxt/browser';
import { useI18n } from '@/i18n/use-i18n';
import type { WidgetSurfaceStyle } from '@/marketplace/registry-schema';
import type {
  DeclarativeWidgetSource,
  WidgetInstanceConfig,
  WidgetTileSize,
} from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Button, IconButton } from '@/ui';
import { buildResolvedWidgetConfig } from '@/widgets/sandbox/widget-config';
import { renderDeclarativeNode } from './blocks/BlockRenderer';
import { resolveDeclarativeSpecById } from './core-blueprints';
import {
  readDeclarativeKv,
  resolveAllDeclarativeSources,
  writeDeclarativeKv,
} from './data-pipeline';
import { type ExprContext, interpolateTemplate } from './expr-engine';
import {
  type ActionRef,
  type DeclarativeWidgetSpec,
  resolveLocaleText,
} from './schema';

const LazyWidgetConfigModal = lazy(() =>
  import('@/widgets/sandbox/WidgetConfigModal').then((m) => ({
    default: m.WidgetConfigModal,
  })),
);

export interface DeclarativeWidgetHostProps {
  itemId: string;
  widgetId: string;
  size: WidgetTileSize;
  source?: DeclarativeWidgetSource;
  surfaceStyle?: WidgetSurfaceStyle;
  instanceConfig?: WidgetInstanceConfig;
  specOverride?: DeclarativeWidgetSpec;
  editMode?: boolean;
  previewMode?: boolean;
}

export function DeclarativeWidgetHost({
  itemId,
  widgetId,
  source = 'builtin',
  surfaceStyle,
  instanceConfig,
  specOverride,
  editMode = false,
  previewMode = false,
}: DeclarativeWidgetHostProps) {
  const { resolvedLocale } = useI18n('widgets');
  const isZh = resolvedLocale === 'zh-CN';
  const ecosystem = useSettingsStore((s) => s.ecosystem);
  const updateDesktopWidgetConfig = useSettingsStore(
    (s) => s.updateDesktopWidgetConfig,
  );

  const [sourceData, setSourceData] = useState<Record<string, unknown>>({});
  const [sourceErrors, setSourceErrors] = useState<Record<string, string>>({});
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [otaRev, setOtaRev] = useState(0);
  const [configOpen, setConfigOpen] = useState(false);

  const spec = useMemo(() => {
    void otaRev;
    return specOverride ?? resolveDeclarativeSpecById(widgetId);
  }, [specOverride, widgetId, otaRev]);

  useEffect(() => {
    if (previewMode || specOverride || typeof window === 'undefined') return;
    const onOta = () => setOtaRev((r) => r + 1);
    window.addEventListener('omt:ota-updated', onOta);
    return () => window.removeEventListener('omt:ota-updated', onOta);
  }, [previewMode, specOverride]);

  const resolvedConfig = useMemo(
    () =>
      spec
        ? buildResolvedWidgetConfig(spec.configSchema, instanceConfig)
        : (instanceConfig ?? {}),
    [spec, instanceConfig],
  );

  const loadSources = useCallback(
    async (forceRefresh = false) => {
      if (!spec) return;
      const res = await resolveAllDeclarativeSources(spec, {
        instanceId: itemId,
        isUserAuthored: source === 'custom',
        permissions: spec.permissions,
        ecosystem,
        config: resolvedConfig,
        forceRefresh,
      });
      setSourceData(res.data);
      setSourceErrors(res.errors);
    },
    [spec, itemId, source, ecosystem, resolvedConfig],
  );

  useEffect(() => {
    void refreshNonce;
    void loadSources(refreshNonce > 0);
  }, [loadSources, refreshNonce]);

  const handleKvMutate = useCallback(
    (key: string, updater: (prev: unknown) => unknown) => {
      const kv = readDeclarativeKv(itemId);
      const nextVal = updater(kv[key]);
      writeDeclarativeKv(itemId, { ...kv, [key]: nextVal });
      setSourceData((prev) => ({ ...prev, [key]: nextVal }));
    },
    [itemId],
  );

  const handleAction = useCallback(
    (actionRef: ActionRef | undefined, ctx: ExprContext) => {
      if (!actionRef || !spec || previewMode) return;
      const action =
        typeof actionRef === 'string' ? spec.actions[actionRef] : actionRef;
      if (!action) return;

      switch (action.type) {
        case 'open-url': {
          const url = interpolateTemplate(action.url, ctx);
          if (/^https?:\/\//i.test(url)) {
            window.open(url, '_blank', 'noopener,noreferrer');
          }
          break;
        }
        case 'copy-text':
          void navigator.clipboard
            ?.writeText?.(interpolateTemplate(action.text, ctx))
            .catch(() => {});
          break;
        case 'refresh':
          setRefreshNonce((n) => n + 1);
          break;
        case 'kv-set':
          handleKvMutate(action.key, () => action.value);
          break;
        case 'kv-toggle':
          handleKvMutate(action.key, (prev) => !prev);
          break;
        case 'kv-append':
          handleKvMutate(action.key, (prev) => {
            const arr = Array.isArray(prev) ? prev : [];
            return [...arr, action.item].slice(0, action.maxItems);
          });
          break;
        case 'kv-remove':
          handleKvMutate(action.key, (prev) =>
            Array.isArray(prev)
              ? prev.filter(
                  (it) =>
                    !(
                      it &&
                      typeof it === 'object' &&
                      (it as { id?: string }).id === action.itemId
                    ),
                )
              : prev,
          );
          break;
        case 'kv-cycle': {
          const pool =
            action.items && action.items.length > 0
              ? action.items
              : action.itemsTemplate
                ? interpolateTemplate(action.itemsTemplate, ctx)
                    .split(/[,，|]/)
                    .map((s) => s.trim())
                    .filter(Boolean)
                : [];
          if (pool.length === 0) break;
          handleKvMutate(action.key, (prev) => {
            const current = prev !== undefined ? prev : ctx.data?.[action.key];
            const curIdx = pool.findIndex((it) => String(it) === String(current));
            const nextIdx =
              curIdx === -1 ? 0 : (curIdx + (action.step ?? 1)) % pool.length;
            return pool[nextIdx];
          });
          break;
        }
        case 'kv-random-pick': {
          const pool =
            action.items && action.items.length > 0
              ? action.items
              : action.itemsTemplate
                ? interpolateTemplate(action.itemsTemplate, ctx)
                    .split(/[,，|]/)
                    .map((s) => s.trim())
                    .filter(Boolean)
                : [];
          if (pool.length === 0) break;
          handleKvMutate(action.key, (prev) => {
            if (pool.length === 1) return pool[0];
            const candidates =
              action.avoidRepeat !== false
                ? pool.filter((it) => String(it) !== String(prev))
                : pool;
            const list = candidates.length > 0 ? candidates : pool;
            return list[Math.floor(Math.random() * list.length)];
          });
          break;
        }
        case 'open-config':
          setConfigOpen(true);
          break;
      }
    },
    [spec, previewMode, handleKvMutate],
  );

  if (!spec) {
    return (
      <section
        data-omt-part="widget-card"
        data-omt-item-id={itemId}
        data-omt-widget={widgetId}
        className="omt-card omt-decl-root items-center justify-center text-center"
      >
        <WarningCircle
          size={20}
          style={{ color: 'var(--omt-danger)' }}
          aria-hidden="true"
        />
        <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
          {isZh
            ? `未找到组件蓝图: ${widgetId}`
            : `Widget blueprint not found: ${widgetId}`}
        </p>
      </section>
    );
  }

  const title = resolveLocaleText(spec.name, resolvedLocale, spec.id);
  const effectiveSurface = surfaceStyle ?? spec.surfaceStyle ?? 'card';
  const rootCtx: ExprContext = {
    data: sourceData,
    config: resolvedConfig,
    meta: { title },
  };
  const errorMessages = Object.values(sourceErrors);
  const missingBrowserPerm = Object.entries(spec.sources).find(([name, src]) => {
    if (src.type !== 'browser') return false;
    const val = sourceData[name] as { granted?: boolean } | undefined;
    return val && val.granted === false;
  });

  const handleRequestBrowserPerm = async (api: 'bookmarks' | 'topSites') => {
    try {
      const granted = await browser.permissions?.request?.({ permissions: [api] });
      if (granted) setRefreshNonce((n) => n + 1);
    } catch {
      // ignore
    }
  };

  return (
    <>
      <section
        aria-label={title}
        data-omt-part="widget-card"
        data-omt-item-id={itemId}
        data-omt-widget={spec.id}
        data-surface-style={effectiveSurface}
        className={`${effectiveSurface === 'card' ? 'omt-card' : ''} omt-decl-root relative`}
      >
        {renderDeclarativeNode(spec.layout, rootCtx, 'root', {
          instanceId: itemId,
          onAction: handleAction,
          onKvMutate: handleKvMutate,
        })}

        {missingBrowserPerm && !previewMode ? (
          <div className="flex items-center justify-center pt-1">
            <Button
              size="sm"
              variant="tonal"
              pill
              onClick={() => {
                const src = missingBrowserPerm[1];
                if (src.type === 'browser') void handleRequestBrowserPerm(src.api);
              }}
            >
              <Key size={12} aria-hidden="true" />
              {isZh ? '授权访问' : 'Grant Permission'}
            </Button>
          </div>
        ) : null}

        {errorMessages.length > 0 && !previewMode ? (
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span
              className="truncate"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {isZh ? '离线/缓存回退' : 'Offline / Fallback'}
            </span>
            <IconButton
              size="sm"
              aria-label={isZh ? '重试' : 'Retry'}
              onClick={() => setRefreshNonce((n) => n + 1)}
            >
              <ArrowClockwise size={11} aria-hidden="true" />
            </IconButton>
          </div>
        ) : null}

        {spec.configSchema.length > 0 && !editMode && !previewMode ? (
          <IconButton
            onClick={() => setConfigOpen(true)}
            aria-label={isZh ? `配置 ${title}` : `Configure ${title}`}
            variant="ghost"
            size="sm"
            pill
            className="absolute right-2 bottom-2 opacity-60 hover:opacity-100"
          >
            <SlidersHorizontal size={13} aria-hidden="true" />
          </IconButton>
        ) : null}
      </section>

      {spec.configSchema.length > 0 && !previewMode && configOpen ? (
        <Suspense fallback={null}>
          <LazyWidgetConfigModal
            open={configOpen}
            onClose={() => setConfigOpen(false)}
            title={title}
            isZh={isZh}
            schema={spec.configSchema}
            initialValues={resolvedConfig}
            onSave={(next) => updateDesktopWidgetConfig(itemId, next)}
          />
        </Suspense>
      ) : null}
    </>
  );
}
