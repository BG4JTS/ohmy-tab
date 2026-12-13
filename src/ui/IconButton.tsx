import type { ButtonHTMLAttributes, Ref } from 'react';

export type IconButtonVariant = 'ghost' | 'tonal' | 'danger';
export type IconButtonSize = 'sm' | 'md';

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  'aria-label': string;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  pill?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

const VARIANT_CLASS: Record<IconButtonVariant, string> = {
  ghost: 'omt-btn-ghost',
  tonal: 'omt-btn-tonal omt-m3-morph',
  danger: 'omt-btn-danger',
};

const SIZE_CLASS: Record<IconButtonSize, string> = {
  sm: 'h-7 w-7',
  md: 'h-9 w-9',
};

export function IconButton({
  variant = 'ghost',
  size = 'md',
  pill = false,
  type = 'button',
  className = '',
  style,
  ref,
  ...rest
}: IconButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      className={`omt-btn shrink-0 ${VARIANT_CLASS[variant]} ${SIZE_CLASS[size]} ${className}`.trim()}
      style={{
        ...(pill ? { borderRadius: 'var(--omt-radius-pill)' } : {}),
        ...style,
      }}
      {...rest}
    />
  );
}
