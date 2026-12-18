import { lazy, Suspense, useId, useMemo, useState } from 'react';
import { StoreCategoryRail } from '@/components/store/StoreCategoryRail';
import {
  type GalleryTab,
  WidgetGalleryHeader,
} from '@/components/store/WidgetGalleryHeader';
import { WidgetStoreTab } from '@/components/store/WidgetStoreTab';
import {
  type AppStoreCategory,
  CURATED_APPS,
  type CuratedAppItem,
  pickLocaleText,
  STORE_COPY,
} from '@/components/widget-store-catalog';
import { useI18n } from '@/i18n/use-i18n';
import type { WidgetCategory } from '@/marketplace/registry-schema';
import type { WidgetTileSize } from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Button, Dialog } from '@/ui';
import {
  CORE_BLUEPRINTS,
  deleteCustomDeclarativeSpec,
  loadCustomDeclarativeSpecs,
} from '@/widgets/declarative/core-blueprints';
import {
  type DeclarativeWidgetSpec,
  resolveLocaleText,
} from '@/widgets/declarative/schema';

const LazyOnlineMarketTab = lazy(() =>
  import('@/components/store/OnlineMarketTab').then((m) => ({
    default: m.OnlineMarketTab,
  })),
);
const LazyEcosystemImportTab = lazy(() =>
  import('@/components/store/EcosystemImportTab').then((m) => ({
    default: m.EcosystemImportTab,
  })),
);
const LazyAppStoreTab = lazy(() =>
  import('@/components/store/AppStoreTab').then((m) => ({ default: m.AppStoreTab })),
);
const LazyDeclarativeEditorModal = lazy(() =>
  import('@/components/store/DeclarativeEditorModal').then((m) => ({
    default: m.DeclarativeEditorModal,
  })),
);

interface WidgetGalleryModalProps {
  onClose: () => void;
  initialTab?: GalleryTab;
}

