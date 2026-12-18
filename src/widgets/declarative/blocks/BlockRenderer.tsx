import type { ReactNode } from 'react';
import { type ExprContext, evaluateCondition, resolveEachItems } from '../expr-engine';
import type { ActionRef, DeclarativeBlockNode } from '../schema';
import {
  BadgeBlock,
  FeedBlock,
  HeatmapBlock,
  LinkGridBlock,
  ListBlock,
  MetricBlock,
  ProgressBlock,
  SparklineBlock,
  TextBlock,
} from './DisplayBlocks';
import {
  BreathingGuideBlock,
  ChecklistEditorBlock,
  CountdownViewBlock,
  LiveClockBlock,
  NotePadBlock,
  PomodoroTimerBlock,
} from './InteractiveBlocks';
import {
  DividerBlock,
  GridBlock,
  HeaderBlock,
  SpacerBlock,
  StackBlock,
} from './LayoutBlocks';
import type { BlockRenderProps } from './types';

interface RenderDeclarativeTreeOptions {
  instanceId: string;
  onAction: (action: ActionRef | undefined, ctx: ExprContext) => void;
  onKvMutate: (key: string, updater: (prev: unknown) => unknown) => void;
}

export function renderDeclarativeNode(
  node: DeclarativeBlockNode,
  ctx: ExprContext,
  key: string,
  opts: RenderDeclarativeTreeOptions,
): ReactNode {
  if (!evaluateCondition(node.when, ctx)) return null;

  const renderChild = (
    child: DeclarativeBlockNode,
    childCtx: ExprContext,
    childKey: string,
  ): ReactNode => renderDeclarativeNode(child, childCtx, childKey, opts);

  const renderSingle = (targetCtx: ExprContext, targetKey: string): ReactNode => {
    const base: BlockRenderProps<DeclarativeBlockNode> = {
      node,
      ctx: targetCtx,
      instanceId: opts.instanceId,
      renderNode: renderChild,
      onAction: opts.onAction,
      onKvMutate: opts.onKvMutate,
    };

    switch (node.type) {
      case 'stack':
        return (
          <StackBlock key={targetKey} {...(base as BlockRenderProps<typeof node>)} />
        );
      case 'grid':
        return (
          <GridBlock key={targetKey} {...(base as BlockRenderProps<typeof node>)} />
        );
      case 'header':
        return (
          <HeaderBlock key={targetKey} {...(base as BlockRenderProps<typeof node>)} />
        );
      case 'divider':
        return (
          <DividerBlock key={targetKey} {...(base as BlockRenderProps<typeof node>)} />
        );
      case 'spacer':
        return (
          <SpacerBlock key={targetKey} {...(base as BlockRenderProps<typeof node>)} />
        );
      case 'text':
        return (
          <TextBlock key={targetKey} {...(base as BlockRenderProps<typeof node>)} />
        );
      case 'badge':
        return (
          <BadgeBlock key={targetKey} {...(base as BlockRenderProps<typeof node>)} />
        );
      case 'metric':
        return (
          <MetricBlock key={targetKey} {...(base as BlockRenderProps<typeof node>)} />
        );
      case 'progress':
        return (
          <ProgressBlock key={targetKey} {...(base as BlockRenderProps<typeof node>)} />
        );
      case 'sparkline':
        return (
          <SparklineBlock
            key={targetKey}
            {...(base as BlockRenderProps<typeof node>)}
          />
        );
      case 'heatmap':
        return (
          <HeatmapBlock key={targetKey} {...(base as BlockRenderProps<typeof node>)} />
        );
      case 'list':
        return (
          <ListBlock key={targetKey} {...(base as BlockRenderProps<typeof node>)} />
        );
      case 'feed':
        return (
          <FeedBlock key={targetKey} {...(base as BlockRenderProps<typeof node>)} />
        );
      case 'link-grid':
        return (
          <LinkGridBlock key={targetKey} {...(base as BlockRenderProps<typeof node>)} />
        );
      case 'live-clock':
        return (
          <LiveClockBlock
            key={targetKey}
            {...(base as BlockRenderProps<typeof node>)}
          />
        );
      case 'countdown-view':
        return (
          <CountdownViewBlock
            key={targetKey}
            {...(base as BlockRenderProps<typeof node>)}
          />
        );
      case 'pomodoro-timer':
        return (
          <PomodoroTimerBlock
            key={targetKey}
            {...(base as BlockRenderProps<typeof node>)}
          />
        );
      case 'checklist-editor':
        return (
          <ChecklistEditorBlock
            key={targetKey}
            {...(base as BlockRenderProps<typeof node>)}
          />
        );
      case 'note-pad':
        return (
          <NotePadBlock key={targetKey} {...(base as BlockRenderProps<typeof node>)} />
        );
      case 'breathing-guide':
        return (
          <BreathingGuideBlock
            key={targetKey}
            {...(base as BlockRenderProps<typeof node>)}
          />
        );
    }
  };

  if (node.each) {
    const items = resolveEachItems(node.each, ctx, node.limit);
    return items.map((item, index) =>
      renderSingle(
        {
          ...ctx,
          item,
          index,
          ...(node.as ? { [node.as]: item } : {}),
        },
        `${key}-${index}`,
      ),
    );
  }

  return renderSingle(ctx, key);
}
