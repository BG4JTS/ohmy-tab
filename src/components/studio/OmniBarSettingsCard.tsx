import { Trash } from '@phosphor-icons/react';
import { useState } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import {
  DEFAULT_OMNIBAR_CONFIG,
  type OmniBarSuggestProvider,
} from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Button, SegmentedControl, Surface } from '@/ui';
import { clearSearchHistory } from '@/widgets/omnibar/omnibar-history';

export function OmniBarSettingsCard() {
  const { t } = useI18n(['studio']);
  const omnibar = useSettingsStore((s) => s.omnibar ?? DEFAULT_OMNIBAR_CONFIG);
  const updateOmniBar = useSettingsStore((s) => s.updateOmniBar);
  const [cleared, setCleared] = useState(false);

  const providerOptions: readonly { value: OmniBarSuggestProvider; label: string }[] = [
    { value: 'auto', label: t('studio.omnibar.provider.auto') },
    { value: 'bing', label: 'Bing' },
    { value: 'google', label: 'Google' },
    { value: 'baidu', label: 'Baidu' },
    { value: 'duckduckgo', label: 'DDG' },
  ];

  const handleClear = () => {
    clearSearchHistory();
    setCleared(true);
    setTimeout(() => setCleared(false), 1800);
  };

  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
        {t('studio.omnibar.title')}
      </h3>

      <div className="flex flex-col gap-2">
        <Surface
          variant="default"
          rounded="control"
          className="flex flex-col gap-1.5 px-3 py-2.5 text-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <span>{t('studio.omnibar.suggestions')}</span>
            <button
              type="button"
              role="switch"
              aria-checked={omnibar.suggestionsEnabled}
              aria-label={t('studio.omnibar.suggestions')}
              onClick={() =>
                updateOmniBar({ suggestionsEnabled: !omnibar.suggestionsEnabled })
              }
              className="omt-focus-ring relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors"
              style={{
                backgroundColor: omnibar.suggestionsEnabled
                  ? 'var(--omt-primary)'
                  : 'var(--omt-outline-variant)',
              }}
            >
              <span
                aria-hidden="true"
                className="block h-4 w-4 rounded-full transition-transform"
                style={{
                  backgroundColor: omnibar.suggestionsEnabled
                    ? 'var(--omt-on-primary)'
                    : 'var(--omt-on-surface)',
                  transform: omnibar.suggestionsEnabled
                    ? 'translateX(24px)'
                    : 'translateX(4px)',
                }}
              />
            </button>
          </div>
          <p
            className="text-[11px] leading-relaxed"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {t('studio.omnibar.suggestionsHint')}
          </p>
        </Surface>

        {omnibar.suggestionsEnabled ? (
          <Surface
            variant="default"
            rounded="control"
            className="flex flex-col gap-2 px-3 py-2.5 text-sm"
          >
            <span className="text-xs font-medium opacity-80">
              {t('studio.omnibar.provider')}
            </span>
            <SegmentedControl
              options={providerOptions}
              value={omnibar.suggestProvider}
              onChange={(suggestProvider) => updateOmniBar({ suggestProvider })}
              ariaLabel={t('studio.omnibar.provider')}
              size="sm"
              fullWidth
            />
          </Surface>
        ) : null}

        <Surface
          variant="default"
          rounded="control"
          className="flex items-center justify-between px-3 py-2.5 text-sm"
        >
          <span>{t('studio.omnibar.history')}</span>
          <button
            type="button"
            role="switch"
            aria-checked={omnibar.historyEnabled}
            aria-label={t('studio.omnibar.history')}
            onClick={() => updateOmniBar({ historyEnabled: !omnibar.historyEnabled })}
            className="omt-focus-ring relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors"
            style={{
              backgroundColor: omnibar.historyEnabled
                ? 'var(--omt-primary)'
                : 'var(--omt-outline-variant)',
            }}
          >
            <span
              aria-hidden="true"
              className="block h-4 w-4 rounded-full transition-transform"
              style={{
                backgroundColor: omnibar.historyEnabled
                  ? 'var(--omt-on-primary)'
                  : 'var(--omt-on-surface)',
                transform: omnibar.historyEnabled
                  ? 'translateX(24px)'
                  : 'translateX(4px)',
              }}
            />
          </button>
        </Surface>

        <Surface
          variant="default"
          rounded="control"
          className="flex items-center justify-between px-3 py-2.5 text-sm"
        >
          <span>{t('studio.omnibar.newTab')}</span>
          <button
            type="button"
            role="switch"
            aria-checked={omnibar.openInNewTab}
            aria-label={t('studio.omnibar.newTab')}
            onClick={() => updateOmniBar({ openInNewTab: !omnibar.openInNewTab })}
            className="omt-focus-ring relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors"
            style={{
              backgroundColor: omnibar.openInNewTab
                ? 'var(--omt-primary)'
                : 'var(--omt-outline-variant)',
            }}
          >
            <span
              aria-hidden="true"
              className="block h-4 w-4 rounded-full transition-transform"
              style={{
                backgroundColor: omnibar.openInNewTab
                  ? 'var(--omt-on-primary)'
                  : 'var(--omt-on-surface)',
                transform: omnibar.openInNewTab
                  ? 'translateX(24px)'
                  : 'translateX(4px)',
              }}
            />
          </button>
        </Surface>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          pill
          fullWidth
          onClick={handleClear}
        >
          <Trash size={13} aria-hidden="true" />
          <span>
            {cleared ? t('studio.omnibar.cleared') : t('studio.omnibar.clearHistory')}
          </span>
        </Button>
      </div>
    </section>
  );
}
