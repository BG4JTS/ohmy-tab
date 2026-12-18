import {
  Check,
  Copy,
  DownloadSimple,
  Eye,
  NotePencil,
  PencilSimple,
  Plus,
  Trash,
} from '@phosphor-icons/react';
import { useEffect, useId, useState } from 'react';
import { WidgetShell } from '@/components/WidgetShell';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Button, IconButton } from '@/ui';

function SafeMarkdownPreview({
  content,
  onToggleChecklist,
}: {
  content: string;
  onToggleChecklist: (lineIndex: number) => void;
}) {
  const lines = content.split('\n');
  if (!content.trim()) {
    return (
      <p
        className="text-xs opacity-60"
        style={{ color: 'var(--omt-on-surface-variant)' }}
      >
        —
      </p>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-1.5 break-words text-sm leading-relaxed">
      {lines.map((line, index) => {
        const key = `${index}-${line.slice(0, 12)}`;
        const todoMatch = line.match(/^\s*-\s\[( |x|X)\]\s+(.*)$/);
        if (todoMatch) {
          const checked = todoMatch[1]?.toLowerCase() === 'x';
          return (
            <label key={key} className="flex cursor-pointer items-start gap-2">
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggleChecklist(index)}
                className="mt-1 shrink-0 accent-[var(--omt-primary)]"
              />
              <span className={checked ? 'line-through opacity-60' : ''}>
                {todoMatch[2]}
              </span>
            </label>
          );
        }

        if (line.startsWith('### ')) {
          return (
            <h4 key={key} className="text-sm font-semibold">
              {line.slice(4)}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h3 key={key} className="text-base font-semibold">
              {line.slice(3)}
            </h3>
          );
        }
        if (line.startsWith('# ')) {
          return (
            <h2 key={key} className="text-lg font-bold">
              {line.slice(2)}
            </h2>
          );
        }
        if (line.startsWith('- ')) {
          return (
            <p key={key} className="pl-2">
              • {line.slice(2)}
            </p>
          );
        }
        if (!line.trim()) {
          return <div key={key} className="h-2" />;
        }
        return <p key={key}>{line}</p>;
      })}
    </div>
  );
}

