import {
  L1_SNAPSHOT_STORAGE_KEY,
  type L1ThemeSnapshot,
  type ResolvedColorMode,
  type ThemeParadigm,
} from '@/themes/types';

export type OmtContextDomain = 'date' | 'weather' | 'network' | 'calendar' | 'theme';

export interface OmtDateContext {
  iso: string;
  timestamp: number;
  weekday: number;
  lunarDate: string;
  solarTerm: string | null;
  dayProgress: number;
  isNight: boolean;
}

export type OmtWeatherCondition =
  | 'clear'
  | 'cloudy'
  | 'rain'
  | 'snow'
  | 'fog'
  | 'storm';

export interface OmtWeatherContext {
  tempC: number;
  conditionCode: number;
  condition: OmtWeatherCondition;
  wind: number;
  humidity?: number;
  location?: string;
  updatedAt?: number;
}

export interface OmtNetworkContext {
  online: boolean;
  effectiveType: string;
  rtt: number;
  downlink: number;
}

export interface OmtCalendarEventSummary {
  title: string;
  startAt: string;
  minutesUntil: number;
}

export interface OmtCalendarContext {
  todayCount: number;
  nextEvent: OmtCalendarEventSummary | null;
}

export interface OmtThemeContext {
  paradigm: ThemeParadigm;
  mode: ResolvedColorMode;
  primaryHex: string;
  surfaceHex: string;
}

export interface OmtContextSnapshot {
  date: OmtDateContext;
  weather: OmtWeatherContext | null;
  network: OmtNetworkContext;
  calendar: OmtCalendarContext | null;
  theme: OmtThemeContext;
}

export interface OmtContextGrants {
  date: boolean;
  weather: boolean;
  network: boolean;
  calendar: boolean;
  theme: boolean;
}

export type OmtContextProvider<T> = () => T;

export interface ContextSubscribeOptions {
  /** Immediately invoke listener with current snapshot upon subscribing. Default: false. */
  emitInitial?: boolean;
  /** Interval in ms for periodic date/dayProgress refresh while subscribed. Default: 60000. */
  dateIntervalMs?: number;
}

interface NetworkInformationLike {
  effectiveType?: string;
  rtt?: number;
  downlink?: number;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

// 24 Solar Terms (21st century C-constants, two terms per calendar month 0..11)
const SOLAR_TERMS: ReadonlyArray<{
  month: number;
  name: string;
  c21: number;
}> = [
  { month: 0, name: '小寒', c21: 5.4055 },
  { month: 0, name: '大寒', c21: 20.12 },
  { month: 1, name: '立春', c21: 3.87 },
  { month: 1, name: '雨水', c21: 18.73 },
  { month: 2, name: '惊蛰', c21: 5.63 },
  { month: 2, name: '春分', c21: 20.646 },
  { month: 3, name: '清明', c21: 4.81 },
  { month: 3, name: '谷雨', c21: 20.1 },
  { month: 4, name: '立夏', c21: 5.52 },
  { month: 4, name: '小满', c21: 21.04 },
  { month: 5, name: '芒种', c21: 5.678 },
  { month: 5, name: '夏至', c21: 21.37 },
  { month: 6, name: '小暑', c21: 7.108 },
  { month: 6, name: '大暑', c21: 22.83 },
  { month: 7, name: '立秋', c21: 7.5 },
  { month: 7, name: '处暑', c21: 23.13 },
  { month: 8, name: '白露', c21: 7.646 },
  { month: 8, name: '秋分', c21: 23.042 },
  { month: 9, name: '寒露', c21: 8.318 },
  { month: 9, name: '霜降', c21: 23.438 },
  { month: 10, name: '立冬', c21: 7.438 },
  { month: 10, name: '小雪', c21: 22.36 },
  { month: 11, name: '大雪', c21: 7.18 },
  { month: 11, name: '冬至', c21: 21.94 },
];

const VALID_PARADIGMS = new Set<ThemeParadigm>([
  'zen-bento',
  'material-you-m3',
  'terminal-mono',
]);

let lunarFormatterCache: Intl.DateTimeFormat | null | undefined;

export function getSolarTermForDate(date: Date): string | null {
  const year = date.getFullYear();
  if (year < 2000 || year > 2099) return null;
  const month = date.getMonth();
  const day = date.getDate();
  const y = year % 100;

  for (const term of SOLAR_TERMS) {
    if (term.month !== month) continue;
    const leapAdjust = month <= 1 ? Math.floor((y - 1) / 4) : Math.floor(y / 4);
    const termDay = Math.floor(y * 0.2422 + term.c21) - leapAdjust;
    if (termDay === day) {
      return term.name;
    }
  }
  return null;
}

export function formatLunarDate(date: Date): string {
  try {
    if (lunarFormatterCache === undefined) {
      lunarFormatterCache = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
        month: 'long',
        day: 'numeric',
      });
    }
    if (lunarFormatterCache) {
      return lunarFormatterCache.format(date);
    }
  } catch {
    lunarFormatterCache = null;
  }
  return '';
}

