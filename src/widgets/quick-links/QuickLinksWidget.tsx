import {
  ArrowUpRight,
  BookmarksSimple,
  Globe,
  PencilSimple,
  Plus,
  Trash,
  X,
} from '@phosphor-icons/react';
import { type FormEvent, useState } from 'react';
import { WidgetShell } from '@/components/WidgetShell';
import { useI18n } from '@/i18n/use-i18n';
import type { QuickLinkItem } from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';
import {
  fetchBrowserBookmarks,
  fetchTopSites,
  getExtensionFaviconUrl,
  requestOptionalPermission,
} from '@/utils/browser-permissions';

function extractHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function QuickLinksWidget() {
  const { t } = useI18n();
  const quickLinks = useSettingsStore((s) => s.quickLinks);
  const groups = useSettingsStore((s) => s.quickLinkGroups);
  const useFavicons = useSettingsStore((s) => s.layout.useFavicons);
  const addQuickLink = useSettingsStore((s) => s.addQuickLink);
  const updateQuickLink = useSettingsStore((s) => s.updateQuickLink);
  const removeQuickLink = useSettingsStore((s) => s.removeQuickLink);
  const reorderQuickLinks = useSettingsStore((s) => s.reorderQuickLinks);
  const addQuickLinkGroup = useSettingsStore((s) => s.addQuickLinkGroup);
  const removeQuickLinkGroup = useSettingsStore((s) => s.removeQuickLinkGroup);
  const importQuickLinksBatch = useSettingsStore((s) => s.importQuickLinksBatch);
  const setUseFavicons = useSettingsStore((s) => s.setUseFavicons);

  const [activeGroup, setActiveGroup] = useState<string>('all');
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [groupId, setGroupId] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const visibleLinks =
    activeGroup === 'all'
      ? quickLinks
      : quickLinks.filter((item) => item.groupId === activeGroup);

  const openAddForm = () => {
    setEditingId(null);
    setTitle('');
    setUrl('');
    setGroupId(activeGroup === 'all' ? '' : activeGroup);
    setFormError(null);
    setIsAdding((prev) => !prev);
  };

  const openEditForm = (item: QuickLinkItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setUrl(item.url);
    setGroupId(item.groupId ?? '');
    setFormError(null);
    setIsAdding(true);
  };

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const res = editingId
      ? updateQuickLink(editingId, title, url, groupId || undefined)
      : addQuickLink(title, url, groupId || undefined);
    if (!res.ok) {
      setFormError(res.error ?? 'Invalid link');
      return;
    }
    setTitle('');
    setUrl('');
    setGroupId('');
    setEditingId(null);
    setFormError(null);
    setIsAdding(false);
  };

  const handleAddGroup = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newGroupName.trim()) return;
    addQuickLinkGroup(newGroupName);
    setNewGroupName('');
  };

  const handleImportBrowserLinks = async () => {
    setStatusMsg(null);
    const grantedBookmarks = await requestOptionalPermission('bookmarks');
    if (grantedBookmarks) {
      const entries = await fetchBrowserBookmarks();
      const added = importQuickLinksBatch(entries.slice(0, 12));
      setStatusMsg(t('quickLinks.importDone', { count: added }));
      return;
    }
    const grantedTopSites = await requestOptionalPermission('topSites');
    if (grantedTopSites) {
      const sites = await fetchTopSites();
      const added = importQuickLinksBatch(sites.slice(0, 12));
      setStatusMsg(t('quickLinks.importDone', { count: added }));
      return;
    }
    setStatusMsg(t('quickLinks.importUnavailable'));
  };

  const handleToggleFavicons = async () => {
    if (useFavicons) {
      setUseFavicons(false);
      return;
    }
    const granted = await requestOptionalPermission('favicon');
    if (granted) {
      setUseFavicons(true);
    } else {
      setStatusMsg(t('quickLinks.importUnavailable'));
    }
  };

  return (
    <WidgetShell
      ariaLabelledBy="omt-quicklinks-heading"
      header={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="omt-quicklinks-heading"
            className="text-base font-semibold tracking-tight"
            style={{ color: 'var(--omt-on-surface)' }}
          >
            {t('quickLinks.title')}
          </h2>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleToggleFavicons()}
              className="omt-m3-morph inline-flex cursor-pointer items-center gap-1 px-2.5 py-1.5 text-xs font-medium"
              style={{
                backgroundColor: useFavicons
                  ? 'var(--omt-tertiary-container)'
                  : 'var(--omt-secondary-container)',
                color: useFavicons
                  ? 'var(--omt-on-tertiary-container)'
                  : 'var(--omt-on-secondary-container)',
                borderRadius: 'var(--omt-radius-pill)',
              }}
            >
              <Globe size={13} aria-hidden="true" />
              {useFavicons
                ? t('quickLinks.faviconsEnabled')
                : t('quickLinks.enableFavicons')}
            </button>

            <button
              type="button"
              onClick={() => void handleImportBrowserLinks()}
              className="omt-m3-morph inline-flex cursor-pointer items-center gap-1 px-2.5 py-1.5 text-xs font-medium"
              style={{
                backgroundColor: 'var(--omt-secondary-container)',
                color: 'var(--omt-on-secondary-container)',
                borderRadius: 'var(--omt-radius-pill)',
              }}
            >
              <BookmarksSimple size={13} aria-hidden="true" />
              {t('quickLinks.importBookmarks')}
            </button>

            <button
              type="button"
              onClick={openAddForm}
              className="omt-m3-morph inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: isAdding
                  ? 'var(--omt-secondary-container)'
                  : 'var(--omt-primary-container)',
                color: isAdding
                  ? 'var(--omt-on-secondary-container)'
                  : 'var(--omt-on-primary-container)',
                borderRadius: 'var(--omt-radius-pill)',
              }}
            >
              {isAdding ? (
                <>
                  <X size={14} weight="bold" aria-hidden="true" />
                  {t('quickLinks.cancel')}
                </>
              ) : (
                <>
                  <Plus size={14} weight="bold" aria-hidden="true" />
                  {t('quickLinks.add')}
                </>
              )}
            </button>
          </div>
        </div>
      }
    >
      {/* Group filter tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setActiveGroup('all')}
          aria-pressed={activeGroup === 'all'}
          className="cursor-pointer px-2.5 py-1 text-xs font-medium transition-colors"
          style={{
            backgroundColor:
              activeGroup === 'all'
                ? 'var(--omt-primary-container)'
                : 'var(--omt-surface)',
            color:
              activeGroup === 'all'
                ? 'var(--omt-on-primary-container)'
                : 'var(--omt-on-surface-variant)',
            borderRadius: 'var(--omt-radius-pill)',
          }}
        >
          {t('quickLinks.allGroup')} ({quickLinks.length})
        </button>

        {groups.map((group) => (
          <div
            key={group.id}
            className="inline-flex items-center overflow-hidden"
            style={{
              backgroundColor:
                activeGroup === group.id
                  ? 'var(--omt-primary-container)'
                  : 'var(--omt-surface)',
              color:
                activeGroup === group.id
                  ? 'var(--omt-on-primary-container)'
                  : 'var(--omt-on-surface-variant)',
              borderRadius: 'var(--omt-radius-pill)',
            }}
          >
            <button
              type="button"
              onClick={() => setActiveGroup(group.id)}
              aria-pressed={activeGroup === group.id}
              className="cursor-pointer px-2.5 py-1 text-xs font-medium"
            >
              {group.name}
            </button>
            <button
              type="button"
              aria-label={`Remove group ${group.name}`}
              onClick={() => {
                if (activeGroup === group.id) setActiveGroup('all');
                removeQuickLinkGroup(group.id);
              }}
              className="cursor-pointer pr-2 text-xs opacity-60 hover:opacity-100"
            >
              <X size={11} aria-hidden="true" />
            </button>
          </div>
        ))}

        <form onSubmit={handleAddGroup} className="inline-flex items-center gap-1">
          <input
            type="text"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            placeholder={t('quickLinks.newGroupPlaceholder')}
            aria-label={t('quickLinks.addGroup')}
            className="w-24 bg-transparent px-2 py-1 text-xs outline-none placeholder:opacity-50"
            style={{
              borderBottom: '1px dashed var(--omt-outline-variant)',
              color: 'var(--omt-on-surface)',
            }}
          />
        </form>
      </div>

      {statusMsg ? (
        <p className="text-xs" style={{ color: 'var(--omt-primary)' }}>
          {statusMsg}
        </p>
      ) : null}

      {isAdding ? (
        <form
          onSubmit={handleSave}
          className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-12"
          style={{
            backgroundColor: 'var(--omt-surface-lowest)',
            borderRadius: 'var(--omt-radius-control)',
            border: '1px solid var(--omt-outline-variant)',
          }}
        >
          <div className="flex flex-col gap-1.5 sm:col-span-3">
            <label
              htmlFor="omt-link-title"
              className="text-xs font-medium"
              style={{ color: 'var(--omt-on-surface)' }}
            >
              {t('quickLinks.titleLabel')}
            </label>
            <input
              id="omt-link-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('quickLinks.titlePlaceholder')}
              className="px-3 py-2 text-sm outline-none"
              style={{
                backgroundColor: 'var(--omt-surface)',
                color: 'var(--omt-on-surface)',
                borderRadius: 'var(--omt-radius-control)',
                border: '1px solid var(--omt-outline-variant)',
              }}
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-5">
            <label
              htmlFor="omt-link-url"
              className="text-xs font-medium"
              style={{ color: 'var(--omt-on-surface)' }}
            >
              {t('quickLinks.urlLabel')}
            </label>
            <input
              id="omt-link-url"
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={t('quickLinks.urlPlaceholder')}
              className="px-3 py-2 text-sm outline-none"
              style={{
                backgroundColor: 'var(--omt-surface)',
                color: 'var(--omt-on-surface)',
                borderRadius: 'var(--omt-radius-control)',
                border: '1px solid var(--omt-outline-variant)',
              }}
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label
              htmlFor="omt-link-group"
              className="text-xs font-medium"
              style={{ color: 'var(--omt-on-surface)' }}
            >
              {t('quickLinks.groupLabel')}
            </label>
            <select
              id="omt-link-group"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="px-2 py-2 text-sm outline-none"
              style={{
                backgroundColor: 'var(--omt-surface)',
                color: 'var(--omt-on-surface)',
                borderRadius: 'var(--omt-radius-control)',
                border: '1px solid var(--omt-outline-variant)',
              }}
            >
              <option value="">{t('quickLinks.allGroup')}</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              className="omt-m3-morph w-full cursor-pointer px-3 py-2 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--omt-primary)',
                color: 'var(--omt-on-primary)',
                borderRadius: 'var(--omt-radius-control)',
              }}
            >
              {editingId ? t('quickLinks.update') : t('quickLinks.save')}
            </button>
          </div>

          {formError ? (
            <p
              role="alert"
              className="text-xs font-medium sm:col-span-12"
              style={{ color: '#ef4444' }}
            >
              {formError}
            </p>
          ) : null}
        </form>
      ) : null}

      {visibleLinks.length === 0 ? (
        <div
          className="flex flex-col items-start gap-1 p-5"
          style={{
            backgroundColor: 'var(--omt-surface)',
            borderRadius: 'var(--omt-radius-control)',
          }}
        >
          <p className="text-sm font-medium">{t('quickLinks.emptyTitle')}</p>
          <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
            {t('quickLinks.emptyDesc')}
          </p>
        </div>
      ) : (
        <ul className="omt-ql-grid">
          {visibleLinks.map((item) => {
            const initial = item.title.trim().charAt(0).toUpperCase() || '#';
            const faviconUrl = useFavicons ? getExtensionFaviconUrl(item.url) : null;
            return (
              <li
                key={item.id}
                draggable
                onDragStart={() => setDraggedId(item.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedId && draggedId !== item.id) {
                    reorderQuickLinks(draggedId, item.id);
                  }
                  setDraggedId(null);
                }}
                title={t('quickLinks.dragHint')}
                className="group relative flex items-center justify-between gap-2 p-3 transition-colors"
                style={{
                  backgroundColor: 'var(--omt-surface)',
                  borderRadius: 'var(--omt-radius-control)',
                  opacity: draggedId === item.id ? 0.55 : 1,
                }}
              >
                <a
                  href={item.url}
                  className="flex min-w-0 flex-1 items-center gap-3 no-underline outline-none"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden text-sm font-bold"
                    style={{
                      backgroundColor: 'var(--omt-primary-container)',
                      color: 'var(--omt-on-primary-container)',
                      borderRadius: 'var(--omt-radius-control)',
                    }}
                  >
                    {faviconUrl ? (
                      <img
                        src={faviconUrl}
                        alt=""
                        width={20}
                        height={20}
                        className="h-5 w-5"
                      />
                    ) : (
                      initial
                    )}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span
                      className="truncate text-sm font-semibold"
                      style={{ color: 'var(--omt-on-surface)' }}
                    >
                      {item.title}
                    </span>
                    <span
                      className="truncate text-xs"
                      style={{ color: 'var(--omt-on-surface-variant)' }}
                    >
                      {extractHostname(item.url)}
                    </span>
                  </span>
                </a>

                <div className="flex shrink-0 items-center gap-0.5">
                  <ArrowUpRight
                    size={14}
                    aria-hidden="true"
                    className="opacity-40 transition-opacity group-hover:hidden"
                  />
                  <button
                    type="button"
                    aria-label={t('quickLinks.edit', { title: item.title })}
                    onClick={() => openEditForm(item)}
                    className="omt-interactive hidden cursor-pointer p-1.5 focus:inline-flex group-hover:inline-flex"
                    style={{
                      color: 'var(--omt-on-surface-variant)',
                      borderRadius: 'var(--omt-radius-control)',
                    }}
                  >
                    <PencilSimple size={14} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={t('quickLinks.remove', { title: item.title })}
                    onClick={() => removeQuickLink(item.id)}
                    className="omt-interactive hidden cursor-pointer p-1.5 focus:inline-flex group-hover:inline-flex"
                    style={{
                      color: 'var(--omt-on-surface-variant)',
                      borderRadius: 'var(--omt-radius-control)',
                    }}
                  >
                    <Trash size={14} aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </WidgetShell>
  );
}

export default QuickLinksWidget;
