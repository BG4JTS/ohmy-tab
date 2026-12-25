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

  it('syncs desktopItems widgets when applying a workspace preset', async () => {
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
    // Wait for lazy M3 engine import triggered by applyWorkspacePreset before teardown
    await import('@/themes/m3-engine');
    await Promise.resolve();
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

describe('DesktopWidgetSlice extended action boundaries (SLOP-P1-09)', () => {
  it('validates and manages search engines, omnibar, clock, and layout', () => {
    const store = useSettingsStore.getState();

    expect(store.addSearchEngine('', 'ab', 'https://example.com?q={query}').ok).toBe(
      false,
    );
    expect(
      store.addSearchEngine('Bad', 'bad-prefix!', 'https://example.com?q={query}').ok,
    ).toBe(false);
    expect(store.addSearchEngine('NoQuery', 'nq', 'https://example.com').ok).toBe(
      false,
    );
    expect(store.addSearchEngine('Js', 'js', 'javascript:alert({query})').ok).toBe(
      false,
    );

    expect(
      store.addSearchEngine('Kagi', 'kg', 'https://kagi.com/search?q={query}').ok,
    ).toBe(true);
    const added = useSettingsStore
      .getState()
      .searchEngines.find((e) => e.prefix === 'kg');
    expect(added).toBeDefined();
    if (added) {
      store.setDefaultEngine(added.id);
      expect(useSettingsStore.getState().defaultEngine).toBe(added.id);
      store.removeSearchEngine(added.id);
      expect(useSettingsStore.getState().defaultEngine).not.toBe(added.id);
    }

    // Cannot remove the last remaining search engine
    while (useSettingsStore.getState().searchEngines.length > 1) {
      const id = useSettingsStore.getState().searchEngines[0]?.id;
      if (!id) break;
      useSettingsStore.getState().removeSearchEngine(id);
    }
    const lastId = useSettingsStore.getState().searchEngines[0]?.id ?? '';
    useSettingsStore.getState().removeSearchEngine(lastId);
    expect(useSettingsStore.getState().searchEngines).toHaveLength(1);

    store.updateOmniBar({ suggestionsEnabled: false });
    store.updateClock({ use24Hour: false });
    store.setUseFavicons(false);
    store.toggleZenMode();
    expect(useSettingsStore.getState().layout.zenMode).toBe(true);
    store.setZenMode(false);
    expect(useSettingsStore.getState().layout.zenMode).toBe(false);
    store.updatePageLayout({ showFooter: false, footerText: 'x'.repeat(120) });
    expect(useSettingsStore.getState().layout.footerText).toHaveLength(80);
  });

  it('manages quick link groups, CRUD, reordering, and batch imports', () => {
    const store = useSettingsStore.getState();
    const initialGroups = store.quickLinkGroups.length;
    store.addQuickLinkGroup('   ');
    expect(useSettingsStore.getState().quickLinkGroups).toHaveLength(initialGroups);
    store.addQuickLinkGroup('Work');
    const grp = useSettingsStore.getState().quickLinkGroups.at(-1);
    expect(grp?.name).toBe('Work');

    expect(store.addQuickLink('', 'https://a.test').ok).toBe(false);
    expect(store.addQuickLink('Bad', 'javascript:void(0)').ok).toBe(false);
    expect(store.addQuickLink('Alpha', 'alpha.test', grp?.id).ok).toBe(true);
    expect(store.addQuickLink('Beta', 'https://beta.test').ok).toBe(true);

    const alpha = useSettingsStore
      .getState()
      .quickLinks.find((l) => l.title === 'Alpha');
    const beta = useSettingsStore.getState().quickLinks.find((l) => l.title === 'Beta');
    expect(alpha?.url).toBe('https://alpha.test');
    expect(beta).toBeDefined();

    if (alpha && beta) {
      expect(store.updateQuickLink(alpha.id, '', 'https://a.test').ok).toBe(false);
      expect(store.updateQuickLink(alpha.id, 'Alpha', 'javascript:void(0)').ok).toBe(
        false,
      );
      expect(
        store.updateQuickLink(alpha.id, 'Alpha 2', 'alpha2.test', grp?.id).ok,
      ).toBe(true);

      // Same-id and missing-id reorder no-ops
      const before = useSettingsStore.getState().quickLinks.map((l) => l.id);
      store.reorderQuickLinks(alpha.id, alpha.id);
      store.reorderQuickLinks('missing', alpha.id);
      expect(useSettingsStore.getState().quickLinks.map((l) => l.id)).toEqual(before);

      store.reorderQuickLinks(beta.id, alpha.id);
      const after = useSettingsStore.getState().quickLinks;
      expect(after.findIndex((l) => l.id === beta.id)).toBeLessThan(
        after.findIndex((l) => l.id === alpha.id),
      );

      if (grp) {
        store.removeQuickLinkGroup(grp.id);
        expect(
          useSettingsStore.getState().quickLinks.find((l) => l.id === alpha.id)
            ?.groupId,
        ).toBeUndefined();
      }
      store.removeQuickLink(beta.id);
      expect(useSettingsStore.getState().quickLinks.some((l) => l.id === beta.id)).toBe(
        false,
      );
    }

    expect(
      store.importQuickLinksBatch([
        { title: '', url: 'https://skip.test' },
        { title: 'Dup', url: 'https://alpha2.test' },
        { title: 'Unsafe', url: 'javascript:alert(1)' },
        { title: 'Fresh', url: 'https://fresh.test' },
      ]),
    ).toBe(1);
    expect(
      store.importQuickLinksBatch([{ title: 'Fresh', url: 'https://fresh.test' }]),
    ).toBe(0);
  });

  it('manages notes, todos, pomodoro, countdowns, world clocks, and weather', () => {
    const store = useSettingsStore.getState();

    // Notes
    store.addNote('Second');
    const secondId = useSettingsStore.getState().activeNoteId;
    store.updateNoteContent(secondId, 'hello world');
    store.renameNote(secondId, '   ');
    expect(
      useSettingsStore.getState().notes.find((n) => n.id === secondId)?.title,
    ).toBe('Second');
    store.renameNote(secondId, 'Renamed');
    expect(
      useSettingsStore.getState().notes.find((n) => n.id === secondId)?.title,
    ).toBe('Renamed');
    store.selectNote(secondId);
    store.deleteNote(secondId);
    expect(useSettingsStore.getState().notes.some((n) => n.id === secondId)).toBe(
      false,
    );
    // Keep last remaining note
    while (useSettingsStore.getState().notes.length > 1) {
      const id = useSettingsStore.getState().notes[0]?.id;
      if (!id) break;
      useSettingsStore.getState().deleteNote(id);
    }
    const lastNoteId = useSettingsStore.getState().notes[0]?.id ?? '';
    useSettingsStore.getState().deleteNote(lastNoteId);
    expect(useSettingsStore.getState().notes).toHaveLength(1);

    // Todos
    const todoStart = useSettingsStore.getState().todos.length;
    store.addTodo('   ');
    expect(useSettingsStore.getState().todos).toHaveLength(todoStart);
    store.addTodo('Write tests');
    const todoId = useSettingsStore.getState().todos[0]?.id ?? '';
    store.toggleTodo(todoId);
    expect(useSettingsStore.getState().todos[0]?.done).toBe(true);
    store.clearCompletedTodos();
    expect(useSettingsStore.getState().todos.some((t) => t.id === todoId)).toBe(false);
    store.addTodo('Keep me');
    const keepId = useSettingsStore.getState().todos[0]?.id ?? '';
    store.removeTodo(keepId);
    expect(useSettingsStore.getState().todos.some((t) => t.id === keepId)).toBe(false);

    // Pomodoro, countdowns, world clocks, weather
    store.updatePomodoro({ focusMinutes: 30 });
    expect(useSettingsStore.getState().pomodoro.focusMinutes).toBe(30);

    const cdStart = useSettingsStore.getState().countdowns.length;
    store.addCountdown('Bad', 'not-a-date');
    expect(useSettingsStore.getState().countdowns).toHaveLength(cdStart);
    store.addCountdown('Launch', '2027-01-01');
    const cdId = useSettingsStore.getState().countdowns.at(-1)?.id ?? '';
    store.removeCountdown(cdId);
    expect(useSettingsStore.getState().countdowns.some((c) => c.id === cdId)).toBe(
      false,
    );

    const wcStart = useSettingsStore.getState().worldClocks.length;
    store.addWorldClock('Bad', 'Invalid/Zone_XYZ');
    expect(useSettingsStore.getState().worldClocks).toHaveLength(wcStart);
    store.addWorldClock('Tokyo', 'Asia/Tokyo');
    const wcId = useSettingsStore.getState().worldClocks.at(-1)?.id ?? '';
    store.removeWorldClock(wcId);
    expect(useSettingsStore.getState().worldClocks.some((w) => w.id === wcId)).toBe(
      false,
    );

    store.updateWeather({ unit: 'f' });
    expect(useSettingsStore.getState().weather.unit).toBe('f');
  });

  it('handles toggleWidget, desktop app validation, sandbox widgets, shortcuts, and dock reset', async () => {
    const store = useSettingsStore.getState();

    // toggleWidget adds then removes
    store.toggleWidget('bookmarks');
    expect(
      useSettingsStore
        .getState()
        .layout.desktopItems.some(
          (i) => i.kind === 'declarative' && i.widgetId === 'core-bookmarks',
        ),
    ).toBe(true);
    store.toggleWidget('bookmarks');
    expect(
      useSettingsStore
        .getState()
        .layout.desktopItems.some(
          (i) => i.kind === 'declarative' && i.widgetId === 'core-bookmarks',
        ),
    ).toBe(false);

    // Default sizes & invalid desktop apps
    expect(store.addDesktopApp('', 'https://a.test').ok).toBe(false);
    expect(store.addDesktopApp('Bad', 'javascript:void(0)').ok).toBe(false);
    expect(store.addDesktopApp('Plain', 'plain.test').ok).toBe(true);
    const plain = useSettingsStore
      .getState()
      .layout.desktopItems.find((i) => i.kind === 'app' && i.title === 'Plain');
    expect(plain).toBeDefined();
    if (plain) {
      expect(store.updateDesktopApp(plain.id, '', 'https://plain.test').ok).toBe(false);
      expect(store.updateDesktopApp(plain.id, 'Plain', 'javascript:void(0)').ok).toBe(
        false,
      );
      expect(
        store.updateDesktopApp(plain.id, 'Plain 2', 'plain2.test', 'nope').ok,
      ).toBe(true);
      store.reorderDesktopItems(plain.id, plain.id);
      store.reorderDesktopItems('missing-a', 'missing-b');
      store.removeDesktopItem(plain.id);
      expect(
        useSettingsStore.getState().layout.desktopItems.some((i) => i.id === plain.id),
      ).toBe(false);
    }

    // addSandboxJsWidget / addOnlineDesktopWidget / removeDesktopItem
    const manifest = {
      schemaVersion: 2 as const,
      id: 'slice-test-sbx',
      version: '1.0.0',
      name: { en: 'Sbx', zh: '沙箱' },
      description: { en: 'Test', zh: '测试' },
      author: 'OhMyTab',
      category: 'productivity' as const,
      defaultSize: '2x2' as const,
      supportedSizes: ['2x2' as const],
      surfaceStyle: 'card' as const,
      themeMode: 'adaptive' as const,
      source: { kind: 'remote' as const, entryUrl: 'https://example.com/w.html' },
      permissions: { storage: true, domains: [] },
      configSchema: [],
    };
    store.addSandboxJsWidget(manifest, '4x2', { k: 'v' });
    store.addOnlineDesktopWidget(manifest);
    const sbxIds = useSettingsStore
      .getState()
      .layout.desktopItems.filter((i) => i.kind === 'sandbox-js')
      .map((i) => i.id);
    expect(sbxIds).toHaveLength(2);
    for (const id of sbxIds) {
      store.removeDesktopItem(id);
    }

    // Default declarative widget sizes & removal
    store.addDesktopWidget('clock');
    store.addDesktopWidget('pomodoro');
    store.addDesktopWidget('weather');
    const decl = useSettingsStore
      .getState()
      .layout.desktopItems.find(
        (i) => i.kind === 'declarative' && i.widgetId === 'core-pomodoro',
      );
    if (decl) store.removeDesktopItem(decl.id);

    // Shortcuts & dock reset
    store.setShortcut('studio.open', 'Alt+K');
    store.setShortcut('view.toggleZen', 'Alt+J');
    store.resetShortcuts('studio.open');
    expect(useSettingsStore.getState().shortcuts['studio.open']).toBeUndefined();
    expect(useSettingsStore.getState().shortcuts['view.toggleZen']).toBe('Alt+J');
    store.resetShortcuts();
    expect(useSettingsStore.getState().shortcuts).toEqual({});

    store.updateDock({ visibility: 'hidden' });
    store.resetDock();
    expect(useSettingsStore.getState().layout.dock?.visibility).not.toBe('hidden');

    // Wait for lazy KV cleanup imports triggered by removeDesktopItem before teardown
    await Promise.all([
      import('@/widgets/sandbox/capabilities/widget-storage'),
      import('@/widgets/declarative/data-pipeline'),
    ]);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
});
