import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettingsStore } from '@/stores/use-settings-store';
import { OmniBarWidget } from '@/widgets/omnibar/OmniBarWidget';
import {
  clearSearchHistory,
  recordSearchHistory,
} from '@/widgets/omnibar/omnibar-history';
import { clearSuggestionCache } from '@/widgets/omnibar/omnibar-suggest';

describe('OmniBarWidget Enhanced UX', () => {
  beforeEach(() => {
    useSettingsStore.getState().resetDefaults();
    clearSuggestionCache();
    clearSearchHistory();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows live query completions, supports Tab ghost-text completion, and fill-to-input', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify(['react', ['react', 'react 19 compiler', 'react router v7']]),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );

    const user = userEvent.setup();
    render(<OmniBarWidget />);

    const input = screen.getByLabelText(/Search query, URL/i);
    await user.type(input, 'react');

    // Live suggestion appears in dropdown
    expect(
      await screen.findByRole('button', { name: /react 19 compiler/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /react router v7/i }),
    ).toBeInTheDocument();

    // Pressing Tab accepts the top inline ghost completion
    await user.keyboard('{Tab}');
    expect(input).toHaveValue('react 19 compiler');

    // Clear button clears the input
    const clearBtn = screen.getByRole('button', { name: /Clear search/i });
    await user.click(clearBtn);
    expect(input).toHaveValue('');
  });

  it('supports prefix + Tab engine switch, Backspace reset, auto-math, and two-stage Escape', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(['', []]), { status: 200 }),
    );
    const user = userEvent.setup();
    render(<OmniBarWidget />);

    const input = screen.getByLabelText(/Search query, URL/i);

    // Prefix + Tab switches engine temporarily
    await user.type(input, 'gh');
    await user.keyboard('{Tab}');
    expect(input).toHaveValue('');
    expect(
      screen.getByRole('button', { name: /Switch search engine: GitHub/i }),
    ).toBeInTheDocument();

    // Backspace on empty input restores default engine (Google)
    await user.keyboard('{Backspace}');
    expect(
      screen.getByRole('button', { name: /Switch search engine: Google/i }),
    ).toBeInTheDocument();

    // Auto inline math without leading '='
    await user.type(input, '12 * 12');
    expect(await screen.findByText('= 144')).toBeInTheDocument();

    // First Escape dismisses dropdown while keeping query
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByText('= 144')).not.toBeInTheDocument();
    });
    expect(input).toHaveValue('12 * 12');

    // Second Escape clears query
    await user.keyboard('{Escape}');
    expect(input).toHaveValue('');
  });

  it('displays local search history on focus and lets users remove or toggle live suggestions', async () => {
    recordSearchHistory('material design 3', 'google', 100);
    recordSearchHistory('wxt extension', 'google', 200);

    const user = userEvent.setup();
    render(<OmniBarWidget />);

    const input = screen.getByLabelText(/Search query, URL/i);
    await user.click(input);

    expect(await screen.findByText('wxt extension')).toBeInTheDocument();
    expect(screen.getByText('material design 3')).toBeInTheDocument();

    // Toggle live suggestions off directly from dropdown footer
    const suggestToggle = screen.getByRole('button', { name: /Suggestions: On/i });
    await user.click(suggestToggle);
    expect(useSettingsStore.getState().omnibar.suggestionsEnabled).toBe(false);

    // Clear history button removes all entries
    const clearHistoryBtn = screen.getByRole('button', { name: /^Clear$/i });
    await user.click(clearHistoryBtn);
    await waitFor(() => {
      expect(screen.queryByText('wxt extension')).not.toBeInTheDocument();
    });
  });

  it('ignores Enter/Escape during IME composition', async () => {
    const user = userEvent.setup();
    render(<OmniBarWidget />);

    const input = screen.getByLabelText(/Search query, URL/i);
    await user.type(input, 'nihao');

    fireEvent.compositionStart(input);
    fireEvent.keyDown(input, { key: 'Escape', isComposing: true });
    expect(input).toHaveValue('nihao');
    fireEvent.compositionEnd(input);
  });
});
