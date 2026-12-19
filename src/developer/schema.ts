import {
  DEFAULT_DEVELOPER_OPTIONS,
  type DeveloperOptions,
  DeveloperOptionsSchema,
  type DeveloperSecurityLevel,
  DeveloperSecurityLevelSchema,
} from '@/schemas/widgets-and-dev';

export {
  DEFAULT_DEVELOPER_OPTIONS,
  type DeveloperOptions,
  DeveloperOptionsSchema,
  type DeveloperSecurityLevel,
  DeveloperSecurityLevelSchema,
};

export interface SandboxPolicyDecision {
  allowed: boolean;
  reason?: string;
  tier: DeveloperSecurityLevel;
  effectiveStorageRpc: boolean;
  effectiveNetworkProxy: boolean;
}

export interface DeveloperTierMeta {
  level: DeveloperSecurityLevel;
  allowLocalPacks: boolean;
  allowRemoteSandboxes: boolean;
  canEnableStorageRpc: boolean;
  canEnableNetworkProxy: boolean;
}

export const DEVELOPER_SECURITY_TIERS: Record<
  DeveloperSecurityLevel,
  DeveloperTierMeta
> = {
  disabled: {
    level: 'disabled',
    allowLocalPacks: false,
    allowRemoteSandboxes: false,
    canEnableStorageRpc: false,
    canEnableNetworkProxy: false,
  },
  'strict-local': {
    level: 'strict-local',
    allowLocalPacks: true,
    allowRemoteSandboxes: false,
    canEnableStorageRpc: true,
    canEnableNetworkProxy: false,
  },
  allowlisted: {
    level: 'allowlisted',
    allowLocalPacks: true,
    allowRemoteSandboxes: true,
    canEnableStorageRpc: true,
    canEnableNetworkProxy: true,
  },
  experimental: {
    level: 'experimental',
    allowLocalPacks: true,
    allowRemoteSandboxes: true,
    canEnableStorageRpc: true,
    canEnableNetworkProxy: true,
  },
};

export function evaluateSandboxPolicy(
  developer: DeveloperOptions,
  sourceKind: 'local-pack' | 'remote',
): SandboxPolicyDecision {
  if (typeof __OMT_STORE_BUILD__ !== 'undefined' && __OMT_STORE_BUILD__) {
    return {
      allowed: false,
      reason: 'Developer JS Sandbox is not available in the Store build.',
      tier: 'disabled',
      effectiveStorageRpc: false,
      effectiveNetworkProxy: false,
    };
  }

  if (!developer.enabled || developer.securityLevel === 'disabled') {
    return {
      allowed: false,
      reason: 'Developer JS Sandbox is disabled.',
      tier: 'disabled',
      effectiveStorageRpc: false,
      effectiveNetworkProxy: false,
    };
  }

  const tierMeta = DEVELOPER_SECURITY_TIERS[developer.securityLevel];
  if (sourceKind === 'remote' && !tierMeta.allowRemoteSandboxes) {
    return {
      allowed: false,
      reason: `Remote JS sandboxes are blocked under "${developer.securityLevel}" security level.`,
      tier: developer.securityLevel,
      effectiveStorageRpc: false,
      effectiveNetworkProxy: false,
    };
  }

  if (sourceKind === 'local-pack' && !tierMeta.allowLocalPacks) {
    return {
      allowed: false,
      reason: 'Local JS widget packs are disabled.',
      tier: developer.securityLevel,
      effectiveStorageRpc: false,
      effectiveNetworkProxy: false,
    };
  }

  return {
    allowed: true,
    tier: developer.securityLevel,
    effectiveStorageRpc: tierMeta.canEnableStorageRpc && developer.allowStorageRpc,
    effectiveNetworkProxy:
      tierMeta.canEnableNetworkProxy && developer.allowNetworkProxy,
  };
}

export function syncWidgetBoundsDebugAttribute(enabled: boolean): void {
  if (typeof document === 'undefined' || !document.documentElement) return;
  if (enabled) {
    document.documentElement.dataset.debugWidgetBounds = 'true';
  } else {
    delete document.documentElement.dataset.debugWidgetBounds;
  }
}

/* ── Live RPC & Violation Audit Log Ring Buffer ─────────────────────────── */

export interface SandboxAuditEvent {
  id: string;
  timestamp: number;
  instanceId: string;
  method: string;
  kind: 'rpc-ok' | 'rpc-error' | 'violation';
  detail: string;
}

const MAX_AUDIT_EVENTS = 100;
const auditEvents: SandboxAuditEvent[] = [];
const auditListeners = new Set<() => void>();

function notifyAuditListeners(): void {
  for (const fn of auditListeners) {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  }
}

export function recordSandboxEvent(
  event: Omit<SandboxAuditEvent, 'id' | 'timestamp'>,
): void {
  auditEvents.unshift({
    ...event,
    id: `sbx-ev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
  });
  if (auditEvents.length > MAX_AUDIT_EVENTS) {
    auditEvents.length = MAX_AUDIT_EVENTS;
  }
  notifyAuditListeners();
}

export function getSandboxEvents(): readonly SandboxAuditEvent[] {
  return [...auditEvents];
}

export function clearSandboxEvents(): void {
  auditEvents.length = 0;
  notifyAuditListeners();
}

export function subscribeSandboxEvents(listener: () => void): () => void {
  auditListeners.add(listener);
  return () => {
    auditListeners.delete(listener);
  };
}
