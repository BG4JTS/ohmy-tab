import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { isReservedBrowserShortcut } from '@/commands/command-catalog';
import {
  matchShortcutEvent,
  normalizeShortcutFromEvent,
  resolveShortcutBinding,
} from '@/commands/shortcut-matcher';
import { FloatingDock } from '@/components/FloatingDock';
import ShortcutsModal from '@/components/ShortcutsModal';
import { DockCustomizer } from '@/components/studio/DockCustomizer';
import { preloadI18nSync } from '@/i18n/test-helpers';
import { parseDotfilesJson } from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';

beforeAll(() => {
  preloadI18nSync();
});

afterEach(() => {
  cleanup();
  useSettingsStore.getState().resetDefaults();
});

describe('Phase 2 & 3: Custom Shortcuts & FloatingDock Customizer', () => {
  it('normalizes and matches keyboard shortcut events accurately', () => {
    const altE = new KeyboardEvent('keydown', { altKey: true, code: 'KeyE', key: 'e' });
    expect(normalizeShortcutFromEvent(altE)).toBe('Alt+E');
    expect(matchShortcutEvent(altE, 'Alt+E')).toBe(true);
    expect(matchShortcutEvent(altE, 'Ctrl+E')).toBe(false);

    const altShift0 = new KeyboardEvent('keydown', {
      altKey: true,
      shiftKey: true,
      code: 'Digit0',
      key: ')',
    });
    expect(normalizeShortcutFromEvent(altShift0)).toBe('Alt+Shift+0');
    expect(matchShortcutEvent(altShift0, 'Alt+Shift+0')).toBe(true);

    const bareModifier = new KeyboardEvent('keydown', { altKey: true, key: 'Alt' });
    expect(normalizeShortcutFromEvent(bareModifier)).toBeNull();

    expect(isReservedBrowserShortcut('Ctrl+W')).toBe(true);
    expect(isReservedBrowserShortcut('Alt+E')).toBe(false);

    expect(resolveShortcutBinding('studio.open', {})).toBe('Alt+,');
    expect(resolveShortcutBinding('studio.open', { 'studio.open': 'Alt+S' })).toBe(
      'Alt+S',
    );
    expect(resolveShortcutBinding('studio.open', { 'studio.open': null })).toBeNull();
  });

  it('records custom shortcuts, blocks reserved combos, and resolves conflicts in ShortcutsModal', async () => {
    render(<ShortcutsModal onClose={vi.fn()} />);

    const studioBadge = await screen.findByText('Alt+,');
    fireEvent.click(studioBadge);
    expect(screen.getByText('Press keys...')).toBeInTheDocument();

    // Reserved browser shortcut is rejected
    fireEvent.keyDown(window, { ctrlKey: true, code: 'KeyW', key: 'w' });
    expect(screen.getByRole('alert').textContent).toContain('Ctrl+W');

    // Conflict with Alt+Shift+Z (Zen Mode) shows overwrite prompt
    fireEvent.keyDown(window, {
      altKey: true,
      shiftKey: true,
      code: 'KeyZ',
      key: 'Z',
    });
    expect(screen.getByText('Overwrite')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Overwrite'));

    expect(useSettingsStore.getState().shortcuts['studio.open']).toBe('Alt+Shift+Z');
    expect(useSettingsStore.getState().shortcuts['view.toggleZen']).toBeNull();

    // Reset all restores defaults
    fireEvent.click(screen.getByText('Reset all'));
    expect(useSettingsStore.getState().shortcuts).toEqual({});
  });

  it('renders FloatingDock from layout.dock config and supports hidden & custom item order', () => {
    const noop = vi.fn();
    useSettingsStore.getState().updateDock({
      visibility: 'always',
      position: 'bottom-right',
      density: 'compact',
      items: ['studio', 'wallpaper'],
    });
    useSettingsStore.getState().setShortcut('studio.open', 'Alt+S');

    const { rerender } = render(
      <FloatingDock
        editDesktop={false}
        onOpenGallery={noop}
        onSetEditDesktop={noop}
        onOpenWallpaper={noop}
        onOpenShortcuts={noop}
        onOpenStudio={noop}
      />,
    );

    const nav = screen.getByRole('navigation');
    const buttons = nav.querySelectorAll('button');
    expect(buttons).toHaveLength(2);
    expect(buttons[0]?.getAttribute('title')).toContain('Alt+S');

    act(() => {
      useSettingsStore.getState().updateDock({ visibility: 'hidden' });
    });
    rerender(
      <FloatingDock
        editDesktop={false}
        onOpenGallery={noop}
        onSetEditDesktop={noop}
        onOpenWallpaper={noop}
        onOpenShortcuts={noop}
        onOpenStudio={noop}
      />,
    );
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('shows safety hint in DockCustomizer when studio is hidden and round-trips via Dotfiles JSON', () => {
    useSettingsStore.getState().updateDock({ visibility: 'hidden' });
    useSettingsStore.getState().setShortcut('studio.open', 'Alt+P');

    render(<DockCustomizer />);
    expect(screen.getByText(/Alt\+P/)).toBeInTheDocument();

    const exported = useSettingsStore.getState().exportDotfilesJson();
    const parsed = parseDotfilesJson(exported);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.layout.dock?.visibility).toBe('hidden');
      expect(parsed.data.shortcuts?.['studio.open']).toBe('Alt+P');
    }
  });
});
