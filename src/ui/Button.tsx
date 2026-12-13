import type { ButtonHTMLAttributes, Ref } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'tonal' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  pill?: boolean;
  fullWidth?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'omt-btn-primary omt-m3-morph',
  secondary: 'omt-btn-secondary',
  tonal: 'omt-btn-tonal omt-m3-morph',
  ghost: 'omt-btn-ghost',
  danger: 'omt-btn-danger',
};

const SIZE_CLASS: Record<ButtonSize, string> = {
  sm: 'px-2.5 py-1.5 text-xs',
  md: 'px-3.5 py-2 text-sm',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  pill = false,
  fullWidth = false,
  type = 'button',
  className = '',
  style,
  ref,
  ...rest
}: ButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      className={`omt-btn ${VARIANT_CLASS[variant]} ${SIZE_CLASS[size]} ${fullWidth ? 'w-full' : ''} ${className}`.trim()}
      style={{
        ...(pill ? { borderRadius: 'var(--omt-radius-pill)' } : {}),
        ...style,
      }}
      {...rest}
    />
  );
}
