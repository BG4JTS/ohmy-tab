import type { NoParamMessageKey } from '@/i18n/types';
import type { CommandId, DockItemId } from '@/schemas/dotfiles-defaults';

const RESERVED_BROWSER_SHORTCUTS = new Set([
  'Ctrl+W',
  'Ctrl+T',
  'Ctrl+N',
  'Ctrl+Q',
  'Ctrl+R',
  'Ctrl+L',
  'Ctrl+Shift+T',
  'Ctrl+Shift+N',
  'Ctrl+Shift+W',
  'Ctrl+Shift+Q',
]);

export function isReservedBrowserShortcut(binding: string): boolean {
  return RESERVED_BROWSER_SHORTCUTS.has(binding.trim());
}

export type CommandCategory = 'navigation' | 'view' | 'editing' | 'system';

export interface CommandDescriptor {
  id: CommandId;
  category: CommandCategory;
  descKey: NoParamMessageKey<'desktop'>;
  allowInInput?: boolean;
}

export const COMMAND_CATALOG: readonly CommandDescriptor[] = [
  {
    id: 'search.focus',
    category: 'navigation',
    descKey: 'shortcuts.focusSearch',
    allowInInput: true,
  },
  {
    id: 'search.slash',
    category: 'navigation',
    descKey: 'shortcuts.slashSearch',
  },
  {
    id: 'view.toggleZen',
    category: 'view',
    descKey: 'shortcuts.toggleZen',
  },
  {
    id: 'view.toggleShowcase',
    category: 'view',
    descKey: 'shortcuts.toggleShowcase',
  },
  {
    id: 'desktop.openGallery',
    category: 'editing',
    descKey: 'shortcuts.openGallery',
  },
  {
    id: 'desktop.toggleEdit',
    category: 'editing',
    descKey: 'shortcuts.toggleEditLayout',
  },
  {
    id: 'theme.toggleM3',
    category: 'view',
    descKey: 'shortcuts.toggleM3',
  },
  {
    id: 'style.togglePicker',
    category: 'editing',
    descKey: 'shortcuts.toggleStylePicker',
  },
  {
    id: 'style.openProCss',
    category: 'editing',
    descKey: 'shortcuts.openProCss',
  },
  {
    id: 'style.toggleSafeMode',
    category: 'system',
    descKey: 'shortcuts.toggleSafeStyle',
  },
  {
    id: 'wallpaper.openCenter',
    category: 'view',
    descKey: 'shortcuts.openWallpaper',
  },
  {
    id: 'studio.open',
    category: 'system',
    descKey: 'shortcuts.openStudio',
  },
  {
    id: 'shortcuts.openModal',
    category: 'system',
    descKey: 'shortcuts.openHelp',
  },
  {
    id: 'debug.toggleInspector',
    category: 'system',
    descKey: 'shortcuts.toggleDebug',
  },
];

export interface DockItemDescriptor {
  id: DockItemId;
  commandId?: CommandId;
  labelKey: NoParamMessageKey<'studio'>;
}

export const DOCK_ITEM_CATALOG: readonly DockItemDescriptor[] = [
  {
    id: 'gallery',
    commandId: 'desktop.openGallery',
    labelKey: 'studio.dock.item.gallery',
  },
  {
    id: 'editLayout',
    commandId: 'desktop.toggleEdit',
    labelKey: 'studio.dock.item.editLayout',
  },
  { id: 'bgm', labelKey: 'studio.dock.item.bgm' },
  { id: 'zenMode', commandId: 'view.toggleZen', labelKey: 'studio.dock.item.zenMode' },
  {
    id: 'toggleM3',
    commandId: 'theme.toggleM3',
    labelKey: 'studio.dock.item.toggleM3',
  },
  {
    id: 'showcase',
    commandId: 'view.toggleShowcase',
    labelKey: 'studio.dock.item.showcase',
  },
  {
    id: 'wallpaper',
    commandId: 'wallpaper.openCenter',
    labelKey: 'studio.dock.item.wallpaper',
  },
  {
    id: 'stylePicker',
    commandId: 'style.togglePicker',
    labelKey: 'studio.dock.item.stylePicker',
  },
  {
    id: 'shortcuts',
    commandId: 'shortcuts.openModal',
    labelKey: 'studio.dock.item.shortcuts',
  },
  { id: 'studio', commandId: 'studio.open', labelKey: 'studio.dock.item.studio' },
];
