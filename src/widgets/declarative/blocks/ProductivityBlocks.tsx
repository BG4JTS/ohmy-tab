import { Check, Plus, Trash } from '@phosphor-icons/react';
import { type FormEvent, useEffect, useId, useState } from 'react';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Button, IconButton, Input } from '@/ui';
import { resolvePath } from '../expr-engine';
import type {
  BreathingGuideBlockNode,
  ChecklistEditorBlockNode,
  NotePadBlockNode,
} from '../schema';
import type { BlockRenderProps } from './types';

function usePageVisible(): boolean {
  const [visible, setVisible] = useState(
    () => typeof document === 'undefined' || document.visibilityState !== 'hidden',
  );
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onChange = () => setVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  return visible;
}

export function ChecklistEditorBlock({
  node,
}: BlockRenderProps<ChecklistEditorBlockNode>) {
  const todos = useSettingsStore((s) => s.todos);
  const addTodo = useSettingsStore((s) => s.addTodo);
  const toggleTodo = useSettingsStore((s) => s.toggleTodo);
  const removeTodo = useSettingsStore((s) => s.removeTodo);
  const [draft, setDraft] = useState('');
  const inputId = useId();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    addTodo(draft);
    setDraft('');
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
        <Input
          id={inputId}
          size="sm"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={node.placeholder ?? 'Add a task...'}
          className="min-w-0 flex-1"
        />
        <IconButton type="submit" size="sm" variant="tonal" aria-label="Add task">
          <Plus size={14} weight="bold" aria-hidden="true" />
        </IconButton>
      </form>
      <ul className="omt-scroll flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
        {todos.slice(0, node.maxItems ?? 50).map((todo) => (
          <li
            key={todo.id}
            className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs"
            style={{ backgroundColor: 'var(--omt-surface-low)' }}
          >
            <button
              type="button"
              onClick={() => toggleTodo(todo.id)}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-left"
            >
              <span
                aria-hidden="true"
                className="flex h-4 w-4 shrink-0 items-center justify-center rounded border"
                style={{
                  borderColor: todo.done ? 'var(--omt-primary)' : 'var(--omt-outline)',
                  backgroundColor: todo.done ? 'var(--omt-primary)' : 'transparent',
                  color: 'var(--omt-on-primary)',
                }}
              >
                {todo.done ? <Check size={10} weight="bold" /> : null}
              </span>
              <span
                className={`truncate ${todo.done ? 'line-through opacity-60' : ''}`}
                style={{ color: 'var(--omt-on-surface)' }}
              >
                {todo.text}
              </span>
            </button>
            <IconButton
              size="sm"
              aria-label={`Delete ${todo.text}`}
              onClick={() => removeTodo(todo.id)}
            >
              <Trash size={12} aria-hidden="true" />
            </IconButton>
          </li>
        ))}
      </ul>
      {todos.length > 0 ? (
        <span
          className="tabular-nums text-[10px]"
          style={{ color: 'var(--omt-on-surface-variant)' }}
        >
          {todos.filter((t) => t.done).length}/{todos.length} done
        </span>
      ) : null}
    </div>
  );
}

export function NotePadBlock({ node, ctx }: BlockRenderProps<NotePadBlockNode>) {
  const notes = useSettingsStore((s) => s.notes);
  const activeNoteId = useSettingsStore((s) => s.activeNoteId);
  const updateNoteContent = useSettingsStore((s) => s.updateNoteContent);
  const textareaId = useId();

  const active = notes.find((n) => n.id === activeNoteId) ?? notes[0];
  const fallbackText = node.source
    ? String(resolvePath(ctx, `data.${node.source}`) ?? '')
    : '';

  return (
    <textarea
      id={textareaId}
      aria-label="Scratchpad notes"
      value={active ? active.content : fallbackText}
      onChange={(e) => {
        if (active) updateNoteContent(active.id, e.target.value);
      }}
      placeholder={node.placeholder ?? 'Jot down a quick note...'}
      className="omt-scroll min-h-0 flex-1 resize-none rounded-lg border-0 p-2 text-xs leading-relaxed outline-none"
      style={{
        backgroundColor: 'var(--omt-surface-low)',
        color: 'var(--omt-on-surface)',
      }}
    />
  );
}

export function BreathingGuideBlock({
  node,
}: BlockRenderProps<BreathingGuideBlockNode>) {
  const inhale = node.inhaleSeconds ?? 4;
  const hold = node.holdSeconds ?? 4;
  const exhale = node.exhaleSeconds ?? 6;
  const visible = usePageVisible();
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const cycle = inhale + hold + exhale;

  useEffect(() => {
    if (!running || !visible) return;
    const id = setInterval(() => setElapsed((e) => (e + 1) % cycle), 1000);
    return () => clearInterval(id);
  }, [running, visible, cycle]);

  const phase =
    elapsed < inhale ? 'Inhale' : elapsed < inhale + hold ? 'Hold' : 'Exhale';
  const scale =
    !running || reducedMotion
      ? 1
      : phase === 'Inhale'
        ? 1.18
        : phase === 'Hold'
          ? 1.18
          : 0.88;

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2">
      <div
        className="flex h-16 w-16 items-center justify-center rounded-full text-xs font-semibold transition-transform duration-700"
        style={{
          backgroundColor: 'var(--omt-primary-container)',
          color: 'var(--omt-on-primary-container)',
          transform: `scale(${scale})`,
        }}
      >
        {running ? phase : 'Ready'}
      </div>
      <Button
        size="sm"
        variant="tonal"
        pill
        onClick={() => {
          setElapsed(0);
          setRunning((r) => !r);
        }}
      >
        {running ? 'Stop' : 'Breathe'}
      </Button>
    </div>
  );
}
