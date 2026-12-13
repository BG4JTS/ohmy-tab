import { CheckCircle, Circle, ListChecks, Plus, Trash } from '@phosphor-icons/react';
import { type FormEvent, useState } from 'react';
import { WidgetShell } from '@/components/WidgetShell';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';

export default function TodoWidget() {
  const { t } = useI18n();
  const todos = useSettingsStore((s) => s.todos);
  const addTodo = useSettingsStore((s) => s.addTodo);
  const toggleTodo = useSettingsStore((s) => s.toggleTodo);
  const removeTodo = useSettingsStore((s) => s.removeTodo);
  const clearCompletedTodos = useSettingsStore((s) => s.clearCompletedTodos);

  const [input, setInput] = useState('');
  const doneCount = todos.filter((item) => item.done).length;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!input.trim()) return;
    addTodo(input);
    setInput('');
  };

  return (
    <WidgetShell
      ariaLabelledBy="omt-todo-heading"
      header={
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ListChecks
              size={18}
              weight="duotone"
              aria-hidden="true"
              style={{ color: 'var(--omt-primary)' }}
            />
            <h2
              id="omt-todo-heading"
              className="text-base font-semibold tracking-tight"
              style={{ color: 'var(--omt-on-surface)' }}
            >
              {t('todo.title')}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {todos.length > 0 ? (
              <span
                className="tabular-nums px-2 py-0.5 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--omt-tertiary-container)',
                  color: 'var(--omt-on-tertiary-container)',
                  borderRadius: 'var(--omt-radius-pill)',
                }}
              >
                {t('todo.progress', { done: doneCount, total: todos.length })}
              </span>
            ) : null}

            {doneCount > 0 ? (
              <button
                type="button"
                onClick={clearCompletedTodos}
                className="cursor-pointer text-xs font-medium opacity-75 hover:opacity-100"
                style={{ color: 'var(--omt-primary)' }}
              >
                {t('todo.clearDone')}
              </button>
            ) : null}
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t('todo.placeholder')}
          aria-label={t('todo.placeholder')}
          className="min-w-0 flex-1 px-3 py-2 text-sm outline-none placeholder:opacity-55"
          style={{
            backgroundColor: 'var(--omt-surface)',
            color: 'var(--omt-on-surface)',
            borderRadius: 'var(--omt-radius-control)',
            border: '1px solid var(--omt-outline-variant)',
          }}
        />
        <button
          type="submit"
          aria-label={t('todo.add')}
          className="omt-m3-morph flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center"
          style={{
            backgroundColor: 'var(--omt-primary)',
            color: 'var(--omt-on-primary)',
            borderRadius: 'var(--omt-radius-pill)',
          }}
        >
          <Plus size={16} weight="bold" aria-hidden="true" />
        </button>
      </form>

      {todos.length === 0 ? (
        <p className="py-4 text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
          {t('todo.empty')}
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {todos.map((item) => (
            <li
              key={item.id}
              className="group flex items-center justify-between gap-2 px-2.5 py-2"
              style={{
                backgroundColor: 'var(--omt-surface)',
                borderRadius: 'var(--omt-radius-control)',
              }}
            >
              <button
                type="button"
                onClick={() => toggleTodo(item.id)}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left text-sm"
              >
                {item.done ? (
                  <CheckCircle
                    size={17}
                    weight="fill"
                    aria-hidden="true"
                    style={{ color: 'var(--omt-primary)' }}
                    className="shrink-0"
                  />
                ) : (
                  <Circle
                    size={17}
                    aria-hidden="true"
                    style={{ color: 'var(--omt-on-surface-variant)' }}
                    className="shrink-0"
                  />
                )}
                <span
                  className={
                    item.done ? 'truncate line-through opacity-55' : 'truncate'
                  }
                >
                  {item.text}
                </span>
              </button>

              <button
                type="button"
                aria-label={`Remove ${item.text}`}
                onClick={() => removeTodo(item.id)}
                className="omt-interactive cursor-pointer p-1 opacity-0 focus:opacity-100 group-hover:opacity-100"
                style={{
                  color: 'var(--omt-on-surface-variant)',
                  borderRadius: 'var(--omt-radius-control)',
                }}
              >
                <Trash size={13} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </WidgetShell>
  );
}
