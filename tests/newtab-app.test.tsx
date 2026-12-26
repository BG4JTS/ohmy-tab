import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { NewTabApp } from '@/entrypoints/newtab/NewTabApp';

describe('NewTabApp v0.2 Integration', () => {
  it('renders Zen Bento by default and switches live to Google Material Design 3', async () => {
    const user = userEvent.setup();
    render(<NewTabApp />);

    expect(screen.getByText(/Zen Bento Default/i)).toBeInTheDocument();
    expect(document.documentElement.dataset.paradigm).toBe('zen-bento');

    const m3Toggle = await screen.findByRole('button', { name: /Try Material 3/i });
    await user.click(m3Toggle);

    expect(document.documentElement.dataset.paradigm).toBe('material-you-m3');
    expect(
      screen.getByText(/Google Material Design 3 \(HCT Dynamic Tonal\)/i),
    ).toBeInTheDocument();
  });

  it('switches OmniBar engine on prefix + space, dropdown menu, computes inline math, and runs > commands', async () => {
    const user = userEvent.setup();
    render(<NewTabApp />);

    const input = screen.getByLabelText(/Search query, URL/i);
    await user.type(input, 'gh ohmy-tab');

    expect(input).toHaveValue('ohmy-tab');
    const engineTrigger = screen.getByRole('button', {
      name: /Switch search engine: GitHub/i,
    });
    expect(engineTrigger).toBeInTheDocument();

    // Open compact engine dropdown and switch to DuckDuckGo
    await user.click(engineTrigger);
    await user.click(await screen.findByRole('menuitemradio', { name: /DuckDuckGo/i }));
    expect(
      screen.getByRole('button', { name: /Switch search engine: DuckDuckGo/i }),
    ).toBeInTheDocument();

    // Inline math calculator
    await user.clear(input);
    await user.type(input, '= 12 * 8');
    expect(await screen.findByText('= 96')).toBeInTheDocument();

    // Command palette: switch language to Chinese
    await user.clear(input);
    await user.type(input, '> zh{Enter}');
    expect(await screen.findByText(/灵感速记/i)).toBeInTheDocument();
  });

  it('supports Zen Focus mode and right-click tile context menu', async () => {
    const user = userEvent.setup();
    render(<NewTabApp />);

    const githubTile = await screen.findByText('GitHub');
    expect(githubTile).toBeInTheDocument();

    // Right-click context menu on app tile
    fireEvent.contextMenu(githubTile);
    expect(
      await screen.findByRole('menuitem', { name: /Open in new tab/i }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('menuitem', { name: /Remove from desktop/i }));
    expect(screen.queryByText('GitHub')).not.toBeInTheDocument();

    // Toggle Zen Focus Mode hides desktop grid
    await user.click(await screen.findByRole('button', { name: /^Focus$/i }));
    expect(screen.queryByText('MDN')).not.toBeInTheDocument();
  });

  it('supports Todo widget add & toggle on the clean default desktop', async () => {
    const user = userEvent.setup();
    render(<NewTabApp />);

    // Lazy-loaded TodoWidget resolves asynchronously
    const todoInput = await screen.findByPlaceholderText(/Add a key task/i);
    await user.type(todoInput, 'Ship OhMyTab v0.2{Enter}');
    expect(screen.getByText('Ship OhMyTab v0.2')).toBeInTheDocument();
    expect(screen.getByText('0/1 done')).toBeInTheDocument();

    await user.click(screen.getByText('Ship OhMyTab v0.2'));
    expect(screen.getByText('1/1 done')).toBeInTheDocument();
  });

  it('supports mobile-style desktop add app icon, edit mode resize/remove, and BGM controls', async () => {
    const user = userEvent.setup();
    render(<NewTabApp />);

    await user.click(await screen.findByRole('button', { name: /Add to Desktop/i }));
    await user.click(await screen.findByRole('button', { name: /App Icon/i }));
    await user.type(await screen.findByLabelText(/Title/i), 'Linear');
    await user.type(screen.getByLabelText(/Destination URL/i), 'https://linear.app');
    await user.click(screen.getByRole('button', { name: /Add App Icon/i }));

    expect(screen.getByText('Linear')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Edit Desktop/i }));
    expect(document.querySelector('[data-editing="true"]')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Remove Linear/i }));
    expect(screen.queryByText('Linear')).not.toBeInTheDocument();

    await user.click(await screen.findByRole('button', { name: /Music settings/i }));
    expect(screen.getByText(/Background Music/i)).toBeInTheDocument();
  });

  it('browses widgets like an App Store with categories, search, visual sizes, and launches Store from Studio Layout tab', async () => {
    const user = userEvent.setup();
    render(<NewTabApp />);

    // Open Theme Studio -> Layout tab: should offer Store launcher instead of checkbox sea
    await user.click(screen.getByRole('button', { name: /Theme Studio/i }));
    await user.click(await screen.findByRole('button', { name: /Layout/i }));
    const openStoreBtn = await screen.findByRole('button', {
      name: /Open Widget & App Store/i,
    });
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);

    await user.click(openStoreBtn);
    const dialog = await screen.findByRole('dialog', { name: /Add to Desktop/i });
    expect(dialog).toBeInTheDocument();

    // Filter by Time & Weather category
    const store = within(dialog);
    await user.click(store.getByRole('button', { name: /Time & Weather/i }));
    expect(store.getByText('Year Progress')).toBeInTheDocument();
    expect(store.queryByText('Tasks')).not.toBeInTheDocument();

    // Switch back to All and search for Pomodoro
    await user.click(store.getByRole('button', { name: /^All/i }));
    const searchInput = store.getByRole('searchbox');
    await user.type(searchInput, 'Pomodoro');
    expect(
      store.getAllByRole('heading', { name: 'Pomodoro', level: 3 }).length,
    ).toBeGreaterThanOrEqual(1);
    expect(store.queryByText('Year Progress')).not.toBeInTheDocument();

    // Pick 4x2 size on the Pomodoro store card and install it
    await user.click(store.getByRole('button', { name: '4x2' }));
    await user.click(store.getByRole('button', { name: /^Add$/i }));
    expect(store.getByText('×1')).toBeInTheDocument();

    // Close store and confirm Pomodoro widget is live on desktop
    await user.click(store.getByRole('button', { name: /^Done$/i }));
    expect(
      await screen.findByRole('heading', { name: 'Pomodoro' }),
    ).toBeInTheDocument();
  });
});
