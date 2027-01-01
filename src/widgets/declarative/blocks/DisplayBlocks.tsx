import { ArrowDownRight, ArrowUpRight } from '@phosphor-icons/react';
import { useId } from 'react';
import { Badge } from '@/ui';
import { evaluateExpr, interpolateTemplate, resolvePath } from '../expr-engine';
import {
  type BadgeBlockNode,
  type HeatmapBlockNode,
  type MetricBlockNode,
  type ProgressBlockNode,
  type SparklineBlockNode,
  sanitizeDeclarativeClassName,
  type TextBlockNode,
} from '../schema';
import { BlockIcon } from './BlockIcon';
import { type BlockRenderProps, resolveToneColor } from './types';

export { FeedBlock, LinkGridBlock, ListBlock } from './CollectionBlocks';

const TEXT_SIZE = {
  xs: 'text-[11px]',
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
  xl: 'text-xl',
} as const;

const TEXT_WEIGHT = {
  normal: 'font-normal',
  medium: 'font-medium',
  semibold: 'font-semibold',
  bold: 'font-bold',
} as const;

export function TextBlock({ node, ctx, onAction }: BlockRenderProps<TextBlockNode>) {
  const content = interpolateTemplate(node.value, ctx);
  const size = TEXT_SIZE[node.size ?? 'sm'];
  const weight = TEXT_WEIGHT[node.weight ?? 'normal'];
  const mono = node.mono ? 'font-mono tabular-nums' : '';
  const truncate = node.truncate ? 'truncate' : '';
  const cls = `${size} ${weight} ${mono} ${truncate} leading-snug ${sanitizeDeclarativeClassName(node.className)}`;
  const textStyle = {
    color: resolveToneColor(node.tone),
    ...(node.lines && !node.truncate
      ? {
          display: '-webkit-box',
          WebkitLineClamp: node.lines,
          WebkitBoxOrient: 'vertical' as const,
          overflow: 'hidden',
        }
      : {}),
  };

  if (node.action) {
    return (
      <button
        type="button"
        onClick={() => onAction(node.action, ctx)}
        className={`omt-focus-ring cursor-pointer border-0 bg-transparent p-0 text-left ${cls}`}
        style={textStyle}
      >
        {content}
      </button>
    );
  }

  return (
    <p className={cls} style={textStyle}>
      {content}
    </p>
  );
}

export function BadgeBlock({ node, ctx, onAction }: BlockRenderProps<BadgeBlockNode>) {
  const label = interpolateTemplate(node.label, ctx);
  const tone =
    node.tone === 'primary' || node.tone === 'tertiary' || node.tone === 'danger'
      ? node.tone
      : 'secondary';
  const badgeEl = (
    <Badge
      tone={tone}
      className={`inline-flex items-center gap-1 ${sanitizeDeclarativeClassName(node.className)}`}
    >
      {node.icon ? (
        <BlockIcon uri={interpolateTemplate(node.icon, ctx)} size={12} />
      ) : null}
      <span>{label}</span>
    </Badge>
  );
  if (node.action) {
    return (
      <button
        type="button"
        onClick={() => onAction(node.action, ctx)}
        className="omt-focus-ring inline-flex shrink-0 cursor-pointer rounded-full border-0 bg-transparent p-0"
      >
        {badgeEl}
      </button>
    );
  }
  return badgeEl;
}

export function MetricBlock({
  node,
  ctx,
  onAction,
}: BlockRenderProps<MetricBlockNode>) {
  const label = interpolateTemplate(node.label, ctx);
  const value = interpolateTemplate(node.value, ctx);
  const unit = node.unit ? interpolateTemplate(node.unit, ctx) : '';
  const delta = node.delta ? interpolateTemplate(node.delta, ctx) : '';

  const inner = (
    <>
      <div className="flex items-center gap-1.5">
        {node.icon ? (
          <BlockIcon uri={interpolateTemplate(node.icon, ctx)} size={14} />
        ) : null}
        <span
          className="truncate text-[11px] font-medium"
          style={{ color: 'var(--omt-on-surface-variant)' }}
        >
          {label}
        </span>
      </div>
      <div className="flex items-baseline gap-1">
        <span
          className="tabular-nums text-lg font-bold tracking-tight"
          style={{ color: 'var(--omt-on-surface)' }}
        >
          {value}
        </span>
        {unit ? (
          <span
            className="text-[11px] font-medium"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {unit}
          </span>
        ) : null}
      </div>
      {delta ? (
        <span
          className="tabular-nums inline-flex items-center gap-0.5 text-[11px] font-medium"
          style={{
            color:
              node.trend === 'down'
                ? 'var(--omt-danger)'
                : node.trend === 'up'
                  ? 'var(--omt-primary)'
                  : 'var(--omt-on-surface-variant)',
          }}
        >
          {node.trend === 'up' ? <ArrowUpRight size={11} aria-hidden="true" /> : null}
          {node.trend === 'down' ? (
            <ArrowDownRight size={11} aria-hidden="true" />
          ) : null}
          {delta}
        </span>
      ) : null}
    </>
  );

  if (node.action) {
    return (
      <button
        type="button"
        onClick={() => onAction(node.action, ctx)}
        className={`omt-decl-metric omt-focus-ring flex min-w-0 cursor-pointer flex-col gap-0.5 rounded-lg border-0 bg-transparent p-0 text-left ${sanitizeDeclarativeClassName(node.className)}`}
      >
        {inner}
      </button>
    );
  }

  return (
    <div
      className={`omt-decl-metric flex min-w-0 flex-col gap-0.5 ${sanitizeDeclarativeClassName(node.className)}`}
    >
      {inner}
    </div>
  );
}

