import { beforeEach, describe, expect, it } from 'vitest';
import { parseDotfilesJson } from '@/schemas/dotfiles';
import {
  DEFAULT_WALLPAPER_CONFIG,
  type WallpaperConfig,
} from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { extractSceneBinding, resolveEffectiveWallpaper } from '@/wallpapers/mode-link';

describe('Wallpaper Light/Dark Mode Linking', () => {
  beforeEach(() => {
    useSettingsStore.getState().resetDefaults();
  });

  it('returns base wallpaper unchanged when modeLink is disabled', () => {
    const wp: WallpaperConfig = {
      ...DEFAULT_WALLPAPER_CONFIG,
      source: 'preset',
      presetId: 'aurora-mist',
      modeLink: {
        enabled: false,
        syncAdjustments: true,
        autoExtractM3OnSwitch: false,
        dark: {
          source: 'live',
          liveId: 'starfield',
          blur: 8,
          dim: 0.4,
        },
      },
    };
    const resolved = resolveEffectiveWallpaper(wp, 'dark');
    expect(resolved.source).toBe('preset');
    expect(resolved.blur).toBe(DEFAULT_WALLPAPER_CONFIG.blur);
  });

  it('resolves distinct light and dark bindings with independent visual adjustments', () => {
    const wp: WallpaperConfig = {
      ...DEFAULT_WALLPAPER_CONFIG,
      source: 'preset',
      presetId: 'aurora-mist',
      blur: 2,
      dim: 0.1,
      surfaceOpacity: 0.95,
      modeLink: {
        enabled: true,
        syncAdjustments: true,
        autoExtractM3OnSwitch: true,
        light: {
          source: 'online',
          customUrl: 'https://example.com/day.jpg',
          onlineTitle: 'Morning Alps',
          onlineDominantColor: '#3b82f6',
          blur: 0,
          dim: 0.05,
          brightness: 1.05,
          surfaceOpacity: 0.9,
        },
        dark: {
          source: 'pack',
          packId: 'pkg-night-1',
          packProperties: { speed: 1.5 },
          onlineTitle: 'Neon Rain Scene',
          onlineDominantColor: '#1e1b4b',
          blur: 6,
          dim: 0.35,
          brightness: 0.85,
          surfaceOpacity: 0.78,
        },
      },
    };

    const lightResolved = resolveEffectiveWallpaper(wp, 'light');
    expect(lightResolved.source).toBe('online');
    expect(lightResolved.customUrl).toBe('https://example.com/day.jpg');
    expect(lightResolved.blur).toBe(0);
    expect(lightResolved.dim).toBe(0.05);
    expect(lightResolved.brightness).toBe(1.05);
    expect(lightResolved.surfaceOpacity).toBe(0.9);

    const darkResolved = resolveEffectiveWallpaper(wp, 'dark');
    expect(darkResolved.source).toBe('pack');
    expect(darkResolved.packId).toBe('pkg-night-1');
    expect(darkResolved.packProperties).toEqual({ speed: 1.5 });
    expect(darkResolved.blur).toBe(6);
    expect(darkResolved.dim).toBe(0.35);
    expect(darkResolved.surfaceOpacity).toBe(0.78);

    // When syncAdjustments is false, base grading values are preserved
    const noSyncWp: WallpaperConfig = {
      ...wp,
      modeLink: {
        enabled: true,
        syncAdjustments: false,
        autoExtractM3OnSwitch: true,
        light: wp.modeLink?.light,
        dark: wp.modeLink?.dark,
      },
    };
    const darkNoSync = resolveEffectiveWallpaper(noSyncWp, 'dark');
    expect(darkNoSync.source).toBe('pack');
    expect(darkNoSync.blur).toBe(2);
    expect(darkNoSync.dim).toBe(0.1);
    expect(darkNoSync.surfaceOpacity).toBe(0.95);
  });

  it('supports store actions and Dotfiles JSON export/import round-trip', () => {
    const store = useSettingsStore.getState();
    store.updateWallpaper({
      source: 'live',
      liveId: 'aurora',
      onlineTitle: 'Day Aurora',
      blur: 4,
      dim: 0.2,
    });

    // Enabling mode link captures current wallpaper into the specified active slot
    store.setWallpaperModeLinkEnabled(true, 'light');
    let ml = useSettingsStore.getState().wallpaper.modeLink;
    expect(ml?.enabled).toBe(true);
    expect(ml?.light?.source).toBe('live');
    expect(ml?.light?.liveId).toBe('aurora');
    expect(ml?.light?.blur).toBe(4);
    expect(ml?.dark).toBeUndefined();

    // Bind dark scene independently
    store.bindWallpaperModeScene('dark', {
      source: 'local',
      activeLocalId: 'wp-night-01',
      onlineTitle: 'Night Forest',
      onlineDominantColor: '#0f172a',
      dim: 0.45,
    });
    store.updateWallpaperModeLinkOptions({
      syncAdjustments: true,
      autoExtractM3OnSwitch: true,
    });

    const exportedJson = useSettingsStore.getState().exportDotfilesJson();
    const parsed = parseDotfilesJson(exportedJson);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.wallpaper.modeLink?.enabled).toBe(true);
      expect(parsed.data.wallpaper.modeLink?.autoExtractM3OnSwitch).toBe(true);
      expect(parsed.data.wallpaper.modeLink?.light?.liveId).toBe('aurora');
      expect(parsed.data.wallpaper.modeLink?.dark?.activeLocalId).toBe('wp-night-01');
    }

    // Clear dark slot and verify capture helper
    store.clearWallpaperModeScene('dark');
    ml = useSettingsStore.getState().wallpaper.modeLink;
    expect(ml?.dark).toBeUndefined();

    const snap = extractSceneBinding(useSettingsStore.getState().wallpaper);
    expect(snap.source).toBe('live');
    expect(snap.blur).toBe(4);
  });
});
