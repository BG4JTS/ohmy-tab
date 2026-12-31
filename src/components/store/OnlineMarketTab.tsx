import { ArrowClockwise, Code, MagnifyingGlass, Package } from '@phosphor-icons/react';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { OnlineMarketCard } from '@/components/store/OnlineMarketCard';
import { WidgetStoreTab } from '@/components/store/WidgetStoreTab';
import { useI18n } from '@/i18n/use-i18n';
import {
  type OtaSyncSummary,
  readCachedOtaState,
  syncOtaContent,
} from '@/marketplace/ota-manager';
import {
  fetchFederatedCatalogs,
  fetchRegistryCatalog,
  type RegistryFetchResult,
} from '@/marketplace/registry-client';
import type {
  SandboxedWidgetManifest,
  WidgetCategory,
} from '@/marketplace/registry-schema';
import type { WidgetTileSize } from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Badge, Button, IconButton } from '@/ui';
import {
  type DeclarativeWidgetSpec,
  resolveLocaleText,
} from '@/widgets/declarative/schema';

const LazyCustomOnlineInstaller = lazy(() =>
  import('@/components/store/CustomOnlineInstaller').then((m) => ({
    default: m.CustomOnlineInstaller,
  })),
);
const LazyWidgetConsentModal = lazy(() =>
  import('@/components/store/WidgetConsentModal').then((m) => ({
    default: m.WidgetConsentModal,
  })),
);

interface OnlineMarketTabProps {
  search: string;
  onInstallDeclarative?: (spec: DeclarativeWidgetSpec, size?: WidgetTileSize) => void;
  onInstallOnline: (manifest: SandboxedWidgetManifest, size?: WidgetTileSize) => void;
  onEditSpec?: (spec: DeclarativeWidgetSpec) => void;
  justAddedId: string | null;
}

const CATEGORY_OPTIONS: Array<{
  id: 'all' | WidgetCategory;
  en: string;
  zh: string;
}> = [
  { id: 'all', en: 'All', zh: '全部' },
  { id: 'productivity', en: 'Focus', zh: '效率' },
  { id: 'developer', en: 'Dev', zh: '开发' },
  { id: 'time', en: 'Time', zh: '时间' },
  { id: 'reading', en: 'Reading', zh: '阅读' },
  { id: 'finance', en: 'Finance', zh: '金融' },
  { id: 'creative', en: 'Creative', zh: '创意' },
];

