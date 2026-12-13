import type { CSSProperties, HTMLAttributes } from 'react';

export type BadgeTone = 'secondary' | 'primary' | 'tertiary' | 'danger';
export type BadgeSize = 'sm' | 'md';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  size?: BadgeSize;
}

const TONE_STYLE: Record<BadgeTone, { backgroundColor: string; color: string }> = {
  secondary: {
    backgroundColor: 'var(--omt-secondary-container)',
    color: 'var(--omt-on-secondary-container)',
  },
  primary: {
    backgroundColor: 'var(--omt-primary-container)',
    color: 'var(--omt-on-primary-container)',
  },
  tertiary: {
    backgroundColor: 'var(--omt-tertiary-container)',
    color: 'var(--omt-on-tertiary-container)',
  },
  danger: {
    backgroundColor: 'var(--omt-danger)',
    color: 'var(--omt-on-danger)',
  },
};

const SIZE_CLASS: Record<BadgeSize, string> = {
  sm: 'px-2 py-0.5 text-[11px]',
  md: 'px-2.5 py-1 text-xs',
};

export function Badge({
  tone = 'secondary',
  size = 'sm',
  className = '',
  style,
  ...rest
}: BadgeProps) {
  const mergedStyle: CSSProperties = {
    ...TONE_STYLE[tone],
    borderRadius: 'var(--omt-radius-pill)',
    ...style,
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 font-medium leading-none ${SIZE_CLASS[size]} ${className}`.trim()}
      style={mergedStyle}
      {...rest}
    />
  );
}
