import { render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import * as v from 'valibot';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  formatDateTime,
  formatMessage,
  formatNumber,
  formatPlural,
  formatRelativeTime,
  persistLocaleL1,
  resolveLocale,
} from '@/i18n/core';
import {
  DEFAULT_LOCALE,
  getLocaleFallbackChain,
  isSupportedLocale,
  LOCALE_PREFERENCES,
  LOCALE_REGISTRY,
  matchBcp47Locale,
  SUPPORTED_LOCALES,
} from '@/i18n/registry';
import {
  ensureNamespacesLoaded,
  getLocaleStoreVersion,
  isNamespaceLoaded,
  registerNamespaceDict,
  resetI18nRuntimeForTests,
  translateRuntime,
} from '@/i18n/runtime';
import { ALL_TEST_MESSAGES, preloadI18nSync } from '@/i18n/test-helpers';
import {
  type ExtractPlaceholderKeys,
  I18N_NAMESPACES,
  type MessageParams,
  type TranslateFn,
} from '@/i18n/types';
import { useI18n } from '@/i18n/use-i18n';
import { DEFAULT_DOTFILES, DotfilesSchema } from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';
import { buildPaletteCommands } from '@/widgets/omnibar/omnibar-palette';

function I18nHookProbe() {
  const core = useI18n();
  const debug = useI18n('debug');
  return createElement(
    'div',
    null,
    createElement('span', { 'data-testid': 'core' }, core.t('app.tryM3')),
    createElement('span', { 'data-testid': 'debug' }, debug.t('debug.title')),
  );
}

describe('i18n Registry & BCP-47 Fallback Chain', () => {
  it('matches exact and regional BCP-47 tags against LOCALE_REGISTRY', () => {
    expect(matchBcp47Locale('en-US')).toBe('en-US');
    expect(matchBcp47Locale('en-GB')).toBe('en-US');
    expect(matchBcp47Locale('en')).toBe('en-US');
    expect(matchBcp47Locale('zh-CN')).toBe('zh-CN');
    expect(matchBcp47Locale('zh-TW')).toBe('zh-CN');
    expect(matchBcp47Locale('zh_Hans_CN')).toBe('zh-CN');
    expect(matchBcp47Locale('fr-FR')).toBe(DEFAULT_LOCALE);
    expect(matchBcp47Locale('')).toBe(DEFAULT_LOCALE);
    expect(matchBcp47Locale(undefined)).toBe(DEFAULT_LOCALE);
  });

  it('exposes fallback chains and derives DotfilesSchema.locale & OmniBar commands', () => {
    expect(getLocaleFallbackChain('zh-CN')).toEqual(['zh-CN', 'en-US']);
    expect(getLocaleFallbackChain('en-US')).toEqual(['en-US']);
    expect(isSupportedLocale('zh-CN')).toBe(true);
    expect(isSupportedLocale('xx-YY')).toBe(false);

    for (const pref of LOCALE_PREFERENCES) {
      const parsed = v.safeParse(DotfilesSchema, {
        ...DEFAULT_DOTFILES,
        locale: pref,
      });
      expect(parsed.success).toBe(true);
    }

    const setLocale = vi.fn();
    const commands = buildPaletteCommands({
      t: ((key: string, params?: Record<string, string | number>) =>
        translateRuntime('en-US', key, params)) as TranslateFn,
      setParadigm: vi.fn(),
      setColorMode: vi.fn(),
      toggleZenMode: vi.fn(),
      setLocale,
    });

    for (const code of SUPPORTED_LOCALES) {
      const meta = LOCALE_REGISTRY[code];
      const cmd = commands.find((c) => c.id === meta.commandId);
      expect(cmd).toBeDefined();
      expect(cmd?.label).toContain(meta.nativeLabel);
      cmd?.run();
      expect(setLocale).toHaveBeenCalledWith(code);
    }
  });

  it('resolves and persists L1 locale preferences', () => {
    persistLocaleL1('zh-CN');
    expect(resolveLocale('auto')).toBe('zh-CN');
    persistLocaleL1('auto');
    expect(resolveLocale('en-US')).toBe('en-US');
  });
});

