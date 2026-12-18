import { useMemo, useState } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Input, Surface } from '@/ui';
import { collectThemeTokensSnapshot } from './debug-diagnostics';

export function DebugTokensTab() {
  const { t } = useI18n('debug');
  const paradigm = useSettingsStore((s) => s.theme.paradigm);
  const mode = useSettingsStore((s) => s.theme.mode);
  const seedColor = useSettingsStore((s) => s.theme.seedColor);
  const m3Variant = useSettingsStore((s) => s.theme.m3Variant);
  const fontFamily = useSettingsStore((s) => s.theme.fontFamily);

  const [query, setQuery] = useState('');

  const tokens = useMemo(() => {
    void paradigm;
    void mode;
    void seedColor;
    void m3Variant;
    void fontFamily;
    return collectThemeTokensSnapshot();
  }, [paradigm, mode, seedColor, m3Variant, fontFamily]);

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
              </div>
              <code
                className="max-w-[46%] truncate font-mono text-[10px]"
                style={{ color: 'var(--omt-on-surface-variant)' }}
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
