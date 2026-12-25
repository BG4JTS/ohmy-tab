import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_DOTFILES,
  encodeShareCode,
  parseDotfilesJson,
} from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';
import { LIVE_WALLPAPER_SEEDS } from '@/themes/live-wallpapers';
import {
  extractSeedColorForWallpaper,
  extractSeedColorFromUrl,
} from '@/themes/wallpaper-quantizer';
import { ambientAudio } from '@/utils/ambient-audio';
import {
  computeNextRotationPatch,
  fetchWallpapersByProvider,
  loadWallpaperApiKeys,
  saveWallpaperApiKeys,
  shouldRotateWallpaper,
  WALLHAVEN_ORIGIN_PATTERN,
} from '@/wallpapers';
import { packAudioBridge } from '@/wallpapers/pack-audio-bridge';

describe('Phase 2: Wallpaper Engine 2.0, Quantizer Fallback & Rotation', () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.getState().resetDefaults();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('gracefully falls back to curated items when Bing & NASA APIs fail offline', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline'));

    const bingRes = await fetchWallpapersByProvider('bing', {
      bingMarket: 'en-US',
      bingResolution: 'UHD',
    });
    expect(bingRes.items.length).toBeGreaterThan(0);
    expect(bingRes.usedFallback).toBe(true);

    const nasaRes = await fetchWallpapersByProvider('nasa-wikimedia');
    expect(nasaRes.items.length).toBeGreaterThan(0);
    expect(nasaRes.usedFallback).toBe(true);
  });

  it('queries Unsplash API with personal Access Key and maps WallpaperItem fields', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          results: [
            {
              id: 'abc123',
              alt_description: 'Emerald Forest Mist',
              color: '#2e6f5e',
              width: 3840,
              height: 2160,
              urls: {
                small: 'https://images.unsplash.com/small.jpg',
                regular: 'https://images.unsplash.com/regular.jpg',
                full: 'https://images.unsplash.com/full.jpg',
              },
              links: { html: 'https://unsplash.com/photos/abc123' },
              user: { name: 'Ada' },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const result = await fetchWallpapersByProvider(
      'unsplash',
      { query: 'forest' },
      { unsplash: 'secret-unsplash-key' },
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.dominantColor).toBe('#2e6f5e');
    expect(result.items[0]?.resolution).toBe('3840×2160');
  });

  it('enforces Wallhaven SFW purity=100 and surfaces optional origin permission when absent', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('CORS blocked'));

    const res = await fetchWallpapersByProvider('wallhaven', { query: 'minimal' });
    expect(res.items.length).toBeGreaterThan(0);
    expect(res.requiresPermissionOrigin).toBe(WALLHAVEN_ORIGIN_PATTERN);
  });

  it('falls back to pre-computed dominantColor when URL quantization fails or is blocked by CORS', async () => {
    const hex = await extractSeedColorFromUrl(
      'https://example.invalid/no-cors.jpg',
      '#4A6B82',
      50,
    );
    expect(hex).toBe('#4a6b82');

    const invalidFallback = await extractSeedColorFromUrl(
      'javascript:alert(1)',
      '#123456',
    );
    expect(invalidFallback).toBe('#123456');
  });

  it('evaluates wallpaper auto-rotation intervals accurately', () => {
    const now = 1_700_000_000_000;
    expect(shouldRotateWallpaper('off', 0, now)).toBe(false);
    expect(shouldRotateWallpaper('tab', now, now)).toBe(true);
    expect(shouldRotateWallpaper('hourly', now - 30 * 60 * 1000, now)).toBe(false);
    expect(shouldRotateWallpaper('hourly', now - 61 * 60 * 1000, now)).toBe(true);
    expect(shouldRotateWallpaper('daily', now - 25 * 60 * 60 * 1000, now)).toBe(true);

    const bingPatch = computeNextRotationPatch(
      {
        ...DEFAULT_DOTFILES.wallpaper,
        source: 'bing',
        bingIndex: 2,
        rotation: 'tab',
      },
      now,
    );
    expect(bingPatch).toEqual({ bingIndex: 3, lastRotatedAt: now });

    const onlinePatch = computeNextRotationPatch(
      {
        ...DEFAULT_DOTFILES.wallpaper,
        source: 'online',
        rotation: 'tab',
      },
      now,
    );
    expect(onlinePatch?.customUrl).toMatch(/^https:\/\//);
    expect(onlinePatch?.lastRotatedAt).toBe(now);
  });

  it('keeps personal API keys strictly isolated from Dotfiles JSON and omt2 share codes', async () => {
    const saved = await saveWallpaperApiKeys({
      unsplash: 'my-super-secret-unsplash-token',
      pexels: 'my-super-secret-pexels-token',
      wallhaven: 'my-super-secret-wallhaven-token',
    });
    expect(saved.unsplash).toBe('my-super-secret-unsplash-token');

    const loaded = await loadWallpaperApiKeys();
    expect(loaded.pexels).toBe('my-super-secret-pexels-token');

    const exportedJson = useSettingsStore.getState().exportDotfilesJson();
    const shareCode = encodeShareCode(
      useSettingsStore.getState().getDotfilesSnapshot(),
    );

    expect(exportedJson).not.toContain('my-super-secret');
    expect(shareCode).not.toContain('my-super-secret');
  });

  it('extracts M3 seed colors for live motion engines and validates surfaceOpacity + clock widget in Dotfiles', async () => {
    const auroraSeed = await extractSeedColorForWallpaper(
      { ...DEFAULT_DOTFILES.wallpaper, source: 'live', liveId: 'aurora' },
      '#2563eb',
    );
    expect(auroraSeed).toBe(LIVE_WALLPAPER_SEEDS.aurora);

    const matrixSeed = await extractSeedColorForWallpaper(
      { ...DEFAULT_DOTFILES.wallpaper, source: 'live', liveId: 'matrix' },
      '#2563eb',
    );
    expect(matrixSeed).toBe(LIVE_WALLPAPER_SEEDS.matrix);

    const store = useSettingsStore.getState();
    store.updateWallpaper({ surfaceOpacity: 0.45 });
    store.updateClock({ showHeroClock: false });
    store.addDesktopWidget('clock', '2x2');

    const parsed = parseDotfilesJson(useSettingsStore.getState().exportDotfilesJson());
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.wallpaper.surfaceOpacity).toBe(0.45);
      expect(parsed.data.clock.showHeroClock).toBe(false);
      expect(
        parsed.data.layout.desktopItems.some(
          (item) => item.kind === 'declarative' && item.widgetId === 'core-clock',
        ),
      ).toBe(true);
    }
  });

  it('stops active mic capture and closes AudioContext after last spectrum subscriber leaves (SLOP-P1-03)', async () => {
    vi.useFakeTimers();
    const stopTrack = vi.fn();
    const closeCtx = vi.fn().mockResolvedValue(undefined);
    const fakeStream = {
      getTracks: () => [{ stop: stopTrack }],
      getAudioTracks: () => [{ stop: stopTrack, onended: null }],
      getVideoTracks: () => [],
      removeTrack: () => {},
    };

    class FakeAudioContext {
      state = 'running';
      createChannelSplitter = () => ({ connect: () => {} });
      createAnalyser = () => ({
        fftSize: 256,
        smoothingTimeConstant: 0.78,
        frequencyBinCount: 128,
        getByteFrequencyData: () => {},
        connect: () => {},
      });
      createMediaStreamSource = () => ({ connect: () => {} });
      close = closeCtx;
    }

    vi.stubGlobal('AudioContext', FakeAudioContext);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue(fakeStream) },
    });

    const unsub = packAudioBridge.subscribeSpectrum(() => {});
    const started = await packAudioBridge.start('mic');
    expect(started).toBe(true);
    expect(packAudioBridge.getState().mode).toBe('mic');

    unsub();
    expect(stopTrack).not.toHaveBeenCalled();

    vi.advanceTimersByTime(300);
    expect(stopTrack).toHaveBeenCalledTimes(1);
    expect(closeCtx).toHaveBeenCalledTimes(1);
    expect(packAudioBridge.getState().mode).toBe('off');

    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('releases old media AudioContext when re-attaching a new audio element (SLOP-P1-03)', () => {
    const closeCalls: number[] = [];
    const disconnectCalls: number[] = [];

    class FakeMediaAudioContext {
      state = 'running';
      destination = {};
      createMediaElementSource = () => ({
        connect: () => {},
        disconnect: () => disconnectCalls.push(1),
      });
      createAnalyser = () => ({
        fftSize: 256,
        smoothingTimeConstant: 0.78,
        frequencyBinCount: 128,
        connect: () => {},
        disconnect: () => disconnectCalls.push(2),
      });
      close = () => {
        closeCalls.push(1);
        return Promise.resolve();
      };
    }

    vi.stubGlobal('AudioContext', FakeMediaAudioContext);
    const el1 = document.createElement('audio');
    const el2 = document.createElement('audio');

    ambientAudio.attachMediaElement(el1);
    ambientAudio.attachMediaElement(el2);
    expect(closeCalls).toHaveLength(1);
    expect(disconnectCalls.length).toBeGreaterThanOrEqual(2);

    ambientAudio.releaseMediaElement(el2);
    expect(closeCalls).toHaveLength(2);
    vi.unstubAllGlobals();
  });
});
