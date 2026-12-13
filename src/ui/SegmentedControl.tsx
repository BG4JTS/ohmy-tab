import type { KeyboardEvent, ReactNode } from 'react';

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  ariaLabel?: string;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'sm',
  fullWidth = false,
  className = '',
}: SegmentedControlProps<T>) {
  const handleKeyDown = (event: KeyboardEvent<HTMLFieldSetElement>) => {
    const enabled = options.filter((o) => !o.disabled);
    if (enabled.length < 2) return;
    const currentIndex = enabled.findIndex((o) => o.value === value);
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      const next = enabled[(currentIndex + 1) % enabled.length];
      if (next) onChange(next.value);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = enabled[(currentIndex - 1 + enabled.length) % enabled.length];
      if (prev) onChange(prev.value);
    }
  };

  const padClass = size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm';

  return (
    <fieldset
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={`m-0 inline-flex min-w-0 items-center gap-0.5 p-0.5 ${fullWidth ? 'w-full' : ''} ${className}`.trim()}
      style={{
        backgroundColor: 'var(--omt-surface-lowest)',
        border: '1px solid var(--omt-outline-variant)',
        borderRadius: 'var(--omt-radius-control)',
      }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            aria-label={option.ariaLabel}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
            className={`omt-btn ${padClass} ${fullWidth ? 'flex-1' : ''} ${
              selected ? 'omt-btn-primary' : 'omt-btn-ghost'
            }`}
            style={{
              borderRadius: 'calc(var(--omt-radius-control) - 2px)',
              ...(selected ? {} : { color: 'var(--omt-on-surface-variant)' }),
            }}
          >
            {option.label}
          </button>
        );
      })}
    </fieldset>
  );
}
