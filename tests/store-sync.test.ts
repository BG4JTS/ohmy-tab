import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_DOTFILES,
  parseDotfilesJson,
  type StylePackDocument,
} from '@/schemas/dotfiles';
import {
  createDebouncedStorage,
  subscribeCrossTabStorage,
} from '@/stores/debounced-storage';
import {
  applyExternalStorageSnapshot,
  flushSettingsStorage,
  L2_STORAGE_KEY,
  useSettingsStore,
} from '@/stores/use-settings-store';

describe('Phase 1: Debounced Storage, Cross-Tab Sync & Multi-Instance Config', () => {
  beforeEach(async () => {
    localStorage.clear();
    useSettingsStore.getState().resetDefaults();
    await flushSettingsStorage();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('coalesces rapid storage writes within the 300ms debounce window', async () => {
    vi.useFakeTimers();
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    const controller = createDebouncedStorage(300);

    controller.storage.setItem('omt:test:key', '{"step":1}');
    controller.storage.setItem('omt:test:key', '{"step":2}');
    controller.storage.setItem('omt:test:key', '{"step":3}');

    expect(setItemSpy).not.toHaveBeenCalled();

    vi.advanceTimersByTime(310);
    await Promise.resolve();

    expect(setItemSpy).toHaveBeenCalledTimes(1);
    expect(setItemSpy).toHaveBeenCalledWith('omt:test:key', '{"step":3}');
    expect(controller.getLastWritten('omt:test:key')).toBe('{"step":3}');

    controller.dispose();
    setItemSpy.mockRestore();
  });

  it('does not update lastWritten and warns when localStorage or extension storage writes fail', async () => {
    vi.useFakeTimers();
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const setItemSpy = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementationOnce(() => {
        throw new Error('QuotaExceededError');
      });

    const controller = createDebouncedStorage(50);
    controller.storage.setItem('omt:test:quota', '{"saved":true}');
    await controller.flush();

    expect(controller.getLastWritten('omt:test:quota')).toBeNull();
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('omt:test:quota'),
      expect.any(Error),
    );

    setItemSpy.mockRestore();
    await controller.flush();

    const extSet = vi.fn().mockRejectedValueOnce(new Error('ext quota'));
    vi.stubGlobal('chrome', {
      storage: {
        local: { get: vi.fn(), set: extSet, remove: vi.fn() },
      },
    });
    controller.storage.setItem('omt:test:ext', '{"ext":1}');
    await controller.flush();

    expect(extSet).toHaveBeenCalledTimes(1);
    expect(controller.getLastWritten('omt:test:ext')).toBeNull();
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('omt:test:ext'),
      expect.any(Error),
    );

    controller.dispose();
    vi.unstubAllGlobals();
    warnSpy.mockRestore();
  });

  it('flushes pending debounced writes immediately on pagehide', async () => {
    vi.useFakeTimers();
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    const controller = createDebouncedStorage(300);

    controller.storage.setItem('omt:test:flush', '{"saved":true}');
    expect(setItemSpy).not.toHaveBeenCalled();

    window.dispatchEvent(new Event('pagehide'));
    await Promise.resolve();

    expect(setItemSpy).toHaveBeenCalledTimes(1);
    expect(setItemSpy).toHaveBeenCalledWith('omt:test:flush', '{"saved":true}');

    controller.dispose();
    setItemSpy.mockRestore();
  });

  it('synchronizes external cross-tab snapshots and ignores self-writes', () => {
    const received: string[] = [];
    let lastWritten: string | null = '{"self":true}';
    const unsubscribe = subscribeCrossTabStorage(
      'omt:test:sync',
      () => lastWritten,
      (val) => received.push(val),
    );

    // Self-write should be ignored
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: 'omt:test:sync',
        newValue: '{"self":true}',
      }),
    );
    expect(received).toHaveLength(0);

    // External tab write should propagate
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: 'omt:test:sync',
        newValue: '{"external":true}',
      }),
    );
    expect(received).toEqual(['{"external":true}']);

    lastWritten = null;
    unsubscribe();
  });

  it('applies external storage snapshot to settings store and syncs theme attributes', async () => {
    const externalPayload = JSON.stringify({
      version: 2,
      state: {
        ...DEFAULT_DOTFILES,
        locale: 'zh-CN',
        theme: {
          ...DEFAULT_DOTFILES.theme,
          paradigm: 'terminal-mono',
          mode: 'light',
          tokenOverrides: { '--omt-radius-card': '6px' },
        },
        developer: {
          enabled: true,
          securityLevel: 'strict-local',
        },
        wallpaper: {
          ...DEFAULT_DOTFILES.wallpaper,
          showcase: { enabled: true },
        },
      },
    });

    const ok = applyExternalStorageSnapshot(externalPayload);
    expect(ok).toBe(true);
    expect(useSettingsStore.getState().locale).toBe('zh-CN');
    expect(useSettingsStore.getState().theme.paradigm).toBe('terminal-mono');
    expect(useSettingsStore.getState().theme.tokenOverrides).toEqual({
      '--omt-radius-card': '6px',
    });
    expect(useSettingsStore.getState().developer.enabled).toBe(true);
    expect(useSettingsStore.getState().developer.securityLevel).toBe('strict-local');
    expect(useSettingsStore.getState().wallpaper.showcase?.enabled).toBe(true);
    expect(document.documentElement.dataset.paradigm).toBe('terminal-mono');
    expect(document.documentElement.dataset.mode).toBe('light');

    await flushSettingsStorage();
    expect(localStorage.getItem(L2_STORAGE_KEY)).toBeTruthy();
  });

  it('isolates per-instance widget configuration and blocks prototype pollution keys', () => {
    const store = useSettingsStore.getState();
    store.addDesktopWidget('weather', '2x2', { city: 'Tokyo', unit: 'c' });
    store.addDesktopWidget('weather', '2x2', { city: 'London', unit: 'f' });

    const weatherItems = useSettingsStore
      .getState()
      .layout.desktopItems.filter(
        (item) => item.kind === 'declarative' && item.widgetId === 'weather-open-meteo',
      );
    expect(weatherItems).toHaveLength(2);
    expect(
      weatherItems[0]?.kind === 'declarative' && weatherItems[0].instanceConfig,
    ).toEqual({
      city: 'Tokyo',
      unit: 'c',
    });
    expect(
      weatherItems[1]?.kind === 'declarative' && weatherItems[1].instanceConfig,
    ).toEqual({
      city: 'London',
      unit: 'f',
    });

    const firstId = weatherItems[0]?.id;
    expect(firstId).toBeTruthy();
    if (firstId) {
      useSettingsStore.getState().updateDesktopWidgetConfig(firstId, {
        city: 'Kyoto',
        constructor: 'evil',
        prototype: 'evil',
      });
    }

    const updated = useSettingsStore
      .getState()
      .layout.desktopItems.find((i) => i.id === firstId);
    expect(updated?.kind === 'declarative' && updated.instanceConfig).toEqual({
      city: 'Kyoto',
      unit: 'c',
    });

    // Valibot rejects prototype keys in imported Dotfiles JSON
    const maliciousJson = JSON.stringify({
      ...DEFAULT_DOTFILES,
      layout: {
        ...DEFAULT_DOTFILES.layout,
        desktopItems: [
          {
            id: 'dw-bad',
            kind: 'declarative',
            widgetId: 'weather-open-meteo',
            size: '2x2',
            instanceConfig: { constructor: 'polluted' },
          },
        ],
      },
    });
    const parsed = parseDotfilesJson(maliciousJson);
    expect(parsed.ok).toBe(false);
  });

  it('supports ThemeStyleSlice, WallpaperSlice, DeveloperSlice, and DesktopWidgetSlice domain actions', () => {
    const store = useSettingsStore.getState();

    // ThemeStyleSlice: tokenOverrides, elementStyles, style packs
    store.setTokenOverride('--omt-radius-card', '22px');
    store.setTokenOverride('--omt-bg', 'url(https://evil.example/x)'); // blocked
    expect(useSettingsStore.getState().theme.tokenOverrides).toEqual({
      '--omt-radius-card': '22px',
    });

    store.upsertElementStyle({
      id: 'el-1',
      part: 'dock',
      enabled: true,
      styles: { opacity: '0.9' },
    });
    store.toggleElementStyle('el-1', false);
    expect(useSettingsStore.getState().theme.elementStyles?.[0]?.enabled).toBe(false);

    const pack: StylePackDocument = {
      format: 'omt-style1',
      version: 1,
      name: 'Minimal Mono',
      theme: {
        ...DEFAULT_DOTFILES.theme,
        paradigm: 'terminal-mono',
        tokenOverrides: { '--omt-radius-card': '4px' },
        elementStyles: [],
        customCss: '/* pack */',
      },
    };
    store.applyStylePack(pack);
    expect(useSettingsStore.getState().theme.paradigm).toBe('terminal-mono');
    expect(
      useSettingsStore.getState().theme.tokenOverrides?.['--omt-radius-card'],
    ).toBe('4px');

    // WallpaperSlice: showcase, focalPoint clamping, reset adjustments
    store.setWallpaperShowcaseEnabled(true);
    store.setWallpaperFocalPoint(120, -10);
    store.updateWallpaper({ brightness: 1.4, vignette: 0.45 });
    expect(useSettingsStore.getState().wallpaper.showcase?.enabled).toBe(true);
    expect(useSettingsStore.getState().wallpaper.focalPoint).toEqual({ x: 100, y: 0 });
    store.resetWallpaperAdjustments();
    expect(useSettingsStore.getState().wallpaper.brightness).toBe(1);
    expect(useSettingsStore.getState().wallpaper.vignette).toBe(0);

    // DeveloperSlice: security level, LAN allowlist, federated catalogs
    store.setDeveloperEnabled(true);
    expect(useSettingsStore.getState().developer.enabled).toBe(true);
    expect(useSettingsStore.getState().developer.securityLevel).toBe('strict-local');
    store.setDeveloperSecurityLevel('allowlisted');
    expect(useSettingsStore.getState().developer.securityLevel).toBe('allowlisted');

    expect(store.addLanAllowlistEntry('192.168.1.50:3000').ok).toBe(true);
    expect(store.addLanAllowlistEntry('http://bad.local').ok).toBe(false);
    expect(useSettingsStore.getState().ecosystem.lanAllowlist).toEqual([
      '192.168.1.50:3000',
    ]);
    store.removeLanAllowlistEntry('192.168.1.50:3000');
    expect(useSettingsStore.getState().ecosystem.lanAllowlist).toEqual([]);

    expect(store.addFederatedCatalogUrl('https://catalog.example.com/v3.json').ok).toBe(
      true,
    );
    expect(store.addFederatedCatalogUrl('http://insecure.example.com').ok).toBe(false);

    // DesktopWidgetSlice: declarative & sandbox-js widgets
    store.addDeclarativeWidget(
      'rss-reader',
      '4x2',
      { feedUrl: 'https://example.com/feed.xml' },
      { source: 'registry', surfaceStyle: 'card' },
    );
    const declItem = useSettingsStore
      .getState()
      .layout.desktopItems.find(
        (i) => i.kind === 'declarative' && i.widgetId === 'rss-reader',
      );
    expect(declItem?.kind).toBe('declarative');
    if (declItem?.kind === 'declarative') {
      store.resizeDesktopItem(declItem.id, '4x3');
      store.updateDesktopWidgetConfig(declItem.id, { limit: 10 });
      const refreshed = useSettingsStore
        .getState()
        .layout.desktopItems.find((i) => i.id === declItem.id);
      expect(refreshed?.size).toBe('4x3');
      expect(refreshed?.kind === 'declarative' && refreshed.instanceConfig).toEqual({
        feedUrl: 'https://example.com/feed.xml',
        limit: 10,
      });
    }
  });
});