describe('i18n Formatting, Plurals & Intl Helpers', () => {
  it('interpolates placeholders and ICU plural blocks', () => {
    expect(formatMessage('Hello {name}!', { name: 'OhMyTab' })).toBe('Hello OhMyTab!');

    const tpl =
      'Found {count, plural, =0 {no items} one {# item} other {# items}} in {folder}';
    expect(formatMessage(tpl, { count: 0, folder: 'Docs' }, 'en-US')).toBe(
      'Found no items in Docs',
    );
    expect(formatMessage(tpl, { count: 1, folder: 'Docs' }, 'en-US')).toBe(
      'Found 1 item in Docs',
    );
    expect(formatMessage(tpl, { count: 42, folder: 'Docs' }, 'en-US')).toBe(
      'Found 42 items in Docs',
    );
    expect(formatPlural(1, 'one {# file} other {# files}', 'en-US')).toBe('1 file');
    expect(formatPlural(3, 'one {# file} other {# files}', 'en-US')).toBe('3 files');
  });

  it('provides zero-dependency Intl formatting wrappers', () => {
    expect(formatNumber(12345, 'en-US')).toBe('12,345');
    expect(formatRelativeTime(-1, 'day', 'en-US')).toMatch(/yesterday|1 day ago/i);
    expect(
      formatDateTime(new Date('2026-01-15T12:00:00Z'), 'en-US', {
        year: 'numeric',
        timeZone: 'UTC',
      }),
    ).toBe('2026');
  });
});

describe('i18n Fine-Grained Namespace Runtime & Hook', () => {
  beforeEach(() => {
    resetI18nRuntimeForTests();
  });

  it('starts with only en-US:core loaded and lazily loads requested namespaces with deduplication', async () => {
    expect(isNamespaceLoaded('en-US', 'core')).toBe(true);
    expect(isNamespaceLoaded('en-US', 'debug')).toBe(false);
    expect(isNamespaceLoaded('zh-CN', 'core')).toBe(false);
    expect(isNamespaceLoaded('zh-CN', 'debug')).toBe(false);

    // Concurrent calls for the same (locale, namespace) deduplicate cleanly
    const versionBefore = getLocaleStoreVersion();
    const p1 = ensureNamespacesLoaded('zh-CN', ['debug']);
    const p2 = ensureNamespacesLoaded('zh-CN', ['debug']);
    await Promise.all([p1, p2]);

    expect(isNamespaceLoaded('zh-CN', 'debug')).toBe(true);
    expect(isNamespaceLoaded('en-US', 'debug')).toBe(true);
    expect(isNamespaceLoaded('zh-CN', 'studio')).toBe(false);
    expect(getLocaleStoreVersion()).toBeGreaterThan(versionBefore);

    expect(translateRuntime('zh-CN', 'debug.title')).toBe('调试诊断面板');
    expect(translateRuntime('en-US', 'debug.title')).toBe('Debug Inspector');
  });

  it('falls back along BCP-47 fallback chain when a key is missing in target locale', () => {
    registerNamespaceDict('en-US', 'style-editor', {
      'styleEditor.testKey': 'English Fallback',
    });
    expect(translateRuntime('zh-CN', 'styleEditor.testKey')).toBe('English Fallback');
  });

  it('maintains 100% key parity across all 8 namespaces in test helpers', () => {
    expect(I18N_NAMESPACES).toHaveLength(8);
    preloadI18nSync();
    for (const ns of I18N_NAMESPACES) {
      const enKeys = Object.keys(ALL_TEST_MESSAGES['en-US'][ns]).sort();
      const zhKeys = Object.keys(ALL_TEST_MESSAGES['zh-CN'][ns]).sort();
      expect(zhKeys).toEqual(enKeys);
    }
  });

  it('supports zero-arg useI18n() for core and useI18n(ns) for lazy namespaces', async () => {
    useSettingsStore.setState({ locale: 'zh-CN' });

    render(createElement(I18nHookProbe));

    await waitFor(() => {
      expect(screen.getByTestId('core')).toHaveTextContent('体验 Material 3');
      expect(screen.getByTestId('debug')).toHaveTextContent('调试诊断面板');
    });
  });

  it('enforces compile-time placeholder parameter types', () => {
    type PluralKeys =
      ExtractPlaceholderKeys<'Found {count, plural, one {# item} other {# items}} in {folder}'>;
    const validPlural: Record<PluralKeys, string | number> = {
      count: 2,
      folder: 'Root',
    };
    expect(validPlural.count).toBe(2);

    type NoParam = MessageParams<'Simple text'>;
    const emptyArgs: NoParam = [];
    expect(emptyArgs).toHaveLength(0);

    const typedT = ((key: string, params?: Record<string, string | number>) =>
      translateRuntime('en-US', key, params)) as TranslateFn;

    expect(typedT('omnibar.placeholder', { engine: 'Google' })).toContain('Google');

    // Compile-time negative checks verified by `pnpm typecheck`:
    // @ts-expect-error missing required `{ engine }` param
    void (() => typedT('omnibar.placeholder'));
    // @ts-expect-error wrong param key `{ name }` instead of `{ engine }`
    void (() => typedT('omnibar.placeholder', { name: 'Google' }));
    // @ts-expect-error unexpected params for parameterless key
    void (() => typedT('app.tryM3', { extra: 1 }));
  });
});
