import type { FontFamilyPreference } from './types';

export const DEFAULT_SEED_COLOR = '#2f6f5e';

export const FONT_STACKS: Record<FontFamilyPreference, string> = {
  sans: '"Segoe UI Variable Text", "Segoe UI", -apple-system, BlinkMacSystemFont, system-ui, sans-serif',
  serif: 'Georgia, "Times New Roman", "Songti SC", "Noto Serif SC", serif',
  mono: '"JetBrains Mono", "Cascadia Code", "Fira Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
};

const HEX_COLOR_RE = /^#([0-9a-fA-F]{6})$/;

export function normalizeSeedHex(hex: string): string {
  const trimmed = hex.trim();
  if (HEX_COLOR_RE.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  return DEFAULT_SEED_COLOR;
}
