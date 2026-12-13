import { Plus, Storefront } from '@phosphor-icons/react';
import { type DragEvent, type MouseEvent, Suspense, useState } from 'react';
import { TileContextMenu } from '@/components/TileContextMenu';
import { useI18n } from '@/i18n/use-i18n';
import type {
  DesktopAppItem,
  DesktopItem,
  DesktopTileSize,
  WidgetTileSize,
} from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';
import { WIDGET_REGISTRY } from '@/widgets/registry';

function getFaviconUrl(pageUrl: string): string | null {
  try {
    const rt = (
      globalThis as unknown as {
        chrome?: { runtime?: { getURL?: (p: string) => string } };
      }
    ).chrome?.runtime;
    if (rt?.getURL) {
      return `${rt.getURL('/_favicon/')}?pageUrl=${encodeURIComponent(pageUrl)}&size=64`;
    }
  } catch {
    // Ignore outside extension context
  }
  return null;
}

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
  onOpenGallery: () => void;
  onToggleEditMode?: () => void;
}

interface ContextMenuState {
  item: DesktopItem;
  label: string;
  x: number;
  y: number;
}

function AppIconTile({
  item,
  useFavicons,
  editMode,
}: {
  item: DesktopAppItem;
  useFavicons: boolean;
  editMode: boolean;
}) {
  const initial = item.title.trim().charAt(0).toUpperCase() || '#';
  const faviconUrl = useFavicons ? getFaviconUrl(item.url) : null;

  return (
    <a
      href={item.url}
      onClick={(e) => {
        if (editMode) e.preventDefault();
      }}
      draggable={false}
      className="omt-app-tile group"
    >
      <span
        aria-hidden="true"
        className="omt-squircle text-xl font-semibold tracking-tight"
        style={{
          background: item.accentColor
            ? `linear-gradient(155deg, ${item.accentColor}f0 0%, ${item.accentColor}b8 100%)`
            : 'var(--omt-primary-container)',
          color: item.accentColor ? '#ffffff' : 'var(--omt-on-primary-container)',
        }}
      >
        {faviconUrl ? (
          <img
            src={faviconUrl}
            alt=""
            width={28}
            height={28}
            className="h-7 w-7 rounded-md"
          />
        ) : (
          initial
        )}
      </span>
      <span
        className="omt-clock-shadow max-w-full truncate px-1 text-xs font-medium"
        style={{ color: 'var(--omt-on-bg)' }}
      >
        {item.title}
      </span>
    </a>
  );
}

