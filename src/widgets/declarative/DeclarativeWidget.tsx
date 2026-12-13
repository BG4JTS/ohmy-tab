import {
  ArrowClockwise,
  ArrowUpRight,
  ChartBar,
  Rss,
  Sparkle,
} from '@phosphor-icons/react';
import { useCallback, useEffect, useId, useState } from 'react';
import { WidgetShell } from '@/components/WidgetShell';
import { useI18n } from '@/i18n/use-i18n';
import {
  type DeclarativeWidgetManifest,
  isSafeHttpsUrl,
} from '@/marketplace/registry-schema';
import { IconButton } from '@/ui';
import { parseRssOrAtomXml } from './rss-parser';
import { computeYearProgressData, getSafePath, interpolateTemplate } from './safe-path';

interface DeclarativeWidgetProps {
  manifest: DeclarativeWidgetManifest;
}

interface CachedPayload {
  fetchedAt: number;
  data: unknown;
}

function getCacheKey(manifest: DeclarativeWidgetManifest): string {
  const urlPart =
    manifest.source.kind === 'computed' ? manifest.source.preset : manifest.source.url;
  return `omt:cache:decl:${manifest.id}:${urlPart.slice(0, 64)}`;
}

function readCachedData(key: string): CachedPayload | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as CachedPayload) : null;
  } catch {
    return null;
  }
}

function writeCachedData(key: string, data: unknown): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify({ fetchedAt: Date.now(), data }));
  } catch {
    // Ignore quota errors
  }
}