export function OnlineMarketTab({
  search,
  onInstallDeclarative,
  onInstallOnline,
  onEditSpec,
  justAddedId,
}: OnlineMarketTabProps) {
  const { resolvedLocale } = useI18n('store');
  const isZh = resolvedLocale === 'zh-CN';
  const isStoreBuild =
    typeof __OMT_STORE_BUILD__ !== 'undefined' && __OMT_STORE_BUILD__;

  const registryBaseUrl = useSettingsStore((s) => s.registryBaseUrl);
  const federatedUrls = useSettingsStore((s) => s.ecosystem.federatedCatalogUrls);
  const developerEnabled = useSettingsStore((s) => s.developer.enabled);
  const desktopItems = useSettingsStore((s) => s.layout.desktopItems);

  const [result, setResult] = useState<RegistryFetchResult | null>(null);
  const [otaSummary, setOtaSummary] = useState<OtaSyncSummary | null>(() => {
    const cached = readCachedOtaState();
    return cached
      ? {
          status: 'cached',
          revision: cached.revision,
          lastSyncedAt: cached.syncedAt,
          addedWidgetIds: [],
          updatedWidgetIds: [],
          presetsUpdated: false,
          runtimeConfigUpdated: false,
          sourceUrl: cached.sourceUrl,
        }
      : null;
  });
  const [federatedSpecs, setFederatedSpecs] = useState<DeclarativeWidgetSpec[]>([]);
  const [loading, setLoading] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'all' | WidgetCategory>('all');
  const [selectedSizes, setSelectedSizes] = useState<Record<string, WidgetTileSize>>(
    {},
  );
  const [pendingConsent, setPendingConsent] = useState<{
    manifest: SandboxedWidgetManifest;
    size: WidgetTileSize;
  } | null>(null);
  const [customMode, setCustomMode] = useState<'none' | 'local-pack' | 'json'>('none');

  const loadCatalog = useCallback(
    async (force = false) => {
      setLoading(true);
      try {
        const ota = await syncOtaContent({ registryBaseUrl, forceRefresh: force });
        setOtaSummary(ota);
        const shouldForceCatalog = force && ota.status === 'error';
        const [res, fed] = await Promise.all([
          fetchRegistryCatalog({
            registryBaseUrl,
            forceRefresh: shouldForceCatalog,
          }),
          federatedUrls.length > 0
            ? fetchFederatedCatalogs(federatedUrls)
            : Promise.resolve([]),
        ]);
        setResult(res);
        setFederatedSpecs(fed);
      } finally {
        setLoading(false);
      }
    },
    [registryBaseUrl, federatedUrls],
  );

  useEffect(() => {
    void loadCatalog(false);
  }, [loadCatalog]);

  const declCounts = new Map<string, number>();
  const sandboxCounts = new Map<string, number>();
  for (const item of desktopItems) {
    if (item.kind === 'declarative') {
      declCounts.set(item.widgetId, (declCounts.get(item.widgetId) ?? 0) + 1);
    } else if (item.kind === 'sandbox-js') {
      sandboxCounts.set(
        item.manifest.id,
        (sandboxCounts.get(item.manifest.id) ?? 0) + 1,
      );
    }
  }

  const needle = search.trim().toLowerCase();
  const allDeclarative = [...(result?.declarativeWidgets ?? []), ...federatedSpecs];
  const filteredDeclarative = allDeclarative.filter((spec) => {
    if (categoryFilter !== 'all' && spec.category !== categoryFilter) return false;
    if (!needle) return true;
    const title = resolveLocaleText(spec.name, resolvedLocale, spec.id).toLowerCase();
    const desc = resolveLocaleText(spec.description, resolvedLocale, '').toLowerCase();
    return title.includes(needle) || desc.includes(needle) || spec.id.includes(needle);
  });

  const sandboxWidgets = isStoreBuild
    ? []
    : (result?.catalog.widgets ?? []).filter((w) => {
        if (categoryFilter !== 'all' && w.category !== categoryFilter) return false;
        if (!needle) return true;
        return (
          w.name.en.toLowerCase().includes(needle) ||
          w.name.zh.toLowerCase().includes(needle) ||
          w.description.en.toLowerCase().includes(needle) ||
          w.description.zh.toLowerCase().includes(needle)
        );
      });

  const handleSandboxInstall = (
    manifest: SandboxedWidgetManifest,
    chosenSize?: WidgetTileSize,
  ) => {
    const size = chosenSize ?? manifest.defaultSize;
    if (manifest.source.kind === 'remote' || manifest.permissions.domains.length > 0) {
      setPendingConsent({ manifest, size });
      return;
    }
    onInstallOnline(manifest, size);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORY_OPTIONS.map((cat) => (
            <button
              key={cat.id}
              type="button"
              aria-pressed={categoryFilter === cat.id}
              onClick={() => setCategoryFilter(cat.id)}
              className={`omt-btn px-2.5 py-1 text-[11px] font-medium ${
                categoryFilter === cat.id ? 'omt-btn-tonal' : 'omt-btn-ghost'
              }`}
              style={{ borderRadius: 'var(--omt-radius-pill)' }}
            >
              {isZh ? cat.zh : cat.en}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {result ? (
            <Badge tone="secondary">
              {result.source === 'remote'
                ? 'Registry v3'
                : result.source === 'cache'
                  ? isZh
                    ? '本地缓存'
                    : 'Cached'
                  : isZh
                    ? '离线内置'
                    : 'Offline'}
            </Badge>
          ) : null}

          {otaSummary && otaSummary.revision > 0 ? (
            <Badge tone="primary" className="tabular-nums">
              {`OTA r${otaSummary.revision}`}
            </Badge>
          ) : null}

          {!isStoreBuild ? (
            <>
              <Button
                size="sm"
                pill
                variant={customMode === 'local-pack' ? 'primary' : 'secondary'}
                onClick={() =>
                  setCustomMode((cur) => (cur === 'local-pack' ? 'none' : 'local-pack'))
                }
              >
                <Package size={13} aria-hidden="true" />
                <span>{isZh ? '+ 本地 JS 包' : '+ Local Pack'}</span>
              </Button>

              <Button
                size="sm"
                pill
                variant={customMode === 'json' ? 'primary' : 'secondary'}
                onClick={() =>
                  setCustomMode((cur) => (cur === 'json' ? 'none' : 'json'))
                }
              >
                <Code size={13} aria-hidden="true" />
                <span>+ Manifest</span>
              </Button>
            </>
          ) : null}

          <IconButton
            size="sm"
            pill
            variant="tonal"
            disabled={loading}
            aria-label={isZh ? '检查内容更新（OTA）' : 'Check OTA content updates'}
            onClick={() => void loadCatalog(true)}
          >
            <ArrowClockwise size={14} aria-hidden="true" />
          </IconButton>
        </div>
      </div>

      {otaSummary &&
      (otaSummary.status === 'updated' ||
        otaSummary.status === 'up-to-date' ||
        otaSummary.status === 'error') ? (
        <p
          role="status"
          className="text-[11px]"
          style={{
            color:
              otaSummary.status === 'error'
                ? 'var(--omt-danger)'
                : 'var(--omt-on-surface-variant)',
          }}
        >
          {otaSummary.status === 'updated'
            ? isZh
              ? `OTA 已同步至 r${otaSummary.revision}（新增 ${otaSummary.addedWidgetIds.length} · 更新 ${otaSummary.updatedWidgetIds.length}）`
              : `OTA synced r${otaSummary.revision} (+${otaSummary.addedWidgetIds.length} added · ${otaSummary.updatedWidgetIds.length} updated)`
            : otaSummary.status === 'error'
              ? isZh
                ? 'OTA 探测失败，请检查网络或自定义镜像地址后重试。'
                : 'OTA check failed. Check your network or custom registry URL.'
              : isZh
                ? `内容包已是最新（r${otaSummary.revision}）`
                : `Content pack is up to date (r${otaSummary.revision})`}
        </p>
      ) : null}

      {!isStoreBuild && customMode !== 'none' ? (
        <Suspense fallback={null}>
          <LazyCustomOnlineInstaller
            mode={customMode}
            isZh={isZh}
            onInstall={(manifest) => handleSandboxInstall(manifest)}
            onDone={() => setCustomMode('none')}
          />
        </Suspense>
      ) : null}

      {filteredDeclarative.length > 0 ? (
        <WidgetStoreTab
          specs={filteredDeclarative}
          customIds={new Set()}
          widgetCounts={declCounts}
          selectedSizes={selectedSizes}
          justAddedId={justAddedId}
          onSelectSize={(id, sz) => setSelectedSizes((prev) => ({ ...prev, [id]: sz }))}
          onInstallSpec={(spec, sz) => onInstallDeclarative?.(spec, sz)}
          onEditSpec={(spec) => onEditSpec?.(spec)}
        />
      ) : null}

      {sandboxWidgets.length > 0 ? (
        <div className="flex flex-col gap-2 pt-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider opacity-70">
            {isZh ? '开发者 JS 沙箱示例' : 'Developer JS Sandbox Examples'}
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {sandboxWidgets.map((widget) => (
              <OnlineMarketCard
                key={widget.id}
                widget={widget}
                isZh={isZh}
                installedCount={sandboxCounts.get(widget.id) ?? 0}
                justAdded={justAddedId === widget.id}
                chosenSize={selectedSizes[widget.id] ?? widget.defaultSize}
                developerEnabled={developerEnabled}
                onSelectSize={(widgetId, sz) =>
                  setSelectedSizes((prev) => ({ ...prev, [widgetId]: sz }))
                }
                onInstall={handleSandboxInstall}
              />
            ))}
          </div>
        </div>
      ) : null}

      {filteredDeclarative.length === 0 && sandboxWidgets.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center gap-2 py-12 text-center text-xs"
          style={{ color: 'var(--omt-on-surface-variant)' }}
        >
          <MagnifyingGlass size={24} className="opacity-45" aria-hidden="true" />
          <p>
            {isZh
              ? '没有找到匹配的线上小组件。'
              : 'No matching marketplace widgets found.'}
          </p>
        </div>
      ) : null}

      {pendingConsent ? (
        <Suspense fallback={null}>
          <LazyWidgetConsentModal
            manifest={pendingConsent.manifest}
            isZh={isZh}
            onCancel={() => setPendingConsent(null)}
            onConfirm={(manifest) => {
              onInstallOnline(manifest, pendingConsent.size);
              setPendingConsent(null);
            }}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
