import type { ReactNode } from 'react';
import type { ExprContext } from '../expr-engine';
import type { ActionRef, DeclarativeBlockNode, ToneToken } from '../schema';

export interface BlockRenderProps<
  T extends DeclarativeBlockNode = DeclarativeBlockNode,
> {
  node: T;
  ctx: ExprContext;
  instanceId: string;
  renderNode: (node: DeclarativeBlockNode, ctx: ExprContext, key: string) => ReactNode;
  onAction: (action: ActionRef | undefined, ctx: ExprContext) => void;
  onKvMutate: (key: string, updater: (prev: unknown) => unknown) => void;
}

export function resolveToneColor(tone: ToneToken | undefined): string {
  switch (tone) {
    case 'muted':
      return 'var(--omt-on-surface-variant)';
    case 'primary':
      return 'var(--omt-primary)';
    case 'secondary':
      return 'var(--omt-secondary)';
    case 'tertiary':
      return 'var(--omt-tertiary)';
    case 'danger':
      return 'var(--omt-danger)';
    default:
      return 'var(--omt-on-surface)';
  }
}

export const GAP_CLASS: Record<'none' | 'xs' | 'sm' | 'md' | 'lg', string> = {
  none: 'gap-0',
  xs: 'gap-1',
  sm: 'gap-2',
  md: 'gap-3',
  lg: 'gap-4',
};
