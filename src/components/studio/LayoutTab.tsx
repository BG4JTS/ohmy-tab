import { Storefront, Trash } from '@phosphor-icons/react';
import { type FormEvent, useState } from 'react';
import { DockCustomizer } from '@/components/studio/DockCustomizer';
import { OmniBarSettingsCard } from '@/components/studio/OmniBarSettingsCard';
import {
  LOCALE_REGISTRY,
  type LocalePreference,
  SUPPORTED_LOCALES,
} from '@/i18n/registry';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Badge, Button, IconButton, Input, SegmentedControl, Surface } from '@/ui';
import { resolveDeclarativeSpecById } from '@/widgets/declarative/core-blueprints';
import { resolveLocaleText } from '@/widgets/declarative/schema';

export interface LayoutTabProps {
  onOpenStore?: () => void;
}

export function LayoutTab({ onOpenStore }: LayoutTabProps) {
  const { t, resolvedLocale } = useI18n(['studio', 'desktop', 'widgets']);
  const locale = useSettingsStore((s) => s.locale);
  const use24Hour = useSettingsStore((s) => s.clock.use24Hour);
  const showSeconds = useSettingsStore((s) => s.clock.showSeconds);
  const showHeroClock = useSettingsStore((s) => s.clock.showHeroClock ?? true);
  const desktopItems = useSettingsStore((s) => s.layout.desktopItems);
  const searchEngines = useSettingsStore((s) => s.searchEngines);

  const setLocale = useSettingsStore((s) => s.setLocale);
  const updateClock = useSettingsStore((s) => s.updateClock);
  const removeDesktopItem = useSettingsStore((s) => s.removeDesktopItem);
  const addSearchEngine = useSettingsStore((s) => s.addSearchEngine);
  const removeSearchEngine = useSettingsStore((s) => s.removeSearchEngine);

  const [engLabel, setEngLabel] = useState('');
  const [engPrefix, setEngPrefix] = useState('');
  const [engUrl, setEngUrl] = useState('');
  const [engError, setEngError] = useState<string | null>(null);

  const activeWidgetTiles = desktopItems.filter((item) => item.kind !== 'app');
  const activeAppCount = desktopItems.length - activeWidgetTiles.length;

  const handleAddEngine = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const res = addSearchEngine(engLabel, engPrefix, engUrl);
    if (!res.ok) {
      setEngError(res.error ?? 'Invalid engine');
      return;
    }
    setEngLabel('');
    setEngPrefix('');
    setEngUrl('');
    setEngError(null);
  };

  const localeOptions: readonly { value: LocalePreference; label: string }[] = [
    { value: 'auto', label: t('studio.lang.auto') },
    ...SUPPORTED_LOCALES.map((code) => ({
      value: code,
      label: LOCALE_REGISTRY[code].nativeLabel,
    })),
  ];

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('studio.language')}
        </h3>
        <SegmentedControl
          options={localeOptions}
          value={locale}
          onChange={setLocale}
          ariaLabel={t('studio.language')}
          size="md"
          fullWidth
        />
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('studio.clock')}
        </h3>
        <div className="flex flex-col gap-2">
          <Surface
            variant="default"
            rounded="control"
            className="flex flex-col gap-1 px-3 py-2.5 text-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <span>{t('studio.clock.showHero')}</span>
              <button
                type="button"
                role="switch"
                aria-checked={showHeroClock}
                aria-label={t('studio.clock.showHero')}
                onClick={() => updateClock({ showHeroClock: !showHeroClock })}
                className="omt-focus-ring relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors"
                style={{
                  backgroundColor: showHeroClock
                    ? 'var(--omt-primary)'
                    : 'var(--omt-outline-variant)',
                }}
              >
                <span
                  aria-hidden="true"
                  className="block h-4 w-4 rounded-full transition-transform"
                  style={{
                    backgroundColor: showHeroClock
                      ? 'var(--omt-on-primary)'
                      : 'var(--omt-on-surface)',
                    transform: showHeroClock ? 'translateX(24px)' : 'translateX(4px)',
                  }}
                />
              </button>
            </div>
            <p
              className="text-[11px] leading-relaxed"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {t('studio.clock.showHeroHint')}
            </p>
          </Surface>

          <Surface
            variant="default"
            rounded="control"
            className="flex items-center justify-between px-3 py-2.5 text-sm"
          >
            <span>{t('studio.clock.24h')}</span>
            <button
              type="button"
              role="switch"
              aria-checked={use24Hour}
              aria-label={t('studio.clock.24h')}
              onClick={() => updateClock({ use24Hour: !use24Hour })}
              className="omt-focus-ring relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors"
              style={{
                backgroundColor: use24Hour
                  ? 'var(--omt-primary)'
                  : 'var(--omt-outline-variant)',
              }}
            >
              <span
                aria-hidden="true"
                className="block h-4 w-4 rounded-full transition-transform"
                style={{
                  backgroundColor: use24Hour
                    ? 'var(--omt-on-primary)'
                    : 'var(--omt-on-surface)',
                  transform: use24Hour ? 'translateX(24px)' : 'translateX(4px)',
                }}
              />
            </button>
          </Surface>

          <Surface
            variant="default"
            rounded="control"
            className="flex items-center justify-between px-3 py-2.5 text-sm"
          >
            <span>{t('studio.clock.seconds')}</span>
            <button
              type="button"
              role="switch"
              aria-checked={showSeconds}
              aria-label={t('studio.clock.seconds')}
              onClick={() => updateClock({ showSeconds: !showSeconds })}
              className="omt-focus-ring relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors"
              style={{
                backgroundColor: showSeconds
                  ? 'var(--omt-primary)'
                  : 'var(--omt-outline-variant)',
              }}
            >
              <span
                aria-hidden="true"
                className="block h-4 w-4 rounded-full transition-transform"
                style={{
                  backgroundColor: showSeconds
                    ? 'var(--omt-on-primary)'
                    : 'var(--omt-on-surface)',
                  transform: showSeconds ? 'translateX(24px)' : 'translateX(4px)',
                }}
              />
            </button>
          </Surface>
        </div>
      </section>

      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
            {t('studio.bentoWidgets')}
          </h3>
          <span
            className="tabular-nums text-[11px]"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {resolvedLocale === 'zh-CN'
              ? `${activeWidgetTiles.length} 组件 · ${activeAppCount} 图标`
              : `${activeWidgetTiles.length} widgets · ${activeAppCount} apps`}
          </span>
        </div>

        {onOpenStore ? (
          <button
            type="button"
            onClick={onOpenStore}
            className="omt-btn omt-btn-tonal omt-m3-morph w-full justify-between gap-3 p-3.5 text-left"
            style={{ borderColor: 'var(--omt-primary)' }}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Storefront size={20} weight="duotone" aria-hidden="true" />
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-xs font-semibold">
                  {resolvedLocale === 'zh-CN'
                    ? '打开组件与应用商店'
                    : 'Open Widget & App Store'}
                </span>
                <span className="text-[11px] font-normal opacity-80">
                  {resolvedLocale === 'zh-CN'
                    ? '可视化预览挑选卡片尺寸，一键添加小组件或图标'
                    : 'Browse visual widget previews, pick sizes & pin apps'}
                </span>
              </div>
            </div>
            <Badge
              tone="primary"
              style={{
                backgroundColor: 'var(--omt-primary)',
                color: 'var(--omt-on-primary)',
              }}
            >
              {resolvedLocale === 'zh-CN' ? '逛商店' : 'Browse'}
            </Badge>
          </button>
        ) : null}

        {activeWidgetTiles.length > 0 ? (
          <ul className="flex flex-col gap-1.5">
            {activeWidgetTiles.map((tile) => {
              const tileTitle =
                tile.kind === 'sandbox-js'
                  ? resolvedLocale === 'zh-CN'
                    ? tile.manifest.name.zh
                    : tile.manifest.name.en
                  : tile.title ||
                    resolveLocaleText(
                      resolveDeclarativeSpecById(tile.widgetId)?.name,
                      resolvedLocale,
                      tile.widgetId,
                    );
              return (
                <li key={tile.id}>
                  <Surface
                    variant="default"
                    rounded="control"
                    className="flex items-center justify-between gap-2 px-3 py-1.5"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="truncate text-xs font-medium">{tileTitle}</span>
                      <Badge tone="secondary" className="tabular-nums">
                        {tile.size}
                      </Badge>
                    </div>
                    <IconButton
                      aria-label={t('desktop.removeItem', {
                        name: tileTitle,
                      })}
                      size="sm"
                      onClick={() => removeDesktopItem(tile.id)}
                    >
                      <Trash size={13} aria-hidden="true" />
                    </IconButton>
                  </Surface>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
            {resolvedLocale === 'zh-CN'
              ? '当前桌面还没有小组件，点击上方商店即可可视化添加。'
              : 'No widgets on desktop yet. Open the Store above to browse and add.'}
          </p>
        )}
      </section>

      <OmniBarSettingsCard />

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('studio.searchEngines')}
        </h3>
        <ul className="flex flex-col gap-1.5">
          {searchEngines.map((eng) => (
            <li key={eng.id}>
              <Surface
                variant="default"
                rounded="control"
                className="flex items-center justify-between px-3 py-1.5 text-xs"
              >
                <span>
                  <strong>{eng.label}</strong> ({eng.prefix})
                </span>
                {searchEngines.length > 1 ? (
                  <IconButton
                    aria-label={`Remove ${eng.label}`}
                    size="sm"
                    onClick={() => removeSearchEngine(eng.id)}
                  >
                    <Trash size={13} aria-hidden="true" />
                  </IconButton>
                ) : null}
              </Surface>
            </li>
          ))}
        </ul>

        <form onSubmit={handleAddEngine} className="flex flex-col gap-1.5">
          <div className="grid grid-cols-2 gap-1.5">
            <Input
              type="text"
              size="sm"
              value={engLabel}
              onChange={(e) => setEngLabel(e.target.value)}
              placeholder={t('studio.engineLabel')}
            />
            <Input
              type="text"
              size="sm"
              value={engPrefix}
              onChange={(e) => setEngPrefix(e.target.value)}
              placeholder={t('studio.enginePrefix')}
            />
          </div>
          <Input
            type="text"
            size="sm"
            value={engUrl}
            onChange={(e) => setEngUrl(e.target.value)}
            placeholder={t('studio.engineUrl', { query: '{query}' })}
          />
          {engError ? (
            <p className="text-xs" style={{ color: 'var(--omt-danger)' }}>
              {engError}
            </p>
          ) : null}
          <Button type="submit" variant="tonal" size="sm" pill fullWidth>
            {t('studio.addEngine')}
          </Button>
        </form>
      </section>

      <DockCustomizer />
    </div>
  );
}
