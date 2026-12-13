import {
  ArrowClockwise,
  Check,
  Code,
  Globe,
  Plus,
  Rss,
  ShieldWarning,
  Sparkle,
} from '@phosphor-icons/react';
import { useCallback, useEffect, useState } from 'react';
import { CustomOnlineInstaller } from '@/components/store/CustomOnlineInstaller';
import { useI18n } from '@/i18n/use-i18n';
import {
  fetchRegistryCatalog,
  type RegistryFetchResult,
} from '@/marketplace/registry-client';
import type {
  EmbedWidgetManifest,
  OnlineWidgetManifest,
} from '@/marketplace/registry-schema';
import type { WidgetTileSize } from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Badge, Button, IconButton, Surface } from '@/ui';

interface OnlineMarketTabProps {
  search: string;
  onInstallOnline: (manifest: OnlineWidgetManifest, size?: WidgetTileSize) => void;
  justAddedId: string | null;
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
  const [filterKind, setFilterKind] = useState<'all' | 'declarative' | 'embed'>('all');
  const [pendingEmbed, setPendingEmbed] = useState<EmbedWidgetManifest | null>(null);
  const [customMode, setCustomMode] = useState<'none' | 'rss' | 'json'>('none');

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
    if (filterKind !== 'all' && w.runtime !== filterKind) return false;
    if (!needle) return true;
    return (
      w.name.en.toLowerCase().includes(needle) ||
      w.name.zh.toLowerCase().includes(needle) ||
      w.description.en.toLowerCase().includes(needle) ||
      w.description.zh.toLowerCase().includes(needle) ||
      w.category.toLowerCase().includes(needle)
    );
  });

  const handleInstallClick = (manifest: OnlineWidgetManifest) => {
    if (manifest.runtime === 'embed') {
      setPendingEmbed(manifest);
      return;
    }
    onInstallOnline(manifest);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'declarative', 'embed'] as const).map((kind) => (
            <Button
              key={kind}
              size="sm"
              pill
              variant={filterKind === kind ? 'tonal' : 'secondary'}
              onClick={() => setFilterKind(kind)}
            >
              {kind === 'all'
                ? isZh
                  ? '全部线上组件'
                  : 'All Online'
                : kind === 'declarative'
                  ? isZh
                    ? '声明式数据组件'
                    : 'Declarative'
                  : isZh
                    ? '安全 Web 嵌入'
                    : 'Safe Embed'}
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {result ? (
            <Badge tone="secondary">
              {result.source === 'remote'
                ? 'CDN'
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
            variant={customMode === 'rss' ? 'primary' : 'secondary'}
            onClick={() => setCustomMode((cur) => (cur === 'rss' ? 'none' : 'rss'))}
          >
            <Rss size={13} aria-hidden="true" />
            <span>{isZh ? '+ 自定义 RSS' : '+ Custom RSS'}</span>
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

      {pendingEmbed ? (
        <Surface
          variant="low"
          rounded="control"
          className="flex flex-col gap-2.5 p-3.5"
        >
          <div className="flex items-start gap-2 text-xs">
            <ShieldWarning
              size={18}
              weight="duotone"
              aria-hidden="true"
              className="mt-0.5 shrink-0"
              style={{ color: 'var(--omt-primary)' }}
            />
            <div className="flex flex-col gap-1">
              <span className="font-semibold">
                {isZh ? '外部 Web 嵌入域名知情确认' : 'Web Embed Domain Notice'}
              </span>
              <p style={{ color: 'var(--omt-on-surface-variant)' }}>
                {isZh
                  ? `即将以受控沙箱 iframe（no-referrer，零扩展权限）嵌入来自 ${new URL(pendingEmbed.embedUrl).hostname} 的页面。`
                  : `This will embed a sandboxed iframe (no-referrer, zero extension APIs) from ${new URL(pendingEmbed.embedUrl).hostname}.`}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button
              size="sm"
              pill
              variant="secondary"
              onClick={() => setPendingEmbed(null)}
            >
              {isZh ? '取消' : 'Cancel'}
            </Button>
            <Button
              size="sm"
              pill
              variant="primary"
              onClick={() => {
                onInstallOnline(pendingEmbed);
                setPendingEmbed(null);
              }}
            >
              {isZh ? '确认添加到桌面' : 'Confirm & Add'}
            </Button>
          </div>
        </Surface>
      ) : null}

      {customMode !== 'none' ? (
        <CustomOnlineInstaller
          mode={customMode}
          isZh={isZh}
          onInstall={handleInstallClick}
          onDone={() => setCustomMode('none')}
        />
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {widgets.map((widget) => {
          const title = isZh ? widget.name.zh : widget.name.en;
          const desc = isZh ? widget.description.zh : widget.description.en;
          const count = installedCounts.get(widget.id) ?? 0;
          const justAdded = justAddedId === widget.id;

          return (
            <Surface
              key={widget.id}
              variant="low"
              rounded="control"
              className="flex flex-col justify-between gap-3 p-3.5"
            >
              <div className="flex flex-col gap-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {widget.runtime === 'embed' ? (
                      <Globe
                        size={15}
                        weight="duotone"
                        aria-hidden="true"
                        style={{ color: 'var(--omt-primary)' }}
                      />
                    ) : (
                      <Sparkle
                        size={15}
                        weight="duotone"
                        aria-hidden="true"
                        style={{ color: 'var(--omt-primary)' }}
                      />
                    )}
                    <h3 className="text-sm font-semibold">{title}</h3>
                  </div>

                  <Badge tone={widget.runtime === 'embed' ? 'tertiary' : 'secondary'}>
                    {widget.runtime === 'embed'
                      ? isZh
                        ? '沙箱嵌入'
                        : 'Embed'
                      : widget.template}
                  </Badge>
                </div>

                <p
                  className="text-xs leading-relaxed"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  {desc}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span
                  className="text-[11px]"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  {widget.defaultSize} · {widget.author}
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
    </div>
  );
}
