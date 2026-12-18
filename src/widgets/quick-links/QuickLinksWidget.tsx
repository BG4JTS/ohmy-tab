import { BookmarksSimple, Globe, Plus, X } from '@phosphor-icons/react';
import { type FormEvent, useId, useState } from 'react';
import { WidgetShell } from '@/components/WidgetShell';
import { useI18n } from '@/i18n/use-i18n';
import type { QuickLinkItem } from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Button } from '@/ui';
import {
  fetchBrowserBookmarks,
  fetchTopSites,
  requestOptionalPermission,
} from '@/utils/browser-permissions';
import { QuickLinkCard } from './QuickLinkCard';
import { QuickLinkEditor } from './QuickLinkEditor';

export function QuickLinksWidget() {
  const { t } = useI18n('widgets');
  const headingId = useId();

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
      ariaLabelledBy={headingId}
      header={
        <div className="flex min-w-0 items-center justify-between gap-1.5">
          <h2
            id={headingId}
            className="min-w-0 truncate text-base font-semibold tracking-tight"
            style={{ color: 'var(--omt-on-surface)' }}
          >
            {t('quickLinks.title')}
          </h2>

          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant={useFavicons ? 'tonal' : 'secondary'}
              size="sm"
              pill
              aria-pressed={useFavicons}
              aria-label={
                useFavicons
                  ? t('quickLinks.faviconsEnabled')
                  : t('quickLinks.enableFavicons')
              }
              onClick={() => void handleToggleFavicons()}
              className="px-2 py-1"
            >
              <Globe size={13} aria-hidden="true" />
              <span className="omt-compact-label">
                {useFavicons
                  ? t('quickLinks.faviconsEnabled')
                  : t('quickLinks.enableFavicons')}
              </span>
            </Button>

            <Button
              variant="secondary"
              size="sm"
              pill
              aria-label={t('quickLinks.importBookmarks')}
              onClick={() => void handleImportBrowserLinks()}
              className="px-2 py-1"
            >
              <BookmarksSimple size={13} aria-hidden="true" />
              <span className="omt-compact-label">
                {t('quickLinks.importBookmarks')}
              </span>
            </Button>

            <Button
              variant={isAdding ? 'secondary' : 'tonal'}
              size="sm"
              pill
              aria-label={isAdding ? t('quickLinks.cancel') : t('quickLinks.add')}
              onClick={openAddForm}
              className="px-2 py-1 font-semibold"
            >
              {isAdding ? (
                <>
                  <X size={13} weight="bold" aria-hidden="true" />
                  <span className="omt-compact-label">{t('quickLinks.cancel')}</span>
                </>
              ) : (
                <>
                  <Plus size={13} weight="bold" aria-hidden="true" />
                  <span className="omt-compact-label">{t('quickLinks.add')}</span>
                </>
              )}
            </Button>
          </div>
        </div>
      }
    >
      {/* Group filter tabs */}
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <Button
          variant={activeGroup === 'all' ? 'tonal' : 'ghost'}
          size="sm"
          pill
          aria-pressed={activeGroup === 'all'}
          onClick={() => setActiveGroup('all')}
          className="px-2.5 py-1"
          style={
            activeGroup === 'all'
              ? undefined
              : {
                  backgroundColor: 'var(--omt-surface)',
                  color: 'var(--omt-on-surface-variant)',
                }
          }
        >
          {t('quickLinks.allGroup')} ({quickLinks.length})
        </Button>

        {groups.map((group) => (
          <div
            key={group.id}
            className="inline-flex max-w-full min-w-0 items-center overflow-hidden"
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
              className="omt-focus-ring min-w-0 cursor-pointer truncate px-2.5 py-1 text-xs font-medium"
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
              className="omt-focus-ring shrink-0 cursor-pointer pr-2 text-xs opacity-60 transition-opacity hover:opacity-100"
            >
              <X size={11} aria-hidden="true" />
            </button>
          </div>
        ))}

        <form onSubmit={handleAddGroup} className="inline-flex min-w-0 items-center">
          <input
            type="text"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            placeholder={t('quickLinks.newGroupPlaceholder')}
            aria-label={t('quickLinks.addGroup')}
            className="omt-focus-ring w-20 max-w-full bg-transparent px-1.5 py-1 text-xs outline-none placeholder:opacity-50"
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
        <QuickLinkEditor
          title={title}
          url={url}
          groupId={groupId}
          groups={groups}
          editingId={editingId}
          formError={formError}
          onTitleChange={setTitle}
          onUrlChange={setUrl}
          onGroupIdChange={setGroupId}
          onSubmit={handleSave}
        />
      ) : null}

      {visibleLinks.length === 0 ? (
        <div
          className="flex min-w-0 flex-col items-start gap-1 p-4"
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
        <ul className="omt-ql-grid min-w-0">
          {visibleLinks.map((item) => (
            <QuickLinkCard
              key={item.id}
              item={item}
              useFavicons={useFavicons}
              isDragged={draggedId === item.id}
              onDragStart={() => setDraggedId(item.id)}
              onDrop={() => {
                if (draggedId && draggedId !== item.id) {
                  reorderQuickLinks(draggedId, item.id);
                }
                setDraggedId(null);
              }}
              onEdit={() => openEditForm(item)}
              onRemove={() => removeQuickLink(item.id)}
            />
          ))}
        </ul>
      )}
    </WidgetShell>
  );
}

export default QuickLinksWidget;