export function buildDateContext(now: Date = new Date()): OmtDateContext {
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const dayProgress =
    Math.round(((hours * 3600 + minutes * 60 + seconds) / 86400) * 10_000) / 10_000;

  return {
    iso: now.toISOString(),
    timestamp: now.getTime(),
    weekday: now.getDay(),
    lunarDate: formatLunarDate(now),
    solarTerm: getSolarTermForDate(now),
    dayProgress,
    isNight: hours < 6 || hours >= 19,
  };
}

function getNavigatorConnection(): NetworkInformationLike | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as Navigator & {
    connection?: NetworkInformationLike;
  };
  return nav.connection ?? null;
}

export function buildNetworkContext(): OmtNetworkContext {
  const online = typeof navigator === 'undefined' ? true : navigator.onLine;
  const conn = getNavigatorConnection();
  return {
    online,
    effectiveType:
      typeof conn?.effectiveType === 'string' ? conn.effectiveType : 'unknown',
    rtt: typeof conn?.rtt === 'number' && Number.isFinite(conn.rtt) ? conn.rtt : 0,
    downlink:
      typeof conn?.downlink === 'number' && Number.isFinite(conn.downlink)
        ? conn.downlink
        : 0,
  };
}

function readL1ThemeSnapshot(): L1ThemeSnapshot | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(L1_SNAPSHOT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<L1ThemeSnapshot>;
    if (parsed && parsed.version === 1 && parsed.tokens) {
      return parsed as L1ThemeSnapshot;
    }
  } catch {
    // Ignore malformed or restricted storage
  }
  return null;
}

export function buildThemeContext(): OmtThemeContext {
  let paradigm: ThemeParadigm = 'zen-bento';
  let mode: ResolvedColorMode = 'light';
  let primaryHex = '';
  let surfaceHex = '';

  if (typeof document !== 'undefined' && document.documentElement) {
    const root = document.documentElement;
    const attrParadigm = root.dataset.paradigm as ThemeParadigm | undefined;
    if (attrParadigm && VALID_PARADIGMS.has(attrParadigm)) {
      paradigm = attrParadigm;
    }
    const attrMode = root.dataset.mode;
    if (attrMode === 'dark' || attrMode === 'light') {
      mode = attrMode;
    }
    if (typeof getComputedStyle === 'function') {
      const computed = getComputedStyle(root);
      primaryHex = computed.getPropertyValue('--omt-primary').trim();
      surfaceHex = computed.getPropertyValue('--omt-surface').trim();
    }
  }

  if (!primaryHex || !surfaceHex) {
    const snapshot = readL1ThemeSnapshot();
    if (snapshot) {
      if (VALID_PARADIGMS.has(snapshot.paradigm)) {
        paradigm = snapshot.paradigm;
      }
      if (snapshot.resolvedMode === 'dark' || snapshot.resolvedMode === 'light') {
        mode = snapshot.resolvedMode;
      }
      primaryHex = primaryHex || snapshot.tokens['--omt-primary'] || '';
      surfaceHex = surfaceHex || snapshot.tokens['--omt-surface'] || '';
    }
  }

  return {
    paradigm,
    mode,
    primaryHex,
    surfaceHex,
  };
}

let weatherProvider: OmtContextProvider<OmtWeatherContext | null> | null = null;
let calendarProvider: OmtContextProvider<OmtCalendarContext | null> | null = null;
let themeProvider: OmtContextProvider<OmtThemeContext> | null = null;

type SnapshotListener = (snapshot: OmtContextSnapshot) => void;
const listeners = new Set<SnapshotListener>();

let runtimeAttached = false;
let dateTimer: ReturnType<typeof setInterval> | null = null;
let activeDateIntervalMs = 60_000;

