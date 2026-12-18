import {
  ArrowClockwise,
  Cloud,
  CloudRain,
  CloudSnow,
  MapPin,
  Sun,
} from '@phosphor-icons/react';
import { type FormEvent, useCallback, useEffect, useId, useRef, useState } from 'react';
import { WidgetShell } from '@/components/WidgetShell';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Button, IconButton, Input, Popover, SegmentedControl } from '@/ui';
import type { WidgetRuntimeProps } from '@/widgets/registry';
import {
  type CachedWeather,
  fetchOpenMeteoWeather,
  formatTemp,
  readCachedWeather,
} from './weather-client';

const UNIT_OPTIONS = [
  { value: 'c', label: '°C' },
  { value: 'f', label: '°F' },
] as const;

function WeatherConditionIcon({ code, size = 32 }: { code: number; size?: number }) {
  const iconProps = {
    size,
    weight: 'duotone' as const,
    'aria-hidden': true as const,
    className: 'shrink-0',
    style: { color: 'var(--omt-primary)' },
  };
  if (code >= 71 && code <= 77) return <CloudSnow {...iconProps} />;
  if (code >= 51) return <CloudRain {...iconProps} />;
  if (code >= 1) return <Cloud {...iconProps} />;
  return <Sun {...iconProps} />;
}

