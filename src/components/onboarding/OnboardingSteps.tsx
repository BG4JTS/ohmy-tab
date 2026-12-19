import {
  CheckCircle,
  CursorClick,
  EyeSlash,
  Keyboard,
  MagnifyingGlass,
  Sparkle,
  Terminal,
} from '@phosphor-icons/react';
import { useI18n } from '@/i18n/use-i18n';
import { WORKSPACE_PRESETS } from '@/themes/studio-presets';
import type { ColorMode, ThemeParadigm } from '@/themes/types';
import { Button, Surface } from '@/ui';
import {
  ONBOARDING_MODE_OPTIONS,
  ONBOARDING_PARADIGM_OPTIONS,
  ONBOARDING_TRICKS,
} from './onboarding-steps';

export function OnboardingStepOne({
  paradigm,
  mode,
  onSelectParadigm,
  onSelectMode,
}: {
  paradigm: ThemeParadigm;
  mode: ColorMode;
  onSelectParadigm: (p: ThemeParadigm) => void;
  onSelectMode: (m: ColorMode) => void;
}) {
  const { t } = useI18n('help');
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-semibold">{t('onboarding.step1.title')}</h3>
        <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
          {t('onboarding.step1.desc')}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {ONBOARDING_PARADIGM_OPTIONS.map((opt) => {
          const active = paradigm === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectParadigm(opt.id)}
              aria-pressed={active}
              className="omt-focus-ring flex cursor-pointer flex-col items-start gap-1.5 rounded-2xl p-3.5 text-left transition-colors"
              style={{
                backgroundColor: active
                  ? 'var(--omt-primary-container)'
                  : 'var(--omt-surface-high)',
                color: active
                  ? 'var(--omt-on-primary-container)'
                  : 'var(--omt-on-surface)',
                border: active
                  ? '1.5px solid var(--omt-primary)'
                  : '1px solid var(--omt-outline-variant)',
              }}
            >
              <div className="flex w-full items-center justify-between gap-1">
                {opt.id === 'terminal-mono' ? (
                  <Terminal size={16} weight="duotone" aria-hidden="true" />
                ) : (
                  <Sparkle
                    size={16}
                    weight={active ? 'fill' : 'duotone'}
                    aria-hidden="true"
                  />
                )}
                {active ? (
                  <CheckCircle size={15} weight="fill" aria-hidden="true" />
                ) : null}
              </div>
              <span className="text-xs font-semibold">{opt.label}</span>
              <span className="text-[11px] leading-snug opacity-80">
                {t(opt.descKey)}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-col gap-1.5">
        <span
          className="text-xs font-medium"
          style={{ color: 'var(--omt-on-surface-variant)' }}
        >
          {t('onboarding.step1.modeLabel')}
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {ONBOARDING_MODE_OPTIONS.map((opt) => {
            const active = mode === opt.id;
            return (
              <Button
                key={opt.id}
                variant={active ? 'primary' : 'secondary'}
                size="sm"
                pill
                aria-pressed={active}
                onClick={() => onSelectMode(opt.id)}
              >
                {t(opt.labelKey)}
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function OnboardingStepTwo({
  selectedPresetId,
  zenMode,
  onSelectPreset,
  onSelectZenOnly,
}: {
  selectedPresetId: string | null;
  zenMode: boolean;
  onSelectPreset: (id: string) => void;
  onSelectZenOnly: () => void;
}) {
  const { t } = useI18n('help');
  const zenActive = selectedPresetId === 'zen-focus' || zenMode;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-semibold">{t('onboarding.step2.title')}</h3>
        <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
          {t('onboarding.step2.desc')}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {WORKSPACE_PRESETS.map((preset) => {
          const active = selectedPresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset.id)}
              aria-pressed={active}
              className="omt-focus-ring flex cursor-pointer flex-col items-start gap-1 rounded-2xl p-3 text-left transition-colors"
              style={{
                backgroundColor: active
                  ? 'var(--omt-primary-container)'
                  : 'var(--omt-surface-high)',
                color: active
                  ? 'var(--omt-on-primary-container)'
                  : 'var(--omt-on-surface)',
                border: active
                  ? '1.5px solid var(--omt-primary)'
                  : '1px solid var(--omt-outline-variant)',
              }}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-xs font-semibold">{preset.label}</span>
                {active ? (
                  <CheckCircle size={14} weight="fill" aria-hidden="true" />
                ) : null}
              </div>
              <span className="text-[11px] leading-snug opacity-80">{preset.desc}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={onSelectZenOnly}
          aria-pressed={zenActive}
          className="omt-focus-ring flex cursor-pointer flex-col items-start gap-1 rounded-2xl p-3 text-left transition-colors"
          style={{
            backgroundColor: zenActive
              ? 'var(--omt-tertiary-container)'
              : 'var(--omt-surface-high)',
            color: zenActive
              ? 'var(--omt-on-tertiary-container)'
              : 'var(--omt-on-surface)',
            border: zenActive
              ? '1.5px solid var(--omt-tertiary)'
              : '1px solid var(--omt-outline-variant)',
          }}
        >
          <div className="flex w-full items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold">
              <EyeSlash size={14} aria-hidden="true" />
              {t('onboarding.step2.zenFocus')}
            </span>
            {zenActive ? (
              <CheckCircle size={14} weight="fill" aria-hidden="true" />
            ) : null}
          </div>
          <span className="text-[11px] leading-snug opacity-80">
            {t('onboarding.step2.zenFocusDesc')}
          </span>
        </button>
      </div>
    </div>
  );
}

export function OnboardingStepThree() {
  const { t } = useI18n('help');
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-semibold">{t('onboarding.step3.title')}</h3>
        <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
          {t('onboarding.step3.desc')}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        {ONBOARDING_TRICKS.map((tip) => (
          <Surface
            key={tip.id}
            variant="default"
            rounded="control"
            className="flex items-start gap-3 p-3"
          >
            <span className="mt-0.5 shrink-0" style={{ color: 'var(--omt-primary)' }}>
              {tip.id === 'omnibar' ? (
                <MagnifyingGlass size={18} weight="duotone" aria-hidden="true" />
              ) : tip.id === 'canvas' ? (
                <CursorClick size={18} weight="duotone" aria-hidden="true" />
              ) : (
                <Keyboard size={18} weight="duotone" aria-hidden="true" />
              )}
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-semibold">{t(tip.titleKey)}</span>
              <span
                className="text-xs leading-relaxed"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                {t(tip.descKey)}
              </span>
            </div>
          </Surface>
        ))}
      </div>
    </div>
  );
}
