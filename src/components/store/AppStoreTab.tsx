import { Check, MagnifyingGlass, Plus } from '@phosphor-icons/react';
import { CustomAppForm } from '@/components/store/CustomAppForm';
import {
  type AppStoreCategory,
  type CuratedAppItem,
  pickLocaleText,
  STORE_COPY,
} from '@/components/widget-store-catalog';
import { useI18n } from '@/i18n/use-i18n';
import { Button, Surface } from '@/ui';

export interface AppStoreTabProps {
  appCategory: AppStoreCategory;
  apps: readonly CuratedAppItem[];
  installedUrls: ReadonlySet<string>;
  normalizeUrl: (raw: string) => string;
  onToggleCuratedApp: (app: CuratedAppItem) => void;
  onAddCustomApp: (
    title: string,
    url: string,
    accentColor: string,
  ) => { ok: boolean; error?: string };
  onCloseModal: () => void;
}

export function AppStoreTab({
  appCategory,
  apps,
  installedUrls,
  normalizeUrl,
  onToggleCuratedApp,
  onAddCustomApp,
  onCloseModal,
}: AppStoreTabProps) {
  const { resolvedLocale } = useI18n('store');
  const copy = STORE_COPY[resolvedLocale];

  return (
    <div className="flex flex-col gap-5">
      {appCategory === 'all' || appCategory === 'custom' ? (
        <CustomAppForm onAddApp={onAddCustomApp} onAdded={onCloseModal} />
      ) : null}

      {appCategory !== 'custom' ? (
        apps.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center gap-2 py-8 text-center text-xs"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            <MagnifyingGlass size={22} className="opacity-45" aria-hidden="true" />
            <p>{copy.emptySearch}</p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {apps.map((app) => {
              const installed = installedUrls.has(normalizeUrl(app.url));
              const initial = app.title.charAt(0).toUpperCase();
              return (
                <li key={app.id}>
                  <Surface
                    variant="default"
                    rounded="control"
                    className="flex items-center justify-between gap-3 p-3"
                    style={{
                      borderColor: installed
                        ? 'var(--omt-primary)'
                        : 'var(--omt-outline-variant)',
                    }}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center text-sm font-semibold"
                        style={{
                          borderRadius: 'var(--omt-radius-app-icon)',
                          backgroundColor: `color-mix(in srgb, ${app.accentColor} 20%, var(--omt-surface-high))`,
                          border: `1px solid color-mix(in srgb, ${app.accentColor} 45%, var(--omt-outline-variant))`,
                          color: 'var(--omt-on-surface)',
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

                    <Button
                      variant={installed ? 'secondary' : 'tonal'}
                      size="sm"
                      pill
                      aria-pressed={installed}
                      onClick={() => onToggleCuratedApp(app)}
                      className="shrink-0"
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
                    </Button>
                  </Surface>
                </li>
              );
            })}
          </ul>
        )
      ) : null}
    </div>
  );
}
