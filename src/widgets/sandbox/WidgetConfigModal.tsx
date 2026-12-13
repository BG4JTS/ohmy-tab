import { SlidersHorizontal, X } from '@phosphor-icons/react';
import { useEffect, useId, useState } from 'react';
import type { WidgetConfigField } from '@/marketplace/registry-schema';
import type { WidgetInstanceConfig } from '@/schemas/dotfiles-defaults';
import { Button, Dialog, IconButton, Input } from '@/ui';

export interface WidgetConfigModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  isZh: boolean;
  schema: readonly WidgetConfigField[];
  initialValues: WidgetInstanceConfig;
  onSave: (next: WidgetInstanceConfig) => void;
}

export function buildResolvedWidgetConfig(
  schema: readonly WidgetConfigField[],
  overrides?: WidgetInstanceConfig,
): WidgetInstanceConfig {
  const out: WidgetInstanceConfig = {};
  for (const field of schema) {
    const raw = overrides?.[field.key];
    if (field.type === 'string') {
      out[field.key] = typeof raw === 'string' ? raw : (field.default ?? '');
    } else if (field.type === 'number') {
      out[field.key] =
        typeof raw === 'number' && Number.isFinite(raw) ? raw : (field.default ?? 0);
    } else if (field.type === 'boolean') {
      out[field.key] = typeof raw === 'boolean' ? raw : (field.default ?? false);
    } else if (field.type === 'select') {
      const valid =
        typeof raw === 'string' && field.options.some((opt) => opt.value === raw);
      out[field.key] = valid ? raw : field.default;
    }
  }
  return out;
}

export function WidgetConfigModal({
  open,
  onClose,
  title,
  isZh,
  schema,
  initialValues,
  onSave,
}: WidgetConfigModalProps) {
  const uid = useId();
  const titleId = `${uid}-cfg-title`;
  const [draft, setDraft] = useState<WidgetInstanceConfig>(() =>
    buildResolvedWidgetConfig(schema, initialValues),
  );

  useEffect(() => {
    if (open) {
      setDraft(buildResolvedWidgetConfig(schema, initialValues));
    }
  }, [open, schema, initialValues]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      ariaLabelledBy={titleId}
      maxWidthClassName="max-w-md"
    >
      <div
        className="flex items-center justify-between gap-2 px-5 py-3.5"
        style={{ borderBottom: '1px solid var(--omt-outline-variant)' }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <SlidersHorizontal
            size={16}
            weight="duotone"
            aria-hidden="true"
            style={{ color: 'var(--omt-primary)' }}
          />
          <h3 id={titleId} className="truncate text-sm font-semibold">
            {isZh ? `${title} · 参数配置` : `${title} · Settings`}
          </h3>
        </div>
        <IconButton
          onClick={onClose}
          aria-label={isZh ? '关闭配置' : 'Close settings'}
          variant="ghost"
          size="sm"
          pill
        >
          <X size={15} weight="bold" aria-hidden="true" />
        </IconButton>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3.5 overflow-y-auto p-5"
      >
        {schema.map((field) => {
          const fieldId = `${uid}-field-${field.key}`;
          const label = isZh ? field.label.zh : field.label.en;
          const current = draft[field.key];

          if (field.type === 'boolean') {
            const checked = Boolean(current);
            return (
              <label
                key={field.key}
                htmlFor={fieldId}
                className="flex cursor-pointer items-center justify-between gap-3 py-1 text-xs font-medium"
              >
                <span>{label}</span>
                <input
                  id={fieldId}
                  type="checkbox"
                  checked={checked}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, [field.key]: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[var(--omt-primary)]"
                />
              </label>
            );
          }

          if (field.type === 'select') {
            return (
              <div key={field.key} className="flex flex-col gap-1">
                <label
                  htmlFor={fieldId}
                  className="text-xs font-medium"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  {label}
                </label>
                <select
                  id={fieldId}
                  value={typeof current === 'string' ? current : field.default}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  className="omt-input h-9 px-3 text-xs"
                  style={{ borderRadius: 'var(--omt-radius-control)' }}
                >
                  {field.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {isZh ? opt.label.zh : opt.label.en}
                    </option>
                  ))}
                </select>
              </div>
            );
          }

          if (field.type === 'number') {
            return (
              <div key={field.key} className="flex flex-col gap-1">
                <label
                  htmlFor={fieldId}
                  className="text-xs font-medium"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  {label}
                </label>
                <Input
                  id={fieldId}
                  type="number"
                  value={typeof current === 'number' ? String(current) : ''}
                  min={field.min}
                  max={field.max}
                  step={field.step ?? 1}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    if (Number.isFinite(num)) {
                      setDraft((prev) => ({ ...prev, [field.key]: num }));
                    }
                  }}
                />
              </div>
            );
          }

          return (
            <div key={field.key} className="flex flex-col gap-1">
              <label
                htmlFor={fieldId}
                className="text-xs font-medium"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                {label}
              </label>
              <Input
                id={fieldId}
                type="text"
                value={typeof current === 'string' ? current : ''}
                maxLength={field.maxLength ?? 256}
                placeholder={
                  field.placeholder
                    ? isZh
                      ? field.placeholder.zh
                      : field.placeholder.en
                    : undefined
                }
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, [field.key]: e.target.value }))
                }
              />
            </div>
          );
        })}

        <div className="mt-2 flex items-center justify-end gap-2">
          <Button type="button" variant="secondary" size="sm" pill onClick={onClose}>
            {isZh ? '取消' : 'Cancel'}
          </Button>
          <Button type="submit" variant="primary" size="sm" pill>
            {isZh ? '保存配置' : 'Save'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
