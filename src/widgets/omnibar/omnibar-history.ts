import { isSensitiveQuery } from './omnibar-suggest';

export const SEARCH_HISTORY_STORAGE_KEY = 'omt:l1:search-history';
export const MAX_SEARCH_HISTORY_ITEMS = 20;

export interface SearchHistoryEntry {
  query: string;
  engineId: string;
  timestamp: number;
}

function getSafeStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function readSearchHistory(): SearchHistoryEntry[] {
  const storage = getSafeStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(SEARCH_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cleaned: SearchHistoryEntry[] = [];
    for (const item of parsed) {
      if (
        item &&
        typeof item === 'object' &&
        typeof (item as SearchHistoryEntry).query === 'string' &&
        typeof (item as SearchHistoryEntry).engineId === 'string' &&
        typeof (item as SearchHistoryEntry).timestamp === 'number'
      ) {
        const query = (item as SearchHistoryEntry).query.trim();
        if (query && query.length <= 120) {
          cleaned.push({
            query,
            engineId: (item as SearchHistoryEntry).engineId,
            timestamp: (item as SearchHistoryEntry).timestamp,
          });
        }
      }
      if (cleaned.length >= MAX_SEARCH_HISTORY_ITEMS) break;
    }
    return cleaned;
  } catch {
    return [];
  }
}

function writeSearchHistory(entries: readonly SearchHistoryEntry[]): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(SEARCH_HISTORY_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function recordSearchHistory(
  rawQuery: string,
  engineId: string,
  now = Date.now(),
): SearchHistoryEntry[] {
  const query = rawQuery.trim();
  if (
    !query ||
    query.startsWith('=') ||
    query.startsWith('>') ||
    isSensitiveQuery(query)
  ) {
    return readSearchHistory();
  }
  const existing = readSearchHistory();
  const lowered = query.toLowerCase();
  const next: SearchHistoryEntry[] = [
    { query, engineId, timestamp: now },
    ...existing.filter((item) => item.query.toLowerCase() !== lowered),
  ].slice(0, MAX_SEARCH_HISTORY_ITEMS);
  writeSearchHistory(next);
  return next;
}

export function removeSearchHistoryItem(queryToRemove: string): SearchHistoryEntry[] {
  const lowered = queryToRemove.trim().toLowerCase();
  const next = readSearchHistory().filter(
    (item) => item.query.toLowerCase() !== lowered,
  );
  writeSearchHistory(next);
  return next;
}

export function clearSearchHistory(): SearchHistoryEntry[] {
  const storage = getSafeStorage();
  try {
    storage?.removeItem(SEARCH_HISTORY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return [];
}

export function matchSearchHistory(
  needleRaw: string,
  entries: readonly SearchHistoryEntry[],
  limit = 5,
): SearchHistoryEntry[] {
  const needle = needleRaw.trim().toLowerCase();
  if (!needle) {
    return entries.slice(0, limit);
  }
  const prefixMatches: SearchHistoryEntry[] = [];
  const containsMatches: SearchHistoryEntry[] = [];
  for (const entry of entries) {
    const lower = entry.query.toLowerCase();
    if (lower === needle) continue;
    if (lower.startsWith(needle)) {
      prefixMatches.push(entry);
    } else if (lower.includes(needle)) {
      containsMatches.push(entry);
    }
  }
  return [...prefixMatches, ...containsMatches].slice(0, limit);
}
