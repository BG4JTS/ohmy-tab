import { ArrowClockwise, Code, MagnifyingGlass, Package } from '@phosphor-icons/react';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { OnlineMarketCard } from '@/components/store/OnlineMarketCard';
import { useI18n } from '@/i18n/use-i18n';
import {
  fetchRegistryCatalog,
  type RegistryFetchResult,
} from '@/marketplace/registry-client';
import type {
  SandboxedWidgetManifest,
  WidgetCategory,
  WidgetThemeMode,
} from '@/marketplace/registry-schema';
import type { WidgetTileSize } from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Badge, Button, IconButton } from '@/ui';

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
  onInstallOnline: (manifest: SandboxedWidgetManifest, size?: WidgetTileSize) => void;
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

function requiresPermissionConsent(manifest: SandboxedWidgetManifest): boolean {
  return manifest.source.kind === 'remote' || manifest.permissions.domains.length > 0;
}

export function OnlineMarketTab({
  search,
  onInstallOnline,
  justAddedId,
}: OnlineMarketTabProps) {
  const { resolvedLocale } = useI18n('store');
  const isZh = resolvedLocale === 'zh-CN';

  const registryBaseUrl = useSettingsStore((s) => s.registryBaseUrl);
  const desktopItems = useSettingsStore((s) => s.layout.desktopItems);

  const [result, setResult] = useState<RegistryFetchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [styleFilter, setStyleFilter] = useState<'all' | WidgetThemeMode>('all');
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
        const res = await fetchRegistryCatalog({
          registryBaseUrl,
          forceRefresh: force,
        });
        setResult(res);
      } finally {
        setLoading(false);
      }
    },
    [registryBaseUrl],
  );

  useEffect(() => {
    void loadCatalog(false);
  }, [loadCatalog]);

  const installedCounts = new Map<string, number>();
  for (const item of desktopItems) {
    if (item.kind === 'online-widget') {
      const mid = item.manifest.id;
      installedCounts.set(mid, (installedCounts.get(mid) ?? 0) + 1);
    }
  }

  const needle = search.trim().toLowerCase();
  const widgets = (result?.catalog.widgets ?? []).filter((w) => {
    if (styleFilter !== 'all' && w.themeMode !== styleFilter) return false;
    if (categoryFilter !== 'all' && w.category !== categoryFilter) return false;
    if (!needle) return true;
    return (
      w.name.en.toLowerCase().includes(needle) ||
      w.name.zh.toLowerCase().includes(needle) ||
      w.description.en.toLowerCase().includes(needle) ||
      w.description.zh.toLowerCase().includes(needle) ||
      w.category.toLowerCase().includes(needle) ||
      w.author.toLowerCase().includes(needle)
    );
  });

  const handleInstallClick = (
    manifest: SandboxedWidgetManifest,
    chosenSize?: WidgetTileSize,
  ) => {
    const size = chosenSize ?? manifest.defaultSize;
    if (requiresPermissionConsent(manifest)) {
      setPendingConsent({ manifest, size });
      return;
    }
    onInstallOnline(manifest, size);
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'adaptive', 'custom'] as const).map((mode) => (
            <Button
              key={mode}
              size="sm"
              pill
              variant={styleFilter === mode ? 'tonal' : 'secondary'}
              onClick={() => setStyleFilter(mode)}
            >
              {mode === 'all'
                ? isZh
                  ? '全部风格'
                  : 'All Styles'
                : mode === 'adaptive'
                  ? isZh
                    ? '主题融合'
                    : 'Adaptive'
                  : isZh
                    ? '独立风格'
                    : 'Custom Style'}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {result ? (
            <Badge tone="secondary">
              {result.source === 'remote'
                ? 'CDN v2'
                : result.source === 'cache'
                  ? isZh
                    ? '本地缓存'
                    : 'Cached'
                  : isZh
                    ? '离线内置'
                    : 'Offline'}
            </Badge>
          ) : null}

          <Button
            size="sm"
            pill
            variant={customMode === 'local-pack' ? 'primary' : 'secondary'}
            onClick={() =>
              setCustomMode((cur) => (cur === 'local-pack' ? 'none' : 'local-pack'))
            }
          >
            <Package size={13} aria-hidden="true" />
            <span>{isZh ? '+ 导入本地包' : '+ Local Pack'}</span>
          </Button>

          <Button
            size="sm"
            pill
            variant={customMode === 'json' ? 'primary' : 'secondary'}
            onClick={() => setCustomMode((cur) => (cur === 'json' ? 'none' : 'json'))}
          >
            <Code size={13} aria-hidden="true" />
            <span>{isZh ? '+ Manifest' : '+ Manifest'}</span>
          </Button>

          <IconButton
            size="sm"
            pill
            variant="tonal"
            disabled={loading}
            aria-label={isZh ? '刷新线上组件目录' : 'Refresh online catalog'}
            onClick={() => void loadCatalog(true)}
          >
            <ArrowClockwise size={14} aria-hidden="true" />
          </IconButton>
        </div>
      </div>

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

      {customMode !== 'none' ? (
        <Suspense fallback={null}>
          <LazyCustomOnlineInstaller
            mode={customMode}
            isZh={isZh}
            onInstall={(manifest) => handleInstallClick(manifest)}
            onDone={() => setCustomMode('none')}
          />
        </Suspense>
      ) : null}

      {widgets.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center gap-2 py-12 text-center text-xs"
          style={{ color: 'var(--omt-on-surface-variant)' }}
        >
          <MagnifyingGlass size={24} className="opacity-45" aria-hidden="true" />
          <p>
            {isZh
              ? '没有找到匹配的线上小组件，试试切换分类或关键词。'
              : 'No matching marketplace widgets found.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {widgets.map((widget) => (
            <OnlineMarketCard
              key={widget.id}
              widget={widget}
              isZh={isZh}
              installedCount={installedCounts.get(widget.id) ?? 0}
              justAdded={justAddedId === widget.id}
              chosenSize={selectedSizes[widget.id] ?? widget.defaultSize}
              onSelectSize={(widgetId, sz) =>
                setSelectedSizes((prev) => ({ ...prev, [widgetId]: sz }))
              }
              onInstall={handleInstallClick}
            />
          ))}
        </div>
      )}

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
