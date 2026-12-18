import {
  Globe,
  Layout,
  MagnifyingGlass,
  Sparkle,
  Storefront,
  X,
} from '@phosphor-icons/react';
import { lazy, Suspense, useId, useMemo, useState } from 'react';
import { StoreCategoryRail } from '@/components/store/StoreCategoryRail';
import { WidgetStoreTab } from '@/components/store/WidgetStoreTab';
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
import { Badge, Button, Dialog, IconButton, SegmentedControl } from '@/ui';
import { WIDGET_REGISTRY } from '@/widgets/registry';

const LazyOnlineMarketTab = lazy(() =>
  import('@/components/store/OnlineMarketTab').then((m) => ({
    default: m.OnlineMarketTab,
  })),
);
const LazyAppStoreTab = lazy(() =>
  import('@/components/store/AppStoreTab').then((m) => ({
    default: m.AppStoreTab,
  })),
);

interface WidgetGalleryModalProps {
  onClose: () => void;
  initialTab?: 'widgets' | 'online' | 'app';
}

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
  const { t, resolvedLocale } = useI18n(['store', 'widgets']);
  const titleId = useId();
  const copy = STORE_COPY[resolvedLocale];

  const desktopItems = useSettingsStore((s) => s.layout.desktopItems);
  const addDesktopApp = useSettingsStore((s) => s.addDesktopApp);
  const addDesktopWidget = useSettingsStore((s) => s.addDesktopWidget);
  const addOnlineDesktopWidget = useSettingsStore((s) => s.addOnlineDesktopWidget);
  const removeDesktopItem = useSettingsStore((s) => s.removeDesktopItem);
  const removeDesktopWidgetsByType = useSettingsStore(
    (s) => s.removeDesktopWidgetsByType,
  );

  const [tab, setTab] = useState<'widgets' | 'online' | 'app'>(initialTab);
  const [search, setSearch] = useState('');
  const [widgetCategory, setWidgetCategory] = useState<WidgetStoreCategory>('all');
  const [appCategory, setAppCategory] = useState<AppStoreCategory>('all');
  const [selectedSizes, setSelectedSizes] = useState<
    Partial<Record<WidgetId, WidgetTileSize>>
  >({});
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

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

  const installedAppUrlSet = useMemo(
    () => new Set(installedAppByUrl.keys()),
    [installedAppByUrl],
  );

  const needle = search.trim().toLowerCase();

  const filteredWidgets = useMemo(() => {
    return WIDGET_STORE_ITEMS.filter((item) => {
      if (widgetCategory !== 'all' && item.category !== widgetCategory) return false;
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
      if (appCategory !== 'all' && app.category !== appCategory) return false;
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

  const countW = (cat: WidgetStoreCategory) =>
    WIDGET_STORE_ITEMS.filter((w) => w.category === cat).length;
  const widgetCategories: Array<{
    id: WidgetStoreCategory;
    label: string;
    count: number;
  }> = [
    { id: 'all', label: copy.catAll, count: WIDGET_STORE_ITEMS.length },
    { id: 'productivity', label: copy.catProductivity, count: countW('productivity') },
    { id: 'time', label: copy.catTime, count: countW('time') },
    { id: 'navigation', label: copy.catNavigation, count: countW('navigation') },
  ];

  const countA = (cat: AppStoreCategory) =>
    CURATED_APPS.filter((a) => a.category === cat).length;
  const appCategories: Array<{ id: AppStoreCategory; label: string; count?: number }> =
    [
      { id: 'all', label: copy.appCatAll, count: CURATED_APPS.length },
      { id: 'developer', label: copy.appCatDeveloper, count: countA('developer') },
      { id: 'ai', label: copy.appCatAi, count: countA('ai') },
      { id: 'media', label: copy.appCatMedia, count: countA('media') },
      { id: 'custom', label: copy.appCatCustom },
    ];

  const tabOptions = [
    {
      value: 'widgets' as const,
      label: (
        <span className="inline-flex items-center gap-1.5">
          <Layout size={14} weight="duotone" aria-hidden="true" />
          {t('desktop.tabWidgets')}
        </span>
      ),
    },
    {
      value: 'online' as const,
      label: (
        <span className="inline-flex items-center gap-1.5">
          <Globe size={14} weight="duotone" aria-hidden="true" />
          {resolvedLocale === 'zh-CN' ? '线上市场' : 'Online'}
        </span>
      ),
    },
    {
      value: 'app' as const,
      label: (
        <span className="inline-flex items-center gap-1.5">
          <Sparkle size={14} weight="duotone" aria-hidden="true" />
          {t('desktop.tabApp')}
        </span>
      ),
    },
  ];

  return (
    <Dialog
      open
      onClose={onClose}
      ariaLabelledBy={titleId}
      maxWidthClassName="max-w-4xl"
      className="h-[min(86dvh,700px)]"
    >
      <header
        className="flex shrink-0 flex-col gap-3 px-5 pt-5 pb-4 sm:px-6"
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
                  id={titleId}
                  className="text-base font-semibold tracking-tight sm:text-lg"
                >
                  {t('desktop.galleryTitle')}
                </h2>
                <Badge tone="secondary" className="tabular-nums">
                  {copy.installedCount.replace('{count}', String(desktopItems.length))}
                </Badge>
              </div>
              <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
                {copy.storeSubtitle}
              </p>
            </div>
          </div>

          <IconButton
            onClick={onClose}
            aria-label={t('desktop.closeGallery')}
            size="sm"
            pill
          >
            <X size={16} weight="bold" aria-hidden="true" />
          </IconButton>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <SegmentedControl
            options={tabOptions}
            value={tab}
            onChange={(nextTab) => {
              setTab(nextTab);
              setSearch('');
            }}
            ariaLabel={t('desktop.galleryTitle')}
            size="md"
            className="shrink-0 sm:w-80"
            fullWidth
          />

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
              <IconButton
                onClick={() => setSearch('')}
                aria-label="Clear search"
                size="sm"
                pill
                className="h-5 w-5"
              >
                <X size={12} weight="bold" aria-hidden="true" />
              </IconButton>
            ) : null}
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {tab === 'widgets' ? (
          <StoreCategoryRail
            categories={widgetCategories}
            activeId={widgetCategory}
            onSelect={setWidgetCategory}
          />
        ) : tab === 'app' ? (
          <StoreCategoryRail
            categories={appCategories}
            activeId={appCategory}
            onSelect={setAppCategory}
          />
        ) : null}

        <div className="omt-scroll flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4 sm:p-5">
          {tab === 'widgets' ? (
            <WidgetStoreTab
              items={filteredWidgets}
              widgetCounts={widgetCounts}
              selectedSizes={selectedSizes}
              justAddedId={justAddedId}
              onSelectSize={(id, sz) =>
                setSelectedSizes((prev) => ({ ...prev, [id]: sz }))
              }
              onInstallWidget={handleInstallWidget}
              onRemoveWidgetType={removeDesktopWidgetsByType}
            />
          ) : tab === 'online' ? (
            <Suspense fallback={null}>
              <LazyOnlineMarketTab
                search={search}
                justAddedId={justAddedId}
                onInstallOnline={(manifest, sz) => {
                  addOnlineDesktopWidget(manifest, sz);
                  flashAdded(manifest.id);
                }}
              />
            </Suspense>
          ) : (
            <Suspense fallback={null}>
              <LazyAppStoreTab
                appCategory={appCategory}
                apps={filteredApps}
                installedUrls={installedAppUrlSet}
                normalizeUrl={normalizeUrlForCompare}
                onToggleCuratedApp={handleToggleCuratedApp}
                onAddCustomApp={addDesktopApp}
                onCloseModal={onClose}
              />
            </Suspense>
          )}
        </div>
      </div>

      <footer
        className="flex shrink-0 items-center justify-between gap-2 px-5 py-3 sm:px-6"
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
        <Button variant="primary" size="sm" pill onClick={onClose}>
          {copy.doneBtn}
        </Button>
      </footer>
    </Dialog>
  );
}
