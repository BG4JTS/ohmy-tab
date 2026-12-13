import {
  ArrowClockwise,
  Check,
  Code,
  Database,
  Globe,
  HardDrives,
  Package,
  PaintBrush,
  Plus,
  Sparkle,
  WifiSlash,
} from '@phosphor-icons/react';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import {
  fetchRegistryCatalog,
  type RegistryFetchResult,
} from '@/marketplace/registry-client';
import type {
  SandboxedWidgetManifest,
  WidgetThemeMode,
} from '@/marketplace/registry-schema';
import type { WidgetTileSize } from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Badge, Button, IconButton, Surface } from '@/ui';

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

function requiresPermissionConsent(manifest: SandboxedWidgetManifest): boolean {
  return manifest.source.kind === 'remote' || manifest.permissions.domains.length > 0;
}

export function OnlineMarketTab({
  search,
  onInstallOnline,
  justAddedId,
}: OnlineMarketTabProps) {
  const { resolvedLocale } = useI18n();
  const isZh = resolvedLocale === 'zh-CN';

  const registryBaseUrl = useSettingsStore((s) => s.registryBaseUrl);
  const desktopItems = useSettingsStore((s) => s.layout.desktopItems);

  const [result, setResult] = useState<RegistryFetchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [styleFilter, setStyleFilter] = useState<'all' | WidgetThemeMode>('all');
  const [pendingConsent, setPendingConsent] = useState<SandboxedWidgetManifest | null>(
    null,
  );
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

  const handleInstallClick = (manifest: SandboxedWidgetManifest) => {
    if (requiresPermissionConsent(manifest)) {
      setPendingConsent(manifest);
      return;
    }
    onInstallOnline(manifest);
  };

  return (
    <div className="flex flex-col gap-4">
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

      {customMode !== 'none' ? (
        <Suspense fallback={null}>
          <LazyCustomOnlineInstaller
            mode={customMode}
            isZh={isZh}
            onInstall={handleInstallClick}
            onDone={() => setCustomMode('none')}
          />
        </Suspense>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {widgets.map((widget) => {
          const title = isZh ? widget.name.zh : widget.name.en;
          const desc = isZh ? widget.description.zh : widget.description.en;
          const count = installedCounts.get(widget.id) ?? 0;
          const justAdded = justAddedId === widget.id;
          const isAdaptive = widget.themeMode === 'adaptive';
          const isRemote = widget.source.kind === 'remote';
          const domainCount = widget.permissions.domains.length;

          return (
            <Surface
              key={widget.id}
              variant="low"
              rounded="control"
              className="flex flex-col justify-between gap-3 p-3.5"
            >
              <div className="flex flex-col gap-2">
                {widget.thumbnailUrl ? (
                  <img
                    src={widget.thumbnailUrl}
                    alt={title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-24 w-full rounded-lg object-cover"
                    style={{ border: '1px solid var(--omt-outline-variant)' }}
                  />
                ) : null}

                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    {isAdaptive ? (
                      <Sparkle
                        size={15}
                        weight="duotone"
                        aria-hidden="true"
                        className="shrink-0"
                        style={{ color: 'var(--omt-primary)' }}
                      />
                    ) : (
                      <PaintBrush
                        size={15}
                        weight="duotone"
                        aria-hidden="true"
                        className="shrink-0"
                        style={{ color: 'var(--omt-primary)' }}
                      />
                    )}
                    <h3 className="truncate text-sm font-semibold">{title}</h3>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <Badge tone={isAdaptive ? 'primary' : 'tertiary'}>
                      {isAdaptive
                        ? isZh
                          ? '主题融合'
                          : 'Adaptive'
                        : isZh
                          ? '独立风格'
                          : 'Custom'}
                    </Badge>
                    <Badge tone="secondary">
                      {isRemote
                        ? isZh
                          ? '线上沙箱'
                          : 'Remote'
                        : isZh
                          ? '本地包'
                          : 'Local'}
                    </Badge>
                  </div>
                </div>

                <p
                  className="text-xs leading-relaxed"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  {desc}
                </p>

                <div
                  className="flex flex-wrap items-center gap-2 text-[11px]"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  {domainCount > 0 ? (
                    <span className="inline-flex items-center gap-1">
                      <Globe size={12} aria-hidden="true" />
                      {isZh ? `网络域名 (${domainCount})` : `Domains (${domainCount})`}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <WifiSlash size={12} aria-hidden="true" />
                      {isZh ? '纯离线' : 'Offline'}
                    </span>
                  )}

                  {widget.permissions.storage ? (
                    <span className="inline-flex items-center gap-1">
                      <Database size={12} aria-hidden="true" />
                      {isZh ? '本地存储' : 'Storage'}
                    </span>
                  ) : null}

                  <span className="inline-flex items-center gap-1">
                    <HardDrives size={12} aria-hidden="true" />
                    {widget.surfaceStyle}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span
                  className="text-[11px]"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  {widget.defaultSize} · v{widget.version} · {widget.author}
                  {count > 0 ? ` · ×${count}` : ''}
                </span>

                <Button
                  size="sm"
                  pill
                  variant={justAdded ? 'tonal' : 'primary'}
                  onClick={() => handleInstallClick(widget)}
                >
                  {justAdded ? (
                    <Check size={12} weight="bold" aria-hidden="true" />
                  ) : (
                    <Plus size={12} weight="bold" aria-hidden="true" />
                  )}
                  <span>
                    {justAdded
                      ? isZh
                        ? '已添加'
                        : 'Added'
                      : isZh
                        ? '添加到桌面'
                        : 'Add'}
                  </span>
                </Button>
              </div>
            </Surface>
          );
        })}
      </div>

      {pendingConsent ? (
        <Suspense fallback={null}>
          <LazyWidgetConsentModal
            manifest={pendingConsent}
            isZh={isZh}
            onCancel={() => setPendingConsent(null)}
            onConfirm={(manifest) => {
              onInstallOnline(manifest);
              setPendingConsent(null);
            }}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
