import { ArrowUpRight, BookmarksSimple, LockKeyOpen } from '@phosphor-icons/react';
import { useCallback, useEffect, useState } from 'react';
import { WidgetShell } from '@/components/WidgetShell';
import { useI18n } from '@/i18n/use-i18n';
import {
  type BrowserBookmarkEntry,
  fetchBrowserBookmarks,
  hasOptionalPermission,
  requestOptionalPermission,
} from '@/utils/browser-permissions';

export default function BookmarksWidget() {
  const { t } = useI18n();
  const [granted, setGranted] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [entries, setEntries] = useState<BrowserBookmarkEntry[]>([]);
  const [filter, setFilter] = useState('');

  const loadBookmarks = useCallback(async () => {
    const ok = await hasOptionalPermission('bookmarks');
    setGranted(ok);
    if (ok) {
      const list = await fetchBrowserBookmarks();
      setEntries(list);
    }
  }, []);

  useEffect(() => {
    void loadBookmarks();
  }, [loadBookmarks]);

  const handleGrant = async () => {
    const ok = await requestOptionalPermission('bookmarks');
    if (ok) {
      setGranted(true);
      setUnavailable(false);
      setEntries(await fetchBrowserBookmarks());
    } else {
      setUnavailable(true);
    }
  };

  const filtered = filter.trim()
    ? entries.filter(
        (b) =>
          b.title.toLowerCase().includes(filter.toLowerCase()) ||
          b.url.toLowerCase().includes(filter.toLowerCase()),
      )
    : entries.slice(0, 16);

  return (
    <WidgetShell
      ariaLabelledBy="omt-bookmarks-heading"
      header={
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookmarksSimple
              size={18}
              weight="duotone"
              aria-hidden="true"
              style={{ color: 'var(--omt-primary)' }}
            />
            <h2
              id="omt-bookmarks-heading"
              className="text-base font-semibold tracking-tight"
            >
              {t('bookmarks.title')}
            </h2>
          </div>
        </div>
      }
    >
      {!granted ? (
        <div
          className="flex flex-col items-start gap-2.5 p-4"
          style={{
            backgroundColor: 'var(--omt-surface)',
            borderRadius: 'var(--omt-radius-control)',
          }}
        >
          <p className="text-sm font-medium">{t('bookmarks.grantTitle')}</p>
          <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
            {unavailable ? t('bookmarks.unavailable') : t('bookmarks.grantDesc')}
          </p>
          <button
            type="button"
            onClick={() => void handleGrant()}
            className="omt-m3-morph inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--omt-primary)',
              color: 'var(--omt-on-primary)',
              borderRadius: 'var(--omt-radius-pill)',
            }}
          >
            <LockKeyOpen size={14} aria-hidden="true" />
            {t('bookmarks.grantBtn')}
          </button>
        </div>
      ) : (
        <>
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={t('bookmarks.searchPlaceholder')}
            aria-label={t('bookmarks.searchPlaceholder')}
            className="px-3 py-1.5 text-xs outline-none"
            style={{
              backgroundColor: 'var(--omt-surface)',
              color: 'var(--omt-on-surface)',
              borderRadius: 'var(--omt-radius-control)',
              border: '1px solid var(--omt-outline-variant)',
            }}
          />

          {filtered.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
              {t('bookmarks.empty')}
            </p>
          ) : (
            <ul className="omt-bm-grid">
              {filtered.map((item) => (
                <li key={item.id}>
                  <a
                    href={item.url}
                    className="omt-interactive flex items-center justify-between gap-2 px-3 py-2 text-xs no-underline"
                    style={{
                      backgroundColor: 'var(--omt-surface)',
                      color: 'var(--omt-on-surface)',
                      borderRadius: 'var(--omt-radius-control)',
                    }}
                  >
                    <span className="truncate font-medium">{item.title}</span>
                    <ArrowUpRight
                      size={13}
                      aria-hidden="true"
                      className="shrink-0 opacity-60"
                    />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </WidgetShell>
  );
}
