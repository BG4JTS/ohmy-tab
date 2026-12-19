import { Trash } from '@phosphor-icons/react';
import { DockCustomizer } from '@/components/studio/DockCustomizer';
import { useI18n } from '@/i18n/use-i18n';
import type { WidgetTileSize } from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import type { PickedElementTarget } from '@/stores/use-style-editor-store';
import type { OmtPartId } from '@/themes/omt-parts';
import { Button, Input, SegmentedControl } from '@/ui';

const TILE_SIZES: readonly WidgetTileSize[] = ['2x1', '2x2', '4x2', '4x3'];

type SlotGroup =
  | 'hero-clock'
  | 'omnibar'
  | 'dock'
  | 'footer'
  | 'desktop-grid'
  | 'tile'
  | 'canvas';

function resolveSlotGroup(part: OmtPartId): SlotGroup {
  if (part.startsWith('hero-clock')) return 'hero-clock';
  if (part.startsWith('omnibar')) return 'omnibar';
  if (part === 'dock') return 'dock';
  if (part === 'footer') return 'footer';
  if (part === 'desktop-grid') return 'desktop-grid';
  if (
    part === 'widget-slot' ||
    part === 'widget-card' ||
    part === 'widget-header' ||
    part === 'app-tile' ||
    part === 'app-icon' ||
    part === 'app-label'
  ) {
    return 'tile';
  }
  return 'canvas';
}

function ToggleRow({
  label,
  checked,
  onToggle,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs"
      style={{ backgroundColor: 'var(--omt-surface-lowest)' }}
    >
      <span className="font-medium">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onToggle}
        className="omt-focus-ring relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors"
        style={{
          backgroundColor: checked
            ? 'var(--omt-primary)'
            : 'var(--omt-outline-variant)',
        }}
      >
        <span
          aria-hidden="true"
          className="block h-3.5 w-3.5 rounded-full transition-transform"
          style={{
            backgroundColor: checked
              ? 'var(--omt-on-primary)'
              : 'var(--omt-on-surface)',
            transform: checked ? 'translateX(19px)' : 'translateX(3px)',
          }}
        />
      </button>
    </div>
  );
}