export function DesktopGrid({
  editMode,
  onOpenGallery,
  onToggleEditMode,
}: DesktopGridProps) {
  const { t } = useI18n();
  const desktopItems = useSettingsStore((s) => s.layout.desktopItems);
  const useFavicons = useSettingsStore((s) => s.layout.useFavicons);
  const reorderDesktopItems = useSettingsStore((s) => s.reorderDesktopItems);
  const removeDesktopItem = useSettingsStore((s) => s.removeDesktopItem);
  const resizeDesktopItem = useSettingsStore((s) => s.resizeDesktopItem);

  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);

  const handleDragStart = (id: string, event: DragEvent<HTMLElement>) => {
    setContextMenu(null);
    setDraggedId(id);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', id);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverId(null);
  };

  const handleDrop = (targetId: string, event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    const sourceId = draggedId ?? event.dataTransfer.getData('text/plain');
    if (sourceId && sourceId !== targetId) {
      reorderDesktopItems(sourceId, targetId);
    }
    setDraggedId(null);
    setDragOverId(null);
  };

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

  const cycleWidgetSize = (item: DesktopItem) => {
    if (item.kind !== 'widget') return;
    const idx = WIDGET_SIZE_CYCLE.indexOf(item.size);
    const next = WIDGET_SIZE_CYCLE[(idx + 1) % WIDGET_SIZE_CYCLE.length] ?? '2x2';
    resizeDesktopItem(item.id, next);
  };

  if (desktopItems.length === 0 && !editMode) {
    return (
      <div
        className="omt-card mx-auto flex max-w-md flex-col items-center gap-3 p-8 text-center"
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
        <button
          type="button"
          onClick={onOpenGallery}
          className="omt-m3-morph inline-flex cursor-pointer items-center gap-1.5 px-4 py-2 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--omt-primary)',
            color: 'var(--omt-on-primary)',
            borderRadius: 'var(--omt-radius-pill)',
          }}
        >
          <Plus size={14} weight="bold" aria-hidden="true" />
          {t('desktop.addTile')}
        </button>
      </div>
    );
  }

  return (
    <>
      <div
        data-desktop-grid="true"
        data-editing={editMode ? 'true' : 'false'}
        className="omt-desktop-grid"
      >
        {desktopItems.map((item) => {
          const isDragging = draggedId === item.id;
          const isDropTarget = dragOverId === item.id && draggedId !== item.id;
          const widgetMeta =
            item.kind === 'widget' ? WIDGET_REGISTRY[item.widgetId] : undefined;
          const WidgetComponent = widgetMeta?.component;
          const itemLabel =
            item.kind === 'app'
              ? item.title
              : widgetMeta
                ? t(widgetMeta.titleKey)
                : item.id;

          if (item.kind === 'widget' && !WidgetComponent) {
            return null;
          }

          return (
            <article
              key={item.id}
              draggable
              onDragStart={(e) => handleDragStart(item.id, e)}
              onDragEnd={handleDragEnd}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverId(item.id);
              }}
              onDragLeave={() => {
                if (dragOverId === item.id) setDragOverId(null);
              }}
              onDrop={(e) => handleDrop(item.id, e)}
              onContextMenu={(e) => handleContextMenu(e, item, itemLabel)}
              className={`omt-widget-slot ${TILE_CLASS[item.size]} ${editMode ? 'omt-tile-editing cursor-grab' : ''}`}
              style={{
                opacity: isDragging ? 0.45 : 1,
                outline: isDropTarget ? '2px dashed var(--omt-primary)' : undefined,
                outlineOffset: isDropTarget ? '3px' : undefined,
                borderRadius: 'var(--omt-radius-card)',
              }}
            >
              {editMode ? (
                <>
                  <button
                    type="button"
                    onClick={() => removeDesktopItem(item.id)}
                    aria-label={t('desktop.removeItem', { name: itemLabel })}
                    className="absolute -top-2 -left-2 z-20 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full shadow-md transition-transform hover:scale-110"
                    style={{
                      backgroundColor: '#ef4444',
                      color: '#ffffff',
                    }}
                  >
                    <span aria-hidden="true" className="text-sm leading-none font-bold">
                      ×
                    </span>
                  </button>

                  {item.kind === 'widget' ? (
                    <button
                      type="button"
                      onClick={() => cycleWidgetSize(item)}
                      aria-label={t('desktop.resizeItem', { name: itemLabel })}
                      className="tabular-nums absolute -top-2 -right-2 z-20 inline-flex cursor-pointer items-center gap-1 px-2 py-0.5 text-[11px] font-bold shadow-md"
                      style={{
                        backgroundColor: 'var(--omt-primary)',
                        color: 'var(--omt-on-primary)',
                        borderRadius: 'var(--omt-radius-pill)',
                      }}
                    >
                      {item.size}
                    </button>
                  ) : null}
                </>
              ) : null}

              {item.kind === 'app' ? (
                <AppIconTile
                  item={item}
                  useFavicons={useFavicons}
                  editMode={editMode}
                />
              ) : WidgetComponent ? (
                <Suspense
                  fallback={
                    <div
                      className="omt-card h-full animate-pulse p-5"
                      aria-hidden="true"
                    />
                  }
                >
                  <WidgetComponent />
                </Suspense>
              ) : null}
            </article>
          );
        })}

        {editMode ? (
          <button
            type="button"
            onClick={onOpenGallery}
            aria-label={t('desktop.addTile')}
            className="omt-tile-1x1 flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1.5 text-xs font-semibold transition-colors hover:opacity-100"
            style={{
              border: '2px dashed var(--omt-outline)',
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
