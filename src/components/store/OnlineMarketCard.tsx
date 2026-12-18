import {
  Check,
  Database,
  Globe,
  PaintBrush,
  Plus,
  ShieldWarning,
  Sparkle,
  WifiSlash,
} from '@phosphor-icons/react';
import type { SandboxedWidgetManifest } from '@/marketplace/registry-schema';
import type { WidgetTileSize } from '@/schemas/dotfiles-defaults';
import { Badge, Button } from '@/ui';

export interface OnlineMarketCardProps {
  widget: SandboxedWidgetManifest;
  isZh: boolean;
  installedCount: number;
  justAdded: boolean;
  chosenSize: WidgetTileSize;
  developerEnabled?: boolean;
  onSelectSize: (widgetId: string, size: WidgetTileSize) => void;
  onInstall: (manifest: SandboxedWidgetManifest, size: WidgetTileSize) => void;
}

export function OnlineMarketCard({
  widget,
  isZh,
  installedCount,
  justAdded,
  chosenSize,
  developerEnabled = false,
  onSelectSize,
  onInstall,
}: OnlineMarketCardProps) {
  const title = isZh ? widget.name.zh : widget.name.en;
  const desc = isZh ? widget.description.zh : widget.description.en;
  const isAdaptive = widget.themeMode === 'adaptive';
  const isRemote = widget.source.kind === 'remote';
  const domainCount = widget.permissions.domains.length;

  return (
    <article
      className="flex flex-col overflow-hidden transition-colors"
      style={{
        backgroundColor: 'var(--omt-surface)',
        color: 'var(--omt-on-surface)',
        borderRadius: 'var(--omt-radius-card)',
        border:
          installedCount > 0
            ? '1px solid var(--omt-primary)'
            : '1px solid var(--omt-outline-variant)',
      }}
    >
      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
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
              <Badge tone="danger">JS Sandbox</Badge>
              {installedCount > 0 ? (
                <Badge tone="primary" className="tabular-nums">
                  ×{installedCount}
                </Badge>
              ) : null}
            </div>
          </div>

          <p
            className="text-xs leading-relaxed"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {desc}
          </p>

          {!developerEnabled ? (
            <div
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px]"
              style={{
                backgroundColor: 'var(--omt-surface-low)',
                color: 'var(--omt-on-surface-variant)',
              }}
            >
              <ShieldWarning
                size={13}
                aria-hidden="true"
                style={{ color: 'var(--omt-danger)' }}
              />
              <span>
                {isZh
                  ? '需在「开发者选项」中开启 JS 沙箱后运行'
                  : 'Requires JS Sandbox enabled in Developer Options'}
              </span>
            </div>
          ) : null}

          <div
            className="flex flex-wrap items-center gap-2 text-[11px]"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            <Badge tone="secondary">
              {isRemote ? (isZh ? '线上' : 'Remote') : isZh ? '本地' : 'Local'}
            </Badge>
            {domainCount > 0 ? (
              <span className="inline-flex items-center gap-1">
                <Globe size={12} aria-hidden="true" />
                {isZh ? `域名 (${domainCount})` : `Domains (${domainCount})`}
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
                {isZh ? '隔离存储' : 'Storage'}
              </span>
            ) : null}
            <span>v{widget.version}</span>
          </div>
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-2 pt-2.5"
          style={{ borderTop: '1px solid var(--omt-outline-variant)' }}
        >
          <fieldset className="m-0 flex items-center gap-1 border-0 p-0">
            <legend className="sr-only">{`${title} size`}</legend>
            {widget.supportedSizes.map((sz) => {
              const active = chosenSize === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onSelectSize(widget.id, sz)}
                  aria-pressed={active}
                  className={`omt-btn tabular-nums px-2 py-1 text-[11px] font-semibold ${
                    active ? 'omt-btn-secondary' : 'omt-btn-ghost'
                  }`}
                  style={{
                    borderColor: active ? 'var(--omt-outline)' : 'transparent',
                  }}
                >
                  {sz}
                </button>
              );
            })}
          </fieldset>

          <Button
            size="sm"
            pill
            variant={justAdded ? 'tonal' : 'primary'}
            onClick={() => onInstall(widget, chosenSize)}
          >
            {justAdded ? (
              <Check size={12} weight="bold" aria-hidden="true" />
            ) : (
              <Plus size={12} weight="bold" aria-hidden="true" />
            )}
            <span>
              {justAdded ? (isZh ? '已添加' : 'Added') : isZh ? '添加到桌面' : 'Add'}
            </span>
          </Button>
        </div>
      </div>
    </article>
  );
}
