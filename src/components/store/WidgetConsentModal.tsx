import {
  Database,
  Globe,
  HardDrives,
  ShieldCheck,
  ShieldWarning,
  WifiSlash,
  X,
} from '@phosphor-icons/react';
import { useId } from 'react';
import type { SandboxedWidgetManifest } from '@/marketplace/registry-schema';
import { Badge, Button, Dialog, IconButton, Surface } from '@/ui';

export interface WidgetConsentModalProps {
  manifest: SandboxedWidgetManifest | null;
  isZh: boolean;
  onCancel: () => void;
  onConfirm: (manifest: SandboxedWidgetManifest) => void;
}

function getHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function WidgetConsentModal({
  manifest,
  isZh,
  onCancel,
  onConfirm,
}: WidgetConsentModalProps) {
  const titleId = useId();
  if (!manifest) return null;

  const title = isZh ? manifest.name.zh : manifest.name.en;
  const isRemote = manifest.source.kind === 'remote';
  const remoteHost =
    manifest.source.kind === 'remote' ? getHostname(manifest.source.entryUrl) : null;
  const domains = manifest.permissions.domains;

  return (
    <Dialog
      open
      onClose={onCancel}
      ariaLabelledBy={titleId}
      maxWidthClassName="max-w-md"
    >
      <header
        className="flex items-start justify-between gap-3 px-5 pt-5 pb-3.5"
        style={{ borderBottom: '1px solid var(--omt-outline-variant)' }}
      >
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center"
            style={{
              backgroundColor: 'var(--omt-primary-container)',
              color: 'var(--omt-on-primary-container)',
              borderRadius: 'var(--omt-radius-control)',
            }}
          >
            <ShieldWarning size={18} weight="duotone" />
          </span>
          <div className="flex flex-col">
            <h3 id={titleId} className="text-sm font-semibold">
              {isZh ? '控件权限与安全沙箱确认' : 'Widget Permissions & Sandbox Review'}
            </h3>
            <span
              className="text-[11px]"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {title} · v{manifest.version} · {manifest.author}
            </span>
          </div>
        </div>

        <IconButton
          size="sm"
          pill
          onClick={onCancel}
          aria-label={isZh ? '关闭弹窗' : 'Close dialog'}
        >
          <X size={14} weight="bold" aria-hidden="true" />
        </IconButton>
      </header>

      <div className="flex flex-col gap-3 p-5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={manifest.themeMode === 'adaptive' ? 'primary' : 'tertiary'}>
            {manifest.themeMode === 'adaptive'
              ? isZh
                ? '主题融合'
                : 'Adaptive Theme'
              : isZh
                ? '独立风格'
                : 'Custom Style'}
          </Badge>
          <Badge tone="secondary">
            {isRemote
              ? isZh
                ? '线上沙箱'
                : 'Remote Sandbox'
              : isZh
                ? '本地控件包'
                : 'Local Pack'}
          </Badge>
          <Badge tone="secondary">{manifest.surfaceStyle}</Badge>
        </div>

        <Surface
          variant="low"
          rounded="control"
          className="flex flex-col gap-2.5 p-3.5"
        >
          <div className="flex items-start gap-2">
            {isRemote ? (
              <Globe
                size={15}
                weight="duotone"
                aria-hidden="true"
                className="mt-0.5 shrink-0"
                style={{ color: 'var(--omt-primary)' }}
              />
            ) : (
              <HardDrives
                size={15}
                weight="duotone"
                aria-hidden="true"
                className="mt-0.5 shrink-0"
                style={{ color: 'var(--omt-primary)' }}
              />
            )}
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold">
                {isRemote
                  ? isZh
                    ? '远端托管来源'
                    : 'Remote Hosted Origin'
                  : isZh
                    ? '离线本地沙箱'
                    : 'Offline Local Sandbox'}
              </span>
              <span style={{ color: 'var(--omt-on-surface-variant)' }}>
                {isRemote && remoteHost
                  ? isZh
                    ? `页面将加载自 ${remoteHost}（严格 iframe 沙箱，禁用同源 Cookie 与顶层跳转，no-referrer）。`
                    : `Loads inside a strict sandboxed iframe from ${remoteHost} (no allow-same-origin, no top navigation, no-referrer).`
                  : isZh
                    ? '在独立 MV3 null 源沙箱中离线运行，无法访问扩展 API。'
                    : 'Runs offline inside an isolated MV3 null-origin sandbox with zero extension APIs.'}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Database
              size={15}
              weight="duotone"
              aria-hidden="true"
              className="mt-0.5 shrink-0"
              style={{ color: 'var(--omt-primary)' }}
            />
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold">
                {isZh ? '本地隔离存储' : 'Isolated Storage'}
              </span>
              <span style={{ color: 'var(--omt-on-surface-variant)' }}>
                {manifest.permissions.storage
                  ? isZh
                    ? '允许该控件读写自身专属的 512 KB 隔离键值存储。'
                    : 'Allows this widget to read/write its own 512 KB isolated key-value store.'
                  : isZh
                    ? '未申请本地存储权限。'
                    : 'No local storage permission requested.'}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2">
            {domains.length > 0 ? (
              <Globe
                size={15}
                weight="duotone"
                aria-hidden="true"
                className="mt-0.5 shrink-0"
                style={{ color: 'var(--omt-primary)' }}
              />
            ) : (
              <WifiSlash
                size={15}
                weight="duotone"
                aria-hidden="true"
                className="mt-0.5 shrink-0"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              />
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="font-semibold">
                {isZh
                  ? '网络代理域名白名单 (HTTPS 只读)'
                  : 'Network Proxy Allowlist (HTTPS)'}
              </span>
              {domains.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {domains.map((domain) => (
                    <Badge key={domain} tone="tertiary">
                      {domain}
                    </Badge>
                  ))}
                </div>
              ) : (
                <span style={{ color: 'var(--omt-on-surface-variant)' }}>
                  {isZh
                    ? '未声明外部 API 域名（不通过宿主网络代理）。'
                    : 'No external API domains requested via host fetch proxy.'}
                </span>
              )}
            </div>
          </div>
        </Surface>

        <div
          className="flex items-center gap-2 text-[11px]"
          style={{ color: 'var(--omt-on-surface-variant)' }}
        >
          <ShieldCheck
            size={14}
            weight="duotone"
            aria-hidden="true"
            className="shrink-0"
          />
          <span>
            {isZh
              ? '所有第三方控件均在无特权隔离沙箱运行，严禁访问 chrome.* 与宿主数据。'
              : 'All third-party widgets run in unprivileged sandboxes with zero access to chrome.* or host data.'}
          </span>
        </div>
      </div>

      <footer
        className="flex items-center justify-end gap-2 px-5 py-3.5"
        style={{
          borderTop: '1px solid var(--omt-outline-variant)',
          backgroundColor: 'var(--omt-surface-low)',
        }}
      >
        <Button size="sm" pill variant="secondary" onClick={onCancel}>
          {isZh ? '取消' : 'Cancel'}
        </Button>
        <Button size="sm" pill variant="primary" onClick={() => onConfirm(manifest)}>
          {isZh ? '同意并添加到桌面' : 'Approve & Add to Desktop'}
        </Button>
      </footer>
    </Dialog>
  );
}
