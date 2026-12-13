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
import { useEffect, useState } from 'react';
import { WidgetShell } from '@/components/WidgetShell';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';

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
    <div className="flex flex-col gap-1.5 text-sm leading-relaxed">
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
                className="mt-1 accent-[var(--omt-primary)]"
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
  const { t } = useI18n();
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
      ariaLabelledBy="omt-scratchpad-heading"
      header={
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <NotePencil
              size={18}
              weight="duotone"
              aria-hidden="true"
              style={{ color: 'var(--omt-primary)' }}
            />
            <label
              id="omt-scratchpad-heading"
              htmlFor="omt-scratchpad-textarea"
              className="text-base font-semibold tracking-tight"
              style={{ color: 'var(--omt-on-surface)' }}
            >
              {t('scratchpad.title')}
            </label>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setIsPreview((p) => !p)}
              aria-pressed={isPreview}
              className="omt-interactive inline-flex cursor-pointer items-center gap-1 px-2 py-1 text-xs font-medium"
              style={{
                backgroundColor: isPreview
                  ? 'var(--omt-primary-container)'
                  : 'var(--omt-secondary-container)',
                color: isPreview
                  ? 'var(--omt-on-primary-container)'
                  : 'var(--omt-on-secondary-container)',
                borderRadius: 'var(--omt-radius-pill)',
              }}
            >
              {isPreview ? (
                <>
                  <PencilSimple size={12} aria-hidden="true" />
                  {t('scratchpad.edit')}
                </>
              ) : (
                <>
                  <Eye size={12} aria-hidden="true" />
                  {t('scratchpad.preview')}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleCopy()}
              aria-label={t('scratchpad.copy')}
              className="omt-interactive cursor-pointer p-1.5"
              style={{
                color: 'var(--omt-on-surface-variant)',
                borderRadius: 'var(--omt-radius-control)',
              }}
            >
              {copied ? (
                <Check size={14} weight="bold" aria-hidden="true" />
              ) : (
                <Copy size={14} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={handleExportMd}
              aria-label={t('scratchpad.exportMd')}
              className="omt-interactive cursor-pointer p-1.5"
              style={{
                color: 'var(--omt-on-surface-variant)',
                borderRadius: 'var(--omt-radius-control)',
              }}
            >
              <DownloadSimple size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      }
    >
      {/* Multi-note tabs */}
      <div className="flex flex-wrap items-center gap-1">
        {notes.map((note) => {
          const isActive = note.id === activeNote?.id;
          return (
            <div
              key={note.id}
              className="inline-flex items-center"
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
                className="cursor-pointer px-2 py-1 text-xs font-medium"
              >
                {note.title}
              </button>
              {notes.length > 1 ? (
                <button
                  type="button"
                  aria-label={t('scratchpad.deleteNote')}
                  onClick={() => deleteNote(note.id)}
                  className="cursor-pointer pr-1.5 opacity-60 hover:opacity-100"
                >
                  <Trash size={11} aria-hidden="true" />
                </button>
              ) : null}
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => addNote(t('scratchpad.untitled', { n: notes.length + 1 }))}
          aria-label={t('scratchpad.newNote')}
          className="omt-interactive cursor-pointer p-1"
          style={{
            color: 'var(--omt-on-surface-variant)',
            borderRadius: 'var(--omt-radius-control)',
          }}
        >
          <Plus size={13} weight="bold" aria-hidden="true" />
        </button>
      </div>

      {isPreview ? (
        <div
          className="omt-scroll min-h-[120px] flex-1 overflow-y-auto p-3.5"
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
          id="omt-scratchpad-textarea"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t('scratchpad.placeholder')}
          rows={5}
          className="omt-scroll min-h-[120px] w-full flex-1 resize-none p-3.5 text-sm leading-relaxed outline-none placeholder:opacity-55"
          style={{
            backgroundColor: 'var(--omt-surface)',
            color: 'var(--omt-on-surface)',
            borderRadius: 'var(--omt-radius-control)',
            border: '1px solid var(--omt-outline-variant)',
          }}
        />
      )}
    </WidgetShell>
  );
}

export default ScratchpadWidget;
