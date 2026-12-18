import { type FormEvent, useId } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import type { QuickLinkGroup } from '@/schemas/dotfiles';
import { Button, Input } from '@/ui';

export interface QuickLinkEditorProps {
  title: string;
  url: string;
  groupId: string;
  groups: readonly QuickLinkGroup[];
  editingId: string | null;
  formError: string | null;
  onTitleChange: (value: string) => void;
  onUrlChange: (value: string) => void;
  onGroupIdChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function QuickLinkEditor({
  title,
  url,
  groupId,
  groups,
  editingId,
  formError,
  onTitleChange,
  onUrlChange,
  onGroupIdChange,
  onSubmit,
}: QuickLinkEditorProps) {
  const { t } = useI18n('widgets');
  const uid = useId();
  const titleId = `${uid}-title`;
  const urlId = `${uid}-url`;
  const groupSelectId = `${uid}-group`;

  return (
    <form
      onSubmit={onSubmit}
      className="flex min-w-0 flex-col gap-2.5 p-3"
      style={{
        backgroundColor: 'var(--omt-surface-lowest)',
        borderRadius: 'var(--omt-radius-control)',
        border: '1px solid var(--omt-outline-variant)',
      }}
    >
      <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-1">
          <label
            htmlFor={titleId}
            className="text-xs font-medium"
            style={{ color: 'var(--omt-on-surface)' }}
          >
            {t('quickLinks.titleLabel')}
          </label>
          <Input
            id={titleId}
            type="text"
            size="sm"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder={t('quickLinks.titlePlaceholder')}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1">
          <label
            htmlFor={urlId}
            className="text-xs font-medium"
            style={{ color: 'var(--omt-on-surface)' }}
          >
            {t('quickLinks.urlLabel')}
          </label>
          <Input
            id={urlId}
            type="text"
            size="sm"
            value={url}
            onChange={(e) => onUrlChange(e.target.value)}
            placeholder={t('quickLinks.urlPlaceholder')}
          />
        </div>
      </div>

      <div className="flex min-w-0 flex-wrap items-end gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <label
            htmlFor={groupSelectId}
            className="text-xs font-medium"
            style={{ color: 'var(--omt-on-surface)' }}
          >
            {t('quickLinks.groupLabel')}
          </label>
          <select
            id={groupSelectId}
            value={groupId}
            onChange={(e) => onGroupIdChange(e.target.value)}
            className="omt-input w-full min-w-0 px-2.5 py-1.5 text-xs"
          >
            <option value="">{t('quickLinks.allGroup')}</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        <Button type="submit" variant="primary" size="sm" className="shrink-0">
          {editingId ? t('quickLinks.update') : t('quickLinks.save')}
        </Button>
      </div>

      {formError ? (
        <p
          role="alert"
          className="text-xs font-medium"
          style={{ color: 'var(--omt-danger)' }}
        >
          {formError}
        </p>
      ) : null}
    </form>
  );
}
