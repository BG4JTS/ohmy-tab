import { act, fireEvent, render, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LiveCanvasBackdrop from '@/components/LiveCanvasBackdrop';
import { usePointerFlip } from '@/components/use-pointer-flip';
import { useSettingsStore } from '@/stores/use-settings-store';
import { notifyThemeBridgeUpdated } from '@/themes/theme-bridge';
import { ClockWidget } from '@/widgets/clock/ClockWidget';

describe('Phase 3 performance optimizations', () => {
  const originalHidden = Object.getOwnPropertyDescriptor(document, 'hidden');

  const setDocumentHidden = (hidden: boolean) => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => hidden,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  };

  beforeEach(() => {
    vi.useFakeTimers();
    setDocumentHidden(false);
    useSettingsStore.setState((s) => ({
      clock: { ...s.clock, use24Hour: true, showSeconds: false },
    }));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    if (originalHidden) {
      Object.defineProperty(document, 'hidden', originalHidden);
    } else {
      Reflect.deleteProperty(document, 'hidden');
    }
  });

  it('ClockWidget caches Intl.DateTimeFormat, aligns to whole minute, and pauses when hidden', () => {
    vi.setSystemTime(new Date('2026-12-26T12:00:35.000Z'));
    const dtfSpy = vi.spyOn(Intl, 'DateTimeFormat');

    const { container, unmount } = render(<ClockWidget />);
    const initialFormatterCalls = dtfSpy.mock.calls.length;
    expect(initialFormatterCalls).toBe(2);

    const timeEl = container.querySelector('time');
    expect(timeEl?.getAttribute('datetime')).toBe('2026-12-26T12:00:35.000Z');

    // Should NOT tick after 15s (old polling interval)
    act(() => {
      vi.advanceTimersByTime(15_000);
    });
    expect(timeEl?.getAttribute('datetime')).toBe('2026-12-26T12:00:35.000Z');

    // Should tick right after next whole minute (25s + 50ms buffer)
    act(() => {
      vi.advanceTimersByTime(10_100);
    });
    expect(timeEl?.getAttribute('datetime')).toBe('2026-12-26T12:01:00.050Z');
    expect(dtfSpy.mock.calls.length).toBe(initialFormatterCalls);

    // Hide document -> zero wakeups
    act(() => {
      setDocumentHidden(true);
      vi.advanceTimersByTime(120_000);
    });
    expect(timeEl?.getAttribute('datetime')).toBe('2026-12-26T12:01:00.050Z');

    // Visible again -> immediate resync
    act(() => {
      setDocumentHidden(false);
    });
    expect(timeEl?.getAttribute('datetime')).toBe('2026-12-26T12:03:00.100Z');
    expect(dtfSpy.mock.calls.length).toBe(initialFormatterCalls);

    unmount();
  });

  it('LiveCanvasBackdrop mesh-flow caches theme tokens instead of querying getComputedStyle per frame', () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const ctxStub = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      beginPath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      globalAlpha: 1,
      fillStyle: '',
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      ctxStub as unknown as CanvasRenderingContext2D,
    );

    const gcsSpy = vi.spyOn(window, 'getComputedStyle');
    const { unmount } = render(<LiveCanvasBackdrop mode="mesh-flow" isLight={false} />);

    // Initial mount reads 3 tokens once
    expect(gcsSpy).toHaveBeenCalledTimes(3);

    // Run 10 animation frames -> 0 additional getComputedStyle calls
    for (let i = 0; i < 10; i += 1) {
      const cb = rafCallbacks.shift();
      cb?.(16 * (i + 1));
    }
    expect(gcsSpy).toHaveBeenCalledTimes(3);

    // Theme bridge notification refreshes cached tokens once (3 calls)
    notifyThemeBridgeUpdated(document);
    expect(gcsSpy).toHaveBeenCalledTimes(6);

    unmount();
  });

  it('LiveCanvasBackdrop constellation batches link strokes into <= 4 draw calls per frame', () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    // Place particles close together to guarantee many links
    vi.spyOn(Math, 'random').mockReturnValue(0.5);

    const strokeSpy = vi.fn();
    const fillSpy = vi.fn();
    const ctxStub = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: vi.fn(),
      stroke: strokeSpy,
      fill: fillSpy,
      lineWidth: 1,
      strokeStyle: '',
      fillStyle: '',
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      ctxStub as unknown as CanvasRenderingContext2D,
    );

    const { unmount } = render(
      <LiveCanvasBackdrop mode="constellation" isLight={false} />,
    );

    const cb = rafCallbacks.shift();
    cb?.(16);

    expect(strokeSpy.mock.calls.length).toBeLessThanOrEqual(4);
    expect(fillSpy.mock.calls.length).toBeLessThanOrEqual(4);

    unmount();
  });

  it('usePointerFlip caches DOMRects and skips state updates when overId does not change', () => {
    let renderCount = 0;
    const onReorder = vi.fn();

    const { result } = renderHook(() => {
      renderCount += 1;
      return usePointerFlip({
        itemIds: ['a', 'b'],
        editMode: true,
        onReorder,
      });
    });

    const nodeA = document.createElement('article');
    const nodeB = document.createElement('article');
    const rectSpyA = vi.spyOn(nodeA, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      right: 100,
      bottom: 100,
      width: 100,
      height: 100,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    const rectSpyB = vi.spyOn(nodeB, 'getBoundingClientRect').mockReturnValue({
      left: 120,
      top: 0,
      right: 220,
      bottom: 100,
      width: 100,
      height: 100,
      x: 120,
      y: 0,
      toJSON: () => ({}),
    });

    result.current.registerTile('a', nodeA);
    result.current.registerTile('b', nodeB);

    const rendersBeforeDrag = renderCount;

    act(() => {
      result.current.handleTilePointerDown('a', {
        button: 0,
        target: nodeA,
        clientX: 10,
        clientY: 10,
      } as unknown as React.PointerEvent<HTMLElement>);

      // Activate drag (distance >= 6)
      fireEvent.pointerMove(window, { clientX: 25, clientY: 10 });
    });

    const rectsAfterActivateA = rectSpyA.mock.calls.length;
    const rectsAfterActivateB = rectSpyB.mock.calls.length;
    const rendersAfterActivate = renderCount;

    expect(rendersAfterActivate).toBe(rendersBeforeDrag + 1);

    // Move multiple times over empty area without changing overId
    act(() => {
      fireEvent.pointerMove(window, { clientX: 40, clientY: 10 });
      fireEvent.pointerMove(window, { clientX: 55, clientY: 10 });
      fireEvent.pointerMove(window, { clientX: 70, clientY: 10 });
    });

    // No extra DOMRect queries and no extra React re-renders
    expect(rectSpyA.mock.calls.length).toBe(rectsAfterActivateA);
    expect(rectSpyB.mock.calls.length).toBe(rectsAfterActivateB);
    expect(renderCount).toBe(rendersAfterActivate);

    act(() => {
      fireEvent.pointerUp(window);
    });
    expect(renderCount).toBe(rendersAfterActivate + 1);
  });
});