export default function WeatherWidget({
  itemId,
  instanceConfig,
}: WidgetRuntimeProps = {}) {
  const { t } = useI18n('widgets');
  const uid = useId();
  const headingId = `${uid}-heading`;
  const cityInputId = `${uid}-city`;

  const globalCity = useSettingsStore((s) => s.weather.city);
  const globalUnit = useSettingsStore((s) => s.weather.unit);
  const updateWeather = useSettingsStore((s) => s.updateWeather);
  const updateDesktopWidgetConfig = useSettingsStore(
    (s) => s.updateDesktopWidgetConfig,
  );

  const city =
    typeof instanceConfig?.city === 'string' ? instanceConfig.city : globalCity;
  const unit: 'c' | 'f' =
    instanceConfig?.unit === 'c' || instanceConfig?.unit === 'f'
      ? instanceConfig.unit
      : globalUnit;

  const commitCity = (nextCity: string) => {
    const trimmed = nextCity.trim();
    if (!trimmed) return;
    if (itemId) {
      updateDesktopWidgetConfig(itemId, { city: trimmed });
    }
    if (!itemId || !globalCity) {
      updateWeather({ enabled: true, city: trimmed });
    }
  };

  const commitUnit = (nextUnit: 'c' | 'f') => {
    if (itemId) {
      updateDesktopWidgetConfig(itemId, { unit: nextUnit });
    } else {
      updateWeather({ unit: nextUnit });
    }
  };

  const [cityInput, setCityInput] = useState(city);
  const [data, setData] = useState<CachedWeather | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const anchorRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setCityInput(city);
  }, [city]);

  const fetchWeather = useCallback(async (targetCity: string, force = false) => {
    const trimmed = targetCity.trim();
    if (!trimmed) return;

    if (!force) {
      const cached = readCachedWeather(trimmed);
      if (cached) {
        setData(cached);
        setError(false);
        return;
      }
    }

    setLoading(true);
    setError(false);
    try {
      setData(await fetchOpenMeteoWeather(trimmed));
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

  const handleToggleSettings = (trigger: HTMLElement) => {
    anchorRef.current = trigger;
    setSettingsOpen((prev) => !prev);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!cityInput.trim()) return;
    commitCity(cityInput);
    setSettingsOpen(false);
  };

  return (
    <>
      <WidgetShell
        ariaLabelledBy={headingId}
        hideHeaderInCompact
        bodyClassName="justify-center"
        header={
          <div className="flex min-w-0 items-center justify-between gap-1.5">
            <div className="flex min-w-0 items-center gap-1.5">
              <Sun
                size={18}
                weight="duotone"
                aria-hidden="true"
                className="shrink-0"
                style={{ color: 'var(--omt-primary)' }}
              />
              <h2
                id={headingId}
                className="min-w-0 truncate text-base font-semibold tracking-tight"
              >
                {t('weather.title')}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <Button
                variant="secondary"
                size="sm"
                pill
                onClick={() => commitUnit(unit === 'c' ? 'f' : 'c')}
                className="px-2 py-1 text-xs font-semibold"
              >
                °{unit.toUpperCase()}
              </Button>

              {city ? (
                <IconButton
                  variant="ghost"
                  size="sm"
                  aria-label={t('weather.refresh')}
                  onClick={() => void fetchWeather(city, true)}
                >
                  <ArrowClockwise size={14} aria-hidden="true" />
                </IconButton>
              ) : null}

              <IconButton
                variant="tonal"
                size="sm"
                pill
                aria-label={t('weather.setCity')}
                aria-expanded={settingsOpen}
                onClick={(e) => handleToggleSettings(e.currentTarget)}
              >
                <MapPin size={14} aria-hidden="true" />
              </IconButton>
            </div>
          </div>
        }
      >
        {/* 2x1 Compact single-row horizontal summary */}
        <div className="omt-show-compact min-w-0 items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {data && !loading ? (
              <>
                <WeatherConditionIcon code={data.weatherCode} size={24} />
                <span className="tabular-nums shrink-0 text-xl font-semibold">
                  {formatTemp(data.tempC, unit)}
                </span>
                <span
                  className="min-w-0 truncate text-xs font-medium"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  {data.resolvedName}
                </span>
              </>
            ) : loading ? (
              <>
                <Sun
                  size={20}
                  weight="duotone"
                  aria-hidden="true"
                  className="shrink-0"
                  style={{ color: 'var(--omt-primary)' }}
                />
                <span
                  className="min-w-0 truncate text-xs"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  {t('weather.loading')}
                </span>
              </>
            ) : (
              <>
                <Sun
                  size={20}
                  weight="duotone"
                  aria-hidden="true"
                  className="shrink-0"
                  style={{ color: 'var(--omt-primary)' }}
                />
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-xs font-semibold">
                    {t('weather.title')}
                  </span>
                  <span
                    className="truncate text-[11px]"
                    style={{
                      color: error
                        ? 'var(--omt-danger)'
                        : 'var(--omt-on-surface-variant)',
                    }}
                  >
                    {error ? t('weather.error') : t('weather.setCity')}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {city ? (
              <IconButton
                variant="ghost"
                size="sm"
                aria-label={t('weather.refresh')}
                onClick={() => void fetchWeather(city, true)}
              >
                <ArrowClockwise size={14} aria-hidden="true" />
              </IconButton>
            ) : null}

            <IconButton
              variant="tonal"
              size="sm"
              pill
              aria-label={t('weather.setCity')}
              aria-expanded={settingsOpen}
              onClick={(e) => handleToggleSettings(e.currentTarget)}
            >
              <MapPin size={14} aria-hidden="true" />
            </IconButton>
          </div>
        </div>

        {/* 2x2 / 4x2 Standard summary */}
        <div className="omt-hide-compact flex min-w-0 flex-col gap-2.5">
          {data && !loading ? (
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-1">
              <div className="flex min-w-0 items-center gap-2.5">
                <WeatherConditionIcon code={data.weatherCode} size={32} />
                <div className="flex min-w-0 flex-col">
                  <span className="tabular-nums text-3xl font-semibold leading-none">
                    {formatTemp(data.tempC, unit)}
                  </span>
                  <span
                    className="mt-1 truncate text-xs font-medium"
                    style={{ color: 'var(--omt-on-surface-variant)' }}
                  >
                    {data.resolvedName}
                  </span>
                </div>
              </div>

              <div
                className="flex min-w-0 flex-col gap-0.5 text-xs"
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
            <div className="flex min-w-0 flex-col items-start gap-2.5">
              <p
                className="text-xs leading-relaxed"
                style={{
                  color: error ? 'var(--omt-danger)' : 'var(--omt-on-surface-variant)',
                }}
              >
                {error ? t('weather.error') : t('weather.optInDesc')}
              </p>
              <Button
                variant="tonal"
                size="sm"
                pill
                onClick={(e) => handleToggleSettings(e.currentTarget)}
              >
                <MapPin size={13} aria-hidden="true" />
                {t('weather.setCity')}
              </Button>
            </div>
          )}
        </div>
      </WidgetShell>

      <Popover
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        anchorRef={anchorRef}
        align="end"
        ariaLabel={t('weather.setCity')}
        className="w-64 p-3.5"
      >
        <div className="flex flex-col gap-3">
          <form onSubmit={handleSubmit} className="flex flex-col gap-2">
            <label
              htmlFor={cityInputId}
              className="text-xs font-semibold"
              style={{ color: 'var(--omt-on-surface)' }}
            >
              {t('weather.setCity')}
            </label>
            <div className="flex items-center gap-1.5">
              <Input
                id={cityInputId}
                type="text"
                size="sm"
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                placeholder={t('weather.cityPlaceholder')}
              />
              <Button type="submit" variant="primary" size="sm" className="shrink-0">
                {t('quickLinks.save')}
              </Button>
            </div>
          </form>

          <SegmentedControl
            ariaLabel={t('weather.title')}
            options={UNIT_OPTIONS}
            value={unit}
            onChange={(nextUnit) => commitUnit(nextUnit)}
            size="sm"
            fullWidth
          />
        </div>
      </Popover>
    </>
  );
}
