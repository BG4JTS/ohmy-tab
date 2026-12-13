import { describe, expect, it } from 'vitest';
import { MESSAGES_EN, MESSAGES_ZH, translate } from '@/i18n/messages';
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
    const enKeys = Object.keys(MESSAGES_EN).sort();
    const zhKeys = Object.keys(MESSAGES_ZH).sort();
    expect(zhKeys).toEqual(enKeys);
    expect(translate('zh-CN', 'todo.progress', { done: 2, total: 5 })).toBe(
      '已完成 2/5',
    );
    expect(translate('en-US', 'todo.progress', { done: 2, total: 5 })).toBe('2/5 done');
  });
});