export default function DeclarativeWidget({ manifest }: DeclarativeWidgetProps) {
  const { resolvedLocale } = useI18n();
  const isZh = resolvedLocale === 'zh-CN';
  const uid = useId();
  const headingId = `${uid}-heading`;

  const [data, setData] = useState<unknown>(() => {
    if (manifest.source.kind === 'computed') {
      return computeYearProgressData();
    }
    return readCachedData(getCacheKey(manifest))?.data ?? null;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(
    async (force = false) => {
      if (manifest.source.kind === 'computed') {
        setData(computeYearProgressData());
        setError(null);
        return;
      }

      const cacheKey = getCacheKey(manifest);
      const ttlMs = (manifest.source.refreshMinutes ?? 30) * 60 * 1000;
      const cached = readCachedData(cacheKey);
      if (!force && cached && Date.now() - cached.fetchedAt < ttlMs) {
        setData(cached.data);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const res = await fetch(manifest.source.url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const payload =
          manifest.source.kind === 'rss'
            ? parseRssOrAtomXml(await res.text(), 10)
            : await res.json();
        writeCachedData(cacheKey, payload);
        setData(payload);
      } catch {
        if (cached) {
          setData(cached.data);
        } else {
          setError(
            isZh
              ? '离线或目标源不可访问（可稍后刷新重试）'
              : 'Offline or source unreachable. Retry later.',
          );
        }
      } finally {
        setLoading(false);
      }
    },
    [manifest, isZh],
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  const title = isZh ? manifest.name.zh : manifest.name.en;
  const HeaderIcon =
    manifest.template === 'feed-list'
      ? Rss
      : manifest.template === 'metric-grid'
        ? ChartBar
        : Sparkle;

  const renderFeedList = () => {
    const rawList =
      manifest.mapping.itemsPath && !Array.isArray(data)
        ? getSafePath(data, manifest.mapping.itemsPath)
        : data;
    const rows = Array.isArray(rawList) ? rawList.slice(0, 8) : [];

    if (rows.length === 0) {
      return (
        <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
          {loading
            ? isZh
              ? '正在拉取数据...'
              : 'Fetching feed...'
            : (error ?? (isZh ? '暂无内容' : 'No items available.'))}
        </p>
      );
    }

    return (
      <ul className="omt-scroll flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5">
        {rows.map((entry, idx) => {
          const rowTitle = manifest.mapping.title
            ? interpolateTemplate(manifest.mapping.title, entry)
            : String(getSafePath(entry, 'title') ?? '');
          const rowSub = manifest.mapping.subtitle
            ? interpolateTemplate(manifest.mapping.subtitle, entry)
            : '';
          const rawLink = manifest.mapping.url
            ? interpolateTemplate(manifest.mapping.url, entry)
            : '';
          const safeLink = isSafeHttpsUrl(rawLink) ? rawLink : '';
          const rowKey = `${manifest.id}-${rowTitle.slice(0, 24)}-${idx}`;

          if (!rowTitle) return null;

          return (
            <li key={rowKey} className="min-w-0">
              {safeLink ? (
                <a
                  href={safeLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="omt-focus-ring flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs no-underline transition-colors hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--omt-surface-low)',
                    color: 'var(--omt-on-surface)',
                  }}
                >
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium">{rowTitle}</span>
                    {rowSub ? (
                      <span
                        className="truncate text-[11px]"
                        style={{ color: 'var(--omt-on-surface-variant)' }}
                      >
                        {rowSub}
                      </span>
                    ) : null}
                  </div>
                  <ArrowUpRight
                    size={13}
                    aria-hidden="true"
                    className="shrink-0 opacity-60"
                  />
                </a>
              ) : (
                <div
                  className="flex flex-col rounded-lg px-2 py-1.5 text-xs"
                  style={{ backgroundColor: 'var(--omt-surface-low)' }}
                >
                  <span className="truncate font-medium">{rowTitle}</span>
                  {rowSub ? (
                    <span
                      className="truncate text-[11px]"
                      style={{ color: 'var(--omt-on-surface-variant)' }}
                    >
                      {rowSub}
                    </span>
                  ) : null}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    );
  };

  const renderMetricGrid = () => {
    const metrics = manifest.mapping.metrics ?? [];
    const subtitle =
      manifest.mapping.subtitle && data
        ? interpolateTemplate(manifest.mapping.subtitle, data)
        : '';

    return (
      <div className="flex min-h-0 flex-1 flex-col justify-between gap-2">
        {subtitle ? (
          <span
            className="truncate text-[11px] font-medium"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {subtitle}
          </span>
        ) : null}
        {error && !data ? (
          <p className="text-xs" style={{ color: 'var(--omt-danger)' }}>
            {error}
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {metrics.map((m) => {
              const val = data ? interpolateTemplate(m.value, data) : '—';
              return (
                <div
                  key={m.label}
                  className="flex min-w-0 flex-col gap-0.5 rounded-lg px-2.5 py-2"
                  style={{ backgroundColor: 'var(--omt-surface-low)' }}
                >
                  <span
                    className="truncate text-[10px] font-medium uppercase tracking-wider"
                    style={{ color: 'var(--omt-on-surface-variant)' }}
                  >
                    {m.label}
                  </span>
                  <span className="tabular-nums truncate text-sm font-semibold">
                    {val || '—'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderProgressCard = () => {
    const primary =
      manifest.mapping.primaryValue && data
        ? interpolateTemplate(manifest.mapping.primaryValue, data)
        : loading
          ? '...'
          : '—';
    const subtitle =
      manifest.mapping.subtitle && data
        ? interpolateTemplate(manifest.mapping.subtitle, data)
        : (error ?? '');
    const rawProgress = manifest.mapping.progress
      ? getSafePath(data, manifest.mapping.progress)
      : undefined;
    const progressRatio =
      typeof rawProgress === 'number'
        ? Math.max(0, Math.min(1, rawProgress))
        : undefined;
    const secondary = manifest.mapping.secondaryMetrics ?? [];

    return (
      <div className="flex min-h-0 flex-1 flex-col justify-center gap-2.5">
        <div className="flex flex-col gap-1">
          <span className="tabular-nums line-clamp-3 text-xl font-semibold leading-snug tracking-tight">
            {primary}
          </span>
          {subtitle ? (
            <span
              className="truncate text-xs"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {subtitle}
            </span>
          ) : null}
        </div>

        {progressRatio !== undefined ? (
          <div
            className="h-2 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: 'var(--omt-surface-highest)' }}
          >
            <div
              className="h-full rounded-full transition-transform duration-300"
              style={{
                width: `${Math.round(progressRatio * 100)}%`,
                backgroundColor: 'var(--omt-primary)',
              }}
            />
          </div>
        ) : null}

        {secondary.length > 0 ? (
          <div className="omt-hide-compact flex items-center gap-3 text-[11px]">
            {secondary.map((item) => (
              <span
                key={item.label}
                className="tabular-nums"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                {item.label}:{' '}
                <strong style={{ color: 'var(--omt-on-surface)' }}>
                  {data ? interpolateTemplate(item.value, data) : '—'}
                </strong>
              </span>
            ))}
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <WidgetShell
      ariaLabelledBy={headingId}
      hideHeaderInCompact={manifest.template === 'progress-card'}
      header={
        <div className="flex min-w-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <HeaderIcon
              size={16}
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
          </div>

          <IconButton
            size="sm"
            variant="ghost"
            aria-label={isZh ? `刷新 ${title}` : `Refresh ${title}`}
            onClick={() => void loadData(true)}
          >
            <ArrowClockwise size={13} aria-hidden="true" />
          </IconButton>
        </div>
      }
    >
      {manifest.template === 'feed-list'
        ? renderFeedList()
        : manifest.template === 'metric-grid'
          ? renderMetricGrid()
          : renderProgressCard()}
    </WidgetShell>
  );
}
