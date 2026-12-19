import {
  ArrowCounterClockwise,
  CaretDown,
  Eye,
  EyeSlash,
  WarningCircle,
} from '@phosphor-icons/react';
import { DOCK_ITEM_CATALOG } from '@/commands/command-catalog';
import { resolveShortcutBinding } from '@/commands/shortcut-matcher';
import { useI18n } from '@/i18n/use-i18n';
import {
  DEFAULT_DOCK_CONFIG,
  type DockDensity,
  type DockItemId,
  type DockPosition,
  type DockVisibility,
} from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Button, IconButton, SegmentedControl, Surface } from '@/ui';

export function DockCustomizer() {
  const { t } = useI18n('studio');
  const dock = useSettingsStore((s) => s.layout.dock ?? DEFAULT_DOCK_CONFIG);
  const shortcuts = useSettingsStore((s) => s.shortcuts);
  const updateDock = useSettingsStore((s) => s.updateDock);
  const resetDock = useSettingsStore((s) => s.resetDock);

  const studioShortcut = resolveShortcutBinding('studio.open', shortcuts) ?? 'Alt+,';
  const isStudioHidden = dock.visibility === 'hidden' || !dock.items.includes('studio');

  const visibilityOptions: readonly { value: DockVisibility; label: string }[] = [
    { value: 'always', label: t('studio.dock.visibility.always') },
    { value: 'auto-hide', label: t('studio.dock.visibility.autoHide') },
    { value: 'hidden', label: t('studio.dock.visibility.hidden') },
  ];

  const positionOptions: readonly { value: DockPosition; label: string }[] = [
    { value: 'bottom-left', label: t('studio.dock.position.left') },
    { value: 'bottom-center', label: t('studio.dock.position.center') },
    { value: 'bottom-right', label: t('studio.dock.position.right') },
  ];

  const densityOptions: readonly { value: DockDensity; label: string }[] = [
    { value: 'compact', label: t('studio.dock.density.compact') },
    { value: 'comfortable', label: t('studio.dock.density.comfortable') },
  ];

  const orderedCatalog = [
    ...dock.items
      .map((id) => DOCK_ITEM_CATALOG.find((item) => item.id === id))
      .filter((item): item is (typeof DOCK_ITEM_CATALOG)[number] => Boolean(item)),
    ...DOCK_ITEM_CATALOG.filter((item) => !dock.items.includes(item.id)),
  ];

  const toggleItem = (id: DockItemId) => {
    const exists = dock.items.includes(id);
    const next = exists ? dock.items.filter((x) => x !== id) : [...dock.items, id];
    updateDock({ items: next });
  };

  const moveItem = (id: DockItemId, delta: -1 | 1) => {
    const idx = dock.items.indexOf(id);
    if (idx === -1) return;
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= dock.items.length) return;
    const next = [...dock.items];
    const [moved] = next.splice(idx, 1);
    if (!moved) return;
    next.splice(nextIdx, 0, moved);
    updateDock({ items: next });
  };

  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('studio.dock.title')}
        </h3>
        <Button size="sm" variant="ghost" pill onClick={resetDock}>
          <ArrowCounterClockwise size={12} aria-hidden="true" />
          <span>{t('studio.dock.reset')}</span>
        </Button>
      </div>

      <Surface variant="default" rounded="control" className="flex flex-col gap-3 p-3">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium opacity-80">
            {t('studio.dock.visibility.label')}
          </span>
          <SegmentedControl
            options={visibilityOptions}
            value={dock.visibility}
            onChange={(visibility) => updateDock({ visibility })}
            ariaLabel={t('studio.dock.visibility.label')}
            size="sm"
            fullWidth
          />
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium opacity-80">
              {t('studio.dock.position.label')}
            </span>
            <SegmentedControl
              options={positionOptions}
              value={dock.position}
              onChange={(position) => updateDock({ position })}
              ariaLabel={t('studio.dock.position.label')}
              size="sm"
              fullWidth
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium opacity-80">
              {t('studio.dock.density.label')}
            </span>
            <SegmentedControl
              options={densityOptions}
              value={dock.density}
              onChange={(density) => updateDock({ density })}
              ariaLabel={t('studio.dock.density.label')}
              size="sm"
              fullWidth
            />
          </div>
        </div>

        {isStudioHidden ? (
          <div
            className="flex items-start gap-2 rounded-xl px-2.5 py-2 text-[11px] leading-relaxed"
            style={{
              backgroundColor: 'var(--omt-surface-high)',
              color: 'var(--omt-on-surface-variant)',
            }}
          >
            <WarningCircle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{t('studio.dock.safetyHint', { shortcut: studioShortcut })}</span>
          </div>
        ) : null}

        <ul className="flex flex-col gap-1">
          {orderedCatalog.map((item) => {
            const activeIdx = dock.items.indexOf(item.id);
            const isVisible = activeIdx !== -1;
            return (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs"
                style={{
                  backgroundColor: isVisible ? 'var(--omt-surface-low)' : 'transparent',
                  opacity: isVisible ? 1 : 0.55,
                }}
              >
                <span className="truncate font-medium">{t(item.labelKey)}</span>
                <div className="flex shrink-0 items-center gap-0.5">
                  {isVisible ? (
                    <>
                      <IconButton
                        size="sm"
                        variant="ghost"
                        pill
                        disabled={activeIdx === 0}
                        aria-label={t('studio.dock.moveUp')}
                        onClick={() => moveItem(item.id, -1)}
                      >
                        <CaretDown
                          size={12}
                          className="rotate-180"
                          aria-hidden="true"
                        />
                      </IconButton>
                      <IconButton
                        size="sm"
                        variant="ghost"
                        pill
                        disabled={activeIdx === dock.items.length - 1}
                        aria-label={t('studio.dock.moveDown')}
                        onClick={() => moveItem(item.id, 1)}
                      >
                        <CaretDown size={12} aria-hidden="true" />
                      </IconButton>
                    </>
                  ) : null}
                  <IconButton
                    size="sm"
                    variant={isVisible ? 'tonal' : 'ghost'}
                    pill
                    aria-pressed={isVisible}
                    aria-label={
                      isVisible ? t('studio.dock.hideItem') : t('studio.dock.showItem')
                    }
                    onClick={() => toggleItem(item.id)}
                  >
                    {isVisible ? (
                      <Eye size={13} aria-hidden="true" />
                    ) : (
                      <EyeSlash size={13} aria-hidden="true" />
                    )}
                  </IconButton>
                </div>
              </li>
            );
          })}
        </ul>
      </Surface>
    </section>
  );
}
