import { ArrowUpRight, BookmarksSimple, LockKeyOpen } from '@phosphor-icons/react';
import { useCallback, useEffect, useId, useState } from 'react';
import { WidgetShell } from '@/components/WidgetShell';
import { useI18n } from '@/i18n/use-i18n';
import { Badge, Button, Input, Surface } from '@/ui';
import {
  type BrowserBookmarkEntry,
  fetchBrowserBookmarks,
  hasOptionalPermission,
  requestOptionalPermission,
} from '@/utils/browser-permissions';

export default function BookmarksWidget() {
  const { t } = useI18n('widgets');
  const headingId = useId();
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
      ariaLabelledBy={headingId}
      header={
        <div className="flex min-w-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <BookmarksSimple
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
              {t('bookmarks.title')}
            </h2>
          </div>

          {granted && entries.length > 0 ? (
            <Badge tone="secondary" size="sm" className="omt-hide-narrow tabular-nums">
              {entries.length}
            </Badge>
          ) : null}
        </div>
      }
    >
      {!granted ? (
        <Surface
          variant="default"
          rounded="control"
          className="flex min-w-0 flex-col items-start gap-2.5 p-3.5"
        >
          <p className="text-sm font-medium">{t('bookmarks.grantTitle')}</p>
          <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
            {unavailable ? t('bookmarks.unavailable') : t('bookmarks.grantDesc')}
          </p>
          <Button
            variant="primary"
            size="sm"
            pill
            onClick={() => void handleGrant()}
            className="font-semibold"
          >
            <LockKeyOpen size={14} aria-hidden="true" />
            {t('bookmarks.grantBtn')}
          </Button>
        </Surface>
      ) : (
        <>
          <Input
            type="text"
            size="sm"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={t('bookmarks.searchPlaceholder')}
            aria-label={t('bookmarks.searchPlaceholder')}
          />

          {filtered.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
              {t('bookmarks.empty')}
            </p>
          ) : (
            <ul className="omt-bm-grid min-w-0">
              {filtered.map((item) => (
                <li key={item.id} className="min-w-0">
                  <a
                    href={item.url}
                    className="omt-interactive omt-focus-ring flex min-w-0 items-center justify-between gap-2 px-2.5 py-2 text-xs no-underline"
                    style={{
                      backgroundColor: 'var(--omt-surface)',
                      color: 'var(--omt-on-surface)',
                      borderRadius: 'var(--omt-radius-control)',
                    }}
                  >
                    <span className="min-w-0 truncate font-medium">{item.title}</span>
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
