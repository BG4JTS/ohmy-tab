export interface CachedWeather {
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

export function formatTemp(tempC: number, unit: 'c' | 'f'): string {
  const val = unit === 'f' ? (tempC * 9) / 5 + 32 : tempC;
  return `${Math.round(val)}°${unit.toUpperCase()}`;
}

export function readCachedWeather(city: string): CachedWeather | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw) as CachedWeather;
    if (
      cached.city.toLowerCase() === city.toLowerCase() &&
      Date.now() - cached.fetchedAt < CACHE_TTL_MS
    ) {
      return cached;
    }
  } catch {
    // Ignore cache corruption
  }
  return null;
}

export async function fetchOpenMeteoWeather(city: string): Promise<CachedWeather> {
  const geoRes = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&format=json`,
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
    city,
    resolvedName: place.name,
    tempC: wJson.current.temperature_2m,
    feelsLikeC: wJson.current.apparent_temperature,
    humidity: wJson.current.relative_humidity_2m,
    weatherCode: wJson.current.weather_code,
    fetchedAt: Date.now(),
  };

  try {
    localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }

  return next;
}
