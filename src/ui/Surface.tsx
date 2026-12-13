import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';

export type SurfaceVariant = 'low' | 'default' | 'high' | 'card';
export type SurfaceRadius = 'card' | 'control' | 'pill' | 'dock';

export interface SurfaceProps extends HTMLAttributes<HTMLElement> {
  variant?: SurfaceVariant;
  bordered?: boolean;
  rounded?: SurfaceRadius;
  as?: 'div' | 'section' | 'aside' | 'nav' | 'header' | 'footer';
  children?: ReactNode;
}

const SURFACE_BG: Record<Exclude<SurfaceVariant, 'card'>, string> = {
  low: 'var(--omt-surface-low)',
  default: 'var(--omt-surface)',
  high: 'var(--omt-surface-high)',
};

const RADIUS_VAR: Record<SurfaceRadius, string> = {
  card: 'var(--omt-radius-card)',
  control: 'var(--omt-radius-control)',
  pill: 'var(--omt-radius-pill)',
  dock: 'var(--omt-radius-dock)',
};

export function Surface({
  variant = 'default',
  bordered = true,
  rounded = 'card',
  as = 'div',
  className = '',
  style,
  children,
  ...rest
}: SurfaceProps) {
  const Tag = as;
  const isCard = variant === 'card';
  const mergedStyle: CSSProperties = {
    ...(isCard
      ? {}
      : {
          backgroundColor: SURFACE_BG[variant],
          color: 'var(--omt-on-surface)',
          borderRadius: RADIUS_VAR[rounded],
          border: bordered ? '1px solid var(--omt-outline-variant)' : undefined,
        }),
    ...style,
  };

  return (
    <Tag
      className={`${isCard ? 'omt-card ' : ''}${className}`.trim()}
      style={mergedStyle}
      {...rest}
    >
      {children}
    </Tag>
  );
}
