import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearSearchHistory,
  matchSearchHistory,
  readSearchHistory,
  recordSearchHistory,
  removeSearchHistoryItem,
} from '@/widgets/omnibar/omnibar-history';
import {
  clearSuggestionCache,
  fetchSearchSuggestions,
  isSensitiveQuery,
  looksLikeInlineMath,
  parseSuggestPayload,
  resolveDirectUrl,
  resolveSuggestProvider,
  shouldFetchOnlineSuggestions,
  splitSuggestionHighlight,
} from '@/widgets/omnibar/omnibar-suggest';
import { buildSearchTargetUrl } from '@/widgets/omnibar/omnibar-utils';

describe('OmniBar Query Completion, URL Detection & History', () => {
  beforeEach(() => {
    clearSuggestionCache();
    clearSearchHistory();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('detects direct URLs and bare domains safely while ignoring normal queries', () => {
    expect(resolveDirectUrl('https://github.com/wxt-dev')).toBe(
      'https://github.com/wxt-dev',
    );
    expect(resolveDirectUrl('github.com')).toBe('https://github.com');
    expect(resolveDirectUrl('docs.rs/tokio')).toBe('https://docs.rs/tokio');
    expect(resolveDirectUrl('localhost:3000')).toBe('http://localhost:3000');
    expect(resolveDirectUrl('127.0.0.1:8080/api')).toBe('http://127.0.0.1:8080/api');
    expect(resolveDirectUrl('react 19 tutorial')).toBeNull();
    expect(resolveDirectUrl('javascript:alert(1)')).toBeNull();

    expect(buildSearchTargetUrl('https://github.com', 'google')).toBe(
      'https://github.com',
    );
    expect(buildSearchTargetUrl('react 19', 'google')).toBe(
      'https://www.google.com/search?q=react%2019',
    );
  });

  it('detects standalone inline math expressions without matching plain numbers or dates', () => {
    expect(looksLikeInlineMath('128 * 45')).toBe(true);
    expect(looksLikeInlineMath('(1920 / 16) * 9')).toBe(true);
    expect(looksLikeInlineMath('2 ^ 10')).toBe(true);
    expect(looksLikeInlineMath('-42')).toBe(false);
    expect(looksLikeInlineMath('2026-12-19')).toBe(false);
    expect(looksLikeInlineMath('react 19 + vite')).toBe(false);
  });

  it('blocks sensitive tokens, URLs, commands, and math from online suggestions', () => {
    expect(isSensitiveQuery('sk-1234567890abcdef123456')).toBe(true);
    expect(isSensitiveQuery('ghp_1234567890abcdefghij123456')).toBe(true);
    expect(shouldFetchOnlineSuggestions('= 2 + 2')).toBe(false);
    expect(shouldFetchOnlineSuggestions('> dark')).toBe(false);
    expect(shouldFetchOnlineSuggestions('github.com')).toBe(false);
    expect(shouldFetchOnlineSuggestions('sk-1234567890abcdef123456')).toBe(false);
    expect(shouldFetchOnlineSuggestions('how to center a div')).toBe(true);
  });

  it('parses OpenSearch (Google/DDG), Bing qsonhs, and Baidu suggestion payloads cleanly', () => {
    expect(
      parseSuggestPayload(
        'google',
        ['react', ['react', 'react 19', 'react compiler']],
        'react',
      ),
    ).toEqual(['react 19', 'react compiler']);

    expect(
      parseSuggestPayload(
        'bing',
        {
          AS: {
            Results: [
              {
                Suggests: [{ Txt: 'why' }, { Txt: 'why is the sky blue' }],
              },
            ],
          },
        },
        'why',
      ),
    ).toEqual(['why is the sky blue']);

    expect(
      parseSuggestPayload(
        'baidu',
        { q: '天气', g: [{ q: '天气' }, { q: '天气预报' }, { q: '天气预报明天' }] },
        '天气',
      ),
    ).toEqual(['天气预报', '天气预报明天']);
  });

  it('falls back to Bing OpenSearch when primary provider fails and caches results', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError('CORS blocked'))
      .mockResolvedValueOnce(
        new Response(JSON.stringify(['vite', ['vite', 'vite 6', 'vitest']]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

    const first = await fetchSearchSuggestions({
      query: 'vite',
      activeEngineId: 'google',
      providerPreference: 'auto',
      fetchImpl: fetchMock,
      now: 1000,
    });
    expect(first).toEqual(['vite 6', 'vitest']);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('suggestqueries.google.com');
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain('api.bing.com');

    // Second call hits LRU cache -> zero extra network requests
    const cached = await fetchSearchSuggestions({
      query: 'vite',
      activeEngineId: 'google',
      providerPreference: 'auto',
      fetchImpl: fetchMock,
      now: 2000,
    });
    expect(cached).toEqual(['vite 6', 'vitest']);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('resolves suggest provider automatically from active engine id', () => {
    expect(resolveSuggestProvider('auto', 'google')).toBe('google');
    expect(resolveSuggestProvider('auto', 'bing')).toBe('bing');
    expect(resolveSuggestProvider('auto', 'duckduckgo')).toBe('duckduckgo');
    expect(resolveSuggestProvider('auto', 'baidu')).toBe('baidu');
    expect(resolveSuggestProvider('auto', 'github')).toBe('bing');
    expect(resolveSuggestProvider('baidu', 'google')).toBe('baidu');
  });

  it('splits prefix highlight and manages local search history safely', () => {
    expect(splitSuggestionHighlight('TypeScript Handbook', 'type')).toEqual({
      prefix: 'Type',
      rest: 'Script Handbook',
    });

    recordSearchHistory('typescript generics', 'google', 100);
    recordSearchHistory('tailwind v4', 'google', 200);
    recordSearchHistory('= 1 + 1', 'google', 300); // ignored
    recordSearchHistory('sk-1234567890abcdef123456', 'google', 400); // ignored
    recordSearchHistory('TypeScript Generics', 'bing', 500); // deduped & promoted

    const all = readSearchHistory();
    expect(all.map((x) => x.query)).toEqual(['TypeScript Generics', 'tailwind v4']);

    expect(matchSearchHistory('type', all).map((x) => x.query)).toEqual([
      'TypeScript Generics',
    ]);

    removeSearchHistoryItem('tailwind v4');
    expect(readSearchHistory().map((x) => x.query)).toEqual(['TypeScript Generics']);

    clearSearchHistory();
    expect(readSearchHistory()).toEqual([]);
  });
});
