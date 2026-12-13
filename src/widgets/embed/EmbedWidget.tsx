import { ArrowUpRight, Globe } from '@phosphor-icons/react';
import { useId, useState } from 'react';
import { WidgetShell } from '@/components/WidgetShell';
import { useI18n } from '@/i18n/use-i18n';
import {
  type EmbedWidgetManifest,
  isSafeHttpsUrl,
} from '@/marketplace/registry-schema';
import { Badge, Button } from '@/ui';

interface EmbedWidgetProps {
  manifest: EmbedWidgetManifest;
}

/**
 * Safe Sandboxed Web Embed Widget (V030-P4-04).
 * Strictly requires `https://` URLs, renders with a restricted iframe sandbox
 * and `referrerPolicy="no-referrer"`, and offers an external-link fallback
 * whenever a remote host sets `X-Frame-Options` or `frame-ancestors`.
 */
export default function EmbedWidget({ manifest }: EmbedWidgetProps) {
  const { resolvedLocale } = useI18n();
  const isZh = resolvedLocale === 'zh-CN';
  const uid = useId();
  const headingId = `${uid}-heading`;
  const [fallbackMode, setFallbackMode] = useState(false);

  const safeUrl = isSafeHttpsUrl(manifest.embedUrl) ? manifest.embedUrl : null;
  const hostname = safeUrl ? new URL(safeUrl).hostname : 'invalid';
  const title = isZh ? manifest.name.zh : manifest.name.en;

  return (
    <WidgetShell
      ariaLabelledBy={headingId}
      bodyClassName="gap-2"
      header={
        <div className="flex min-w-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <Globe
              size={15}
              weight="duotone"
              aria-hidden="true"
              className="shrink-0"
              style={{ color: 'var(--omt-primary)' }}
            />
            <h2
              id={headingId}
              className="min-w-0 truncate text-sm font-semibold tracking-tight"
            >
              {title}
            </h2>
            <Badge tone="secondary" className="hidden sm:inline-flex">
              {hostname}
            </Badge>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {safeUrl ? (
              <a
                href={safeUrl}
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
      {!safeUrl ? (
        <p className="text-xs" style={{ color: 'var(--omt-danger)' }}>
          {isZh
            ? '仅支持安全的 https:// 嵌入地址。'
            : 'Only secure https:// embed URLs are permitted.'}
        </p>
      ) : fallbackMode ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2.5 p-4 text-center">
          <p
            className="text-xs leading-relaxed"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {isZh
              ? `${hostname} 可能设置了 X-Frame-Options 拒绝内嵌展示。您可以直接在新标签页打开。`
              : `${hostname} may restrict iframe embedding via X-Frame-Options. Open it directly in a new tab.`}
          </p>
          <div className="flex items-center gap-2">
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="omt-btn omt-btn-primary px-3 py-1.5 text-xs font-semibold no-underline"
              style={{ borderRadius: 'var(--omt-radius-pill)' }}
            >
              <ArrowUpRight size={13} aria-hidden="true" />
              {isZh ? '新标签页打开' : 'Open Externally'}
            </a>
            <Button
              size="sm"
              pill
              variant="secondary"
              onClick={() => setFallbackMode(false)}
            >
              {isZh ? '重试嵌入' : 'Retry Frame'}
            </Button>
          </div>
        </div>
      ) : (
        <div className="relative flex min-h-0 flex-1 flex-col gap-1.5">
          <iframe
            src={safeUrl}
            title={title}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setFallbackMode(true)}
            className="min-h-0 w-full flex-1 border-0"
            style={{
              borderRadius: 'var(--omt-radius-control)',
              backgroundColor: 'var(--omt-surface-low)',
            }}
          />
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => setFallbackMode(true)}
              className="cursor-pointer bg-transparent text-[10px] underline opacity-70 hover:opacity-100"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {isZh ? '无法加载？切换外链模式' : "Won't load? Switch to link"}
            </button>
          </div>
        </div>
      )}
    </WidgetShell>
  );
}
