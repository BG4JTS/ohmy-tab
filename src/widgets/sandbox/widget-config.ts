import type { WidgetConfigField } from '@/marketplace/registry-schema';
import type { WidgetInstanceConfig } from '@/schemas/dotfiles-defaults';

export function buildResolvedWidgetConfig(
  schema: readonly WidgetConfigField[],
  overrides?: WidgetInstanceConfig,
): WidgetInstanceConfig {
  const out: WidgetInstanceConfig = {};
  for (const field of schema) {
    const raw = overrides?.[field.key];
    if (field.type === 'string') {
      out[field.key] = typeof raw === 'string' ? raw : (field.default ?? '');
    } else if (field.type === 'number') {
      out[field.key] =
        typeof raw === 'number' && Number.isFinite(raw) ? raw : (field.default ?? 0);
    } else if (field.type === 'boolean') {
      out[field.key] = typeof raw === 'boolean' ? raw : (field.default ?? false);
    } else if (field.type === 'select') {
      const valid =
        typeof raw === 'string' && field.options.some((opt) => opt.value === raw);
      out[field.key] = valid ? raw : field.default;
    }
  }
  return out;
}
