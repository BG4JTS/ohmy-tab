import { CheckCircle, Circle, ListChecks, Plus, Trash } from '@phosphor-icons/react';
import { type FormEvent, useId, useState } from 'react';
import { WidgetShell } from '@/components/WidgetShell';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Badge, Button, IconButton, Input } from '@/ui';

export default function TodoWidget() {
  const { t } = useI18n('widgets');
  const headingId = useId();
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
      ariaLabelledBy={headingId}
      header={
        <div className="flex min-w-0 items-center justify-between gap-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <ListChecks
              size={18}
              weight="duotone"
              aria-hidden="true"
              className="shrink-0"
              style={{ color: 'var(--omt-primary)' }}
            />
            <h2
              id={headingId}
              className="min-w-0 truncate text-base font-semibold tracking-tight"
              style={{ color: 'var(--omt-on-surface)' }}
            >
              {t('todo.title')}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {todos.length > 0 ? (
              <Badge tone="tertiary" size="sm" className="tabular-nums">
                {t('todo.progress', { done: doneCount, total: todos.length })}
              </Badge>
            ) : null}

            {doneCount > 0 ? (
              <Button
                variant="ghost"
                size="sm"
                aria-label={t('todo.clearDone')}
                onClick={clearCompletedTodos}
                className="px-1.5 py-1"
                style={{ color: 'var(--omt-primary)' }}
              >
                <Trash size={12} aria-hidden="true" />
                <span className="omt-compact-label">{t('todo.clearDone')}</span>
              </Button>
            ) : null}
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="flex min-w-0 items-center gap-1.5">
        <Input
          type="text"
          size="sm"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t('todo.placeholder')}
          aria-label={t('todo.placeholder')}
          className="min-w-0 flex-1"
        />
        <Button
          type="submit"
          variant="primary"
          size="sm"
          pill
          aria-label={t('todo.add')}
          className="h-8 w-8 shrink-0 px-0 py-0"
        >
          <Plus size={15} weight="bold" aria-hidden="true" />
        </Button>
      </form>

      {todos.length === 0 ? (
        <p className="py-3 text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
          {t('todo.empty')}
        </p>
      ) : (
        <ul className="flex min-w-0 flex-col gap-1.5">
          {todos.map((item) => (
            <li
              key={item.id}
              className="group flex min-w-0 items-center justify-between gap-1.5 px-2.5 py-2"
              style={{
                backgroundColor: 'var(--omt-surface)',
                borderRadius: 'var(--omt-radius-control)',
              }}
            >
              <button
                type="button"
                onClick={() => toggleTodo(item.id)}
                className="omt-focus-ring flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left text-sm"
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

              <IconButton
                variant="ghost"
                size="sm"
                aria-label={`Remove ${item.text}`}
                onClick={() => removeTodo(item.id)}
                className="opacity-0 focus:opacity-100 group-hover:opacity-100"
              >
                <Trash size={13} aria-hidden="true" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
    </WidgetShell>
  );
}
