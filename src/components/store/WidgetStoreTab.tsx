import { Check, MagnifyingGlass, Plus, Trash } from '@phosphor-icons/react';
import {
  SizeGridGlyph,
  WidgetCategoryIcon,
  WidgetMiniaturePreview,
} from '@/components/WidgetStorePreviews';
import {
  pickLocaleText,
  STORE_COPY,
  type WidgetStoreItem,
} from '@/components/widget-store-catalog';
import { useI18n } from '@/i18n/use-i18n';
import type { WidgetId, WidgetTileSize } from '@/schemas/dotfiles';
import { Badge, Button, IconButton } from '@/ui';
import { WIDGET_REGISTRY } from '@/widgets/registry';

export interface WidgetStoreTabProps {
  items: readonly WidgetStoreItem[];
  widgetCounts: ReadonlyMap<WidgetId, number>;
  selectedSizes: Partial<Record<WidgetId, WidgetTileSize>>;
  justAddedId: string | null;
  onSelectSize: (id: WidgetId, size: WidgetTileSize) => void;
  onInstallWidget: (item: WidgetStoreItem) => void;
  onRemoveWidgetType: (id: WidgetId) => void;
}

export function WidgetStoreTab({
  items,
  widgetCounts,
  selectedSizes,
  justAddedId,
  onSelectSize,
  onInstallWidget,
  onRemoveWidgetType,
}: WidgetStoreTabProps) {
  const { t, resolvedLocale } = useI18n(['store', 'widgets']);
  const copy = STORE_COPY[resolvedLocale];

  const badgeLabel = (badge?: WidgetStoreItem['badge']) => {
    if (badge === 'popular') return copy.badgePopular;
    if (badge === 'local') return copy.badgeLocal;
    if (badge === 'opt-in') return copy.badgeOptIn;
    if (badge === 'permission') return copy.badgePermission;
    return null;
  };

  if (items.length === 0) {
    return (
      <div
        className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center text-xs"
        style={{ color: 'var(--omt-on-surface-variant)' }}
      >
        <MagnifyingGlass size={24} className="opacity-45" aria-hidden="true" />
        <p>{copy.emptySearch}</p>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {items.map((item) => {
        const entry = WIDGET_REGISTRY[item.id];
        if (!entry) return null;
        const count = widgetCounts.get(item.id) ?? 0;
        const chosenSize = selectedSizes[item.id] ?? item.defaultSize;
        const isJustAdded = justAddedId === item.id;
        const tagBadge = badgeLabel(item.badge);

        return (
          <li
            key={item.id}
            className="flex flex-col overflow-hidden transition-colors"
            style={{
              backgroundColor: 'var(--omt-surface)',
              borderRadius: 'var(--omt-radius-card)',
              border:
                count > 0
                  ? '1px solid var(--omt-primary)'
                  : '1px solid var(--omt-outline-variant)',
            }}
          >
            <div className="relative">
              <WidgetMiniaturePreview widgetId={item.id} />

              <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                {count > 0 ? (
                  <Badge
                    tone="primary"
                    className="shadow-sm"
                    style={{
                      backgroundColor: 'var(--omt-primary)',
                      color: 'var(--omt-on-primary)',
                    }}
                  >
                    <Check size={10} weight="bold" aria-hidden="true" />
                    {copy.onDesktop}
                    {count > 1 ? ` ×${count}` : ''}
                  </Badge>
                ) : tagBadge ? (
                  <Badge
                    tone="secondary"
                    style={{
                      backgroundColor: 'var(--omt-surface-high)',
                      border: '1px solid var(--omt-outline-variant)',
                    }}
                  >
                    {tagBadge}
                  </Badge>
                ) : null}
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-3 p-4">
              <div className="flex items-start gap-2.5">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center"
                  style={{
                    backgroundColor: 'var(--omt-primary-container)',
                    color: 'var(--omt-on-primary-container)',
                    borderRadius: 'var(--omt-radius-control)',
                  }}
                >
                  <WidgetCategoryIcon widgetId={item.id} size={18} />
                </span>
                <div className="flex min-w-0 flex-col">
                  <h3 className="truncate text-sm font-semibold">
                    {t(entry.titleKey)}
                  </h3>
                  <span
                    className="text-[11px] font-medium"
                    style={{ color: 'var(--omt-on-surface-variant)' }}
                  >
                    {pickLocaleText(resolvedLocale, item.tagline)}
                  </span>
                </div>
              </div>

              <p
                className="flex-1 text-xs leading-relaxed"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                {pickLocaleText(resolvedLocale, item.description)}
              </p>

              <div
                className="flex flex-wrap items-center justify-between gap-2 pt-2.5"
                style={{ borderTop: '1px solid var(--omt-outline-variant)' }}
              >
                <fieldset className="m-0 flex items-center gap-1 border-0 p-0">
                  <legend className="sr-only">
                    {`${t(entry.titleKey)} ${copy.sizeLabel}`}
                  </legend>
                  {item.sizes.map((sz) => {
                    const active = chosenSize === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => onSelectSize(item.id, sz)}
                        aria-pressed={active}
                        className={`omt-btn tabular-nums px-2 py-1 text-[11px] font-semibold ${
                          active ? 'omt-btn-secondary' : 'omt-btn-ghost'
                        }`}
                        style={{
                          borderColor: active ? 'var(--omt-outline)' : 'transparent',
                        }}
                      >
                        <SizeGridGlyph size={sz} />
                        {sz}
                      </button>
                    );
                  })}
                </fieldset>

                <div className="flex items-center gap-1.5">
                  {count > 0 ? (
                    <IconButton
                      onClick={() => onRemoveWidgetType(item.id)}
                      aria-label={`${copy.removeWidget} ${t(entry.titleKey)}`}
                      title={copy.removeWidget}
                      size="sm"
                      pill
                      style={{
                        border: '1px solid var(--omt-outline-variant)',
                        color: 'var(--omt-on-surface-variant)',
                      }}
                    >
                      <Trash size={14} aria-hidden="true" />
                    </IconButton>
                  ) : null}

                  <Button
                    variant={
                      isJustAdded ? 'secondary' : count > 0 ? 'tonal' : 'primary'
                    }
                    size="sm"
                    pill
                    onClick={() => onInstallWidget(item)}
                    style={
                      isJustAdded
                        ? {
                            backgroundColor: 'var(--omt-tertiary-container)',
                            color: 'var(--omt-on-tertiary-container)',
                          }
                        : undefined
                    }
                  >
                    {isJustAdded ? (
                      <>
                        <Check size={12} weight="bold" aria-hidden="true" />
                        {copy.addedJustNow}
                      </>
                    ) : (
                      <>
                        <Plus size={12} weight="bold" aria-hidden="true" />
                        {count > 0 ? copy.addAnother : copy.getWidget}
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
