export const ONBOARDING_STORAGE_KEY = 'omt:l1:onboarding';
const CURRENT_ONBOARDING_VERSION = 1;

const THEME_SNAPSHOT_KEY = 'omt:l1:theme-snapshot';
const L2_SETTINGS_KEY = 'omt:l2:settings';

export type OnboardingStatus = 'pending' | 'completed' | 'dismissed';

export interface OnboardingState {
  schemaVersion: number;
  status: OnboardingStatus;
  completedAt?: number;
  tourCompleted?: boolean;
  lastSeenVersion?: string;
  autoShowWhatsNew?: boolean;
  autoCheckUpdates?: boolean;
}

function readRawOnboarding(): OnboardingState | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OnboardingState>;
    if (!parsed || typeof parsed !== 'object') return null;
    const status: OnboardingStatus =
      parsed.status === 'completed' ||
      parsed.status === 'dismissed' ||
      parsed.status === 'pending'
        ? parsed.status
        : 'pending';
    return {
      schemaVersion:
        typeof parsed.schemaVersion === 'number'
          ? parsed.schemaVersion
          : CURRENT_ONBOARDING_VERSION,
      status,
      completedAt:
        typeof parsed.completedAt === 'number' ? parsed.completedAt : undefined,
      tourCompleted:
        typeof parsed.tourCompleted === 'boolean' ? parsed.tourCompleted : undefined,
      lastSeenVersion:
        typeof parsed.lastSeenVersion === 'string' ? parsed.lastSeenVersion : undefined,
      autoShowWhatsNew:
        typeof parsed.autoShowWhatsNew === 'boolean'
          ? parsed.autoShowWhatsNew
          : undefined,
      autoCheckUpdates:
        typeof parsed.autoCheckUpdates === 'boolean'
          ? parsed.autoCheckUpdates
          : undefined,
    };
  } catch {
    return null;
  }
}

function saveOnboardingState(state: OnboardingState): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function hasExistingUserData(): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    return Boolean(
      localStorage.getItem(THEME_SNAPSHOT_KEY) || localStorage.getItem(L2_SETTINGS_KEY),
    );
  } catch {
    return false;
  }
}

export function getOnboardingState(): OnboardingState | null {
  return readRawOnboarding();
}

/**
 * Resolves initial onboarding state on cold start.
 * Existing users upgrading without `omt:l1:onboarding` are silently migrated to
 * `completed` (with a gentle What's New dot) so they are never interrupted.
 */
export function resolveInitialOnboardingState(currentVersion: string): OnboardingState {
  const existing = readRawOnboarding();
  if (existing) {
    return existing;
  }

  if (hasExistingUserData()) {
    const migrated: OnboardingState = {
      schemaVersion: CURRENT_ONBOARDING_VERSION,
      status: 'completed',
      lastSeenVersion: '0.0.0',
    };
    saveOnboardingState(migrated);
    return migrated;
  }

  const fresh: OnboardingState = {
    schemaVersion: CURRENT_ONBOARDING_VERSION,
    status: 'pending',
    lastSeenVersion: currentVersion,
  };
  saveOnboardingState(fresh);
  return fresh;
}

export function shouldShowOnboardingOnBoot(currentVersion: string): boolean {
  const state = resolveInitialOnboardingState(currentVersion);
  return state.status === 'pending';
}

export function hasWhatsNewVersion(currentVersion: string): boolean {
  const state = readRawOnboarding();
  if (!state?.lastSeenVersion) return false;
  return state.lastSeenVersion !== currentVersion;
}

export function shouldAutoShowWhatsNew(): boolean {
  return readRawOnboarding()?.autoShowWhatsNew ?? true;
}

export function shouldAutoCheckUpdates(): boolean {
  return readRawOnboarding()?.autoCheckUpdates ?? true;
}

export function setUpdatePreferences(
  prefs: Partial<Pick<OnboardingState, 'autoShowWhatsNew' | 'autoCheckUpdates'>>,
): OnboardingState {
  const prev = readRawOnboarding();
  const next: OnboardingState = {
    schemaVersion: CURRENT_ONBOARDING_VERSION,
    status: prev?.status ?? 'completed',
    completedAt: prev?.completedAt,
    tourCompleted: prev?.tourCompleted,
    lastSeenVersion: prev?.lastSeenVersion,
    autoShowWhatsNew: prefs.autoShowWhatsNew ?? prev?.autoShowWhatsNew ?? true,
    autoCheckUpdates: prefs.autoCheckUpdates ?? prev?.autoCheckUpdates ?? true,
  };
  saveOnboardingState(next);
  return next;
}

export function markOnboardingStatus(
  status: OnboardingStatus,
  currentVersion: string,
  extra?: Partial<Pick<OnboardingState, 'tourCompleted'>>,
): OnboardingState {
  const prev = readRawOnboarding();
  const next: OnboardingState = {
    schemaVersion: CURRENT_ONBOARDING_VERSION,
    status,
    completedAt: status === 'completed' ? Date.now() : prev?.completedAt,
    tourCompleted: extra?.tourCompleted ?? prev?.tourCompleted,
    lastSeenVersion: prev?.lastSeenVersion ?? currentVersion,
    autoShowWhatsNew: prev?.autoShowWhatsNew,
    autoCheckUpdates: prev?.autoCheckUpdates,
  };
  saveOnboardingState(next);
  return next;
}

export function markTourCompleted(currentVersion: string): OnboardingState {
  const prev = readRawOnboarding();
  const next: OnboardingState = {
    schemaVersion: CURRENT_ONBOARDING_VERSION,
    status: prev?.status === 'pending' ? 'completed' : (prev?.status ?? 'completed'),
    completedAt: prev?.completedAt ?? Date.now(),
    tourCompleted: true,
    lastSeenVersion: prev?.lastSeenVersion ?? currentVersion,
    autoShowWhatsNew: prev?.autoShowWhatsNew,
    autoCheckUpdates: prev?.autoCheckUpdates,
  };
  saveOnboardingState(next);
  return next;
}

export function markWhatsNewSeen(currentVersion: string): OnboardingState {
  const prev = readRawOnboarding();
  const next: OnboardingState = {
    schemaVersion: CURRENT_ONBOARDING_VERSION,
    status: prev?.status ?? 'completed',
    completedAt: prev?.completedAt,
    tourCompleted: prev?.tourCompleted,
    lastSeenVersion: currentVersion,
    autoShowWhatsNew: prev?.autoShowWhatsNew,
    autoCheckUpdates: prev?.autoCheckUpdates,
  };
  saveOnboardingState(next);
  return next;
}