function safeInvoke<T>(provider: OmtContextProvider<T> | null, fallback: T): T {
  if (!provider) return fallback;
  try {
    return provider();
  } catch {
    return fallback;
  }
}

export function getContextSnapshot(now?: Date): OmtContextSnapshot {
  return {
    date: buildDateContext(now),
    weather: safeInvoke(weatherProvider, null),
    network: buildNetworkContext(),
    calendar: safeInvoke(calendarProvider, null),
    theme: themeProvider
      ? safeInvoke(themeProvider, buildThemeContext())
      : buildThemeContext(),
  };
}

export function filterContextSnapshot(
  snapshot: OmtContextSnapshot,
  grants: Partial<OmtContextGrants>,
): Partial<OmtContextSnapshot> {
  const out: Partial<OmtContextSnapshot> = {};
  if (grants.date) out.date = snapshot.date;
  if (grants.weather) out.weather = snapshot.weather;
  if (grants.network) out.network = snapshot.network;
  if (grants.calendar) out.calendar = snapshot.calendar;
  if (grants.theme) out.theme = snapshot.theme;
  return out;
}

export function notifyContextUpdate(): void {
  if (listeners.size === 0) return;
  const snapshot = getContextSnapshot();
  for (const listener of listeners) {
    try {
      listener(snapshot);
    } catch {
      // Isolate listener errors so other subscribers still receive updates
    }
  }
}

const handleNetworkEvent = () => {
  notifyContextUpdate();
};

function attachRuntimeWatchers(intervalMs: number): void {
  if (!runtimeAttached) {
    runtimeAttached = true;
    if (
      typeof window !== 'undefined' &&
      typeof window.addEventListener === 'function'
    ) {
      window.addEventListener('online', handleNetworkEvent);
      window.addEventListener('offline', handleNetworkEvent);
    }
    const conn = getNavigatorConnection();
    conn?.addEventListener?.('change', handleNetworkEvent);
  }

  const normalizedInterval = Math.max(1_000, intervalMs);
  if (!dateTimer || normalizedInterval < activeDateIntervalMs) {
    if (dateTimer) clearInterval(dateTimer);
    activeDateIntervalMs = normalizedInterval;
    dateTimer = setInterval(() => {
      notifyContextUpdate();
    }, activeDateIntervalMs);
  }
}

function detachRuntimeWatchers(): void {
  if (runtimeAttached) {
    runtimeAttached = false;
    if (
      typeof window !== 'undefined' &&
      typeof window.removeEventListener === 'function'
    ) {
      window.removeEventListener('online', handleNetworkEvent);
      window.removeEventListener('offline', handleNetworkEvent);
    }
    const conn = getNavigatorConnection();
    conn?.removeEventListener?.('change', handleNetworkEvent);
  }
  if (dateTimer) {
    clearInterval(dateTimer);
    dateTimer = null;
  }
  activeDateIntervalMs = 60_000;
}

export function registerWeatherContextProvider(
  provider: OmtContextProvider<OmtWeatherContext | null>,
): () => void {
  weatherProvider = provider;
  notifyContextUpdate();
  return () => {
    if (weatherProvider === provider) {
      weatherProvider = null;
      notifyContextUpdate();
    }
  };
}

export function registerCalendarContextProvider(
  provider: OmtContextProvider<OmtCalendarContext | null>,
): () => void {
  calendarProvider = provider;
  notifyContextUpdate();
  return () => {
    if (calendarProvider === provider) {
      calendarProvider = null;
      notifyContextUpdate();
    }
  };
}

export function registerThemeContextProvider(
  provider: OmtContextProvider<OmtThemeContext>,
): () => void {
  themeProvider = provider;
  notifyContextUpdate();
  return () => {
    if (themeProvider === provider) {
      themeProvider = null;
      notifyContextUpdate();
    }
  };
}

export function subscribeContextSnapshot(
  listener: SnapshotListener,
  options: ContextSubscribeOptions = {},
): () => void {
  listeners.add(listener);
  attachRuntimeWatchers(options.dateIntervalMs ?? 60_000);

  if (options.emitInitial) {
    try {
      listener(getContextSnapshot());
    } catch {
      // Ignore listener error on initial emit
    }
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      detachRuntimeWatchers();
    }
  };
}

/**
 * Resets all registered providers, listeners, and timers. Intended for unit tests.
 */
export function resetContextBridge(): void {
  weatherProvider = null;
  calendarProvider = null;
  themeProvider = null;
  listeners.clear();
  detachRuntimeWatchers();
}