function normalizeUrl(raw: string): string {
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
  const isZh = resolvedLocale === 'zh-CN';
  const titleId = useId();
  const copy = STORE_COPY[resolvedLocale];

  const desktopItems = useSettingsStore((s) => s.layout.desktopItems);
  const addDesktopApp = useSettingsStore((s) => s.addDesktopApp);
  const addDeclarativeWidget = useSettingsStore((s) => s.addDeclarativeWidget);
  const addSandboxJsWidget = useSettingsStore((s) => s.addSandboxJsWidget);
  const removeDesktopItem = useSettingsStore((s) => s.removeDesktopItem);

  const [tab, setTab] = useState<GalleryTab>(initialTab);
  const [search, setSearch] = useState('');
  const [widgetCategory, setWidgetCategory] = useState<'all' | WidgetCategory>('all');
  const [appCategory, setAppCategory] = useState<AppStoreCategory>('all');
  const [selectedSizes, setSelectedSizes] = useState<Record<string, WidgetTileSize>>(
    {},
  );
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [customRev, setCustomRev] = useState(0);
  const [editor, setEditor] = useState<{ open: boolean; spec?: DeclarativeWidgetSpec }>(
    {
      open: false,
    },
  );

  const customSpecs = useMemo(() => {
    void customRev;
    return loadCustomDeclarativeSpecs();
  }, [customRev]);
  const customIds = useMemo(() => new Set(customSpecs.map((s) => s.id)), [customSpecs]);
  const allSpecs = useMemo(() => [...customSpecs, ...CORE_BLUEPRINTS], [customSpecs]);

  const widgetCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of desktopItems) {
      if (item.kind === 'declarative') {
        counts.set(item.widgetId, (counts.get(item.widgetId) ?? 0) + 1);
      }
    }
    return counts;
  }, [desktopItems]);

  const installedAppByUrl = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of desktopItems) {
      if (item.kind === 'app') map.set(normalizeUrl(item.url), item.id);
    }
    return map;
  }, [desktopItems]);

  const installedUrls = useMemo(
    () => new Set(installedAppByUrl.keys()),
    [installedAppByUrl],
  );
  const needle = search.trim().toLowerCase();

  const filteredSpecs = useMemo(
    () =>
      allSpecs.filter((spec) => {
        if (widgetCategory !== 'all' && spec.category !== widgetCategory) return false;
        if (!needle) return true;
        const title = resolveLocaleText(
          spec.name,
          resolvedLocale,
          spec.id,
        ).toLowerCase();
        const desc = resolveLocaleText(
          spec.description,
          resolvedLocale,
          '',
        ).toLowerCase();
        return (
          title.includes(needle) || desc.includes(needle) || spec.id.includes(needle)
        );
      }),
    [allSpecs, widgetCategory, needle, resolvedLocale],
  );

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
    window.setTimeout(() => setJustAddedId((c) => (c === id ? null : c)), 1200);
  };

  const installDeclarative = (
    spec: DeclarativeWidgetSpec,
    size?: WidgetTileSize,
    src: 'builtin' | 'registry' | 'custom' = 'builtin',
  ) => {
    addDeclarativeWidget(spec.id, size ?? spec.defaultSize, undefined, {
      source: customIds.has(spec.id) ? 'custom' : src,
      title: resolveLocaleText(spec.name, resolvedLocale, spec.id),
      surfaceStyle: spec.surfaceStyle,
    });
    flashAdded(spec.id);
  };

  const toggleApp = (app: CuratedAppItem) => {
    const existing = installedAppByUrl.get(normalizeUrl(app.url));
    if (existing) return removeDesktopItem(existing);
    if (addDesktopApp(app.title, app.url, app.accentColor).ok) flashAdded(app.id);
  };

  const widgetCats: Array<{
    id: 'all' | WidgetCategory;
    label: string;
    count: number;
  }> = [
    { id: 'all', label: copy.catAll, count: allSpecs.length },
    {
      id: 'productivity',
      label: copy.catProductivity,
      count: allSpecs.filter((s) => s.category === 'productivity').length,
    },
    {
      id: 'time',
      label: copy.catTime,
      count: allSpecs.filter((s) => s.category === 'time').length,
    },
    {
      id: 'reading',
      label: isZh ? '阅读' : 'Reading',
      count: allSpecs.filter((s) => s.category === 'reading').length,
    },
  ];

  const appCats: Array<{ id: AppStoreCategory; label: string; count?: number }> = [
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

  const installedLabel = copy.installedCount.replace(
    '{count}',
    String(desktopItems.length),
  );

  return (
    <>
      <Dialog
        open
        onClose={onClose}
        ariaLabelledBy={titleId}
        maxWidthClassName="max-w-5xl"
        className="h-[min(86dvh,720px)]"
      >
        <WidgetGalleryHeader
          titleId={titleId}
          title={t('desktop.galleryTitle')}
          subtitle={copy.storeSubtitle}
          installedLabel={installedLabel}
          closeLabel={t('desktop.closeGallery')}
          tabWidgetsLabel={t('desktop.tabWidgets')}
          tabAppLabel={t('desktop.tabApp')}
          searchPlaceholder={tab === 'app' ? copy.searchApps : copy.searchWidgets}
          isZh={isZh}
          tab={tab}
          search={search}
          onChangeTab={(next) => {
            setTab(next);
            setSearch('');
          }}
          onChangeSearch={setSearch}
          onOpenEditor={() => setEditor({ open: true })}
          onClose={onClose}
        />

        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {tab === 'widgets' ? (
            <StoreCategoryRail
              categories={widgetCats}
              activeId={widgetCategory}
              onSelect={setWidgetCategory}
            />
          ) : tab === 'app' ? (
            <StoreCategoryRail
              categories={appCats}
              activeId={appCategory}
              onSelect={setAppCategory}
            />
          ) : null}

          <div className="omt-scroll flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4 sm:p-5">
            {tab === 'widgets' ? (
              <WidgetStoreTab
                specs={filteredSpecs}
                customIds={customIds}
                widgetCounts={widgetCounts}
                selectedSizes={selectedSizes}
                justAddedId={justAddedId}
                onSelectSize={(id, sz) =>
                  setSelectedSizes((prev) => ({ ...prev, [id]: sz }))
                }
                onInstallSpec={(spec, sz) => installDeclarative(spec, sz, 'builtin')}
                onEditSpec={(spec) => setEditor({ open: true, spec })}
                onDeleteCustomSpec={(id) => {
                  deleteCustomDeclarativeSpec(id);
                  setCustomRev((r) => r + 1);
                }}
              />
            ) : tab === 'online' ? (
              <Suspense fallback={null}>
                <LazyOnlineMarketTab
                  search={search}
                  justAddedId={justAddedId}
                  onInstallDeclarative={(spec, sz) =>
                    installDeclarative(spec, sz, 'registry')
                  }
                  onInstallOnline={(manifest, sz) => {
                    addSandboxJsWidget(manifest, sz);
                    flashAdded(manifest.id);
                  }}
                  onEditSpec={(spec) => setEditor({ open: true, spec })}
                />
              </Suspense>
            ) : tab === 'import' ? (
              <Suspense fallback={null}>
                <LazyEcosystemImportTab
                  onInstallDeclarative={(spec, sz) => {
                    setCustomRev((r) => r + 1);
                    installDeclarative(spec, sz, 'custom');
                  }}
                />
              </Suspense>
            ) : (
              <Suspense fallback={null}>
                <LazyAppStoreTab
                  appCategory={appCategory}
                  apps={filteredApps}
                  installedUrls={installedUrls}
                  normalizeUrl={normalizeUrl}
                  onToggleCuratedApp={toggleApp}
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
            {installedLabel}
          </span>
          <Button variant="primary" size="sm" pill onClick={onClose}>
            {copy.doneBtn}
          </Button>
        </footer>
      </Dialog>

      {editor.open ? (
        <Suspense fallback={null}>
          <LazyDeclarativeEditorModal
            open
            initialSpec={editor.spec}
            onClose={() => setEditor({ open: false })}
            onSavedAndInstall={(spec, sz) => {
              setCustomRev((r) => r + 1);
              installDeclarative(spec, sz, 'custom');
            }}
          />
        </Suspense>
      ) : null}
    </>
  );
}
