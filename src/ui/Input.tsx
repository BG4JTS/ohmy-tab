import type { InputHTMLAttributes, Ref } from 'react';

export type InputSize = 'sm' | 'md';

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: InputSize;
  ref?: Ref<HTMLInputElement>;
}

const SIZE_CLASS: Record<InputSize, string> = {
  sm: 'px-2.5 py-1.5 text-xs',
  md: 'px-3 py-2 text-sm',
};

export function Input({ size = 'md', className = '', ref, ...rest }: InputProps) {
  return (
    <input
      ref={ref}
      className={`omt-input w-full min-w-0 ${SIZE_CLASS[size]} ${className}`.trim()}
      {...rest}
    />
  );
}
