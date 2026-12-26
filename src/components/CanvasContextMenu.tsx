import {
  ChatCircleText,
  Eye,
  Image as ImageIcon,
  Keyboard,
  Layout,
  PaintBrush,
  Sliders,
} from '@phosphor-icons/react';
import { useI18n } from '@/i18n/use-i18n';
import { DEFAULT_DOCK_CONFIG } from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { useStyleEditorStore } from '@/stores/use-style-editor-store';
import { isOmtPartId } from '@/themes/omt-parts';
import { ContextMenu, ContextMenuDivider, ContextMenuItem } from '@/ui';

export interface CanvasContextMenuProps {
  x: number;
  y: number;
  part?: string;
  onClose: () => void;
  onOpenStudio: () => void;
  onOpenWallpaper: () => void;
  onToggleEditDesktop: () => void;
  onToggleStylePicker: () => void;
  onOpenShortcuts: () => void;
}

export default function CanvasContextMenu({
  x,
  y,
  part,
  onClose,
  onOpenStudio,
  onOpenWallpaper,
  onToggleEditDesktop,
  onToggleStylePicker,
  onOpenShortcuts,
}: CanvasContextMenuProps) {
  const { t } = useI18n('desktop');
  const dockVisibility = useSettingsStore(
    (s) => s.layout.dock?.visibility ?? DEFAULT_DOCK_CONFIG.visibility,
  );
  const showOmniBar = useSettingsStore((s) => s.layout.showOmniBar ?? true);
  const showFooter = useSettingsStore((s) => s.layout.showFooter ?? true);
  const showHeroClock = useSettingsStore((s) => s.clock.showHeroClock ?? true);
  const updateDock = useSettingsStore((s) => s.updateDock);
  const updatePageLayout = useSettingsStore((s) => s.updatePageLayout);
  const updateClock = useSettingsStore((s) => s.updateClock);

  const hasHiddenSections =
    dockVisibility === 'hidden' || !showOmniBar || !showFooter || !showHeroClock;
  const resolvedPart = part && isOmtPartId(part) ? part : 'canvas';

  const run = (fn: () => void) => {
    onClose();
    fn();
  };

  return (
    <ContextMenu open x={x} y={y} onClose={onClose} ariaLabel={t('context.canvasMenu')}>
      <ContextMenuItem
        icon={<PaintBrush size={14} aria-hidden="true" />}
        onClick={() =>
          run(() =>
            useStyleEditorStore.getState().selectPickedTarget(
              {
                part: resolvedPart,
                breadcrumb:
                  resolvedPart === 'canvas' ? ['canvas'] : ['canvas', resolvedPart],
              },
              'content',
            ),
          )
        }
      >
        {t('context.editSection')}
      </ContextMenuItem>
      <ContextMenuDivider />
      <ContextMenuItem
        icon={<Sliders size={14} aria-hidden="true" />}
        onClick={() => run(onOpenStudio)}
      >
        {t('shortcuts.openStudio')}
      </ContextMenuItem>
      <ContextMenuItem
        icon={<ImageIcon size={14} aria-hidden="true" />}
        onClick={() => run(onOpenWallpaper)}
      >
        {t('shortcuts.openWallpaper')}
      </ContextMenuItem>
      <ContextMenuItem
        icon={<Layout size={14} aria-hidden="true" />}
        onClick={() => run(onToggleEditDesktop)}
      >
        {t('context.editDesktop')}
      </ContextMenuItem>
      <ContextMenuItem
        icon={<PaintBrush size={14} aria-hidden="true" />}
        onClick={() => run(onToggleStylePicker)}
      >
        {t('shortcuts.toggleStylePicker')}
      </ContextMenuItem>
      <ContextMenuItem
        icon={<Keyboard size={14} aria-hidden="true" />}
        onClick={() => run(onOpenShortcuts)}
      >
        {t('shortcuts.title')}
      </ContextMenuItem>
      <ContextMenuItem
        icon={<ChatCircleText size={14} aria-hidden="true" />}
        onClick={() =>
          run(() =>
            window.dispatchEvent(
              new CustomEvent('omt:open-help', { detail: { tab: 'feedback' } }),
            ),
          )
        }
      >
        {t('context.feedback')}
      </ContextMenuItem>
      {hasHiddenSections ? (
        <>
          <ContextMenuDivider />
          <ContextMenuItem
            icon={<Eye size={14} aria-hidden="true" />}
            onClick={() =>
              run(() => {
                if (dockVisibility === 'hidden') updateDock({ visibility: 'always' });
                if (!showOmniBar || !showFooter) {
                  updatePageLayout({ showOmniBar: true, showFooter: true });
                }
                if (!showHeroClock) updateClock({ showHeroClock: true });
              })
            }
          >
            {t('context.showDock')}
          </ContextMenuItem>
        </>
      ) : null}
    </ContextMenu>
  );
}
