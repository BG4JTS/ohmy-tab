import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DOTFILES,
  decodeShareCode,
  encodeShareCode,
  parseDotfilesJson,
} from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';

describe('Dotfiles JSON Schema, v1 Migration & Share Codes', () => {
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
    }
  });

  it('migrates legacy v1 Dotfiles JSON seamlessly into v2', () => {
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

    const parsed = parseDotfilesJson(JSON.stringify(legacyV1));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.version).toBe(2);
      expect(parsed.data.defaultEngine).toBe('github');
      expect(parsed.data.notes[0]?.content).toBe('Legacy note content');
      expect(parsed.data.theme.fontFamily).toBe('sans');
    }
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

  it('rejects dangerous javascript: or data: URLs in quickLinks', () => {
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
  });
});
