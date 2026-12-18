import { describe, expect, it } from 'vitest';
import { parseDotfilesJson } from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';

describe('Mobile Desktop Tiles, Wallpapers & BGM Store', () => {
  it('adds, resizes, reorders, and removes desktop app icons and widgets', () => {
    const store = useSettingsStore.getState();
    const initialCount = store.layout.desktopItems.length;

    const addRes = store.addDesktopApp('Notion', 'https://notion.so', '#2563eb');
    expect(addRes.ok).toBe(true);
    expect(useSettingsStore.getState().layout.desktopItems.length).toBe(
      initialCount + 1,
    );

    const addedApp = useSettingsStore
      .getState()
      .layout.desktopItems.find((i) => i.kind === 'app' && i.title === 'Notion');
    expect(addedApp).toBeDefined();

    store.addDesktopWidget('weather', '2x1');
    const addedWidget = useSettingsStore
      .getState()
      .layout.desktopItems.find(
        (i) => i.kind === 'declarative' && i.widgetId === 'weather-open-meteo',
      );
    expect(addedWidget?.size).toBe('2x1');

    if (addedWidget) {
      store.resizeDesktopItem(addedWidget.id, '4x2');
      const resized = useSettingsStore
        .getState()
        .layout.desktopItems.find((i) => i.id === addedWidget.id);
      expect(resized?.size).toBe('4x2');

      const firstId = useSettingsStore.getState().layout.desktopItems[0]?.id;
      if (firstId) {
        store.reorderDesktopItems(addedWidget.id, firstId);
        expect(useSettingsStore.getState().layout.desktopItems[0]?.id).toBe(
          addedWidget.id,
        );
      }

      store.removeDesktopWidgetsByType('weather');
      expect(
        useSettingsStore
          .getState()
          .layout.desktopItems.some(
            (i) => i.kind === 'declarative' && i.widgetId === 'weather-open-meteo',
          ),
      ).toBe(false);
    }

    if (addedApp) {
      const updateRes = store.updateDesktopApp(
        addedApp.id,
        'Notion HQ',
        'https://www.notion.so',
        '#0f766e',
      );
      expect(updateRes.ok).toBe(true);
      const updated = useSettingsStore
        .getState()
        .layout.desktopItems.find((i) => i.id === addedApp.id);
      expect(updated?.kind === 'app' && updated.title).toBe('Notion HQ');
    }
  });

  it('syncs desktopItems widgets when applying a workspace preset', () => {
    const store = useSettingsStore.getState();
    store.applyWorkspacePreset({
      theme: { paradigm: 'material-you-m3' },
      enabledWidgets: ['pomodoro', 'weather'],
    });
    const widgetIds = useSettingsStore
      .getState()
      .layout.desktopItems.filter((i) => i.kind === 'declarative')
      .map((i) => i.widgetId);
    expect(widgetIds).toEqual(['core-pomodoro', 'weather-open-meteo']);
  });

  it('persists Bing/live wallpaper and BGM config in Dotfiles JSON round-trip', () => {
    const store = useSettingsStore.getState();
    store.updateWallpaper({ source: 'bing', bingIndex: 2 });
    store.updateBgm({ source: 'ambient', ambientId: 'ocean', volume: 0.7 });

    const parsed = parseDotfilesJson(useSettingsStore.getState().exportDotfilesJson());
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.wallpaper.source).toBe('bing');
      expect(parsed.data.wallpaper.bingIndex).toBe(2);
      expect(parsed.data.bgm.ambientId).toBe('ocean');
      expect(parsed.data.bgm.volume).toBe(0.7);
    }
  });
});
