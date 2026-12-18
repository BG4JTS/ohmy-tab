import { describe, expect, it } from 'vitest';
import { ALL_TEST_MESSAGES, translateForTest } from '@/i18n/test-helpers';
import { I18N_NAMESPACES } from '@/i18n/types';
import { evaluateSafeMath } from '@/utils/safe-math';

describe('v0.2 Utilities: Safe Math & i18n Parity', () => {
  it('evaluates arithmetic expressions safely without eval', () => {
    expect(evaluateSafeMath('2 + 3 * 4')).toBe('14');
    expect(evaluateSafeMath('(1920 / 16) * 9')).toBe('1080');
    expect(evaluateSafeMath('2 ^ 10')).toBe('1024');
    expect(evaluateSafeMath('0.1 + 0.2')).toBe('0.3');
    expect(evaluateSafeMath('-5 + 12')).toBe('7');
  });

  it('rejects malformed or unsafe math expressions', () => {
    expect(evaluateSafeMath('alert(1)')).toBeNull();
    expect(evaluateSafeMath('1 / 0')).toBeNull();
    expect(evaluateSafeMath('2 + (3')).toBeNull();
    expect(evaluateSafeMath('')).toBeNull();
  });

  it('maintains 100% key parity between English and Chinese dictionaries', () => {
    for (const ns of I18N_NAMESPACES) {
      const enKeys = Object.keys(ALL_TEST_MESSAGES['en-US'][ns]).sort();
      const zhKeys = Object.keys(ALL_TEST_MESSAGES['zh-CN'][ns]).sort();
      expect(zhKeys).toEqual(enKeys);
    }
    expect(translateForTest('zh-CN', 'desktop.removeItem', { name: 'Clock' })).toBe(
      '移除 Clock',
    );
    expect(translateForTest('en-US', 'desktop.removeItem', { name: 'Clock' })).toBe(
      'Remove Clock',
    );
  });
});