export function ProgressBlock({ node, ctx }: BlockRenderProps<ProgressBlockNode>) {
  const rawVal =
    typeof node.value === 'number'
      ? node.value
      : Number(interpolateTemplate(node.value, ctx));
  const rawMax =
    typeof node.max === 'number'
      ? node.max
      : Number(interpolateTemplate(node.max ?? '100', ctx));
  const safeMax = Number.isFinite(rawMax) && rawMax > 0 ? rawMax : 100;
  const pct = Math.max(
    0,
    Math.min(100, Number.isFinite(rawVal) ? (rawVal / safeMax) * 100 : 0),
  );
  const label = node.label ? interpolateTemplate(node.label, ctx) : '';

  return (
    <div
      className={`flex flex-col gap-1 ${sanitizeDeclarativeClassName(node.className)}`}
    >
      {label || node.showPercent ? (
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="truncate" style={{ color: 'var(--omt-on-surface-variant)' }}>
            {label}
          </span>
          {node.showPercent ? (
            <span
              className="tabular-nums font-semibold"
              style={{ color: 'var(--omt-on-surface)' }}
            >
              {Math.round(pct * 10) / 10}%
            </span>
          ) : null}
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || 'Progress'}
        className="h-2 w-full overflow-hidden rounded-full"
        style={{ backgroundColor: 'var(--omt-surface-high)' }}
      >
        <div
          className="h-full rounded-full transition-[width]"
          style={{
            width: `${pct}%`,
            backgroundColor: resolveToneColor(node.tone ?? 'primary'),
          }}
        />
      </div>
    </div>
  );
}

export function SparklineBlock({ node, ctx }: BlockRenderProps<SparklineBlockNode>) {
  const gradId = useId();
  const rawList = Array.isArray(node.values)
    ? node.values
    : evaluateExpr(node.values, ctx);
  const points = Array.isArray(rawList)
    ? rawList.map((n) => Number(n)).filter((n) => Number.isFinite(n))
    : [];

  if (points.length < 2) return null;

  const width = 200;
  const height = node.height ?? 40;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const coords = points.map((val, idx) => {
    const x = (idx / (points.length - 1)) * width;
    const y = height - 4 - ((val - min) / range) * (height - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const linePoints = coords.join(' ');
  const areaPoints = `0,${height} ${linePoints} ${width},${height}`;
  const strokeColor = resolveToneColor(node.tone ?? 'primary');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      role="img"
      aria-label="Trend sparkline"
      className={`w-full ${sanitizeDeclarativeClassName(node.className)}`}
      style={{ height }}
    >
      {node.showArea ? (
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
          </linearGradient>
        </defs>
      ) : null}
      {node.showArea ? <polygon points={areaPoints} fill={`url(#${gradId})`} /> : null}
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={linePoints}
      />
    </svg>
  );
}

export function HeatmapBlock({
  node,
  ctx,
  onKvMutate,
}: BlockRenderProps<HeatmapBlockNode>) {
  const weeks = Math.max(4, Math.min(26, node.weeks ?? 12));
  const totalDays = weeks * 7;
  const rawCells = node.cells
    ? evaluateExpr(node.cells, ctx)
    : node.source
      ? resolvePath(ctx, `data.${node.source}`)
      : undefined;
  const activeMap: Record<string, number> =
    rawCells && typeof rawCells === 'object' && !Array.isArray(rawCells)
      ? (rawCells as Record<string, number>)
      : {};

  const today = new Date();
  const keys: string[] = [];
  for (let i = totalDays - 1; i >= 0; i -= 1) {
    const d = new Date(today.getTime() - i * 86_400_000);
    keys.push(d.toISOString().slice(0, 10));
  }
  const todayKey = keys[keys.length - 1] ?? '';

  const toggleDay = (dayKey: string) => {
    if (!node.interactive || !node.source) return;
    onKvMutate(node.source, (prev) => {
      const map =
        prev && typeof prev === 'object' && !Array.isArray(prev)
          ? { ...(prev as Record<string, number>) }
          : {};
      const nextLevel = ((map[dayKey] ?? 0) + 1) % 4;
      if (nextLevel === 0) delete map[dayKey];
      else map[dayKey] = nextLevel;
      return map;
    });
  };

  return (
    <div
      className={`flex flex-col gap-1.5 ${sanitizeDeclarativeClassName(node.className)}`}
    >
      {node.label ? (
        <div className="flex items-center justify-between text-[11px]">
          <span style={{ color: 'var(--omt-on-surface-variant)' }}>
            {interpolateTemplate(node.label, ctx)}
          </span>
          {node.interactive && node.source ? (
            <button
              type="button"
              onClick={() => toggleDay(todayKey)}
              className="omt-btn omt-btn-tonal px-2 py-0.5 text-[10px] font-semibold"
            >
              +1 Today
            </button>
          ) : null}
        </div>
      ) : null}
      <div
        className="omt-decl-heatmap grid gap-1"
        style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}
      >
        {keys.map((dayKey) => {
          const level = Math.max(0, Math.min(3, Number(activeMap[dayKey] ?? 0)));
          const opacity = level === 0 ? 1 : level === 1 ? 0.35 : level === 2 ? 0.65 : 1;
          return (
            <button
              key={dayKey}
              type="button"
              disabled={!node.interactive}
              onClick={() => toggleDay(dayKey)}
              title={`${dayKey}: ${level}`}
              aria-label={`${dayKey}: level ${level}`}
              className="aspect-square w-full rounded-[3px] border-0 p-0"
              style={{
                backgroundColor:
                  level === 0 ? 'var(--omt-surface-high)' : 'var(--omt-primary)',
                opacity,
                cursor: node.interactive ? 'pointer' : 'default',
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
