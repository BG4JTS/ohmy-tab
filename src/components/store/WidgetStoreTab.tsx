import { Check, Code, MagnifyingGlass, Plus, Trash } from '@phosphor-icons/react';
import { STORE_COPY } from '@/components/widget-store-catalog';
import { useI18n } from '@/i18n/use-i18n';
import type { WidgetTileSize } from '@/schemas/dotfiles';
import { Badge, Button, IconButton } from '@/ui';
import { DeclarativeWidgetHost } from '@/widgets/declarative/DeclarativeWidgetHost';
import {
  type DeclarativeWidgetSpec,
  resolveLocaleText,
} from '@/widgets/declarative/schema';

export interface WidgetStoreTabProps {
  specs: readonly DeclarativeWidgetSpec[];
  customIds: ReadonlySet<string>;
  widgetCounts: ReadonlyMap<string, number>;
  selectedSizes: Record<string, WidgetTileSize>;
  justAddedId: string | null;
  onSelectSize: (id: string, size: WidgetTileSize) => void;
  onInstallSpec: (spec: DeclarativeWidgetSpec, size: WidgetTileSize) => void;
  onEditSpec: (spec: DeclarativeWidgetSpec) => void;
  onDeleteCustomSpec?: (id: string) => void;
}

export function WidgetStoreTab({
  specs,
  customIds,
  widgetCounts,
  selectedSizes,
  justAddedId,
  onSelectSize,
  onInstallSpec,
  onEditSpec,
  onDeleteCustomSpec,
}: WidgetStoreTabProps) {
  const { resolvedLocale } = useI18n('store');
  const copy = STORE_COPY[resolvedLocale];
  const isZh = resolvedLocale === 'zh-CN';

  if (specs.length === 0) {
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
      {specs.map((spec) => {
        const title = resolveLocaleText(spec.name, resolvedLocale, spec.id);
        const desc = resolveLocaleText(spec.description, resolvedLocale, '');
        const count = widgetCounts.get(spec.id) ?? 0;
        const chosenSize = selectedSizes[spec.id] ?? spec.defaultSize;
        const isJustAdded = justAddedId === spec.id;
        const isCustom = customIds.has(spec.id);

        return (
          <li
            key={spec.id}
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
            <div
              className="relative h-36 overflow-hidden p-3"
              style={{ backgroundColor: 'var(--omt-surface-low)' }}
            >
              <div className="pointer-events-none h-full w-full overflow-hidden">
                <DeclarativeWidgetHost
                  itemId={`preview-${spec.id}`}
                  widgetId={spec.id}
                  size={chosenSize}
                  specOverride={spec}
                  previewMode
                />
              </div>

              <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                {isCustom ? (
                  <Badge tone="tertiary">{isZh ? '自定义' : 'Custom'}</Badge>
                ) : (
                  <Badge tone="secondary">{isZh ? '离线原生' : 'Native'}</Badge>
                )}
                {count > 0 ? (
                  <Badge tone="primary" className="tabular-nums">
                    ×{count}
                  </Badge>
                ) : null}
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-2.5 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold">{title}</h3>
                  <p
                    className="mt-0.5 line-clamp-2 text-xs leading-relaxed"
                    style={{ color: 'var(--omt-on-surface-variant)' }}
                  >
                    {desc}
                  </p>
                </div>
                <IconButton
                  size="sm"
                  pill
                  aria-label={isZh ? `编辑 ${title}` : `Edit ${title}`}
                  onClick={() => onEditSpec(spec)}
                >
                  <Code size={13} aria-hidden="true" />
                </IconButton>
              </div>

              <div
                className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2.5"
                style={{ borderTop: '1px solid var(--omt-outline-variant)' }}
              >
                <fieldset className="m-0 flex items-center gap-1 border-0 p-0">
                  <legend className="sr-only">{`${title} ${copy.sizeLabel}`}</legend>
                  {spec.supportedSizes.map((sz) => {
                    const active = chosenSize === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => onSelectSize(spec.id, sz)}
                        aria-pressed={active}
                        className={`omt-btn tabular-nums px-2 py-1 text-[11px] font-semibold ${
                          active ? 'omt-btn-secondary' : 'omt-btn-ghost'
                        }`}
                        style={{
                          borderColor: active ? 'var(--omt-outline)' : 'transparent',
                        }}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </fieldset>

                <div className="flex items-center gap-1.5">
                  {isCustom && onDeleteCustomSpec ? (
                    <IconButton
                      size="sm"
                      pill
                      aria-label={`Delete ${title}`}
                      onClick={() => onDeleteCustomSpec(spec.id)}
                    >
                      <Trash size={13} aria-hidden="true" />
                    </IconButton>
                  ) : null}

                  <Button
                    variant={
                      isJustAdded ? 'secondary' : count > 0 ? 'tonal' : 'primary'
                    }
                    size="sm"
                    pill
                    onClick={() => onInstallSpec(spec, chosenSize)}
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
