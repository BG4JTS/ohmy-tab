import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { NewTabApp } from '@/entrypoints/newtab/NewTabApp';
import { isOmtPartId, OMT_PARTS } from '@/themes/omt-parts';

describe('data-omt-part Public DOM Contract', () => {
  it('defines exactly 20 unique public OmtPartId entries', () => {
    expect(OMT_PARTS).toHaveLength(20);
    expect(new Set(OMT_PARTS).size).toBe(20);
    for (const part of OMT_PARTS) {
      expect(isOmtPartId(part)).toBe(true);
    }
    expect(isOmtPartId('non-existent-part')).toBe(false);
  });

  it('mounts public data-omt-part, data-omt-item-id, and data-omt-widget attributes on NewTabApp', async () => {
    const user = userEvent.setup();
    render(<NewTabApp />);

    // Core canvas, hero clock, omnibar, dock, footer
    const expectedImmediate = [
      'canvas',
      'hero-clock',
      'hero-clock-time',
      'hero-clock-meta',
      'omnibar-wrap',
      'omnibar',
      'omnibar-engine',
      'omnibar-input',
      'omnibar-submit',
      'footer',
    ] as const;

    for (const part of expectedImmediate) {
      expect(document.querySelector(`[data-omt-part="${part}"]`)).toBeInTheDocument();
    }

    // Lazy FloatingDock resolves asynchronously
    await screen.findByRole('button', { name: /Theme Studio/i });
    expect(document.querySelector('[data-omt-part="dock"]')).toBeInTheDocument();

    // Desktop grid, widget slots, widget cards/headers, and app tiles
    await screen.findByText('GitHub');
    await screen.findByPlaceholderText(/Add a key task/i);

    for (const part of [
      'desktop-grid',
      'widget-slot',
      'widget-card',
      'widget-header',
      'app-tile',
      'app-icon',
      'app-label',
    ] as const) {
      expect(document.querySelector(`[data-omt-part="${part}"]`)).toBeInTheDocument();
    }

    expect(
      document.querySelector('[data-omt-part="widget-slot"][data-omt-item-id]'),
    ).toBeInTheDocument();
    expect(
      document.querySelector('[data-omt-part="widget-slot"][data-omt-widget]'),
    ).toBeInTheDocument();
    expect(
      document.querySelector('[data-omt-part="app-tile"][data-omt-item-id]'),
    ).toBeInTheDocument();

    // OmniBar dropdown (lazy-loaded)
    const input = screen.getByLabelText(/Search query, URL/i);
    await user.type(input, '= 2 + 2');
    await screen.findByText('= 4');
    expect(
      document.querySelector('[data-omt-part="omnibar-dropdown"]'),
    ).toBeInTheDocument();

    // Overlay surface (Dialog / Drawer)
    await user.click(screen.getByRole('button', { name: /Theme Studio/i }));
    const drawer = await screen.findByRole('dialog');
    expect(drawer).toHaveAttribute('data-omt-part', 'overlay-surface');
  });
});
