import { evaluateExpr, interpolateTemplate } from '../expr-engine';
import {
  type FeedBlockNode,
  type LinkGridBlockNode,
  type ListBlockNode,
  sanitizeDeclarativeClassName,
} from '../schema';
import { BlockIcon } from './BlockIcon';
import type { BlockRenderProps } from './types';

export function ListBlock({ node, ctx }: BlockRenderProps<ListBlockNode>) {
  const raw = evaluateExpr(node.items, ctx);
  const items = Array.isArray(raw) ? raw.slice(0, node.limit ?? 12) : [];

  if (items.length === 0) {
    return (
      <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
        {node.emptyText ? interpolateTemplate(node.emptyText, ctx) : 'No items yet.'}
      </p>
    );
  }

  return (
    <ul
      className={`omt-scroll flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto ${sanitizeDeclarativeClassName(node.className)}`}
    >
      {items.map((entry) => {
        const rec =
          entry && typeof entry === 'object'
            ? (entry as Record<string, unknown>)
            : { title: String(entry) };
        const title = String(rec[node.titleField ?? 'title'] ?? '');
        const subtitle = node.subtitleField
          ? String(rec[node.subtitleField] ?? '')
          : '';
        const meta = node.metaField ? String(rec[node.metaField] ?? '') : '';
        const url = node.urlField ? String(rec[node.urlField] ?? '') : '';
        const icon = node.iconField ? String(rec[node.iconField] ?? '') : '';
        const safeHref = /^https?:\/\//i.test(url) ? url : null;
        const rowKey = String(rec.id ?? (url || title));

        const row = (
          <div className="flex min-w-0 items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-[var(--omt-surface-high)]">
            <div className="flex min-w-0 items-center gap-2">
              {icon ? <BlockIcon uri={icon} size={14} label={title} /> : null}
              <div className="min-w-0">
                <p
                  className="truncate font-medium"
                  style={{ color: 'var(--omt-on-surface)' }}
                >
                  {title}
                </p>
                {subtitle ? (
                  <p
                    className="truncate text-[11px]"
                    style={{ color: 'var(--omt-on-surface-variant)' }}
                  >
                    {subtitle}
                  </p>
                ) : null}
              </div>
            </div>
            {meta ? (
              <span
                className="tabular-nums shrink-0 text-[10px]"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                {meta}
              </span>
            ) : null}
          </div>
        );

        return (
          <li key={rowKey}>
            {safeHref ? (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="block no-underline"
              >
                {row}
              </a>
            ) : (
              row
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function FeedBlock({ node, ctx }: BlockRenderProps<FeedBlockNode>) {
  const raw = evaluateExpr(node.items, ctx);
  const items = Array.isArray(raw) ? raw.slice(0, node.limit ?? 10) : [];

  if (items.length === 0) {
    return (
      <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
        {node.emptyText ? interpolateTemplate(node.emptyText, ctx) : 'No feed items.'}
      </p>
    );
  }

  return (
    <ul
      className={`omt-scroll flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto ${sanitizeDeclarativeClassName(node.className)}`}
    >
      {items.map((entry) => {
        const rec = (entry && typeof entry === 'object' ? entry : {}) as Record<
          string,
          unknown
        >;
        const title = String(rec.title ?? '');
        const url = String(rec.url ?? '');
        const source = String(rec.source ?? '');
        const published = String(rec.publishedAt ?? '');
        const safeHref = /^https?:\/\//i.test(url) ? url : undefined;
        const itemKey = String(rec.id ?? (url || title));

        return (
          <li key={itemKey}>
            <a
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col gap-0.5 rounded-lg px-2 py-1.5 no-underline hover:bg-[var(--omt-surface-high)]"
            >
              <span
                className="line-clamp-2 text-xs font-medium leading-snug"
                style={{ color: 'var(--omt-on-surface)' }}
              >
                {title}
              </span>
              {(node.showSource && source) || (node.showDate && published) ? (
                <span
                  className="truncate text-[10px]"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  {[
                    node.showSource ? source : '',
                    node.showDate ? published.slice(0, 16) : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              ) : null}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export function LinkGridBlock({ node, ctx }: BlockRenderProps<LinkGridBlockNode>) {
  const raw = evaluateExpr(node.items, ctx);
  const items = Array.isArray(raw) ? raw.slice(0, node.limit ?? 12) : [];
  const cols = Math.max(1, Math.min(6, node.columns ?? 3));

  if (items.length === 0) {
    return (
      <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
        {node.emptyText ? interpolateTemplate(node.emptyText, ctx) : 'No links yet.'}
      </p>
    );
  }

  return (
    <div
      className={`omt-decl-link-grid omt-scroll grid min-h-0 flex-1 gap-1.5 overflow-y-auto ${sanitizeDeclarativeClassName(node.className)}`}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {items.map((entry) => {
        const rec = (entry && typeof entry === 'object' ? entry : {}) as Record<
          string,
          unknown
        >;
        const title = String(rec.title ?? 'Link');
        const url = String(rec.url ?? '');
        const safeHref = /^https?:\/\//i.test(url) ? url : '#';
        const linkKey = String(rec.id ?? (url || title));
        const monogram =
          title
            .replace(/[^A-Za-z0-9\u4e00-\u9fff]/g, '')
            .slice(0, 2)
            .toUpperCase() || '?';

        return (
          <a
            key={linkKey}
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-w-0 items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium no-underline transition-colors hover:bg-[var(--omt-surface-high)]"
            style={{
              backgroundColor: 'var(--omt-surface-low)',
              color: 'var(--omt-on-surface)',
            }}
          >
            <span
              aria-hidden="true"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold"
              style={{
                backgroundColor: 'var(--omt-primary-container)',
                color: 'var(--omt-on-primary-container)',
              }}
            >
              {monogram}
            </span>
            <span className="truncate">{title}</span>
          </a>
        );
      })}
    </div>
  );
}
