import {
  DEFAULT_DEVELOPER_OPTIONS,
  DEFAULT_ECOSYSTEM_ENDPOINTS,
  type DeveloperOptions,
  type DeveloperSecurityLevel,
  type EcosystemEndpoints,
  isSafeHttpsUrl,
  isSafeLanAllowlistEntry,
} from '@/schemas/dotfiles-defaults';

export interface DeveloperSlice {
  registryBaseUrl?: string;
  developer: DeveloperOptions;
  ecosystem: EcosystemEndpoints;
  setRegistryBaseUrl: (url: string) => void;
  updateDeveloperOptions: (patch: Partial<DeveloperOptions>) => void;
  setDeveloperEnabled: (enabled: boolean) => void;
  setDeveloperSecurityLevel: (level: DeveloperSecurityLevel) => void;
  resetDeveloperOptions: () => void;
  updateEcosystemEndpoints: (patch: Partial<EcosystemEndpoints>) => void;
  addLanAllowlistEntry: (entry: string) => { ok: boolean; error?: string };
  removeLanAllowlistEntry: (entry: string) => void;
  addFederatedCatalogUrl: (url: string) => { ok: boolean; error?: string };
  removeFederatedCatalogUrl: (url: string) => void;
}

type SetDeveloperSlice = (
  partial:
    | Partial<DeveloperSlice>
    | ((state: DeveloperSlice) => Partial<DeveloperSlice>),
) => void;

function sanitizeOptionalHttps(raw: string | undefined, fallback: string): string {
  if (raw === undefined) return fallback;
  const trimmed = raw.trim();
  if (trimmed === '' || isSafeHttpsUrl(trimmed)) return trimmed;
  return fallback;
}

export function createDeveloperSlice(set: SetDeveloperSlice): DeveloperSlice {
  return {
    registryBaseUrl: undefined,
    developer: { ...DEFAULT_DEVELOPER_OPTIONS },
    ecosystem: {
      ...DEFAULT_ECOSYSTEM_ENDPOINTS,
      lanAllowlist: [],
      federatedCatalogUrls: [],
    },

    setRegistryBaseUrl: (rawUrl) => {
      const trimmed = rawUrl.trim();
      if (trimmed === '' || isSafeHttpsUrl(trimmed)) {
        set({ registryBaseUrl: trimmed || undefined });
      }
    },

    updateDeveloperOptions: (patch) =>
      set((state) => ({
        developer: {
          ...DEFAULT_DEVELOPER_OPTIONS,
          ...state.developer,
          ...patch,
        },
      })),

    setDeveloperEnabled: (enabled) =>
      set((state) => ({
        developer: {
          ...DEFAULT_DEVELOPER_OPTIONS,
          ...state.developer,
          enabled,
          securityLevel:
            enabled && state.developer.securityLevel === 'disabled'
              ? 'strict-local'
              : !enabled
                ? 'disabled'
                : state.developer.securityLevel,
        },
      })),

    setDeveloperSecurityLevel: (securityLevel) =>
      set((state) => ({
        developer: {
          ...DEFAULT_DEVELOPER_OPTIONS,
          ...state.developer,
          securityLevel,
          enabled: securityLevel !== 'disabled',
        },
      })),

    resetDeveloperOptions: () =>
      set({
        developer: { ...DEFAULT_DEVELOPER_OPTIONS },
      }),

    updateEcosystemEndpoints: (patch) =>
      set((state) => {
        const current = state.ecosystem ?? DEFAULT_ECOSYSTEM_ENDPOINTS;
        return {
          ecosystem: {
            ...current,
            rsshubBaseUrl: sanitizeOptionalHttps(
              patch.rsshubBaseUrl,
              current.rsshubBaseUrl,
            ),
            dailyHotBaseUrl: sanitizeOptionalHttps(
              patch.dailyHotBaseUrl,
              current.dailyHotBaseUrl,
            ),
            newsNowBaseUrl: sanitizeOptionalHttps(
              patch.newsNowBaseUrl,
              current.newsNowBaseUrl,
            ),
            iconCdnBaseUrl: sanitizeOptionalHttps(
              patch.iconCdnBaseUrl,
              current.iconCdnBaseUrl,
            ),
            lanAllowlist: patch.lanAllowlist
              ? patch.lanAllowlist
                  .map((e) => e.trim())
                  .filter(isSafeLanAllowlistEntry)
                  .slice(0, 32)
              : current.lanAllowlist,
            federatedCatalogUrls: patch.federatedCatalogUrls
              ? patch.federatedCatalogUrls
                  .map((u) => u.trim())
                  .filter(isSafeHttpsUrl)
                  .slice(0, 16)
              : current.federatedCatalogUrls,
          },
        };
      }),

    addLanAllowlistEntry: (rawEntry) => {
      const entry = rawEntry.trim();
      if (!isSafeLanAllowlistEntry(entry)) {
        return {
          ok: false,
          error: 'Enter a valid LAN host, IP, or CIDR without protocol or wildcards.',
        };
      }
      set((state) => {
        const current = state.ecosystem.lanAllowlist;
        if (current.includes(entry)) return state;
        return {
          ecosystem: {
            ...state.ecosystem,
            lanAllowlist: [...current, entry].slice(0, 32),
          },
        };
      });
      return { ok: true };
    },

    removeLanAllowlistEntry: (entry) =>
      set((state) => ({
        ecosystem: {
          ...state.ecosystem,
          lanAllowlist: state.ecosystem.lanAllowlist.filter((e) => e !== entry),
        },
      })),

    addFederatedCatalogUrl: (rawUrl) => {
      const url = rawUrl.trim();
      if (!isSafeHttpsUrl(url)) {
        return { ok: false, error: 'Catalog URL must be a valid https:// URL.' };
      }
      set((state) => {
        const current = state.ecosystem.federatedCatalogUrls;
        if (current.includes(url)) return state;
        return {
          ecosystem: {
            ...state.ecosystem,
            federatedCatalogUrls: [...current, url].slice(0, 16),
          },
        };
      });
      return { ok: true };
    },

    removeFederatedCatalogUrl: (url) =>
      set((state) => ({
        ecosystem: {
          ...state.ecosystem,
          federatedCatalogUrls: state.ecosystem.federatedCatalogUrls.filter(
            (u) => u !== url,
          ),
        },
      })),
  };
}
