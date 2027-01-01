import { X } from '@phosphor-icons/react';
import {
  type KeyboardEvent,
  lazy,
  type MouseEvent,
  memo,
  type PointerEvent,
  Suspense,
  useCallback,
} from 'react';
import { AppIconTile } from '@/components/AppIconTile';
import { TileErrorBoundary } from '@/components/TileErrorBoundary';
import type { DesktopItem, DesktopTileSize } from '@/schemas/dotfiles';
import type { ThemeParadigm } from '@/themes/types';
import { Button, IconButton } from '@/ui';
import { resolveDeclarativeSpecById } from '@/widgets/declarative/core-blueprints';
import { DeclarativeWidgetHost } from '@/widgets/declarative/DeclarativeWidgetHost';
import { resolveLocaleText } from '@/widgets/declarative/schema';

const IS_STORE_BUILD =
  typeof __OMT_STORE_BUILD__ !== 'undefined' && __OMT_STORE_BUILD__;
const LazyWidgetSandboxHost = IS_STORE_BUILD
  ? null
  : lazy(() => import('@/widgets/sandbox/WidgetSandboxHost'));

const TILE_CLASS: Record<DesktopTileSize, string> = {
  '1x1': 'omt-tile-1x1',
  '2x1': 'omt-tile-2x1',
  '2x2': 'omt-tile-2x2',
  '4x2': 'omt-tile-4x2',
  '4x3': 'omt-tile-4x3',
};

export interface DesktopGridTileProps {
  item: DesktopItem;
  index: number;
  isDragging: boolean;
  editMode: boolean;
  paradigm: ThemeParadigm;
  useFavicons: boolean;
  resolvedLocale: string;
  removeLabel: string;
  resizeLabel: string;
  registerTile: (id: string, node: HTMLElement | null) => void;
  onPointerDown: (id: string, event: PointerEvent<HTMLElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>, index: number, id: string) => void;
  onContextMenu: (
    event: MouseEvent<HTMLElement>,
    item: DesktopItem,
    label: string,
  ) => void;
  onRemove: (id: string) => void;
  onCycleSize: (item: DesktopItem) => void;
}

export function resolveDesktopItemLabel(
  item: DesktopItem,
  resolvedLocale: string,
): string {
  if (item.kind === 'app') return item.title;
  if (item.kind === 'sandbox-js') {
    return resolvedLocale === 'zh-CN' ? item.manifest.name.zh : item.manifest.name.en;
  }
  const declSpec = resolveDeclarativeSpecById(item.widgetId);
  return (
    item.title ||
    (declSpec
      ? resolveLocaleText(declSpec.name, resolvedLocale, item.widgetId)
      : item.widgetId)
  );
}

export const DesktopGridTile = memo(function DesktopGridTile({
  item,
  index,
  isDragging,
  editMode,
  paradigm,
  useFavicons,
  resolvedLocale,
  removeLabel,
  resizeLabel,
  registerTile,
  onPointerDown,
  onKeyDown,
  onContextMenu,
  onRemove,
  onCycleSize,
}: DesktopGridTileProps) {
  const itemLabel = resolveDesktopItemLabel(item, resolvedLocale);

  const handleRef = useCallback(
    (node: HTMLElement | null) => registerTile(item.id, node),
    [registerTile, item.id],
  );
  const handlePointerDown = useCallback(
    (e: PointerEvent<HTMLElement>) => onPointerDown(item.id, e),
    [onPointerDown, item.id],
  );
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLElement>) => onKeyDown(e, index, item.id),
    [onKeyDown, index, item.id],
  );
  const handleContextMenu = useCallback(
    (e: MouseEvent<HTMLElement>) => onContextMenu(e, item, itemLabel),
    [onContextMenu, item, itemLabel],
  );
  const handleRemove = useCallback(() => onRemove(item.id), [onRemove, item.id]);
  const handleCycleSize = useCallback(() => onCycleSize(item), [onCycleSize, item]);

  const widgetId =
    item.kind === 'declarative'
      ? item.widgetId
      : item.kind === 'sandbox-js'
        ? item.manifest.id
        : undefined;

  return (
    <article
      ref={handleRef}
      data-omt-part="widget-slot"
      data-omt-item-id={item.id}
      data-omt-widget={widgetId}
      data-omt-widget-id={widgetId}
      data-tile-id={item.id}
      data-tile-size={item.size}
      tabIndex={editMode ? 0 : undefined}
      onPointerDown={handlePointerDown}
      onKeyDown={handleKeyDown}
      onContextMenu={handleContextMenu}
      className={`omt-widget-slot omt-focus-ring ${TILE_CLASS[item.size]} ${
        editMode ? 'cursor-grab select-none active:cursor-grabbing' : ''
      }`}
      style={{
        borderRadius: 'var(--omt-radius-card)',
        backgroundColor: isDragging ? 'var(--omt-primary-container)' : undefined,
      }}
    >
      <div
        className="h-full w-full transition-opacity"
        style={{ opacity: isDragging ? 0.3 : 1 }}
      >
        <TileErrorBoundary
          label={itemLabel}
          isZh={resolvedLocale === 'zh-CN'}
          resetKey={`${item.id}:${item.size}:${item.kind}`}
        >
          {item.kind === 'app' ? (
            <AppIconTile
              item={item}
              paradigm={paradigm}
              useFavicons={useFavicons}
              editMode={editMode}
            />
          ) : item.kind === 'sandbox-js' ? (
            LazyWidgetSandboxHost ? (
              <Suspense
                fallback={
                  <div
                    className="omt-card h-full animate-pulse p-5"
                    aria-hidden="true"
                  />
                }
              >
                <LazyWidgetSandboxHost
                  manifest={item.manifest}
                  instanceId={item.id}
                  size={item.size}
                  editMode={editMode}
                  instanceConfig={item.instanceConfig}
                />
              </Suspense>
            ) : (
              <div
                className="omt-card flex h-full flex-col items-center justify-center gap-1.5 p-4 text-center text-xs"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                <p className="font-semibold" style={{ color: 'var(--omt-on-surface)' }}>
                  {itemLabel}
                </p>
                <p>
                  {resolvedLocale === 'zh-CN'
                    ? 'JS 沙箱组件需使用 GitHub 完整版。'
                    : 'JS sandbox widgets require the full GitHub build.'}
                </p>
              </div>
            )
          ) : (
            <DeclarativeWidgetHost
              itemId={item.id}
              widgetId={item.widgetId}
              size={item.size}
              source={item.source}
              surfaceStyle={item.surfaceStyle}
              instanceConfig={item.instanceConfig}
              editMode={editMode}
            />
          )}
        </TileErrorBoundary>
      </div>

      {editMode ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              border: isDragging
                ? '1.5px dashed var(--omt-primary)'
                : '1.5px dashed var(--omt-outline)',
              borderRadius: 'var(--omt-radius-card)',
            }}
          />

          <IconButton
            onClick={handleRemove}
            aria-label={removeLabel}
            variant="danger"
            size="sm"
            pill
            className="absolute top-1.5 left-1.5 shadow-sm"
          >
            <X size={12} weight="bold" aria-hidden="true" />
          </IconButton>

          {item.kind !== 'app' ? (
            <Button
              onClick={handleCycleSize}
              aria-label={resizeLabel}
              variant="primary"
              size="sm"
              pill
              className="tabular-nums absolute top-1.5 right-1.5 h-7 px-2 py-0 text-[11px] font-bold shadow-sm"
            >
              {item.size}
            </Button>
          ) : null}
        </>
      ) : null}
    </article>
  );
});
