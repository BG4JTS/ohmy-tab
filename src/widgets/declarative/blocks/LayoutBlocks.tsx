import { Badge } from '@/ui';
import { interpolateTemplate } from '../expr-engine';
import {
  type DividerBlockNode,
  type GridBlockNode,
  type HeaderBlockNode,
  type SpacerBlockNode,
  type StackBlockNode,
  sanitizeDeclarativeClassName,
} from '../schema';
import { BlockIcon } from './BlockIcon';
import { type BlockRenderProps, GAP_CLASS } from './types';

const ALIGN_CLASS = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
} as const;

const JUSTIFY_CLASS = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  between: 'justify-between',
} as const;

const SPACER_CLASS = {
  xs: 'h-1 w-1 shrink-0',
  sm: 'h-2 w-2 shrink-0',
  md: 'h-3 w-3 shrink-0',
  lg: 'h-4 w-4 shrink-0',
  flex: 'flex-1',
} as const;

export function StackBlock({
  node,
  ctx,
  renderNode,
}: BlockRenderProps<StackBlockNode>) {
  const dir = node.direction === 'horizontal' ? 'flex-row' : 'flex-col';
  const gap = GAP_CLASS[node.gap ?? 'sm'];
  const align = node.align ? ALIGN_CLASS[node.align] : '';
  const justify = node.justify ? JUSTIFY_CLASS[node.justify] : '';
  const wrap = node.wrap ? 'flex-wrap' : '';

  return (
    <div
      className={`omt-decl-stack ${dir} ${gap} ${align} ${justify} ${wrap} ${sanitizeDeclarativeClassName(node.className)}`}
    >
      {node.children.map((child, idx) =>
        renderNode(child, ctx, `stack-${idx}-${child.type}`),
      )}
    </div>
  );
}

export function GridBlock({ node, ctx, renderNode }: BlockRenderProps<GridBlockNode>) {
  const cols = Math.max(1, Math.min(6, node.columns ?? 2));
  const gap = GAP_CLASS[node.gap ?? 'sm'];

  return (
    <div
      className={`omt-decl-grid ${gap} ${sanitizeDeclarativeClassName(node.className)}`}
      style={{
        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
      }}
    >
      {node.children.map((child, idx) =>
        renderNode(child, ctx, `grid-${idx}-${child.type}`),
      )}
    </div>
  );
}

export function HeaderBlock({
  node,
  ctx,
  onAction,
}: BlockRenderProps<HeaderBlockNode>) {
  const title = interpolateTemplate(node.title, ctx);
  const subtitle = node.subtitle ? interpolateTemplate(node.subtitle, ctx) : '';
  const badgeText = node.badge ? interpolateTemplate(node.badge, ctx) : '';
  const clickable = Boolean(node.action);

  return (
    <header
      data-omt-part="widget-header"
      className={`omt-decl-header flex shrink-0 items-center justify-between gap-2 ${sanitizeDeclarativeClassName(node.className)}`}
    >
      <div className="flex min-w-0 items-center gap-2">
        {node.icon ? (
          <BlockIcon
            uri={interpolateTemplate(node.icon, ctx)}
            size={16}
            label={title}
          />
        ) : null}
        <div className="min-w-0">
          <h3
            className="truncate text-xs font-semibold tracking-tight"
            style={{ color: 'var(--omt-on-surface)' }}
          >
            {title}
          </h3>
          {subtitle ? (
            <p
              className="omt-decl-header-sub truncate text-[11px]"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {subtitle}
            </p>
          ) : null}
        </div>
      </div>

      {badgeText ? (
        clickable ? (
          <button
            type="button"
            onClick={() => onAction(node.action, ctx)}
            className="omt-focus-ring shrink-0 cursor-pointer rounded-full border-0 bg-transparent p-0"
          >
            <Badge tone="secondary" className="tabular-nums">
              {badgeText}
            </Badge>
          </button>
        ) : (
          <Badge tone="secondary" className="tabular-nums shrink-0">
            {badgeText}
          </Badge>
        )
      ) : null}
    </header>
  );
}

export function DividerBlock({ node }: BlockRenderProps<DividerBlockNode>) {
  return (
    <hr
      className={`my-0.5 border-0 ${sanitizeDeclarativeClassName(node.className)}`}
      style={{
        height: '1px',
        backgroundColor: 'var(--omt-outline-variant)',
      }}
    />
  );
}

export function SpacerBlock({ node }: BlockRenderProps<SpacerBlockNode>) {
  const cls = SPACER_CLASS[node.size ?? 'sm'];
  return (
    <div
      aria-hidden="true"
      className={`${cls} ${sanitizeDeclarativeClassName(node.className)}`}
    />
  );
}
