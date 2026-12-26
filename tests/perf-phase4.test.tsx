import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ManagedBackdropVideo } from '@/components/wallpaper/ManagedBackdropVideo';

describe('Phase 4 video preload policy', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('downgrades video preload to metadata when prefers-reduced-motion is enabled', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);

    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );

    const { container, rerender } = render(
      <ManagedBackdropVideo src="blob:bg-1" className="w-full h-full" />,
    );
    expect(container.querySelector('video')?.getAttribute('preload')).toBe('metadata');

    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    rerender(<ManagedBackdropVideo src="blob:bg-2" className="w-full h-full" />);
    expect(container.querySelector('video')?.getAttribute('preload')).toBe('auto');
  });
});
