import {
  ArrowUpRight,
  Code,
  Layout,
  PaintBrush,
  Storefront,
  Trash,
} from '@phosphor-icons/react';
import { useI18n } from '@/i18n/use-i18n';
import type { DesktopItem, WidgetTileSize } from '@/schemas/dotfiles';
import { useStyleEditorStore } from '@/stores/use-style-editor-store';
import { ContextMenu, ContextMenuDivider, ContextMenuItem } from '@/ui';

const WIDGET_SIZES: readonly WidgetTileSize[] = ['2x1', '2x2', '4x2', '4x3'];

export interface TileContextMenuProps {
  item: DesktopItem;
  label: string;
  x: number;
  y: number;
  onClose: () => void;
  onRemove: (id: string) => void;
  onResize: (id: string, size: WidgetTileSize) => void;
  onToggleEditMode?: () => void;
  onOpenGallery?: () => void;
}

export function TileContextMenu({
  item,
  label,
  x,
  y,
  onClose,
  onRemove,
  onResize,
  onToggleEditMode,
  onOpenGallery,
}: TileContextMenuProps) {
  const { t } = useI18n(['desktop', 'studio'] as const);

  const handleStyleThisCard = () => {
    const store = useStyleEditorStore.getState();
    if (item.kind === 'app') {
      store.selectPickedTarget({
        part: 'app-tile',
        itemId: item.id,
        breadcrumb: ['desktop-grid', 'app-tile'],
      });
    } else if (item.kind === 'declarative') {
      store.selectPickedTarget({
        part: 'widget-card',
        itemId: item.id,
        widgetId: item.widgetId,
        breadcrumb: ['desktop-grid', 'widget-slot', 'widget-card'],
      });
    } else {
      store.selectPickedTarget({
        part: 'widget-card',
        itemId: item.id,
        widgetId: item.manifest.id,
        breadcrumb: ['desktop-grid', 'widget-slot', 'widget-card'],
      });
    }
    store.setInspectorScope('item');
    onClose();
  };

  const handleEditBlueprint = () => {
    window.dispatchEvent(
      new CustomEvent('omt:open-blueprint-editor', {
        detail: { itemId: item.id },
      }),
    );
    onClose();
  };

  return (
    <ContextMenu open x={x} y={y} onClose={onClose} ariaLabel={label} className="w-56">
      <div
        className="truncate px-2.5 py-1 text-[11px] font-semibold"
        style={{ color: 'var(--omt-on-surface-variant)' }}
      >
        {label}
      </div>

      {item.kind === 'app' ? (
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          role="menuitem"
          onClick={onClose}
          className="omt-btn omt-btn-ghost w-full justify-start px-2.5 py-1.5 text-left text-xs no-underline"
        >
          <ArrowUpRight size={14} aria-hidden="true" className="shrink-0" />
          <span className="min-w-0 flex-1 truncate">{t('context.openNewTab')}</span>
        </a>
      ) : (
        <div className="flex flex-col gap-1.5 px-2.5 py-1.5">
          <span
            className="text-[11px] font-medium"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {t('context.tileSize')}
          </span>
          <div className="grid grid-cols-4 gap-1">
            {WIDGET_SIZES.map((sz) => {
              const active = item.size === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => {
                    onResize(item.id, sz);
                    onClose();
                  }}
                  className={`omt-btn tabular-nums py-1 text-[11px] font-semibold ${
                    active ? 'omt-btn-primary' : 'omt-btn-secondary'
                  }`}
                >
                  {sz}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {item.kind === 'declarative' ? (
        <ContextMenuItem
          icon={<Code size={14} aria-hidden="true" />}
          onClick={handleEditBlueprint}
        >
          {t('studio.context.editBlueprint')}
        </ContextMenuItem>
      ) : null}

      <ContextMenuItem
        icon={<PaintBrush size={14} aria-hidden="true" />}
        onClick={handleStyleThisCard}
      >
        {t('studio.context.styleCard')}
      </ContextMenuItem>

      {onOpenGallery ? (
        <ContextMenuItem
          icon={<Storefront size={14} aria-hidden="true" />}
          onClick={() => {
            onOpenGallery();
            onClose();
          }}
        >
          {t('desktop.galleryTitle')}
        </ContextMenuItem>
      ) : null}

      {onToggleEditMode ? (
        <ContextMenuItem
          icon={<Layout size={14} aria-hidden="true" />}
          onClick={() => {
            onToggleEditMode();
            onClose();
          }}
        >
          {t('context.editDesktop')}
        </ContextMenuItem>
      ) : null}

      <ContextMenuDivider />

      <ContextMenuItem
        danger
        icon={<Trash size={14} aria-hidden="true" />}
        onClick={() => {
          onRemove(item.id);
          onClose();
        }}
      >
        {t('context.remove')}
      </ContextMenuItem>
    </ContextMenu>
  );
}
