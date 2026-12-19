import { ArrowLeft, ArrowRight, Compass, Sparkle, X } from '@phosphor-icons/react';
import { useId, useState } from 'react';
import { getExtensionVersion } from '@/components/debug/debug-diagnostics';
import type { LocalePreference } from '@/i18n/registry';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { WORKSPACE_PRESETS } from '@/themes/studio-presets';
import { Badge, Button, Dialog, IconButton } from '@/ui';
import { markOnboardingStatus } from '@/utils/onboarding-storage';
import {
  OnboardingStepOne,
  OnboardingStepThree,
  OnboardingStepTwo,
} from './OnboardingSteps';
import { ONBOARDING_LOCALE_OPTIONS } from './onboarding-steps';

export interface OnboardingModalProps {
  onClose: () => void;
  onStartTour: () => void;
}

const TOTAL_STEPS = 3;

export default function OnboardingModal({
  onClose,
  onStartTour,
}: OnboardingModalProps) {
  const { t } = useI18n('help');
  const titleId = useId();
  const [step, setStep] = useState(1);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);

  const paradigm = useSettingsStore((s) => s.theme.paradigm);
  const mode = useSettingsStore((s) => s.theme.mode);
  const locale = useSettingsStore((s) => s.locale);
  const zenMode = useSettingsStore((s) => s.layout.zenMode);
  const setParadigm = useSettingsStore((s) => s.setParadigm);
  const setColorMode = useSettingsStore((s) => s.setColorMode);
  const setLocale = useSettingsStore((s) => s.setLocale);
  const applyWorkspacePreset = useSettingsStore((s) => s.applyWorkspacePreset);
  const toggleZenMode = useSettingsStore((s) => s.toggleZenMode);

  const version = getExtensionVersion();

  const handleDismiss = () => {
    markOnboardingStatus('dismissed', version);
    onClose();
  };

  const handleComplete = () => {
    markOnboardingStatus('completed', version);
    onClose();
  };

  const handleStartTour = () => {
    markOnboardingStatus('completed', version);
    onClose();
    onStartTour();
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = WORKSPACE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    applyWorkspacePreset(preset);
    if (zenMode) toggleZenMode();
  };

  const handleToggleZenOnly = () => {
    setSelectedPresetId('zen-focus');
    if (!zenMode) toggleZenMode();
  };

  return (
    <Dialog
      open
      onClose={handleDismiss}
      ariaLabelledBy={titleId}
      maxWidthClassName="max-w-xl"
      className="gap-4 p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkle
            size={18}
            weight="duotone"
            aria-hidden="true"
            style={{ color: 'var(--omt-primary)' }}
          />
          <h2 id={titleId} className="text-base font-semibold">
            {t('onboarding.title')}
          </h2>
          <Badge tone="secondary" size="sm">
            {t('onboarding.stepOf', { current: step, total: TOTAL_STEPS })}
          </Badge>
        </div>

        <div className="flex items-center gap-1.5">
          <label className="sr-only" htmlFor={`${titleId}-locale`}>
            {t('onboarding.localeLabel')}
          </label>
          <select
            id={`${titleId}-locale`}
            value={locale}
            onChange={(e) => setLocale(e.target.value as LocalePreference)}
            className="omt-input h-7 rounded-full px-2 text-xs"
          >
            {ONBOARDING_LOCALE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <IconButton
            onClick={handleDismiss}
            aria-label={t('onboarding.skip')}
            size="sm"
            pill
          >
            <X size={16} weight="bold" aria-hidden="true" />
          </IconButton>
        </div>
      </div>

      {step === 1 ? (
        <OnboardingStepOne
          paradigm={paradigm}
          mode={mode}
          onSelectParadigm={setParadigm}
          onSelectMode={setColorMode}
        />
      ) : null}
      {step === 2 ? (
        <OnboardingStepTwo
          selectedPresetId={selectedPresetId}
          zenMode={zenMode}
          onSelectPreset={handleApplyPreset}
          onSelectZenOnly={handleToggleZenOnly}
        />
      ) : null}
      {step === 3 ? <OnboardingStepThree /> : null}

      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"
        style={{ borderColor: 'var(--omt-outline-variant)' }}
      >
        <div className="flex items-center gap-1.5">
          {[1, 2, 3].map((dot) => (
            <span
              key={dot}
              aria-hidden="true"
              className="h-1.5 rounded-full transition-transform"
              style={{
                width: dot === step ? '18px' : '6px',
                backgroundColor:
                  dot === step ? 'var(--omt-primary)' : 'var(--omt-outline-variant)',
              }}
            />
          ))}
          <Button
            variant="ghost"
            size="sm"
            pill
            onClick={handleDismiss}
            className="ml-1"
          >
            {t('onboarding.skip')}
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {step > 1 ? (
            <Button
              variant="secondary"
              size="sm"
              pill
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              <ArrowLeft size={13} aria-hidden="true" />
              {t('onboarding.back')}
            </Button>
          ) : null}
          {step < TOTAL_STEPS ? (
            <Button
              variant="primary"
              size="sm"
              pill
              onClick={() => setStep((s) => Math.min(TOTAL_STEPS, s + 1))}
            >
              {t('onboarding.next')}
              <ArrowRight size={13} aria-hidden="true" />
            </Button>
          ) : (
            <>
              <Button variant="tonal" size="sm" pill onClick={handleStartTour}>
                <Compass size={14} aria-hidden="true" />
                {t('onboarding.startTour')}
              </Button>
              <Button variant="primary" size="sm" pill onClick={handleComplete}>
                {t('onboarding.finish')}
              </Button>
            </>
          )}
        </div>
      </div>
    </Dialog>
  );
}
