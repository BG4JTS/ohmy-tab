/**
 * Public, version-stable DOM selector contract (`data-omt-part`) for OhMyTab.
 *
 * Used by:
 * - L2 Click-to-Style visual CSS inspector (element picking & scoped rules)
 * - L3 Pro CSS Studio autocomplete & documentation
 * - Track A declarative widgets (`widget-card`, `widget-header`)
 * - Track B showcase mode transitions (`canvas`, `dock`, `footer`)
 */
export const OMT_PARTS = [
  'canvas',
  'hero-clock',
  'hero-clock-time',
  'hero-clock-meta',
  'omnibar-wrap',
  'omnibar',
  'omnibar-engine',
  'omnibar-input',
  'omnibar-submit',
  'omnibar-dropdown',
  'desktop-grid',
  'widget-slot',
  'widget-card',
  'widget-header',
  'app-tile',
  'app-icon',
  'app-label',
  'dock',
  'footer',
  'overlay-surface',
] as const;

export type OmtPartId = (typeof OMT_PARTS)[number];

const OMT_PART_SET: ReadonlySet<string> = new Set(OMT_PARTS);

export function isOmtPartId(value: string): value is OmtPartId {
  return OMT_PART_SET.has(value);
}
