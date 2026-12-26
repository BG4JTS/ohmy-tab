import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ShowcaseOverlay } from '@/components/ShowcaseOverlay';
import { SHOWCASE_SPACE_HOLD_MS, useShowcaseMode } from '@/hooks/use-showcase-mode';
import { useSettingsStore } from '@/stores/use-settings-store';

function ShowcaseHarness({ onTypeahead }: { onTypeahead?: (c: string) => void }) {
  const sc = useShowcaseMode({ onTypeaheadChar: onTypeahead });
  return (
    <div>
      <div data-testid="blank-desktop" />
      <span data-testid="status">
        {sc.active
          ? `active:${sc.trigger}:${sc.locked ? 'locked' : 'free'}`
          : 'inactive'}
      </span>
      <ShowcaseOverlay
        active={sc.active}
        locked={sc.locked}
        visualMode={sc.visualMode}
        onChangeVisualMode={sc.setVisualMode}
        onExit={sc.exitShowcase}
      />
    </div>
  );
}

describe('Immersive Showcase Mode (useShowcaseMode + ShowcaseOverlay)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useSettingsStore.getState().updateWallpaperShowcase({
      enabled: true,
      autoIdleSeconds: 5,
      exitOnPointerMove: true,
      exitOnKeyPress: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    delete document.documentElement.dataset.omtShowcase;
    delete document.documentElement.dataset.omtShowcaseVisual;
  });

  it('toggles lock via Alt+W and exits on Escape', () => {
    render(<ShowcaseHarness />);
    expect(screen.getByTestId('status').textContent).toBe('inactive');

    act(() => {
      fireEvent.keyDown(window, { key: 'w', altKey: true });
    });
    expect(screen.getByTestId('status').textContent).toBe('active:hotkey:locked');
    expect(document.documentElement.dataset.omtShowcase).toBe('true');

    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' });
    });
    expect(screen.getByTestId('status').textContent).toBe('inactive');
    expect(document.documentElement.dataset.omtShowcase).toBeUndefined();
  });

  it('supports long-press Space (>= 350ms) Quick Look and exits on keyup', () => {
    render(<ShowcaseHarness />);
    act(() => {
      fireEvent.keyDown(window, { code: 'Space', key: ' ' });
      vi.advanceTimersByTime(SHOWCASE_SPACE_HOLD_MS + 10);
    });
    expect(screen.getByTestId('status').textContent).toBe('active:quick-look:free');

    // OS auto-repeat keydown events while Space stays held must not exit Quick Look
    act(() => {
      fireEvent.keyDown(window, { code: 'Space', key: ' ', repeat: true });
      fireEvent.keyDown(window, { code: 'Space', key: ' ', repeat: true });
    });
    expect(screen.getByTestId('status').textContent).toBe('active:quick-look:free');

    act(() => {
      fireEvent.keyUp(window, { code: 'Space', key: ' ' });
    });
    expect(screen.getByTestId('status').textContent).toBe('inactive');
  });

  it('ignores repeated keydown events for exitOnKeyPress in idle showcase', () => {
    const onTypeahead = vi.fn();
    render(<ShowcaseHarness onTypeahead={onTypeahead} />);

    act(() => {
      vi.advanceTimersByTime(5_100);
    });
    expect(screen.getByTestId('status').textContent).toBe('active:idle:free');

    act(() => {
      fireEvent.keyDown(window, { key: ' ', code: 'Space', repeat: true });
    });
    expect(screen.getByTestId('status').textContent).toBe('active:idle:free');
    expect(onTypeahead).not.toHaveBeenCalled();
  });

  it('enters on smart idle timer and passes first typed character through on exit', () => {
    const onTypeahead = vi.fn();
    render(<ShowcaseHarness onTypeahead={onTypeahead} />);

    act(() => {
      vi.advanceTimersByTime(5_100);
    });
    expect(screen.getByTestId('status').textContent).toBe('active:idle:free');

    act(() => {
      fireEvent.keyDown(window, { key: 'g' });
    });
    expect(screen.getByTestId('status').textContent).toBe('inactive');
    expect(onTypeahead).toHaveBeenCalledWith('g');
  });

  it('respects 12px mouse deadzone before exiting on pointermove', () => {
    render(<ShowcaseHarness />);
    act(() => {
      fireEvent.doubleClick(screen.getByTestId('blank-desktop'));
    });
    expect(screen.getByTestId('status').textContent).toBe('active:dblclick:free');

    // Anchor + tiny 5px jitter -> stays active
    act(() => {
      fireEvent.pointerMove(window, { clientX: 100, clientY: 100 });
      fireEvent.pointerMove(window, { clientX: 105, clientY: 102 });
    });
    expect(screen.getByTestId('status').textContent).toBe('active:dblclick:free');

    // Move >= 12px -> exits
    act(() => {
      fireEvent.pointerMove(window, { clientX: 120, clientY: 100 });
    });
    expect(screen.getByTestId('status').textContent).toBe('inactive');
  });
});
