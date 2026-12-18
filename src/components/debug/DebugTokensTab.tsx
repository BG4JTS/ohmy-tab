import { useMemo, useState } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { resolveColorMode } from '@/themes/apply-theme';
import { resolveEffectiveTokenOverrides } from '@/themes/style-compiler';
import { Badge, Input, Surface } from '@/ui';
import { collectThemeTokensSnapshot } from './debug-diagnostics';

const COLOR_VALUE_RE = /^(?:#|rgba?\(|hsla?\(|oklch\(|color-mix\()/i;

export function DebugTokensTab() {
  const { t } = useI18n('debug');
  const paradigm = useSettingsStore((s) => s.theme.paradigm);
  const mode = useSettingsStore((s) => s.theme.mode);
  const seedColor = useSettingsStore((s) => s.theme.seedColor);
  const m3Variant = useSettingsStore((s) => s.theme.m3Variant);
  const fontFamily = useSettingsStore((s) => s.theme.fontFamily);
  const tokenOverrides = useSettingsStore((s) => s.theme.tokenOverrides ?? {});
  const elementStyles = useSettingsStore((s) => s.theme.elementStyles ?? []);

  const [query, setQuery] = useState('');

  const resolvedMode = resolveColorMode(mode);
  const effectiveOverrides = useMemo(
    () => resolveEffectiveTokenOverrides(tokenOverrides, resolvedMode),
    [tokenOverrides, resolvedMode],
  );

  const activeElementStylesCount = useMemo(
    () => elementStyles.filter((rule) => rule.enabled !== false).length,
    [elementStyles],
  );

  const tokens = useMemo(() => {
    void paradigm;
    void mode;
    void seedColor;
    void m3Variant;
    void fontFamily;
    const base = collectThemeTokensSnapshot().map((item) => ({
      name: item.name as string,
      value: effectiveOverrides[item.name] ?? item.value,
      isColor: item.isColor,
      overridden: Object.hasOwn(effectiveOverrides, item.name),
    }));
    const seen = new Set(base.map((item) => item.name));
    for (const [name, value] of Object.entries(effectiveOverrides)) {
      if (seen.has(name)) continue;
      base.push({
        name,
        value,
        isColor: COLOR_VALUE_RE.test(value),
        overridden: true,
      });
    }
    return base.sort((a, b) => Number(b.overridden) - Number(a.overridden));
  }, [paradigm, mode, seedColor, m3Variant, fontFamily, effectiveOverrides]);

  const overriddenCount = Object.keys(effectiveOverrides).length;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return tokens;
    return tokens.filter(
      (item) =>
        item.name.toLowerCase().includes(needle) ||
        item.value.toLowerCase().includes(needle),
    );
  }, [query, tokens]);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone={overriddenCount > 0 ? 'primary' : 'secondary'} size="sm">
          {t('debug.tokens.overriddenCount', { count: overriddenCount })}
        </Badge>
        <Badge tone={activeElementStylesCount > 0 ? 'primary' : 'secondary'} size="sm">
          {t('debug.tokens.elementStylesCount', { count: activeElementStylesCount })}
        </Badge>
      </div>

      <Input
        type="search"
        size="sm"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t('debug.tokens.filterPlaceholder')}
        aria-label={t('debug.tokens.filterPlaceholder')}
      />

      <ul className="flex flex-col gap-1">
        {filtered.map((token) => (
          <li key={token.name}>
            <Surface
              variant="default"
              rounded="control"
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px]"
              style={
                token.overridden ? { borderColor: 'var(--omt-primary)' } : undefined
              }
            >
              <div className="flex min-w-0 items-center gap-2">
                {token.isColor ? (
                  <span
                    aria-hidden="true"
                    className="h-3.5 w-3.5 shrink-0 rounded-full border"
                    style={{
                      backgroundColor: `var(${token.name})`,
                      borderColor: 'var(--omt-outline)',
                    }}
                  />
                ) : null}
                <code className="truncate font-mono font-medium">{token.name}</code>
                {token.overridden ? (
                  <Badge tone="primary" size="sm">
                    {t('debug.tokens.overrideBadge')}
                  </Badge>
                ) : null}
              </div>
              <code
                className="max-w-[42%] truncate font-mono text-[10px]"
                style={{
                  color: token.overridden
                    ? 'var(--omt-primary)'
                    : 'var(--omt-on-surface-variant)',
                }}
                title={token.value}
              >
                {token.value}
              </code>
            </Surface>
          </li>
        ))}
      </ul>
    </div>
  );
}
