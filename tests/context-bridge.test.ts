import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildDateContext,
  filterContextSnapshot,
  getContextSnapshot,
  getSolarTermForDate,
  notifyContextUpdate,
  type OmtCalendarContext,
  type OmtWeatherContext,
  registerCalendarContextProvider,
  registerThemeContextProvider,
  registerWeatherContextProvider,
  resetContextBridge,
  subscribeContextSnapshot,
} from '@/services/context-bridge';
import { L1_SNAPSHOT_STORAGE_KEY } from '@/themes/types';

describe('context-bridge (OmtContextSnapshot & pluggable providers)', () => {
  afterEach(() => {
    resetContextBridge();
    localStorage.clear();
    delete document.documentElement.dataset.paradigm;
    delete document.documentElement.dataset.mode;
    vi.useRealTimers();
  });

  it('builds zero-network date context with lunar date, solar term, and dayProgress', () => {
    // 2026-02-04 12:00:00 local -> 立春, midday (dayProgress === 0.5, isNight === false)
    const lichun = new Date(2026, 1, 4, 12, 0, 0);
    const ctx = buildDateContext(lichun);

    expect(ctx.iso).toBe(lichun.toISOString());
    expect(ctx.timestamp).toBe(lichun.getTime());
    expect(ctx.weekday).toBe(lichun.getDay());
    expect(ctx.solarTerm).toBe('立春');
    expect(ctx.dayProgress).toBe(0.5);
    expect(ctx.isNight).toBe(false);
    expect(typeof ctx.lunarDate).toBe('string');

    expect(getSolarTermForDate(new Date(2026, 3, 5))).toBe('清明');
    expect(getSolarTermForDate(new Date(2026, 11, 22))).toBe('冬至');
    expect(getSolarTermForDate(new Date(2026, 0, 10))).toBeNull();

    const midnight = buildDateContext(new Date(2026, 5, 1, 23, 30, 0));
    expect(midnight.isNight).toBe(true);
    expect(midnight.dayProgress).toBeGreaterThan(0.95);
  });

  it('returns built-in date, network, and theme providers with null weather/calendar by default', () => {
    document.documentElement.dataset.paradigm = 'material-you-m3';
    document.documentElement.dataset.mode = 'dark';
    localStorage.setItem(
      L1_SNAPSHOT_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        paradigm: 'material-you-m3',
        resolvedMode: 'dark',
        tokens: {
          '--omt-primary': '#a8c7fa',
          '--omt-surface': '#1e1f22',
        },
        customCss: '',
      }),
    );

    const snap = getContextSnapshot(new Date(2026, 5, 21, 9, 0, 0));
    expect(snap.date.solarTerm).toBe('夏至');
    expect(snap.weather).toBeNull();
    expect(snap.calendar).toBeNull();
    expect(typeof snap.network.online).toBe('boolean');
    expect(snap.theme).toEqual({
      paradigm: 'material-you-m3',
      mode: 'dark',
      primaryHex: '#a8c7fa',
      surfaceHex: '#1e1f22',
    });
  });

  it('supports registering and unregistering weather, calendar, and theme providers', () => {
    const weatherData: OmtWeatherContext = {
      tempC: 22.5,
      conditionCode: 61,
      condition: 'rain',
      wind: 14,
      location: 'Shanghai',
    };
    const calendarData: OmtCalendarContext = {
      todayCount: 3,
      nextEvent: {
        title: 'Design Review',
        startAt: '2026-06-21T14:00:00.000Z',
        minutesUntil: 45,
      },
    };

    const unregWeather = registerWeatherContextProvider(() => weatherData);
    const unregCalendar = registerCalendarContextProvider(() => calendarData);
    const unregTheme = registerThemeContextProvider(() => ({
      paradigm: 'terminal-mono',
      mode: 'dark',
      primaryHex: '#00ff88',
      surfaceHex: '#0a0a0a',
    }));

    const snap = getContextSnapshot();
    expect(snap.weather).toEqual(weatherData);
    expect(snap.calendar).toEqual(calendarData);
    expect(snap.theme.paradigm).toBe('terminal-mono');

    unregWeather();
    unregCalendar();
    unregTheme();

    const after = getContextSnapshot();
    expect(after.weather).toBeNull();
    expect(after.calendar).toBeNull();
    expect(after.theme.paradigm).toBe('zen-bento');
  });

  it('notifies subscribers on emitInitial, provider registration, manual updates, and network events', () => {
    vi.useFakeTimers();
    const listener = vi.fn();

    const unsubscribe = subscribeContextSnapshot(listener, {
      emitInitial: true,
      dateIntervalMs: 5_000,
    });
    expect(listener).toHaveBeenCalledTimes(1);

    const unregWeather = registerWeatherContextProvider(() => ({
      tempC: 18,
      conditionCode: 0,
      condition: 'clear',
      wind: 5,
    }));
    expect(listener).toHaveBeenCalledTimes(2);
    expect(listener.mock.calls[1]?.[0]?.weather?.tempC).toBe(18);

    notifyContextUpdate();
    expect(listener).toHaveBeenCalledTimes(3);

    window.dispatchEvent(new Event('offline'));
    expect(listener).toHaveBeenCalledTimes(4);

    vi.advanceTimersByTime(5_000);
    expect(listener).toHaveBeenCalledTimes(5);

    unsubscribe();
    unregWeather();

    // No further notifications after unsubscribe
    notifyContextUpdate();
    vi.advanceTimersByTime(10_000);
    expect(listener).toHaveBeenCalledTimes(5);
  });

  it('filters context snapshot strictly by granted privacy domains', () => {
    registerWeatherContextProvider(() => ({
      tempC: 20,
      conditionCode: 0,
      condition: 'clear',
      wind: 3,
    }));
    const full = getContextSnapshot();
    const filtered = filterContextSnapshot(full, {
      date: true,
      theme: true,
      weather: false,
    });

    expect(filtered.date).toBeDefined();
    expect(filtered.theme).toBeDefined();
    expect(filtered.weather).toBeUndefined();
    expect(filtered.network).toBeUndefined();
    expect(filtered.calendar).toBeUndefined();
  });

  it('isolates errors thrown by providers or subscriber listeners', () => {
    registerWeatherContextProvider(() => {
      throw new Error('provider boom');
    });
    const goodListener = vi.fn();
    const badListener = vi.fn(() => {
      throw new Error('listener boom');
    });

    const unsub1 = subscribeContextSnapshot(badListener);
    const unsub2 = subscribeContextSnapshot(goodListener);

    notifyContextUpdate();
    expect(goodListener).toHaveBeenCalledTimes(1);
    expect(goodListener.mock.calls[0]?.[0]?.weather).toBeNull();

    unsub1();
    unsub2();
  });
});