export function SlotContentEditor({
  target,
  onClose,
}: {
  target: PickedElementTarget;
  onClose: () => void;
}) {
  const { t } = useI18n('style-editor');
  const clock = useSettingsStore((s) => s.clock);
  const layout = useSettingsStore((s) => s.layout);
  const defaultEngine = useSettingsStore((s) => s.defaultEngine);
  const searchEngines = useSettingsStore((s) => s.searchEngines);
  const updateClock = useSettingsStore((s) => s.updateClock);
  const updatePageLayout = useSettingsStore((s) => s.updatePageLayout);
  const toggleZenMode = useSettingsStore((s) => s.toggleZenMode);
  const setUseFavicons = useSettingsStore((s) => s.setUseFavicons);
  const setDefaultEngine = useSettingsStore((s) => s.setDefaultEngine);
  const resizeDesktopItem = useSettingsStore((s) => s.resizeDesktopItem);
  const removeDesktopItem = useSettingsStore((s) => s.removeDesktopItem);

  const group = resolveSlotGroup(target.part);

  if (group === 'dock') {
    return <DockCustomizer />;
  }

  if (group === 'hero-clock') {
    return (
      <div className="flex flex-col gap-2">
        <ToggleRow
          label={t('styleEditor.page.showHeroClock')}
          checked={clock.showHeroClock ?? true}
          onToggle={() =>
            updateClock({ showHeroClock: !(clock.showHeroClock ?? true) })
          }
        />
        <ToggleRow
          label={t('styleEditor.page.clock24h')}
          checked={clock.use24Hour}
          onToggle={() => updateClock({ use24Hour: !clock.use24Hour })}
        />
        <ToggleRow
          label={t('styleEditor.page.clockSeconds')}
          checked={clock.showSeconds}
          onToggle={() => updateClock({ showSeconds: !clock.showSeconds })}
        />
      </div>
    );
  }

  if (group === 'omnibar') {
    return (
      <div className="flex flex-col gap-2.5">
        <ToggleRow
          label={t('styleEditor.page.showOmniBar')}
          checked={layout.showOmniBar ?? true}
          onToggle={() =>
            updatePageLayout({ showOmniBar: !(layout.showOmniBar ?? true) })
          }
        />
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-medium opacity-80">
            {t('styleEditor.page.defaultEngine')}
          </span>
          <div className="flex flex-wrap gap-1">
            {searchEngines.map((eng) => (
              <Button
                key={eng.id}
                size="sm"
                pill
                variant={defaultEngine === eng.id ? 'primary' : 'secondary'}
                onClick={() => setDefaultEngine(eng.id)}
              >
                {eng.label}
              </Button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (group === 'footer') {
    return (
      <div className="flex flex-col gap-2.5">
        <ToggleRow
          label={t('styleEditor.page.showFooter')}
          checked={layout.showFooter ?? true}
          onToggle={() =>
            updatePageLayout({ showFooter: !(layout.showFooter ?? true) })
          }
        />
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium opacity-80">
            {t('styleEditor.page.footerText')}
          </span>
          <Input
            type="text"
            size="sm"
            maxLength={80}
            value={layout.footerText ?? ''}
            onChange={(e) => updatePageLayout({ footerText: e.target.value })}
            placeholder={t('styleEditor.page.footerPlaceholder')}
            aria-label={t('styleEditor.page.footerText')}
          />
        </div>
      </div>
    );
  }

  if (group === 'tile' && target.itemId) {
    const item = layout.desktopItems.find((i) => i.id === target.itemId);
    if (!item) return null;
    const isWidget = item.kind !== 'app';
    return (
      <div className="flex flex-col gap-2.5">
        {isWidget ? (
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium opacity-80">
              {t('styleEditor.page.tileSize')}
            </span>
            <SegmentedControl
              options={TILE_SIZES.map((sz) => ({ value: sz, label: sz }))}
              value={item.size}
              onChange={(sz) => resizeDesktopItem(item.id, sz)}
              ariaLabel={t('styleEditor.page.tileSize')}
              size="sm"
              fullWidth
            />
          </div>
        ) : null}
        <Button
          size="sm"
          variant="danger"
          onClick={() => {
            removeDesktopItem(item.id);
            onClose();
          }}
        >
          <Trash size={12} aria-hidden="true" />
          <span>{t('styleEditor.page.removeTile')}</span>
        </Button>
      </div>
    );
  }

  if (group === 'desktop-grid') {
    return (
      <div className="flex flex-col gap-2">
        <ToggleRow
          label={t('styleEditor.page.zenMode')}
          checked={layout.zenMode}
          onToggle={toggleZenMode}
        />
        <ToggleRow
          label={t('styleEditor.page.useFavicons')}
          checked={layout.useFavicons}
          onToggle={() => setUseFavicons(!layout.useFavicons)}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <ToggleRow
        label={t('styleEditor.page.zenMode')}
        checked={layout.zenMode}
        onToggle={toggleZenMode}
      />
      <ToggleRow
        label={t('styleEditor.page.showHeroClock')}
        checked={clock.showHeroClock ?? true}
        onToggle={() => updateClock({ showHeroClock: !(clock.showHeroClock ?? true) })}
      />
      <ToggleRow
        label={t('styleEditor.page.showOmniBar')}
        checked={layout.showOmniBar ?? true}
        onToggle={() =>
          updatePageLayout({ showOmniBar: !(layout.showOmniBar ?? true) })
        }
      />
      <ToggleRow
        label={t('styleEditor.page.showFooter')}
        checked={layout.showFooter ?? true}
        onToggle={() => updatePageLayout({ showFooter: !(layout.showFooter ?? true) })}
      />
    </div>
  );
}
