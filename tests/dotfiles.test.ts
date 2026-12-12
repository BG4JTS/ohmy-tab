import { describe, expect, it } from 'vitest';
import { DEFAULT_DOTFILES, parseDotfilesJson } from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';

describe('Dotfiles JSON Schema & XSS Sanitization', () => {
  it('round-trips exported Dotfiles configuration including Material 3 settings', () => {
    useSettingsStore.getState().setParadigm('material-you-m3');
    useSettingsStore.getState().setM3Variant('expressive');
    useSettingsStore.getState().setSeedColor('#2563eb');

    const exported = useSettingsStore.getState().exportDotfilesJson();
    const parsed = parseDotfilesJson(exported);

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.theme.paradigm).toBe('material-you-m3');
      expect(parsed.data.theme.m3Variant).toBe('expressive');
      expect(parsed.data.theme.seedColor).toBe('#2563eb');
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
