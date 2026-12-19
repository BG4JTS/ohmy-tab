import { Plus, Storefront, X } from '@phosphor-icons/react';
import {
  type KeyboardEvent,
  lazy,
  type MouseEvent,
  Suspense,
  useMemo,
  useState,
} from 'react';
import { AppIconTile } from '@/components/AppIconTile';
import { TileContextMenu } from '@/components/TileContextMenu';
import { usePointerFlip } from '@/components/use-pointer-flip';
import { useI18n } from '@/i18n/use-i18n';
import type { DesktopItem, DesktopTileSize, WidgetTileSize } from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';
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

const WIDGET_SIZE_CYCLE: WidgetTileSize[] = ['2x1', '2x2', '4x2', '4x3'];

interface DesktopGridProps {
  editMode: boolean;
  showWidgetBoundsDebug?: boolean;
  onOpenGallery: () => void;
  onToggleEditMode?: () => void;
}

interface ContextMenuState {
  item: DesktopItem;
  label: string;
  x: number;
  y: number;
}

export function DesktopGrid({
  editMode,
  showWidgetBoundsDebug,
  onOpenGallery,
  onToggleEditMode,
}: DesktopGridProps) {
  const { t, resolvedLocale } = useI18n(['desktop', 'widgets']);
  const paradigm = useSettingsStore((s) => s.theme.paradigm);
  const desktopItems = useSettingsStore((s) => s.layout.desktopItems);
  const useFavicons = useSettingsStore((s) => s.layout.useFavicons);
  const storeBoundsDebug = useSettingsStore(
    (s) => s.developer.enabled && s.developer.showWidgetBoundsDebug,
  );
  const reorderDesktopItems = useSettingsStore((s) => s.reorderDesktopItems);
  const removeDesktopItem = useSettingsStore((s) => s.removeDesktopItem);
  const resizeDesktopItem = useSettingsStore((s) => s.resizeDesktopItem);
  const boundsDebugActive = showWidgetBoundsDebug ?? storeBoundsDebug;

  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);

  const itemIds = useMemo(() => desktopItems.map((i) => i.id), [desktopItems]);

  const { dragState, registerTile, handleTilePointerDown, reorderWithFlip } =
    usePointerFlip({
      itemIds,
      editMode,
      onReorder: reorderDesktopItems,
      onDragStart: () => setContextMenu(null),
    });

  const handleContextMenu = (
    event: MouseEvent<HTMLElement>,
    item: DesktopItem,
    label: string,
  ) => {
    event.preventDefault();
    setContextMenu({
      item,
      label,
      x: event.clientX,
      y: event.clientY,
    });
  };

  const handleTileKeyDown = (
    event: KeyboardEvent<HTMLElement>,
    index: number,
    id: string,
  ) => {
    if (!editMode) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      const prev = desktopItems[index - 1];
      if (prev) {
        event.preventDefault();
        reorderWithFlip(id, prev.id);
      }
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      const next = desktopItems[index + 1];
      if (next) {
        event.preventDefault();
        reorderWithFlip(id, next.id);
      }
    }
  };

  const cycleWidgetSize = (item: DesktopItem) => {
    if (item.kind === 'app') return;
    let allowedSizes: readonly WidgetTileSize[] = WIDGET_SIZE_CYCLE;
    if (item.kind === 'sandbox-js' && item.manifest.supportedSizes.length > 0) {
      allowedSizes = item.manifest.supportedSizes;
    } else if (item.kind === 'declarative') {
      const spec = resolveDeclarativeSpecById(item.widgetId);
      if (spec && spec.supportedSizes.length > 0) {
        allowedSizes = spec.supportedSizes;
      }
    }
    const idx = allowedSizes.indexOf(item.size);
    const next = allowedSizes[(idx + 1) % allowedSizes.length] ?? '2x2';
    resizeDesktopItem(item.id, next);
  };

  if (desktopItems.length === 0 && !editMode) {
    return (
      <div
        className="omt-card mx-auto flex max-w-md flex-col items-center gap-3 p-8 text-center"
        data-omt-part="desktop-grid"
        data-desktop-grid="true"
        data-editing="false"
      >
        <Storefront
          size={28}
          weight="duotone"
          aria-hidden="true"
          style={{ color: 'var(--omt-primary)' }}
        />
        <p className="text-sm font-medium">{t('desktop.galleryTitle')}</p>
        <Button variant="primary" size="sm" pill onClick={onOpenGallery}>
          <Plus size={14} weight="bold" aria-hidden="true" />
          {t('desktop.addTile')}
        </Button>
      </div>
    );
  }

  return (
    <>
      <div
        data-omt-part="desktop-grid"
        data-desktop-grid="true"
        data-editing={editMode ? 'true' : 'false'}
        data-debug-widget-bounds={boundsDebugActive ? 'true' : 'false'}
        className={`omt-desktop-grid${boundsDebugActive ? ' omt-debug-widget-bounds' : ''}`}
      >
        {desktopItems.map((item, index) => {
          const isDragging = dragState.draggedId === item.id;
          const declSpec =
            item.kind === 'declarative'
              ? resolveDeclarativeSpecById(item.widgetId)
              : null;
          const itemLabel =
            item.kind === 'app'
              ? item.title
              : item.kind === 'sandbox-js'
                ? resolvedLocale === 'zh-CN'
                  ? item.manifest.name.zh
                  : item.manifest.name.en
                : item.title ||
                  (declSpec
                    ? resolveLocaleText(declSpec.name, resolvedLocale, item.widgetId)
                    : item.widgetId);

          return (
            <article
              key={item.id}
              ref={(node) => registerTile(item.id, node)}
              data-omt-part="widget-slot"
              data-omt-item-id={item.id}
              data-omt-widget={
                item.kind === 'declarative'
                  ? item.widgetId
                  : item.kind === 'sandbox-js'
                    ? item.manifest.id
                    : undefined
              }
              data-omt-widget-id={
                item.kind === 'declarative'
                  ? item.widgetId
                  : item.kind === 'sandbox-js'
                    ? item.manifest.id
                    : undefined
              }
              data-tile-id={item.id}
              data-tile-size={item.size}
              tabIndex={editMode ? 0 : undefined}
              onPointerDown={(e) => handleTilePointerDown(item.id, e)}
              onKeyDown={(e) => handleTileKeyDown(e, index, item.id)}
              onContextMenu={(e) => handleContextMenu(e, item, itemLabel)}
              className={`omt-widget-slot omt-focus-ring ${TILE_CLASS[item.size]} ${
                editMode ? 'cursor-grab select-none active:cursor-grabbing' : ''
              }`}
              style={{
                borderRadius: 'var(--omt-radius-card)',
                backgroundColor: isDragging
                  ? 'var(--omt-primary-container)'
                  : undefined,
              }}
            >
              <div
                className="h-full w-full transition-opacity"
                style={{ opacity: isDragging ? 0.3 : 1 }}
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
                      <p
                        className="font-semibold"
                        style={{ color: 'var(--omt-on-surface)' }}
                      >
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
                    onClick={() => removeDesktopItem(item.id)}
                    aria-label={t('desktop.removeItem', { name: itemLabel })}
                    variant="danger"
                    size="sm"
                    pill
                    className="absolute top-1.5 left-1.5 shadow-sm"
                  >
                    <X size={12} weight="bold" aria-hidden="true" />
                  </IconButton>

                  {item.kind !== 'app' ? (
                    <Button
                      onClick={() => cycleWidgetSize(item)}
                      aria-label={t('desktop.resizeItem', { name: itemLabel })}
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
        })}

        {editMode ? (
          <button
            type="button"
            onClick={onOpenGallery}
            aria-label={t('desktop.addTile')}
            className="omt-btn omt-btn-secondary omt-tile-1x1 h-full w-full flex-col gap-1.5 text-xs font-semibold"
            style={{
              border: '1.5px dashed var(--omt-outline)',
              borderRadius: 'var(--omt-radius-card)',
              color: 'var(--omt-on-surface-variant)',
              backgroundColor: 'var(--omt-surface-low)',
            }}
          >
            <Plus size={22} weight="bold" aria-hidden="true" />
            <span>{t('desktop.addTile')}</span>
          </button>
        ) : null}
      </div>

      {contextMenu ? (
        <TileContextMenu
          item={contextMenu.item}
          label={contextMenu.label}
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
          onRemove={removeDesktopItem}
          onResize={resizeDesktopItem}
          onToggleEditMode={onToggleEditMode}
          onOpenGallery={onOpenGallery}
        />
      ) : null}
    </>
  );
}

export default DesktopGrid;
