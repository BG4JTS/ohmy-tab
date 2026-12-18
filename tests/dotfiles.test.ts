import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DEVELOPER_OPTIONS,
  DEFAULT_DOTFILES,
  decodeShareCode,
  decodeStylePackCode,
  encodeShareCode,
  encodeStylePackCode,
  MAX_CUSTOM_CSS_LENGTH,
  parseDotfilesJson,
  parseStylePackJson,
  type StylePackDocument,
  sanitizeDotfilesForShare,
} from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';

describe('Dotfiles JSON Schema (Domain-Sliced v2) & Share Codes', () => {
  it('round-trips exported Dotfiles v2 configuration including Material 3 settings', () => {
    useSettingsStore.getState().setParadigm('material-you-m3');
    useSettingsStore.getState().setM3Variant('expressive');
    useSettingsStore.getState().setSeedColor('#2563eb');
    useSettingsStore.getState().setLocale('zh-CN');

    const exported = useSettingsStore.getState().exportDotfilesJson();
    const parsed = parseDotfilesJson(exported);

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.version).toBe(2);
      expect(parsed.data.locale).toBe('zh-CN');
      expect(parsed.data.theme.paradigm).toBe('material-you-m3');
      expect(parsed.data.theme.m3Variant).toBe('expressive');
      expect(parsed.data.theme.seedColor).toBe('#2563eb');
      expect(Array.isArray(parsed.data.layout.desktopItems)).toBe(true);
    }
  });

  it('rejects legacy v1 Dotfiles JSON and payloads missing required layout.desktopItems', () => {
    const legacyV1 = {
      version: 1,
      theme: {
        paradigm: 'zen-bento',
        mode: 'light',
        seedColor: '#2f6f5e',
        m3Variant: 'tonal-spot',
        customCss: '',
      },
      defaultEngine: 'github',
      clock: { use24Hour: false, showSeconds: true },
      quickLinks: [{ id: 'a', title: 'Example', url: 'https://example.com' }],
      scratchpad: 'Legacy note content',
    };

    const parsedV1 = parseDotfilesJson(JSON.stringify(legacyV1));
    expect(parsedV1.ok).toBe(false);

    const missingDesktopItems = {
      ...DEFAULT_DOTFILES,
      layout: {
        zenMode: false,
        useFavicons: false,
      },
    };
    const parsedMissing = parseDotfilesJson(JSON.stringify(missingDesktopItems));
    expect(parsedMissing.ok).toBe(false);
  });

  it('round-trips omt2: Base64URL share codes safely', () => {
    const code = encodeShareCode({
      ...DEFAULT_DOTFILES,
      locale: 'zh-CN',
      theme: { ...DEFAULT_DOTFILES.theme, paradigm: 'terminal-mono' },
    });
    expect(code.startsWith('omt2:')).toBe(true);

    const decoded = decodeShareCode(code);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.data.locale).toBe('zh-CN');
      expect(decoded.data.theme.paradigm).toBe('terminal-mono');
    }
  });

  it('strips sensitive developer, LAN allowlist, image proxy, and private KV fields on omt2: share export', () => {
    const sensitive = {
      ...DEFAULT_DOTFILES,
      developer: {
        enabled: true,
        securityLevel: 'experimental' as const,
        allowStorageRpc: true,
        allowNetworkProxy: true,
        suspendOnBackground: false,
        enableRpcInspector: true,
        showWidgetBoundsDebug: true,
        showSandboxSecurityBadge: false,
      },
      ecosystem: {
        rsshubBaseUrl: 'https://rsshub.example.com',
        dailyHotBaseUrl: 'https://hot.example.com',
        newsNowBaseUrl: '',
        iconCdnBaseUrl: '',
        lanAllowlist: ['192.168.1.10:8080', 'nas.local'],
        federatedCatalogUrls: ['https://catalog.example.com/v3.json'],
      },
      wallpaper: {
        ...DEFAULT_DOTFILES.wallpaper,
        imageProxyBaseUrl: 'https://proxy.private.example.com',
        registryMirrorUrl: 'https://mirror.example.com',
      },
      layout: {
        ...DEFAULT_DOTFILES.layout,
        desktopItems: [
          {
            id: 'dw-weather',
            kind: 'declarative' as const,
            widgetId: 'weather-card',
            size: '2x2' as const,
            source: 'builtin' as const,
            instanceConfig: {
              city: 'Tokyo',
              apiKey: 'sk-secret-123',
              _privateToken: 'tok-xyz',
              _localKvState: 'internal',
            },
          },
        ],
      },
    };

    const sanitized = sanitizeDotfilesForShare(sensitive);
    expect(sanitized.developer).toEqual(DEFAULT_DEVELOPER_OPTIONS);
    expect(sanitized.ecosystem?.lanAllowlist).toEqual([]);
    expect(sanitized.ecosystem?.rsshubBaseUrl).toBe('https://rsshub.example.com');
    expect(sanitized.wallpaper.imageProxyBaseUrl).toBe('');
    expect(sanitized.wallpaper.registryMirrorUrl).toBe('https://mirror.example.com');

    const code = encodeShareCode(sensitive);
    const decoded = decodeShareCode(code);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.data.developer).toEqual(DEFAULT_DEVELOPER_OPTIONS);
      expect(decoded.data.ecosystem?.lanAllowlist).toEqual([]);
      expect(decoded.data.wallpaper.imageProxyBaseUrl).toBe('');
      const item = decoded.data.layout.desktopItems[0];
      expect(item?.kind).toBe('declarative');
      if (item?.kind === 'declarative') {
        expect(item.instanceConfig).toEqual({ city: 'Tokyo' });
      }
    }
  });

  it('validates declarative, sandbox-js desktop items and extended wallpaper/showcase fields', () => {
    const payload = {
      ...DEFAULT_DOTFILES,
      wallpaper: {
        ...DEFAULT_DOTFILES.wallpaper,
        bingDate: '2026-12-18',
        fitMode: 'contain' as const,
        focalPoint: { x: 25, y: 75 },
        brightness: 1.15,
        contrast: 1.05,
        saturate: 1.2,
        vignette: 0.3,
        videoPlaybackRate: 0.75,
        darkModeOverride: 'force-dark' as const,
        weAudioSensitivity: 1.5,
        weFpsLimit: 30,
        showcase: {
          enabled: true,
          autoIdleSeconds: 45,
          hideClock: false,
          hideOmniBar: true,
          hideDesktopGrid: true,
          hideDock: true,
          hideFooter: true,
          showWallpaperCaption: true,
          exitOnPointerMove: false,
          exitOnKeyPress: true,
        },
      },
      layout: {
        ...DEFAULT_DOTFILES.layout,
        desktopItems: [
          {
            id: 'dw-1',
            kind: 'declarative' as const,
            widgetId: 'github-trending',
            size: '4x2' as const,
            source: 'registry' as const,
            surfaceStyle: 'card' as const,
            instanceConfig: { language: 'typescript' },
          },
          {
            id: 'sbx-1',
            kind: 'sandbox-js' as const,
            size: '2x2' as const,
            manifest: {
              schemaVersion: 2 as const,
              id: 'sample-sandbox',
              version: '1.0.0',
              name: { en: 'Sample', zh: '示例' },
              description: { en: 'Desc', zh: '描述' },
              author: 'dev',
              category: 'developer' as const,
              defaultSize: '2x2' as const,
              supportedSizes: ['2x2' as const],
              source: {
                kind: 'remote' as const,
                entryUrl: 'https://example.com/widget/index.html',
              },
            },
          },
        ],
      },
    };

    const parsed = parseDotfilesJson(JSON.stringify(payload));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.wallpaper.bingDate).toBe('2026-12-18');
      expect(parsed.data.wallpaper.focalPoint).toEqual({ x: 25, y: 75 });
      expect(parsed.data.wallpaper.showcase?.enabled).toBe(true);
      expect(parsed.data.layout.desktopItems).toHaveLength(2);
    }
  });

  it('validates 32 KB customCss, tokenOverrides, elementStyles, and omt-style1: style packs', () => {
    const validPack: StylePackDocument = {
      format: 'omt-style1',
      version: 1,
      id: 'nordic-glass',
      name: 'Nordic Glass',
      author: 'OhMyTab',
      theme: {
        ...DEFAULT_DOTFILES.theme,
        tokenOverrides: {
          '--omt-radius-card': '20px',
          '--omt-surface-blur': '18px',
        },
        elementStyles: [
          {
            id: 'rule-omnibar',
            part: 'omnibar',
            enabled: true,
            styles: {
              'border-radius': '9999px',
              opacity: '0.96',
            },
          },
        ],
        customCss: '/* 32KB budget */\n'.repeat(1200),
      },
    };

    expect(validPack.theme.customCss.length).toBeGreaterThan(16_384);
    expect(validPack.theme.customCss.length).toBeLessThanOrEqual(MAX_CUSTOM_CSS_LENGTH);

    const code = encodeStylePackCode(validPack);
    expect(code.startsWith('omt-style1:')).toBe(true);

    const decoded = decodeStylePackCode(code);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.data.name).toBe('Nordic Glass');
      expect(decoded.data.theme.tokenOverrides?.['--omt-radius-card']).toBe('20px');
      expect(decoded.data.theme.elementStyles?.[0]?.part).toBe('omnibar');
    }

    // Rejects unsafe CSS injection in tokenOverrides
    const maliciousPack = {
      ...validPack,
      theme: {
        ...validPack.theme,
        tokenOverrides: {
          '--omt-bg': 'url(https://evil.example/leak)',
        },
      },
    };
    expect(parseStylePackJson(JSON.stringify(maliciousPack)).ok).toBe(false);

    // Rejects customCss exceeding 32 KB
    const oversizedCss = {
      ...DEFAULT_DOTFILES,
      theme: {
        ...DEFAULT_DOTFILES.theme,
        customCss: 'a'.repeat(MAX_CUSTOM_CSS_LENGTH + 1),
      },
    };
    expect(parseDotfilesJson(JSON.stringify(oversizedCss)).ok).toBe(false);
  });

  it('rejects dangerous javascript: or data: URLs in quickLinks and unsafe LAN allowlist entries', () => {
    const malicious = {
      ...DEFAULT_DOTFILES,
      quickLinks: [
        {
          id: 'xss',
          title: 'Malicious',
          url: 'javascript:alert(document.cookie)',
        },
      ],
    };

    const result = parseDotfilesJson(JSON.stringify(malicious));
    expect(result.ok).toBe(false);

    const badLan = {
      ...DEFAULT_DOTFILES,
      ecosystem: {
        ...DEFAULT_DOTFILES.ecosystem,
        lanAllowlist: ['http://192.168.1.1'],
      },
    };
    expect(parseDotfilesJson(JSON.stringify(badLan)).ok).toBe(false);
  });
});
