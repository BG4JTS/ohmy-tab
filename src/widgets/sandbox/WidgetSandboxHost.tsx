import {
  ArrowClockwise,
  ArrowUpRight,
  Cube,
  Globe,
  ShieldWarning,
  SlidersHorizontal,
  WarningCircle,
} from '@phosphor-icons/react';
import { useId, useState } from 'react';
import { WidgetShell } from '@/components/WidgetShell';
import { evaluateSandboxPolicy } from '@/developer/schema';
import { useI18n } from '@/i18n/use-i18n';
import type { SandboxedWidgetManifest } from '@/marketplace/registry-schema';
import type { WidgetInstanceConfig, WidgetTileSize } from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Badge, Button, IconButton } from '@/ui';
import { useWidgetSandboxRuntime } from '@/widgets/sandbox/use-widget-sandbox-runtime';
import { WidgetConfigModal } from '@/widgets/sandbox/WidgetConfigModal';

export interface WidgetSandboxHostProps {
  manifest: SandboxedWidgetManifest;
  instanceId: string;
  size: WidgetTileSize;
  editMode: boolean;
  instanceConfig?: WidgetInstanceConfig;
}

export function WidgetSandboxHost({
  manifest,
  instanceId,
  size,
  editMode,
  instanceConfig,
}: WidgetSandboxHostProps) {
  const { resolvedLocale } = useI18n();
  const isZh = resolvedLocale === 'zh-CN';
  const uid = useId();
  const headingId = `${uid}-heading`;

  const developer = useSettingsStore((s) => s.developer);
  const updateDesktopWidgetConfig = useSettingsStore(
    (s) => s.updateDesktopWidgetConfig,
  );
  const [configOpen, setConfigOpen] = useState(false);
  const policy = evaluateSandboxPolicy(developer, manifest.source.kind);

  const {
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
  } = useWidgetSandboxRuntime({
    manifest,
    instanceId,
    size,
    resolvedLocale,
    instanceConfig,
  });

  const title = isZh ? manifest.name.zh : manifest.name.en;
  const surfaceStyle = manifest.surfaceStyle ?? 'card';
  const hasConfig = manifest.configSchema.length > 0;

  const handleSaveConfig = (next: WidgetInstanceConfig) => {
    updateDesktopWidgetConfig(instanceId, next);
    postConfigUpdate(next);
  };

  const renderStage = () => {
    if (!policy.allowed) {
      return (
        <div
          data-sandbox-dormant="true"
          className="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center"
        >
          <ShieldWarning
            size={22}
            weight="duotone"
            aria-hidden="true"
            style={{ color: 'var(--omt-danger)' }}
          />
          <p
            className="text-xs font-semibold"
            style={{ color: 'var(--omt-on-surface)' }}
          >
            {isZh ? '沙箱已休眠（配置已保留）' : 'Sandbox Dormant (Config Preserved)'}
          </p>
          <p
            className="max-w-xs text-[11px] leading-relaxed"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {policy.reason}
          </p>
        </div>
      );
    }

    if (!iframeSrc) {
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center">
          <WarningCircle
            size={20}
            weight="duotone"
            aria-hidden="true"
            style={{ color: 'var(--omt-danger)' }}
          />
          <p className="text-xs" style={{ color: 'var(--omt-danger)' }}>
            {isZh
              ? '仅支持安全的 https:// 地址或已导入的本地控件包。'
              : 'Only secure https:// URLs or imported local widget packs are permitted.'}
          </p>
        </div>
      );
    }

    if (fallbackReason) {
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-2.5 p-4 text-center">
          <WarningCircle
            size={22}
            weight="duotone"
            aria-hidden="true"
            style={{ color: 'var(--omt-danger)' }}
          />
          <p
            className="max-w-xs text-xs leading-relaxed"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {fallbackReason}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {remoteUrl ? (
              <a
                href={remoteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="omt-btn omt-btn-primary px-3 py-1.5 text-xs font-semibold no-underline"
                style={{ borderRadius: 'var(--omt-radius-pill)' }}
              >
                <ArrowUpRight size={13} aria-hidden="true" />
                {isZh ? '新标签页打开' : 'Open Externally'}
              </a>
            ) : null}
            <Button size="sm" pill variant="secondary" onClick={handleRetry}>
              <ArrowClockwise size={13} aria-hidden="true" />
              {isZh ? '重试加载' : 'Retry'}
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div
        ref={stageContainerRef}
        className="relative flex min-h-0 w-full flex-1 flex-col overflow-hidden"
        style={{
          borderRadius:
            surfaceStyle === 'card'
              ? 'var(--omt-radius-control)'
              : surfaceStyle === 'minimal'
                ? 'var(--omt-radius-card)'
                : undefined,
        }}
      >
        {loading ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 animate-pulse"
            style={{
              backgroundColor: 'var(--omt-surface-low)',
              borderRadius:
                surfaceStyle === 'frameless' ? 'var(--omt-radius-card)' : undefined,
            }}
          />
        ) : null}

        <iframe
          key={`${instanceId}-${reloadNonce}`}
          ref={iframeRef}
          src={iframeSrc}
          title={title}
          sandbox="allow-scripts allow-forms allow-popups"
          referrerPolicy="no-referrer"
          loading="lazy"
          onLoad={handleIframeLoad}
          onError={handleIframeError}
          className={`min-h-0 h-full w-full flex-1 border-0 ${
            editMode ? 'pointer-events-none' : ''
          }`}
          style={{ backgroundColor: 'transparent' }}
        />

        {editMode ? (
          <div
            data-sandbox-edit-shield="true"
            aria-hidden="true"
            className="absolute inset-0 cursor-grab active:cursor-grabbing"
          />
        ) : null}

        {surfaceStyle !== 'card' && hasConfig && !editMode ? (
          <IconButton
            onClick={() => setConfigOpen(true)}
            aria-label={isZh ? `配置 ${title}` : `Configure ${title}`}
            variant="tonal"
            size="sm"
            pill
            className="absolute right-2 bottom-2 opacity-80 hover:opacity-100"
          >
            <SlidersHorizontal size={13} aria-hidden="true" />
          </IconButton>
        ) : null}
      </div>
    );
  };

  const configModal = hasConfig ? (
    <WidgetConfigModal
      open={configOpen}
      onClose={() => setConfigOpen(false)}
      title={title}
      isZh={isZh}
      schema={manifest.configSchema}
      initialValues={resolvedConfig}
      onSave={handleSaveConfig}
    />
  ) : null;

  if (surfaceStyle === 'frameless') {
    return (
      <>
        <section
          aria-label={title}
          data-omt-part="widget-card"
          data-omt-item-id={instanceId}
          data-omt-widget={manifest.id}
          data-surface-style="frameless"
          className="relative flex h-full w-full flex-col overflow-hidden bg-transparent"
        >
          {renderStage()}
        </section>
        {configModal}
      </>
    );
  }

  if (surfaceStyle === 'minimal') {
    return (
      <>
        <section
          aria-label={title}
          data-omt-part="widget-card"
          data-omt-item-id={instanceId}
          data-omt-widget={manifest.id}
          data-surface-style="minimal"
          className="omt-card relative flex h-full w-full flex-col overflow-hidden"
        >
          {renderStage()}
        </section>
        {configModal}
      </>
    );
  }

  return (
    <>
      <WidgetShell
        ariaLabelledBy={headingId}
        itemId={instanceId}
        widgetId={manifest.id}
        scrollableBody={false}
        bodyClassName="gap-1.5"
        header={
          <div className="flex min-w-0 items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              {isLocalPack ? (
                <Cube
                  size={15}
                  weight="duotone"
                  aria-hidden="true"
                  className="shrink-0"
                  style={{ color: 'var(--omt-primary)' }}
                />
              ) : (
                <Globe
                  size={15}
                  weight="duotone"
                  aria-hidden="true"
                  className="shrink-0"
                  style={{ color: 'var(--omt-primary)' }}
                />
              )}
              <h2
                id={headingId}
                className="min-w-0 truncate text-sm font-semibold tracking-tight"
              >
                {title}
              </h2>
              {developer.showSandboxSecurityBadge ? (
                <Badge
                  tone={policy.allowed ? 'primary' : 'danger'}
                  className="shrink-0"
                >
                  {policy.tier}
                </Badge>
              ) : null}
              {remoteHostname && (size === '4x2' || size === '4x3') ? (
                <Badge tone="secondary" className="shrink-0">
                  {remoteHostname}
                </Badge>
              ) : null}
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {hasConfig ? (
                <IconButton
                  onClick={() => setConfigOpen(true)}
                  aria-label={isZh ? `配置 ${title}` : `Configure ${title}`}
                  variant="ghost"
                  size="sm"
                  pill
                >
                  <SlidersHorizontal size={14} aria-hidden="true" />
                </IconButton>
              ) : null}
              {remoteUrl ? (
                <a
                  href={remoteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={
                    isZh ? `在新标签页打开 ${title}` : `Open ${title} in new tab`
                  }
                  className="omt-btn omt-btn-ghost h-7 w-7 rounded-full"
                >
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              ) : null}
            </div>
          </div>
        }
      >
        {renderStage()}
      </WidgetShell>
      {configModal}
    </>
  );
}

export default WidgetSandboxHost;