export function ScratchpadWidget() {
  const { t } = useI18n('widgets');
  const uid = useId();
  const headingId = `${uid}-heading`;
  const textareaId = `${uid}-textarea`;

  const notes = useSettingsStore((s) => s.notes);
  const activeNoteId = useSettingsStore((s) => s.activeNoteId);
  const addNote = useSettingsStore((s) => s.addNote);
  const selectNote = useSettingsStore((s) => s.selectNote);
  const updateNoteContent = useSettingsStore((s) => s.updateNoteContent);
  const deleteNote = useSettingsStore((s) => s.deleteNote);

  const activeNote = notes.find((n) => n.id === activeNoteId) ?? notes[0];
  const [draft, setDraft] = useState(activeNote?.content ?? '');
  const [isPreview, setIsPreview] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setDraft(activeNote?.content ?? '');
  }, [activeNote?.content]);

  useEffect(() => {
    if (!activeNote || draft === activeNote.content) {
      return;
    }
    const timer = window.setTimeout(() => {
      updateNoteContent(activeNote.id, draft);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [draft, activeNote, updateNoteContent]);

  const handleToggleChecklist = (lineIndex: number) => {
    if (!activeNote) return;
    const lines = draft.split('\n');
    const target = lines[lineIndex];
    if (!target) return;
    lines[lineIndex] = target.replace(
      /^(\s*-\s\[)( |x|X)(\]\s+)/,
      (_m, pre: string, state: string, post: string) =>
        `${pre}${state.toLowerCase() === 'x' ? ' ' : 'x'}${post}`,
    );
    const next = lines.join('\n');
    setDraft(next);
    updateNoteContent(activeNote.id, next);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(draft);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleExportMd = () => {
    const blob = new Blob([draft], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeNote?.title ?? 'note').replace(/[^a-z0-9-_]/gi, '_')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <WidgetShell
      ariaLabelledBy={headingId}
      scrollableBody={false}
      bodyClassName="overflow-hidden"
      header={
        <div className="flex min-w-0 items-center justify-between gap-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <NotePencil
              size={18}
              weight="duotone"
              aria-hidden="true"
              className="shrink-0"
              style={{ color: 'var(--omt-primary)' }}
            />
            <label
              id={headingId}
              htmlFor={textareaId}
              className="min-w-0 truncate text-base font-semibold tracking-tight"
              style={{ color: 'var(--omt-on-surface)' }}
            >
              {t('scratchpad.title')}
            </label>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <Button
              variant={isPreview ? 'tonal' : 'secondary'}
              size="sm"
              pill
              aria-pressed={isPreview}
              aria-label={isPreview ? t('scratchpad.edit') : t('scratchpad.preview')}
              onClick={() => setIsPreview((p) => !p)}
              className="px-2 py-1"
            >
              {isPreview ? (
                <>
                  <PencilSimple size={12} aria-hidden="true" />
                  <span className="omt-compact-label">{t('scratchpad.edit')}</span>
                </>
              ) : (
                <>
                  <Eye size={12} aria-hidden="true" />
                  <span className="omt-compact-label">{t('scratchpad.preview')}</span>
                </>
              )}
            </Button>

            <IconButton
              variant="ghost"
              size="sm"
              aria-label={t('scratchpad.copy')}
              onClick={() => void handleCopy()}
            >
              {copied ? (
                <Check size={14} weight="bold" aria-hidden="true" />
              ) : (
                <Copy size={14} aria-hidden="true" />
              )}
            </IconButton>

            <IconButton
              variant="ghost"
              size="sm"
              aria-label={t('scratchpad.exportMd')}
              onClick={handleExportMd}
              className="omt-hide-narrow"
            >
              <DownloadSimple size={14} aria-hidden="true" />
            </IconButton>
          </div>
        </div>
      }
    >
      {/* Single-row note tabs with horizontal overflow containment */}
      <div className="flex min-w-0 shrink-0 items-center gap-1">
        <div className="omt-scroll flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
          {notes.map((note) => {
            const isActive = note.id === activeNote?.id;
            return (
              <div
                key={note.id}
                className="inline-flex max-w-[116px] shrink-0 items-center overflow-hidden"
                style={{
                  backgroundColor: isActive
                    ? 'var(--omt-primary-container)'
                    : 'var(--omt-surface)',
                  color: isActive
                    ? 'var(--omt-on-primary-container)'
                    : 'var(--omt-on-surface-variant)',
                  borderRadius: 'var(--omt-radius-control)',
                }}
              >
                <button
                  type="button"
                  onClick={() => selectNote(note.id)}
                  className="omt-focus-ring min-w-0 flex-1 cursor-pointer truncate px-2 py-1 text-xs font-medium"
                >
                  {note.title}
                </button>
                {notes.length > 1 ? (
                  <button
                    type="button"
                    aria-label={t('scratchpad.deleteNote')}
                    onClick={() => deleteNote(note.id)}
                    className="omt-focus-ring shrink-0 cursor-pointer pr-1.5 opacity-60 transition-opacity hover:opacity-100"
                  >
                    <Trash size={11} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>

        <IconButton
          variant="ghost"
          size="sm"
          aria-label={t('scratchpad.newNote')}
          onClick={() => addNote(t('scratchpad.untitled', { n: notes.length + 1 }))}
        >
          <Plus size={13} weight="bold" aria-hidden="true" />
        </IconButton>
      </div>

      {/* Single primary scrollable region — owns scrolling exclusively */}
      {isPreview ? (
        <div
          className="omt-scroll min-h-0 flex-1 overflow-y-auto p-3"
          style={{
            backgroundColor: 'var(--omt-surface)',
            borderRadius: 'var(--omt-radius-control)',
            border: '1px solid var(--omt-outline-variant)',
          }}
        >
          <SafeMarkdownPreview
            content={draft}
            onToggleChecklist={handleToggleChecklist}
          />
        </div>
      ) : (
        <textarea
          id={textareaId}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t('scratchpad.placeholder')}
          className="omt-input omt-scroll min-h-0 w-full flex-1 resize-none overflow-y-auto p-3 text-sm leading-relaxed"
          style={{ backgroundColor: 'var(--omt-surface)' }}
        />
      )}
    </WidgetShell>
  );
}

export default ScratchpadWidget;
