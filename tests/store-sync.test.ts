import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_DOTFILES, parseDotfilesJson } from '@/schemas/dotfiles';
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
        },
      },
    });

    const ok = applyExternalStorageSnapshot(externalPayload);
    expect(ok).toBe(true);
    expect(useSettingsStore.getState().locale).toBe('zh-CN');
    expect(useSettingsStore.getState().theme.paradigm).toBe('terminal-mono');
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
        (item) => item.kind === 'widget' && item.widgetId === 'weather',
      );
    expect(weatherItems).toHaveLength(2);
    expect(
      weatherItems[0]?.kind === 'widget' && weatherItems[0].instanceConfig,
    ).toEqual({
      city: 'Tokyo',
      unit: 'c',
    });
    expect(
      weatherItems[1]?.kind === 'widget' && weatherItems[1].instanceConfig,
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
    expect(updated?.kind === 'widget' && updated.instanceConfig).toEqual({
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
            id: 'w-bad',
            kind: 'widget',
            widgetId: 'weather',
            size: '2x2',
            instanceConfig: { constructor: 'polluted' },
          },
        ],
      },
    });
    const parsed = parseDotfilesJson(maliciousJson);
    expect(parsed.ok).toBe(false);
  });
});
