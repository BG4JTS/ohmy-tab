import { describe, expect, it, vi } from 'vitest';
import {
  computeNormalizedPointer,
  createLerpPointerTracker,
  evaluatePackCondition,
  postPackContext,
  postPackMediaEvent,
  postPackPointer,
  shouldForwardPointerEvent,
} from '@/wallpapers/pack-sandbox-runtime';

describe('Pack Pointer Bridge 2.0 & WE Context/Media Messaging', () => {
  it('computes normalized [0..1] pointer coordinates from bounding rect', () => {
    const rect = { left: 100, top: 50, width: 1000, height: 500 };
    const res = computeNormalizedPointer(600, 300, rect);
    expect(res).toEqual({ x: 500, y: 250, nx: 0.5, ny: 0.5 });

    const clamped = computeNormalizedPointer(-50, 9999, rect);
    expect(clamped.nx).toBe(0);
    expect(clamped.ny).toBe(1);
  });

  it('applies Lerp damping and smooth Return-to-Center', () => {
    const tracker = createLerpPointerTracker(0.5, 0.5);
    tracker.setTarget(1, 0);
    const step1 = tracker.step(0.5);
    expect(step1.nx).toBeCloseTo(0.75);
    expect(step1.ny).toBeCloseTo(0.25);
    expect(step1.settled).toBe(false);

    tracker.resetToCenter();
    for (let i = 0; i < 40; i += 1) tracker.step(0.25);
    const settled = tracker.getCurrent();
    expect(settled.nx).toBeCloseTo(0.5, 3);
    expect(settled.ny).toBeCloseTo(0.5, 3);
  });

  it('enforces foreground hit guard normally and allows full passthrough in Showcase mode', () => {
    const button = document.createElement('button');
    const bgDiv = document.createElement('div');
    document.body.append(button, bgDiv);

    // Normal mode: clicks on foreground button are blocked; moves still pass
    expect(shouldForwardPointerEvent('click', button, false)).toBe(false);
    expect(shouldForwardPointerEvent('wheel', button, false)).toBe(false);
    expect(shouldForwardPointerEvent('move', button, false)).toBe(true);
    expect(shouldForwardPointerEvent('click', bgDiv, false)).toBe(true);

    // Showcase mode: full-screen passthrough
    expect(shouldForwardPointerEvent('click', button, true)).toBe(true);
    expect(shouldForwardPointerEvent('wheel', button, true)).toBe(true);

    button.remove();
    bgDiv.remove();
  });

  it('posts pointer 2.0, context snapshot, and media events to sandbox', () => {
    const postMessage = vi.fn();
    const fakeWin = { postMessage } as unknown as Window;

    postPackPointer(fakeWin, {
      kind: 'wheel',
      x: 100,
      y: 200,
      nx: 0.1,
      ny: 0.2,
      deltaY: 120,
      buttons: 0,
      ctrlKey: true,
      showcase: true,
    });
    expect(postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'omt:pack:pointer',
        kind: 'wheel',
        nx: 0.1,
        ny: 0.2,
        ctrlKey: true,
        showcase: true,
      }),
      '*',
    );

    postPackContext(fakeWin, {
      network: { online: true, effectiveType: '4g', rtt: 40, downlink: 10 },
    });
    expect(postMessage).toHaveBeenLastCalledWith(
      expect.objectContaining({ type: 'omt:pack:context' }),
      '*',
    );

    postPackMediaEvent(fakeWin, { kind: 'properties', data: { title: 'Track 1' } });
    expect(postMessage).toHaveBeenLastCalledWith(
      { type: 'omt:pack:media', kind: 'properties', data: { title: 'Track 1' } },
      '*',
    );
  });

  it('evaluates string "false" and "0" as falsy in evaluatePackCondition (SLOP-P2-02)', () => {
    expect(evaluatePackCondition('show.value == false', { show: 'false' })).toBe(true);
    expect(evaluatePackCondition('show.value == false', { show: '0' })).toBe(true);
    expect(evaluatePackCondition('show.value == false', { show: false })).toBe(true);
    expect(evaluatePackCondition('show.value == false', { show: 0 })).toBe(true);
    expect(evaluatePackCondition('show.value == false', { show: 'true' })).toBe(false);
    expect(evaluatePackCondition('show.value == true', { show: 'false' })).toBe(false);
    expect(evaluatePackCondition('show.value == true', { show: '1' })).toBe(true);
    expect(evaluatePackCondition('!show.value', { show: 'false' })).toBe(true);
    expect(evaluatePackCondition('show.value', { show: '0' })).toBe(false);
    expect(
      evaluatePackCondition('show.value && mode.value == "dark"', {
        show: 'true',
        mode: 'dark',
      }),
    ).toBe(true);
    expect(
      evaluatePackCondition('show.value && mode.value == "dark"', {
        show: 'false',
        mode: 'dark',
      }),
    ).toBe(false);
  });
});
