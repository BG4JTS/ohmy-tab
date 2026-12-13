import { Sparkle } from '@phosphor-icons/react';
import type { PackPropertySpec } from '@/storage/wallpaper-db';
import { Input } from '@/ui';
import { hexToRgbFloat, rgbFloatToHex } from '@/wallpapers/pack-sandbox-runtime';

interface PackPropertyFieldProps {
  spec: PackPropertySpec;
  currentVal: string | number | boolean;
  uid: string;
  isZh: boolean;
  onChange: (key: string, value: string | number | boolean, isColor?: boolean) => void;
  onSyncM3Color: (hex: string) => void;
}

export function PackSwitch({
  checked,
  label,
  onToggle,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className="omt-focus-ring relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors"
      style={{
        backgroundColor: checked ? 'var(--omt-primary)' : 'var(--omt-outline-variant)',
      }}
    >
      <span
        className="block h-3.5 w-3.5 rounded-full transition-transform"
        style={{
          backgroundColor: checked ? 'var(--omt-on-primary)' : 'var(--omt-surface)',
          transform: checked ? 'translateX(18px)' : 'translateX(3px)',
        }}
      />
    </button>
  );
}

export function PackPropertyField({
  spec,
  currentVal,
  uid,
  isZh,
  onChange,
  onSyncM3Color,
}: PackPropertyFieldProps) {
  if (spec.type === 'section') {
    return (
      <div
        className="col-span-full pt-2 text-[11px] font-semibold uppercase tracking-wider"
        style={{
          color: 'var(--omt-primary)',
          borderTop: '1px solid var(--omt-outline-variant)',
        }}
      >
        {spec.label}
      </div>
    );
  }

  if (spec.type === 'bool') {
    const checked = Boolean(currentVal);
    return (
      <div
        className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs"
        style={{ backgroundColor: 'var(--omt-surface-high)' }}
      >
        <span className="min-w-0 truncate font-medium">{spec.label}</span>
        <PackSwitch
          checked={checked}
          label={spec.label}
          onToggle={() => onChange(spec.key, !checked)}
        />
      </div>
    );
  }

  if (spec.type === 'slider') {
    const numVal =
      typeof currentVal === 'number' ? currentVal : Number(spec.value) || 0;
    const decimals =
      spec.precision !== undefined
        ? Math.max(0, Math.min(3, spec.precision))
        : Number.isInteger(spec.step ?? 1)
          ? 0
          : 2;
    return (
      <label
        className="flex flex-col gap-1.5 rounded-lg px-2.5 py-2 text-xs"
        style={{ backgroundColor: 'var(--omt-surface-high)' }}
      >
        <span className="flex items-center justify-between gap-2">
          <span className="truncate font-medium">{spec.label}</span>
          <span
            className="shrink-0 font-mono text-[11px] tabular-nums"
            style={{ color: 'var(--omt-primary)' }}
          >
            {numVal.toFixed(decimals)}
          </span>
        </span>
        <input
          type="range"
          min={spec.min ?? 0}
          max={spec.max ?? 100}
          step={spec.step ?? 1}
          value={numVal}
          onChange={(e) => onChange(spec.key, Number(e.target.value))}
          className="w-full accent-[var(--omt-primary)]"
        />
      </label>
    );
  }

  if (spec.type === 'color') {
    const hex = rgbFloatToHex(String(currentVal));
    return (
      <div
        className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs"
        style={{ backgroundColor: 'var(--omt-surface-high)' }}
      >
        <span className="min-w-0 truncate font-medium">{spec.label}</span>
        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className="font-mono text-[10px] uppercase tabular-nums"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {hex}
          </span>
          <input
            type="color"
            aria-label={spec.label}
            value={hex}
            onChange={(e) => onChange(spec.key, hexToRgbFloat(e.target.value), true)}
            className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
          />
          <button
            type="button"
            title={isZh ? '同步为 M3 主题主色' : 'Sync to M3 seed color'}
            aria-label={isZh ? '同步为 M3 主题主色' : 'Sync to M3 seed color'}
            onClick={() => onSyncM3Color(hex)}
            className="omt-focus-ring flex h-6 w-6 cursor-pointer items-center justify-center rounded-full"
            style={{
              backgroundColor: 'var(--omt-primary-container)',
              color: 'var(--omt-on-primary-container)',
            }}
          >
            <Sparkle size={12} weight="fill" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  if (spec.type === 'combo' && spec.options && spec.options.length > 0) {
    const fieldId = `${uid}-${spec.key}`;
    const isNumericOptions = spec.options.every((o) => typeof o.value === 'number');
    return (
      <label
        htmlFor={fieldId}
        className="flex flex-col gap-1 rounded-lg px-2.5 py-2 text-xs"
        style={{ backgroundColor: 'var(--omt-surface-high)' }}
      >
        <span className="truncate font-medium">{spec.label}</span>
        <select
          id={fieldId}
          value={String(currentVal)}
          onChange={(e) => {
            const raw = e.target.value;
            const nextVal =
              isNumericOptions && !Number.isNaN(Number(raw)) ? Number(raw) : raw;
            onChange(spec.key, nextVal);
          }}
          className="omt-focus-ring h-7 w-full cursor-pointer rounded-md px-2 text-xs"
          style={{
            backgroundColor: 'var(--omt-surface)',
            color: 'var(--omt-on-surface)',
            border: '1px solid var(--omt-outline-variant)',
          }}
        >
          {spec.options.map((opt) => (
            <option key={String(opt.value)} value={String(opt.value)}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>
    );
  }

  const fieldId = `${uid}-${spec.key}`;
  return (
    <label
      htmlFor={fieldId}
      className="flex flex-col gap-1 rounded-lg px-2.5 py-2 text-xs"
      style={{ backgroundColor: 'var(--omt-surface-high)' }}
    >
      <span className="truncate font-medium">{spec.label}</span>
      <Input
        id={fieldId}
        type="text"
        size="sm"
        value={String(currentVal)}
        onChange={(e) => onChange(spec.key, e.target.value)}
      />
    </label>
  );
}
