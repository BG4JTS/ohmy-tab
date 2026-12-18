export interface CssPropertyEntry {
  name: string;
  values: readonly string[];
}

/**
 * Curated catalog of ~120 high-frequency standard CSS properties and keyword
 * completions for L2 CssDeclarationsEditor and L3 ProCssStudio autocomplete.
 */
export const CSS_PROPERTY_CATALOG: readonly CssPropertyEntry[] = [
  // Layout & Box Model
  { name: 'display', values: ['flex', 'grid', 'block', 'inline-flex', 'none'] },
  { name: 'position', values: ['relative', 'absolute', 'fixed', 'sticky', 'static'] },
  { name: 'inset', values: ['0', 'auto', '8px', '16px'] },
  { name: 'top', values: ['0', 'auto', '8px', '16px'] },
  { name: 'right', values: ['0', 'auto', '8px', '16px'] },
  { name: 'bottom', values: ['0', 'auto', '16px', '24px'] },
  { name: 'left', values: ['0', 'auto', '8px', '16px'] },
  { name: 'width', values: ['auto', '100%', 'fit-content', 'max-content'] },
  { name: 'min-width', values: ['0', '100%', 'fit-content'] },
  { name: 'max-width', values: ['none', '100%', '42rem', '64rem'] },
  { name: 'height', values: ['auto', '100%', 'fit-content'] },
  { name: 'min-height', values: ['0', '44px', '100%'] },
  { name: 'max-height', values: ['none', '100%', '80vh'] },
  { name: 'margin', values: ['0', 'auto', '8px', '16px'] },
  { name: 'margin-top', values: ['0', '8px', '16px', 'auto'] },
  { name: 'margin-right', values: ['0', '8px', '16px', 'auto'] },
  { name: 'margin-bottom', values: ['0', '8px', '16px', 'auto'] },
  { name: 'margin-left', values: ['0', '8px', '16px', 'auto'] },
  { name: 'padding', values: ['0', '8px', '12px', '16px', '20px'] },
  { name: 'padding-inline', values: ['8px', '12px', '16px', '24px'] },
  { name: 'padding-block', values: ['6px', '10px', '16px'] },
  { name: 'padding-top', values: ['0', '8px', '12px', '16px'] },
  { name: 'padding-right', values: ['0', '8px', '12px', '16px'] },
  { name: 'padding-bottom', values: ['0', '8px', '12px', '16px'] },
  { name: 'padding-left', values: ['0', '8px', '12px', '16px'] },
  { name: 'overflow', values: ['hidden', 'auto', 'visible', 'clip'] },
  { name: 'overflow-x', values: ['hidden', 'auto', 'visible'] },
  { name: 'overflow-y', values: ['hidden', 'auto', 'visible'] },
  { name: 'box-sizing', values: ['border-box', 'content-box'] },
  { name: 'aspect-ratio', values: ['1 / 1', '16 / 9', '4 / 3', 'auto'] },

  // Flexbox & Grid
  {
    name: 'flex-direction',
    values: ['row', 'column', 'row-reverse', 'column-reverse'],
  },
  { name: 'flex-wrap', values: ['nowrap', 'wrap', 'wrap-reverse'] },
  { name: 'flex', values: ['1', '0 0 auto', '1 1 0%'] },
  { name: 'flex-grow', values: ['0', '1'] },
  { name: 'flex-shrink', values: ['0', '1'] },
  {
    name: 'justify-content',
    values: ['center', 'flex-start', 'flex-end', 'space-between', 'space-around'],
  },
  {
    name: 'align-items',
    values: ['center', 'flex-start', 'flex-end', 'stretch', 'baseline'],
  },
  {
    name: 'align-self',
    values: ['auto', 'center', 'flex-start', 'flex-end', 'stretch'],
  },
  { name: 'place-items', values: ['center', 'start', 'stretch'] },
  { name: 'gap', values: ['4px', '8px', '12px', '16px', '24px'] },
  { name: 'row-gap', values: ['8px', '12px', '16px'] },
  { name: 'column-gap', values: ['8px', '12px', '16px'] },
  {
    name: 'grid-template-columns',
    values: [
      'repeat(2, minmax(0, 1fr))',
      'repeat(4, minmax(0, 1fr))',
      'repeat(8, minmax(0, 1fr))',
    ],
  },
  { name: 'grid-auto-rows', values: ['100px', '120px', '140px', 'auto'] },
  { name: 'order', values: ['0', '1', '-1'] },

  // Colors & Background
  {
    name: 'color',
    values: [
      'var(--omt-on-surface)',
      'var(--omt-primary)',
      'var(--omt-on-bg)',
      'inherit',
    ],
  },
  {
    name: 'background',
    values: ['transparent', 'var(--omt-surface)', 'var(--omt-primary-container)'],
  },
  {
    name: 'background-color',
    values: [
      'transparent',
      'var(--omt-surface-low)',
      'var(--omt-surface-high)',
      'var(--omt-primary)',
    ],
  },
  {
    name: 'background-image',
    values: [
      'none',
      'linear-gradient(135deg, var(--omt-primary-container), transparent)',
    ],
  },
  { name: 'background-size', values: ['cover', 'contain', 'auto'] },
  { name: 'background-position', values: ['center', 'top', 'bottom'] },
  { name: 'background-clip', values: ['border-box', 'padding-box', 'text'] },
  { name: 'opacity', values: ['1', '0.9', '0.75', '0.5', '0'] },
  { name: 'mix-blend-mode', values: ['normal', 'multiply', 'screen', 'overlay'] },
  { name: 'accent-color', values: ['var(--omt-primary)', 'auto'] },
  { name: 'caret-color', values: ['var(--omt-primary)', 'auto'] },

  // Borders & Outline
  {
    name: 'border',
    values: [
      'none',
      '1px solid var(--omt-outline-variant)',
      '1px solid var(--omt-primary)',
    ],
  },
  { name: 'border-width', values: ['0', '1px', '2px'] },
  { name: 'border-style', values: ['solid', 'dashed', 'dotted', 'none'] },
  {
    name: 'border-color',
    values: ['transparent', 'var(--omt-outline-variant)', 'var(--omt-primary)'],
  },
  { name: 'border-top', values: ['none', '1px solid var(--omt-outline-variant)'] },
  { name: 'border-right', values: ['none', '1px solid var(--omt-outline-variant)'] },
  { name: 'border-bottom', values: ['none', '1px solid var(--omt-outline-variant)'] },
  { name: 'border-left', values: ['none', '1px solid var(--omt-outline-variant)'] },
  {
    name: 'border-radius',
    values: ['0px', '4px', '12px', '16px', '24px', '28px', '9999px'],
  },
  { name: 'border-top-left-radius', values: ['0px', '12px', '24px'] },
  { name: 'border-top-right-radius', values: ['0px', '12px', '24px'] },
  { name: 'border-bottom-left-radius', values: ['0px', '12px', '24px'] },
  { name: 'border-bottom-right-radius', values: ['0px', '12px', '24px'] },
  { name: 'outline', values: ['none', '2px solid var(--omt-primary)'] },
  { name: 'outline-offset', values: ['0px', '2px', '4px'] },

  // Typography
  {
    name: 'font-family',
    values: [
      'var(--omt-font-family)',
      'system-ui, sans-serif',
      'ui-monospace, monospace',
      'Georgia, serif',
    ],
  },
  { name: 'font-size', values: ['12px', '14px', '16px', '20px', '32px', '64px'] },
  { name: 'font-weight', values: ['200', '300', '400', '500', '600', '700'] },
  { name: 'font-style', values: ['normal', 'italic'] },
  { name: 'font-variant-numeric', values: ['tabular-nums', 'normal'] },
  { name: 'line-height', values: ['1', '1.2', '1.4', '1.6'] },
  { name: 'letter-spacing', values: ['-0.04em', '-0.02em', '0', '0.04em', '0.1em'] },
  { name: 'text-align', values: ['left', 'center', 'right'] },
  { name: 'text-transform', values: ['none', 'uppercase', 'lowercase', 'capitalize'] },
  { name: 'text-decoration', values: ['none', 'underline'] },
  { name: 'text-shadow', values: ['none', '0 2px 12px rgba(0, 0, 0, 0.35)'] },
  { name: 'text-overflow', values: ['ellipsis', 'clip'] },
  { name: 'white-space', values: ['normal', 'nowrap', 'pre-wrap'] },
  { name: 'word-break', values: ['normal', 'break-word', 'break-all'] },

  // Effects, Filters & Shadows
  {
    name: 'box-shadow',
    values: ['none', 'var(--omt-shadow-card)', '0 8px 24px rgba(0, 0, 0, 0.25)'],
  },
  {
    name: 'backdrop-filter',
    values: ['none', 'blur(8px)', 'blur(16px)', 'blur(24px) saturate(140%)'],
  },
  {
    name: 'filter',
    values: [
      'none',
      'brightness(1.05)',
      'contrast(1.1)',
      'saturate(1.2)',
      'drop-shadow(0 4px 12px rgba(0,0,0,0.3))',
    ],
  },
  { name: 'clip-path', values: ['none', 'inset(0 round 16px)'] },
  { name: 'mask-image', values: ['none'] },

  // Transforms & Motion
  {
    name: 'transform',
    values: ['none', 'translateY(-2px)', 'scale(1.02)', 'scale(0.98)'],
  },
  { name: 'transform-origin', values: ['center', 'top', 'bottom'] },
  { name: 'translate', values: ['none', '0 -2px'] },
  { name: 'scale', values: ['1', '1.03', '0.97'] },
  { name: 'rotate', values: ['0deg', '2deg', '-2deg'] },
  {
    name: 'transition',
    values: [
      'none',
      'transform var(--omt-duration) var(--omt-ease)',
      'background-color var(--omt-duration) var(--omt-ease)',
    ],
  },
  {
    name: 'transition-property',
    values: ['transform', 'opacity', 'background-color', 'border-color', 'box-shadow'],
  },
  { name: 'transition-duration', values: ['90ms', '180ms', '320ms'] },
  {
    name: 'transition-timing-function',
    values: ['var(--omt-ease)', 'ease-out', 'linear'],
  },
  { name: 'will-change', values: ['auto', 'transform', 'opacity'] },

  // Interactivity & Misc
  { name: 'cursor', values: ['pointer', 'default', 'text', 'grab', 'not-allowed'] },
  { name: 'pointer-events', values: ['auto', 'none'] },
  { name: 'user-select', values: ['auto', 'none', 'text'] },
  { name: 'visibility', values: ['visible', 'hidden'] },
  {
    name: 'z-index',
    values: [
      'auto',
      'var(--omt-z-canvas)',
      'var(--omt-z-dock)',
      'var(--omt-z-omnibar)',
    ],
  },
  { name: 'isolation', values: ['auto', 'isolate'] },
  { name: 'contain', values: ['none', 'layout', 'paint', 'content'] },
  { name: 'content-visibility', values: ['visible', 'auto'] },
  { name: 'scroll-behavior', values: ['auto', 'smooth'] },
  { name: 'scrollbar-width', values: ['auto', 'thin', 'none'] },
  { name: 'object-fit', values: ['cover', 'contain', 'fill'] },
  { name: 'object-position', values: ['center', 'top', 'bottom'] },
  { name: 'fill', values: ['currentColor', 'none', 'var(--omt-primary)'] },
  { name: 'stroke', values: ['currentColor', 'none', 'var(--omt-primary)'] },
  { name: 'stroke-width', values: ['1', '1.5', '2'] },
  { name: 'resize', values: ['none', 'both', 'horizontal', 'vertical'] },
  { name: 'appearance', values: ['none', 'auto'] },
  { name: 'color-scheme', values: ['dark', 'light', 'dark light'] },
];

const PROPERTY_MAP = new Map<string, CssPropertyEntry>(
  CSS_PROPERTY_CATALOG.map((entry) => [entry.name, entry]),
);

export function searchCssProperties(prefix: string, limit = 12): CssPropertyEntry[] {
  const q = prefix.trim().toLowerCase();
  if (!q) return CSS_PROPERTY_CATALOG.slice(0, limit);

  const starts: CssPropertyEntry[] = [];
  const contains: CssPropertyEntry[] = [];

  for (const entry of CSS_PROPERTY_CATALOG) {
    if (entry.name.startsWith(q)) {
      starts.push(entry);
    } else if (entry.name.includes(q)) {
      contains.push(entry);
    }
  }

  return [...starts, ...contains].slice(0, limit);
}

export function getPropertyKeywordCompletions(propertyName: string): readonly string[] {
  return PROPERTY_MAP.get(propertyName.trim().toLowerCase())?.values ?? [];
}
