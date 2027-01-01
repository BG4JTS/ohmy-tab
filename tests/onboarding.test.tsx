import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import OnboardingModal from '@/components/onboarding/OnboardingModal';
import { resolveActiveTourSteps } from '@/components/onboarding/onboarding-steps';
import { preloadI18nSync } from '@/i18n/test-helpers';
import { useSettingsStore } from '@/stores/use-settings-store';
import {
  getOnboardingState,
  hasWhatsNewVersion,
  ONBOARDING_STORAGE_KEY,
  resolveInitialOnboardingState,
  setUpdatePreferences,
  shouldAutoCheckUpdates,
  shouldAutoShowWhatsNew,
  shouldShowOnboardingOnBoot,
} from '@/utils/onboarding-storage';

describe('onboarding storage & lifecycle', () => {
  beforeEach(() => {
    useSettingsStore.getState().resetDefaults();
    localStorage.clear();
    preloadI18nSync(['en-US', 'zh-CN']);
  });

  it('marks fresh install as pending and shows onboarding on boot', () => {
    expect(shouldShowOnboardingOnBoot('0.7.0')).toBe(true);
    const state = getOnboardingState();
    expect(state?.status).toBe('pending');
    expect(state?.lastSeenVersion).toBe('0.7.0');
  });

  it('silently migrates upgrading users without popping onboarding', () => {
    localStorage.setItem('omt:l1:theme-snapshot', '{}');
    expect(shouldShowOnboardingOnBoot('0.7.0')).toBe(false);
    expect(hasWhatsNewVersion('0.7.0')).toBe(true);
    expect(getOnboardingState()?.status).toBe('completed');
  });

  it('preserves dismissed state on subsequent boots', () => {
    localStorage.setItem(
      ONBOARDING_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        status: 'dismissed',
        lastSeenVersion: '0.7.0',
      }),
    );
    const state = resolveInitialOnboardingState('0.7.0');
    expect(state.status).toBe('dismissed');
    expect(shouldShowOnboardingOnBoot('0.7.0')).toBe(false);
  });

  it('defaults update preferences to enabled and persists user opt-out', () => {
    expect(shouldAutoShowWhatsNew()).toBe(true);
    expect(shouldAutoCheckUpdates()).toBe(true);
    setUpdatePreferences({ autoShowWhatsNew: false, autoCheckUpdates: false });
    expect(shouldAutoShowWhatsNew()).toBe(false);
    expect(shouldAutoCheckUpdates()).toBe(false);
    setUpdatePreferences({ autoShowWhatsNew: true });
    expect(shouldAutoShowWhatsNew()).toBe(true);
    expect(shouldAutoCheckUpdates()).toBe(false);
  });

  it('skips missing tour anchors and always retains finish step', () => {
    const steps = resolveActiveTourSteps();
    expect(steps.some((s) => s.id === 'finish')).toBe(true);
    expect(steps.length).toBe(1);
  });
});

describe('OnboardingModal', () => {
  beforeEach(() => {
    useSettingsStore.getState().resetDefaults();
    localStorage.clear();
    preloadI18nSync(['en-US', 'zh-CN']);
  });

  it('allows switching paradigm live and advancing through all 3 steps', () => {
    const onClose = vi.fn();
    const onStartTour = vi.fn();

    render(<OnboardingModal onClose={onClose} onStartTour={onStartTour} />);

    // Step 1: pick Material You (M3)
    fireEvent.click(screen.getByRole('button', { name: /Material You \(M3\)/i }));
    expect(useSettingsStore.getState().theme.paradigm).toBe('material-you-m3');

    // Step 2: presets
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getByText(/Choose Your Starting Workspace/i)).toBeTruthy();

    // Step 3: tricks + start tour
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getByText(/3 Tricks to Know/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /30s Guided Tour/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onStartTour).toHaveBeenCalledTimes(1);
    expect(getOnboardingState()?.status).toBe('completed');
  });

  it('persists dismissed state when clicking Skip', () => {
    const onClose = vi.fn();
    render(<OnboardingModal onClose={onClose} onStartTour={vi.fn()} />);

    const skipButtons = screen.getAllByRole('button', { name: /Skip/i });
    const lastSkip = skipButtons[skipButtons.length - 1];
    expect(lastSkip).toBeDefined();
    if (lastSkip) fireEvent.click(lastSkip);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(getOnboardingState()?.status).toBe('dismissed');
  });
});
