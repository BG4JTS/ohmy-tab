import { Plus, Storefront } from '@phosphor-icons/react';
import {
  type KeyboardEvent,
  type MouseEvent,
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';
import { DesktopGridTile, resolveDesktopItemLabel } from '@/components/DesktopGridTile';
import { TileContextMenu } from '@/components/TileContextMenu';
import { usePointerFlip } from '@/components/use-pointer-flip';
import { useI18n } from '@/i18n/use-i18n';
import type { DesktopItem, WidgetTileSize } from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Button } from '@/ui';
import { resolveDeclarativeSpecById } from '@/widgets/declarative/core-blueprints';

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

function DesktopGrid({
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
  const desktopItemsRef = useRef(desktopItems);
  desktopItemsRef.current = desktopItems;

  const itemIds = useMemo(() => desktopItems.map((i) => i.id), [desktopItems]);

  const handleDragStart = useCallback(() => setContextMenu(null), []);

  const { dragState, registerTile, handleTilePointerDown, reorderWithFlip } =
    usePointerFlip({
      itemIds,
      editMode,
      onReorder: reorderDesktopItems,
      onDragStart: handleDragStart,
    });

  const handleContextMenu = useCallback(
    (event: MouseEvent<HTMLElement>, item: DesktopItem, label: string) => {
      event.preventDefault();
      setContextMenu({
        item,
        label,
        x: event.clientX,
        y: event.clientY,
      });
    },
    [],
  );

  const handleTileKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>, index: number, id: string) => {
      if (!editMode) return;
      const items = desktopItemsRef.current;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        const prev = items[index - 1];
        if (prev) {
          event.preventDefault();
          reorderWithFlip(id, prev.id);
        }
      } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        const next = items[index + 1];
        if (next) {
          event.preventDefault();
          reorderWithFlip(id, next.id);
        }
      }
    },
    [editMode, reorderWithFlip],
  );

  const cycleWidgetSize = useCallback(
    (item: DesktopItem) => {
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
    },
    [resizeDesktopItem],
  );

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
          const itemLabel = resolveDesktopItemLabel(item, resolvedLocale);
          return (
            <DesktopGridTile
              key={item.id}
              item={item}
              index={index}
              isDragging={dragState.draggedId === item.id}
              editMode={editMode}
              paradigm={paradigm}
              useFavicons={useFavicons}
              resolvedLocale={resolvedLocale}
              removeLabel={t('desktop.removeItem', { name: itemLabel })}
              resizeLabel={t('desktop.resizeItem', { name: itemLabel })}
              registerTile={registerTile}
              onPointerDown={handleTilePointerDown}
              onKeyDown={handleTileKeyDown}
              onContextMenu={handleContextMenu}
              onRemove={removeDesktopItem}
              onCycleSize={cycleWidgetSize}
            />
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
