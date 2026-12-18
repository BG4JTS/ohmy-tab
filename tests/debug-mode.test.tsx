import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  buildSanitizedDiagnosticsReport,
  formatBytes,
  inspectLocalStorageEntries,
  isSensitiveStorageKey,
} from '@/components/debug/debug-diagnostics';
import { NewTabApp } from '@/entrypoints/newtab/NewTabApp';
import { DEBUG_STORAGE_KEY, useDebugStore } from '@/stores/use-debug-store';
import { useSettingsStore } from '@/stores/use-settings-store';
import { PRIVATE_API_KEYS_STORAGE_KEY } from '@/wallpapers/api-keys';

describe('Debug Mode Diagnostics Utilities', () => {
  it('redacts private API keys and sensitive keys when inspecting localStorage', () => {
    localStorage.setItem(
      PRIVATE_API_KEYS_STORAGE_KEY,
      JSON.stringify({ unsplash: 'secret-unsplash-key' }),
    );
    localStorage.setItem('omt:l1:locale', 'zh-CN');

    expect(isSensitiveStorageKey(PRIVATE_API_KEYS_STORAGE_KEY)).toBe(true);
    expect(isSensitiveStorageKey('omt:l1:locale')).toBe(false);

    const entries = inspectLocalStorageEntries();
    const privateEntry = entries.find((e) => e.key === PRIVATE_API_KEYS_STORAGE_KEY);
    const localeEntry = entries.find((e) => e.key === 'omt:l1:locale');

    expect(privateEntry?.redacted).toBe(true);
    expect(privateEntry?.preview).toBe('[REDACTED]');
    expect(privateEntry?.preview).not.toContain('secret-unsplash-key');
    expect(localeEntry?.redacted).toBe(false);
    expect(localeEntry?.preview).toBe('zh-CN');
  });

  it('produces a sanitized diagnostics report without private notes or API secrets', () => {
    useSettingsStore.getState().updateNoteContent('note-1', 'Super secret diary text');
    useSettingsStore.getState().updateWallpaper({
      customUrl: 'https://private.internal/secret.jpg?token=abc',
    });

    const json = buildSanitizedDiagnosticsReport(null, []);
    expect(json).not.toContain('Super secret diary text');
    expect(json).not.toContain('private.internal');
    expect(json).toContain('"product": "OhMyTab"');
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
  });
});

describe('In-Extension Debug Mode Integration', () => {
  it('toggles Debug Mode from Theme Studio Dotfiles tab, inspects tabs, toggles grid overlay, and exits cleanly', async () => {
    const user = userEvent.setup();
    render(<NewTabApp />);

    // Disabled by default
    expect(document.documentElement.dataset.debug).toBeUndefined();
    expect(screen.queryByRole('region', { name: /Debug Inspector/i })).toBeNull();

    // Open Theme Studio -> Dotfiles tab and enable Debug Mode
    await user.click(await screen.findByRole('button', { name: /Theme Studio/i }));
    await user.click(await screen.findByRole('button', { name: /Dotfiles/i }));

    const debugSwitch = await screen.findByRole('switch', {
      name: /Enable Debug Mode/i,
    });
    expect(debugSwitch).toHaveAttribute('aria-checked', 'false');
    await user.click(debugSwitch);

    expect(debugSwitch).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement.dataset.debug).toBe('true');
    expect(localStorage.getItem(DEBUG_STORAGE_KEY)).toContain('"enabled":true');

    // Close Studio Drawer so we can interact with Debug Inspector cleanly
    await user.click(screen.getByRole('button', { name: /Close Theme Studio/i }));

    const inspector = await screen.findByRole('region', { name: /Debug Inspector/i });
    expect(inspector).toBeInTheDocument();
    expect(window.__OMT_DEBUG__).toBeDefined();

    // Toggle layout grid overlay from Overview tab
    const gridSwitch = within(inspector).getByRole('switch', {
      name: /Layout Grid & Tile Overlay/i,
    });
    await user.click(gridSwitch);
    expect(document.documentElement.dataset.debugGrid).toBe('true');

    // Switch to Tokens tab and filter for --omt-primary
    await user.click(within(inspector).getByRole('button', { name: /Tokens/i }));
    const filterInput = within(inspector).getByRole('searchbox');
    await user.type(filterInput, 'primary');
    expect(within(inspector).getByText('--omt-primary')).toBeInTheDocument();

    // Switch to Storage tab
    await user.click(within(inspector).getByRole('button', { name: /Storage/i }));
    expect(await within(inspector).findByText(/L1 localStorage/i)).toBeInTheDocument();

    // Switch to Logs tab and trigger a ping event
    await user.click(within(inspector).getByRole('button', { name: /Logs/i }));
    await user.click(within(inspector).getByRole('button', { name: /Ping/i }));
    expect(within(inspector).getByText(/Manual diagnostic ping/i)).toBeInTheDocument();

    // Exit Debug Mode cleanly removes data attributes & window handle
    await user.click(
      within(inspector).getByRole('button', { name: /Exit Debug Mode/i }),
    );
    expect(screen.queryByRole('region', { name: /Debug Inspector/i })).toBeNull();
    expect(document.documentElement.dataset.debug).toBeUndefined();
    expect(document.documentElement.dataset.debugGrid).toBeUndefined();
    expect(window.__OMT_DEBUG__).toBeUndefined();
  });

  it('toggles Debug Mode via Alt+Shift+D shortcut and OmniBar > debug command', async () => {
    const user = userEvent.setup();
    render(<NewTabApp />);

    // Activate via Alt+Shift+D
    fireEvent.keyDown(window, { key: 'D', altKey: true, shiftKey: true });
    expect(
      await screen.findByRole('region', { name: /Debug Inspector/i }),
    ).toBeInTheDocument();
    expect(useDebugStore.getState().enabled).toBe(true);

    // Deactivate via OmniBar > debug command
    const input = screen.getByLabelText(/Search query, URL/i);
    await user.type(input, '> debug{Enter}');
    expect(useDebugStore.getState().enabled).toBe(false);
    expect(screen.queryByRole('region', { name: /Debug Inspector/i })).toBeNull();
  });
});
