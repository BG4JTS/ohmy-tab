import {
  AppWindow,
  Check,
  MagnifyingGlass,
  Plus,
  SquaresFour,
  Storefront,
  Trash,
  X,
} from '@phosphor-icons/react';
import { type FormEvent, useMemo, useState } from 'react';
import {
  SizeGridGlyph,
  WidgetCategoryIcon,
  WidgetMiniaturePreview,
} from '@/components/WidgetStorePreviews';
import {
  type AppStoreCategory,
  CURATED_APPS,
  type CuratedAppItem,
  pickLocaleText,
  STORE_COPY,
  WIDGET_STORE_ITEMS,
  type WidgetStoreCategory,
  type WidgetStoreItem,
} from '@/components/widget-store-catalog';
import { useI18n } from '@/i18n/use-i18n';
import type { WidgetId, WidgetTileSize } from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';
import { WIDGET_REGISTRY } from '@/widgets/registry';

interface WidgetGalleryModalProps {
  onClose: () => void;
  initialTab?: 'widgets' | 'app';
}

const APP_ACCENTS = [
  '#2563eb',
  '#0f766e',
  '#ea580c',
  '#7c3aed',
  '#db2777',
  '#16a34a',
  '#ca8a04',
  '#475569',
];

function normalizeUrlForCompare(raw: string): string {
  try {
    const parsed = new URL(raw);
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`.toLowerCase();
  } catch {
    return raw.trim().toLowerCase();
  }
}

export default function WidgetGalleryModal({
  onClose,
  initialTab = 'widgets',
}: WidgetGalleryModalProps) {
  const { t, resolvedLocale } = useI18n();
  const copy = STORE_COPY[resolvedLocale];

  const desktopItems = useSettingsStore((s) => s.layout.desktopItems);
  const addDesktopApp = useSettingsStore((s) => s.addDesktopApp);
  const addDesktopWidget = useSettingsStore((s) => s.addDesktopWidget);
  const removeDesktopItem = useSettingsStore((s) => s.removeDesktopItem);
  const removeDesktopWidgetsByType = useSettingsStore(
    (s) => s.removeDesktopWidgetsByType,
  );

  const [tab, setTab] = useState<'widgets' | 'app'>(initialTab);
  const [search, setSearch] = useState('');
  const [widgetCategory, setWidgetCategory] = useState<WidgetStoreCategory>('all');
  const [appCategory, setAppCategory] = useState<AppStoreCategory>('all');
  const [selectedSizes, setSelectedSizes] = useState<
    Partial<Record<WidgetId, WidgetTileSize>>
  >({});
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const [appTitle, setAppTitle] = useState('');
  const [appUrl, setAppUrl] = useState('');
  const [appColor, setAppColor] = useState(APP_ACCENTS[0] ?? '#2563eb');
  const [error, setError] = useState<string | null>(null);

  const widgetCounts = useMemo(() => {
    const counts = new Map<WidgetId, number>();
    for (const item of desktopItems) {
      if (item.kind === 'widget') {
        counts.set(item.widgetId, (counts.get(item.widgetId) ?? 0) + 1);
      }
    }
    return counts;
  }, [desktopItems]);

  const installedAppByUrl = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of desktopItems) {
      if (item.kind === 'app') {
        map.set(normalizeUrlForCompare(item.url), item.id);
      }
    }
    return map;
  }, [desktopItems]);

  const needle = search.trim().toLowerCase();

  const filteredWidgets = useMemo(() => {
    return WIDGET_STORE_ITEMS.filter((item) => {
      if (widgetCategory !== 'all' && item.category !== widgetCategory) {
        return false;
      }
      if (!needle) return true;
      const entry = WIDGET_REGISTRY[item.id];
      const title = entry ? t(entry.titleKey).toLowerCase() : item.id;
      const desc = pickLocaleText(resolvedLocale, item.description).toLowerCase();
      const tag = pickLocaleText(resolvedLocale, item.tagline).toLowerCase();
      return (
        title.includes(needle) ||
        desc.includes(needle) ||
        tag.includes(needle) ||
        item.keywords.toLowerCase().includes(needle)
      );
    });
  }, [widgetCategory, needle, resolvedLocale, t]);

  const filteredApps = useMemo(() => {
    if (appCategory === 'custom') return [];
    return CURATED_APPS.filter((app) => {
      if (appCategory !== 'all' && app.category !== appCategory) {
        return false;
      }
      if (!needle) return true;
      const desc = pickLocaleText(resolvedLocale, app.description).toLowerCase();
      return (
        app.title.toLowerCase().includes(needle) ||
        app.domain.toLowerCase().includes(needle) ||
        desc.includes(needle) ||
        app.keywords.toLowerCase().includes(needle)
      );
    });
  }, [appCategory, needle, resolvedLocale]);

  const flashAdded = (id: string) => {
    setJustAddedId(id);
    window.setTimeout(() => {
      setJustAddedId((cur) => (cur === id ? null : cur));
    }, 1200);
  };

  const handleInstallWidget = (item: WidgetStoreItem) => {
    const size = selectedSizes[item.id] ?? item.defaultSize;
    addDesktopWidget(item.id, size);
    flashAdded(item.id);
  };

  const handleToggleCuratedApp = (app: CuratedAppItem) => {
    const existingId = installedAppByUrl.get(normalizeUrlForCompare(app.url));
    if (existingId) {
      removeDesktopItem(existingId);
      return;
    }
    const res = addDesktopApp(app.title, app.url, app.accentColor);
    if (res.ok) {
      flashAdded(app.id);
    }
  };

  const handleAddCustomApp = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const res = addDesktopApp(appTitle, appUrl, appColor);
    if (!res.ok) {
      setError(res.error ?? 'Invalid app');
      return;
    }
    setAppTitle('');
    setAppUrl('');
    setError(null);
    onClose();
  };

  const widgetCategories: Array<{
    id: WidgetStoreCategory;
    label: string;
    count: number;
  }> = [
    { id: 'all', label: copy.catAll, count: WIDGET_STORE_ITEMS.length },
    {
      id: 'productivity',
      label: copy.catProductivity,
      count: WIDGET_STORE_ITEMS.filter((w) => w.category === 'productivity').length,
    },
    {
      id: 'time',
      label: copy.catTime,
      count: WIDGET_STORE_ITEMS.filter((w) => w.category === 'time').length,
    },
    {
      id: 'navigation',
      label: copy.catNavigation,
      count: WIDGET_STORE_ITEMS.filter((w) => w.category === 'navigation').length,
    },
  ];

  const appCategories: Array<{
    id: AppStoreCategory;
    label: string;
    count?: number;
  }> = [
    { id: 'all', label: copy.appCatAll, count: CURATED_APPS.length },
    {
      id: 'developer',
      label: copy.appCatDeveloper,
      count: CURATED_APPS.filter((a) => a.category === 'developer').length,
    },
    {
      id: 'ai',
      label: copy.appCatAi,
      count: CURATED_APPS.filter((a) => a.category === 'ai').length,
    },
    {
      id: 'media',
      label: copy.appCatMedia,
      count: CURATED_APPS.filter((a) => a.category === 'media').length,
    },
    { id: 'custom', label: copy.appCatCustom },
  ];

  const badgeLabel = (badge?: WidgetStoreItem['badge']) => {
    if (badge === 'popular') return copy.badgePopular;
    if (badge === 'local') return copy.badgeLocal;
    if (badge === 'opt-in') return copy.badgeOptIn;
    if (badge === 'permission') return copy.badgePermission;
    return null;
  };

  const previewInitial = appTitle.trim().charAt(0).toUpperCase() || 'A';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <button
        type="button"
        aria-label={t('desktop.closeGallery')}
        onClick={onClose}
        className="fixed inset-0 cursor-default bg-black/55 backdrop-blur-[3px]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="omt-gallery-title"
        className="omt-card relative z-10 flex h-[min(86dvh,700px)] w-full max-w-4xl flex-col overflow-hidden shadow-2xl"
        style={{ backgroundColor: 'var(--omt-surface-highest)' }}
      >
        {/* Storefront Top Bar */}
        <header
          className="flex flex-col gap-3 px-5 pt-5 pb-4 sm:px-6"
          style={{ borderBottom: '1px solid var(--omt-outline-variant)' }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center"
                style={{
                  backgroundColor: 'var(--omt-primary-container)',
                  color: 'var(--omt-on-primary-container)',
                  borderRadius: 'var(--omt-radius-control)',
                }}
              >
                <Storefront size={20} weight="duotone" />
              </span>
              <div className="flex flex-col">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="omt-gallery-title"
                    className="text-base font-semibold tracking-tight sm:text-lg"
                  >
                    {t('desktop.galleryTitle')}
                  </h2>
                  <span
                    className="tabular-nums px-2 py-0.5 text-[11px] font-medium"
                    style={{
                      backgroundColor: 'var(--omt-secondary-container)',
                      color: 'var(--omt-on-secondary-container)',
                      borderRadius: 'var(--omt-radius-pill)',
                    }}
                  >
                    {copy.installedCount.replace(
                      '{count}',
                      String(desktopItems.length),
                    )}
                  </span>
                </div>
                <p
                  className="text-xs"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  {copy.storeSubtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t('desktop.closeGallery')}
              className="omt-interactive shrink-0 cursor-pointer p-2"
              style={{ borderRadius: 'var(--omt-radius-pill)' }}
            >
              <X size={16} weight="bold" aria-hidden="true" />
            </button>
          </div>

          {/* Primary Store Switcher + Instant Search */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div
              className="grid shrink-0 grid-cols-2 gap-1 p-1 sm:w-64"
              style={{
                backgroundColor: 'var(--omt-surface)',
                borderRadius: 'var(--omt-radius-pill)',
                border: '1px solid var(--omt-outline-variant)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setTab('widgets');
                  setSearch('');
                }}
                aria-pressed={tab === 'widgets'}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor:
                    tab === 'widgets' ? 'var(--omt-primary)' : 'transparent',
                  color:
                    tab === 'widgets'
                      ? 'var(--omt-on-primary)'
                      : 'var(--omt-on-surface-variant)',
                  borderRadius: 'var(--omt-radius-pill)',
                }}
              >
                <SquaresFour size={14} weight="duotone" aria-hidden="true" />
                {t('desktop.tabWidgets')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('app');
                  setSearch('');
                }}
                aria-pressed={tab === 'app'}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: tab === 'app' ? 'var(--omt-primary)' : 'transparent',
                  color:
                    tab === 'app'
                      ? 'var(--omt-on-primary)'
                      : 'var(--omt-on-surface-variant)',
                  borderRadius: 'var(--omt-radius-pill)',
                }}
              >
                <AppWindow size={14} weight="duotone" aria-hidden="true" />
                {t('desktop.tabApp')}
              </button>
            </div>

            <div
              className="flex min-w-0 flex-1 items-center gap-2 px-3 py-1.5"
              style={{
                backgroundColor: 'var(--omt-surface)',
                borderRadius: 'var(--omt-radius-pill)',
                border: '1px solid var(--omt-outline-variant)',
              }}
            >
              <MagnifyingGlass
                size={15}
                aria-hidden="true"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tab === 'widgets' ? copy.searchWidgets : copy.searchApps}
                aria-label={tab === 'widgets' ? copy.searchWidgets : copy.searchApps}
                className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:opacity-60"
                style={{ color: 'var(--omt-on-surface)' }}
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="cursor-pointer p-0.5 opacity-65 hover:opacity-100"
                >
                  <X size={12} weight="bold" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>
        </header>

        {/* Storefront Main Split: Category Rail + Showcase Grid */}
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* Category Navigation */}
          <nav
            aria-label="Store categories"
            className="flex shrink-0 gap-1.5 overflow-x-auto px-4 py-3 md:w-48 md:flex-col md:overflow-x-visible md:overflow-y-auto md:px-3 md:py-4"
            style={{
              borderBottom: '1px solid var(--omt-outline-variant)',
              backgroundColor: 'var(--omt-surface-low)',
            }}
          >
            {tab === 'widgets'
              ? widgetCategories.map((cat) => {
                  const active = widgetCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setWidgetCategory(cat.id)}
                      aria-pressed={active}
                      className="flex shrink-0 cursor-pointer items-center justify-between gap-2 px-3 py-2 text-xs font-semibold transition-colors"
                      style={{
                        backgroundColor: active
                          ? 'var(--omt-primary-container)'
                          : 'transparent',
                        color: active
                          ? 'var(--omt-on-primary-container)'
                          : 'var(--omt-on-surface-variant)',
                        borderRadius: 'var(--omt-radius-control)',
                      }}
                    >
                      <span className="truncate">{cat.label}</span>
                      <span className="tabular-nums text-[11px] opacity-75">
                        {cat.count}
                      </span>
                    </button>
                  );
                })
              : appCategories.map((cat) => {
                  const active = appCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setAppCategory(cat.id)}
                      aria-pressed={active}
                      className="flex shrink-0 cursor-pointer items-center justify-between gap-2 px-3 py-2 text-xs font-semibold transition-colors"
                      style={{
                        backgroundColor: active
                          ? 'var(--omt-primary-container)'
                          : 'transparent',
                        color: active
                          ? 'var(--omt-on-primary-container)'
                          : 'var(--omt-on-surface-variant)',
                        borderRadius: 'var(--omt-radius-control)',
                      }}
                    >
                      <span className="truncate">{cat.label}</span>
                      {cat.count !== undefined ? (
                        <span className="tabular-nums text-[11px] opacity-75">
                          {cat.count}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
          </nav>

          {/* Store Showcase Content */}
          <div className="omt-scroll flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4 sm:p-5">
            {tab === 'widgets' ? (
              filteredWidgets.length === 0 ? (
                <div
                  className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center text-xs"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  <MagnifyingGlass
                    size={24}
                    className="opacity-45"
                    aria-hidden="true"
                  />
                  <p>{copy.emptySearch}</p>
                </div>
              ) : (
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {filteredWidgets.map((item) => {
                    const entry = WIDGET_REGISTRY[item.id];
                    if (!entry) return null;
                    const count = widgetCounts.get(item.id) ?? 0;
                    const chosenSize = selectedSizes[item.id] ?? item.defaultSize;
                    const isJustAdded = justAddedId === item.id;
                    const tagBadge = badgeLabel(item.badge);

                    return (
                      <li
                        key={item.id}
                        className="flex flex-col overflow-hidden transition-colors"
                        style={{
                          backgroundColor: 'var(--omt-surface)',
                          borderRadius: 'var(--omt-radius-card)',
                          border:
                            count > 0
                              ? '1px solid var(--omt-primary)'
                              : '1px solid var(--omt-outline-variant)',
                        }}
                      >
                        {/* Visual Miniature Preview Stage */}
                        <div className="relative">
                          <WidgetMiniaturePreview widgetId={item.id} />

                          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                            {count > 0 ? (
                              <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold shadow-sm"
                                style={{
                                  backgroundColor: 'var(--omt-primary)',
                                  color: 'var(--omt-on-primary)',
                                  borderRadius: 'var(--omt-radius-pill)',
                                }}
                              >
                                <Check size={10} weight="bold" aria-hidden="true" />
                                {copy.onDesktop}
                                {count > 1 ? ` ×${count}` : ''}
                              </span>
                            ) : tagBadge ? (
                              <span
                                className="px-2 py-0.5 text-[10px] font-semibold"
                                style={{
                                  backgroundColor: 'var(--omt-surface-high)',
                                  color: 'var(--omt-on-surface-variant)',
                                  borderRadius: 'var(--omt-radius-pill)',
                                  border: '1px solid var(--omt-outline-variant)',
                                }}
                              >
                                {tagBadge}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        {/* Store Card Body */}
                        <div className="flex flex-1 flex-col gap-3 p-4">
                          <div className="flex items-start gap-2.5">
                            <span
                              className="flex h-9 w-9 shrink-0 items-center justify-center"
                              style={{
                                backgroundColor: 'var(--omt-primary-container)',
                                color: 'var(--omt-on-primary-container)',
                                borderRadius: 'var(--omt-radius-control)',
                              }}
                            >
                              <WidgetCategoryIcon widgetId={item.id} size={18} />
                            </span>
                            <div className="flex min-w-0 flex-col">
                              <h3 className="truncate text-sm font-semibold">
                                {t(entry.titleKey)}
                              </h3>
                              <span
                                className="text-[11px] font-medium"
                                style={{ color: 'var(--omt-on-surface-variant)' }}
                              >
                                {pickLocaleText(resolvedLocale, item.tagline)}
                              </span>
                            </div>
                          </div>

                          <p
                            className="flex-1 text-xs leading-relaxed"
                            style={{ color: 'var(--omt-on-surface-variant)' }}
                          >
                            {pickLocaleText(resolvedLocale, item.description)}
                          </p>

                          {/* Per-Widget Size Picker + Store Action */}
                          <div
                            className="flex flex-wrap items-center justify-between gap-2 pt-2.5"
                            style={{
                              borderTop: '1px solid var(--omt-outline-variant)',
                            }}
                          >
                            <fieldset className="m-0 flex items-center gap-1 border-0 p-0">
                              <legend className="sr-only">
                                {`${t(entry.titleKey)} ${copy.sizeLabel}`}
                              </legend>
                              {item.sizes.map((sz) => {
                                const active = chosenSize === sz;
                                return (
                                  <button
                                    key={sz}
                                    type="button"
                                    onClick={() =>
                                      setSelectedSizes((prev) => ({
                                        ...prev,
                                        [item.id]: sz,
                                      }))
                                    }
                                    aria-pressed={active}
                                    className="tabular-nums inline-flex cursor-pointer items-center gap-1 px-2 py-1 text-[11px] font-semibold transition-colors"
                                    style={{
                                      backgroundColor: active
                                        ? 'var(--omt-secondary-container)'
                                        : 'transparent',
                                      color: active
                                        ? 'var(--omt-on-secondary-container)'
                                        : 'var(--omt-on-surface-variant)',
                                      borderRadius: 'var(--omt-radius-control)',
                                      border: active
                                        ? '1px solid var(--omt-outline)'
                                        : '1px solid transparent',
                                    }}
                                  >
                                    <SizeGridGlyph size={sz} />
                                    {sz}
                                  </button>
                                );
                              })}
                            </fieldset>

                            <div className="flex items-center gap-1.5">
                              {count > 0 ? (
                                <button
                                  type="button"
                                  onClick={() => removeDesktopWidgetsByType(item.id)}
                                  aria-label={`${copy.removeWidget} ${t(entry.titleKey)}`}
                                  title={copy.removeWidget}
                                  className="omt-interactive flex h-8 w-8 cursor-pointer items-center justify-center"
                                  style={{
                                    color: 'var(--omt-on-surface-variant)',
                                    borderRadius: 'var(--omt-radius-pill)',
                                    border: '1px solid var(--omt-outline-variant)',
                                  }}
                                >
                                  <Trash size={14} aria-hidden="true" />
                                </button>
                              ) : null}

                              <button
                                type="button"
                                onClick={() => handleInstallWidget(item)}
                                className="omt-m3-morph inline-flex cursor-pointer items-center gap-1 px-3.5 py-1.5 text-xs font-semibold transition-colors"
                                style={{
                                  backgroundColor: isJustAdded
                                    ? 'var(--omt-tertiary-container)'
                                    : count > 0
                                      ? 'var(--omt-primary-container)'
                                      : 'var(--omt-primary)',
                                  color: isJustAdded
                                    ? 'var(--omt-on-tertiary-container)'
                                    : count > 0
                                      ? 'var(--omt-on-primary-container)'
                                      : 'var(--omt-on-primary)',
                                  borderRadius: 'var(--omt-radius-pill)',
                                }}
                              >
                                {isJustAdded ? (
                                  <>
                                    <Check size={12} weight="bold" aria-hidden="true" />
                                    {copy.addedJustNow}
                                  </>
                                ) : (
                                  <>
                                    <Plus size={12} weight="bold" aria-hidden="true" />
                                    {count > 0 ? copy.addAnother : copy.getWidget}
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )
            ) : (
              /* APP ICON STORE + CUSTOM CREATOR */
              <div className="flex flex-col gap-5">
                {/* Custom App Creator Card (with live Squircle preview) */}
                {appCategory === 'all' || appCategory === 'custom' ? (
                  <form
                    onSubmit={handleAddCustomApp}
                    className="flex flex-col gap-3.5 p-4"
                    style={{
                      backgroundColor: 'var(--omt-surface)',
                      borderRadius: 'var(--omt-radius-card)',
                      border: '1px solid var(--omt-outline-variant)',
                    }}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="text-sm font-semibold">
                          {copy.customCardTitle}
                        </h3>
                        <p
                          className="text-xs"
                          style={{ color: 'var(--omt-on-surface-variant)' }}
                        >
                          {copy.customCardDesc}
                        </p>
                      </div>

                      {/* Live Squircle Preview */}
                      <div className="flex items-center gap-2.5 self-start sm:self-auto">
                        <span
                          aria-hidden="true"
                          className="flex h-11 w-11 items-center justify-center text-base font-semibold text-white shadow-md"
                          style={{
                            borderRadius: '30%',
                            background: `linear-gradient(155deg, ${appColor}f0 0%, ${appColor}b8 100%)`,
                          }}
                        >
                          {previewInitial}
                        </span>
                        <div className="flex flex-col">
                          <span className="max-w-28 truncate text-xs font-semibold">
                            {appTitle.trim() || copy.livePreview}
                          </span>
                          <span
                            className="max-w-28 truncate text-[10px]"
                            style={{ color: 'var(--omt-on-surface-variant)' }}
                          >
                            {appUrl.trim() || 'https://...'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <label className="flex flex-col gap-1 text-xs font-medium">
                        {t('quickLinks.titleLabel')}
                        <input
                          type="text"
                          value={appTitle}
                          onChange={(e) => setAppTitle(e.target.value)}
                          placeholder={t('quickLinks.titlePlaceholder')}
                          className="px-3 py-2 text-xs outline-none"
                          style={{
                            backgroundColor: 'var(--omt-surface-lowest)',
                            color: 'var(--omt-on-surface)',
                            borderRadius: 'var(--omt-radius-control)',
                            border: '1px solid var(--omt-outline-variant)',
                          }}
                        />
                      </label>

                      <label className="flex flex-col gap-1 text-xs font-medium">
                        {t('quickLinks.urlLabel')}
                        <input
                          type="text"
                          value={appUrl}
                          onChange={(e) => setAppUrl(e.target.value)}
                          placeholder={t('quickLinks.urlPlaceholder')}
                          className="px-3 py-2 text-xs outline-none"
                          style={{
                            backgroundColor: 'var(--omt-surface-lowest)',
                            color: 'var(--omt-on-surface)',
                            borderRadius: 'var(--omt-radius-control)',
                            border: '1px solid var(--omt-outline-variant)',
                          }}
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span
                          className="text-xs font-medium"
                          style={{ color: 'var(--omt-on-surface-variant)' }}
                        >
                          {t('desktop.appColor')}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {APP_ACCENTS.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => setAppColor(hex)}
                              aria-label={hex}
                              aria-pressed={appColor === hex}
                              className="h-6 w-6 cursor-pointer rounded-full transition-transform hover:scale-110"
                              style={{
                                backgroundColor: hex,
                                outline:
                                  appColor === hex
                                    ? '2px solid var(--omt-on-surface)'
                                    : 'none',
                                outlineOffset: '2px',
                              }}
                            />
                          ))}
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="omt-m3-morph inline-flex cursor-pointer items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--omt-primary)',
                          color: 'var(--omt-on-primary)',
                          borderRadius: 'var(--omt-radius-pill)',
                        }}
                      >
                        <Plus size={14} weight="bold" aria-hidden="true" />
                        {t('desktop.addAppBtn')}
                      </button>
                    </div>

                    {error ? (
                      <p
                        role="alert"
                        className="text-xs font-medium"
                        style={{ color: '#ef4444' }}
                      >
                        {error}
                      </p>
                    ) : null}
                  </form>
                ) : null}

                {/* Curated 1-Click App Icons Store */}
                {appCategory !== 'custom' ? (
                  filteredApps.length === 0 ? (
                    <div
                      className="flex flex-col items-center justify-center gap-2 py-8 text-center text-xs"
                      style={{ color: 'var(--omt-on-surface-variant)' }}
                    >
                      <MagnifyingGlass
                        size={22}
                        className="opacity-45"
                        aria-hidden="true"
                      />
                      <p>{copy.emptySearch}</p>
                    </div>
                  ) : (
                    <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {filteredApps.map((app) => {
                        const installed = installedAppByUrl.has(
                          normalizeUrlForCompare(app.url),
                        );
                        const initial = app.title.charAt(0).toUpperCase();
                        return (
                          <li
                            key={app.id}
                            className="flex items-center justify-between gap-3 p-3"
                            style={{
                              backgroundColor: 'var(--omt-surface)',
                              borderRadius: 'var(--omt-radius-control)',
                              border: installed
                                ? '1px solid var(--omt-primary)'
                                : '1px solid var(--omt-outline-variant)',
                            }}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                aria-hidden="true"
                                className="flex h-10 w-10 shrink-0 items-center justify-center text-sm font-semibold text-white shadow-sm"
                                style={{
                                  borderRadius: '30%',
                                  background: `linear-gradient(155deg, ${app.accentColor}f0 0%, ${app.accentColor}b8 100%)`,
                                }}
                              >
                                {initial}
                              </span>
                              <div className="flex min-w-0 flex-col">
                                <span className="truncate text-sm font-semibold">
                                  {app.title}
                                </span>
                                <span
                                  className="truncate text-[11px]"
                                  style={{ color: 'var(--omt-on-surface-variant)' }}
                                >
                                  {pickLocaleText(resolvedLocale, app.description)}
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleToggleCuratedApp(app)}
                              aria-pressed={installed}
                              className="omt-m3-morph inline-flex shrink-0 cursor-pointer items-center gap-1 px-3 py-1.5 text-xs font-semibold"
                              style={{
                                backgroundColor: installed
                                  ? 'var(--omt-secondary-container)'
                                  : 'var(--omt-primary-container)',
                                color: installed
                                  ? 'var(--omt-on-secondary-container)'
                                  : 'var(--omt-on-primary-container)',
                                borderRadius: 'var(--omt-radius-pill)',
                              }}
                            >
                              {installed ? (
                                <>
                                  <Check size={12} weight="bold" aria-hidden="true" />
                                  {copy.addedAppBadge}
                                </>
                              ) : (
                                <>
                                  <Plus size={12} weight="bold" aria-hidden="true" />
                                  {copy.getWidget}
                                </>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )
                ) : null}
              </div>
            )}
          </div>
        </div>

        {/* Storefront Footer */}
        <footer
          className="flex items-center justify-between gap-2 px-5 py-3 sm:px-6"
          style={{
            borderTop: '1px solid var(--omt-outline-variant)',
            backgroundColor: 'var(--omt-surface-low)',
          }}
        >
          <span
            className="text-[11px]"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {copy.installedCount.replace('{count}', String(desktopItems.length))}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="omt-m3-morph cursor-pointer px-4 py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--omt-primary)',
              color: 'var(--omt-on-primary)',
              borderRadius: 'var(--omt-radius-pill)',
            }}
          >
            {copy.doneBtn}
          </button>
        </footer>
      </div>
    </div>
  );
}
