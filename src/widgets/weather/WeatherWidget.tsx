import {
  ArrowClockwise,
  Cloud,
  CloudRain,
  CloudSnow,
  Sun,
} from '@phosphor-icons/react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { WidgetShell } from '@/components/WidgetShell';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';

interface CachedWeather {
  city: string;
  resolvedName: string;
  tempC: number;
  feelsLikeC: number;
  humidity: number;
  weatherCode: number;
  fetchedAt: number;
}

const WEATHER_CACHE_KEY = 'omt:cache:weather';
const CACHE_TTL_MS = 30 * 60 * 1000;

function formatTemp(tempC: number, unit: 'c' | 'f'): string {
  const val = unit === 'f' ? (tempC * 9) / 5 + 32 : tempC;
  return `${Math.round(val)}°${unit.toUpperCase()}`;
}

function WeatherConditionIcon({ code }: { code: number }) {
  if (code >= 71 && code <= 77) {
    return (
      <CloudSnow
        size={32}
        weight="duotone"
        aria-hidden="true"
        style={{ color: 'var(--omt-primary)' }}
      />
    );
  }
  if (code >= 51) {
    return (
      <CloudRain
        size={32}
        weight="duotone"
        aria-hidden="true"
        style={{ color: 'var(--omt-primary)' }}
      />
    );
  }
  if (code >= 1) {
    return (
      <Cloud
        size={32}
        weight="duotone"
        aria-hidden="true"
        style={{ color: 'var(--omt-primary)' }}
      />
    );
  }
  return (
    <Sun
      size={32}
      weight="duotone"
      aria-hidden="true"
      style={{ color: 'var(--omt-primary)' }}
    />
  );
}

export default function WeatherWidget() {
  const { t } = useI18n();
  const city = useSettingsStore((s) => s.weather.city);
  const unit = useSettingsStore((s) => s.weather.unit);
  const updateWeather = useSettingsStore((s) => s.updateWeather);

  const [cityInput, setCityInput] = useState(city);
  const [data, setData] = useState<CachedWeather | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const fetchWeather = useCallback(async (targetCity: string, force = false) => {
    const trimmed = targetCity.trim();
    if (!trimmed) return;

    if (!force && typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(WEATHER_CACHE_KEY);
        if (raw) {
          const cached = JSON.parse(raw) as CachedWeather;
          if (
            cached.city.toLowerCase() === trimmed.toLowerCase() &&
            Date.now() - cached.fetchedAt < CACHE_TTL_MS
          ) {
            setData(cached);
            setError(false);
            return;
          }
        }
      } catch {
        // Ignore cache corruption
      }
    }

    setLoading(true);
    setError(false);
    try {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=1&format=json`,
      );
      if (!geoRes.ok) throw new Error('Geo error');
      const geoJson = (await geoRes.json()) as {
        results?: Array<{ name: string; latitude: number; longitude: number }>;
      };
      const place = geoJson.results?.[0];
      if (!place) throw new Error('Not found');

      const wRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code`,
      );
      if (!wRes.ok) throw new Error('Weather error');
      const wJson = (await wRes.json()) as {
        current?: {
          temperature_2m: number;
          apparent_temperature: number;
          relative_humidity_2m: number;
          weather_code: number;
        };
      };
      if (!wJson.current) throw new Error('Missing current');

      const next: CachedWeather = {
        city: trimmed,
        resolvedName: place.name,
        tempC: wJson.current.temperature_2m,
        feelsLikeC: wJson.current.apparent_temperature,
        humidity: wJson.current.relative_humidity_2m,
        weatherCode: wJson.current.weather_code,
        fetchedAt: Date.now(),
      };
      setData(next);
      try {
        localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (city) {
      void fetchWeather(city, false);
    }
  }, [city, fetchWeather]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!cityInput.trim()) return;
    updateWeather({ enabled: true, city: cityInput.trim() });
  };

  return (
    <WidgetShell
      ariaLabelledBy="omt-weather-heading"
      bodyClassName="justify-center"
      header={
        <div className="flex items-center justify-between gap-2">
          <h2
            id="omt-weather-heading"
            className="text-base font-semibold tracking-tight"
          >
            {t('weather.title')}
          </h2>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => updateWeather({ unit: unit === 'c' ? 'f' : 'c' })}
              className="cursor-pointer px-2 py-1 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--omt-secondary-container)',
                color: 'var(--omt-on-secondary-container)',
                borderRadius: 'var(--omt-radius-pill)',
              }}
            >
              °{unit.toUpperCase()}
            </button>

            {city ? (
              <button
                type="button"
                onClick={() => void fetchWeather(city, true)}
                aria-label={t('weather.refresh')}
                className="omt-interactive cursor-pointer p-1.5"
                style={{
                  color: 'var(--omt-on-surface-variant)',
                  borderRadius: 'var(--omt-radius-control)',
                }}
              >
                <ArrowClockwise size={14} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      }
      footer={
        <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
          <input
            type="text"
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
            placeholder={t('weather.cityPlaceholder')}
            aria-label={t('weather.cityPlaceholder')}
            className="min-w-0 flex-1 px-2.5 py-1.5 text-xs outline-none"
            style={{
              backgroundColor: 'var(--omt-surface)',
              color: 'var(--omt-on-surface)',
              borderRadius: 'var(--omt-radius-control)',
              border: '1px solid var(--omt-outline-variant)',
            }}
          />
          <button
            type="submit"
            className="cursor-pointer px-3 py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--omt-primary-container)',
              color: 'var(--omt-on-primary-container)',
              borderRadius: 'var(--omt-radius-pill)',
            }}
          >
            {t('weather.setCity')}
          </button>
        </form>
      }
    >
      {data && !loading ? (
        <div className="flex items-center justify-between gap-4 py-1">
          <div className="flex items-center gap-3">
            <WeatherConditionIcon code={data.weatherCode} />
            <div className="flex flex-col">
              <span className="tabular-nums text-3xl font-semibold">
                {formatTemp(data.tempC, unit)}
              </span>
              <span
                className="text-xs font-medium"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                {data.resolvedName}
              </span>
            </div>
          </div>

          <div
            className="flex flex-col items-end gap-0.5 text-xs"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            <span>
              {t('weather.feelsLike', { temp: formatTemp(data.feelsLikeC, unit) })}
            </span>
            <span>{t('weather.humidity', { val: data.humidity })}</span>
          </div>
        </div>
      ) : loading ? (
        <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
          {t('weather.loading')}
        </p>
      ) : (
        <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
          {error ? t('weather.error') : t('weather.optInDesc')}
        </p>
      )}
    </WidgetShell>
  );
}
