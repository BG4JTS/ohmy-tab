import * as v from 'valibot';
import { hasPrototypePollutionKey } from '@/marketplace/registry-schema';
import { SAFE_FETCH_MAX_TIMEOUT_MS } from '@/utils/safe-fetch';

export const SANDBOX_PROTOCOL_VERSION = 1 as const;

export const SANDBOX_THEME_TOKEN_KEYS = [
  '--omt-bg',
  '--omt-surface',
  '--omt-surface-low',
  '--omt-surface-high',
  '--omt-surface-highest',
  '--omt-surface-container',
  '--omt-surface-container-high',
  '--omt-primary',
  '--omt-on-primary',
  '--omt-primary-container',
  '--omt-on-primary-container',
  '--omt-secondary-container',
  '--omt-on-secondary-container',
  '--omt-tertiary-container',
  '--omt-on-tertiary-container',
  '--omt-text',
  '--omt-text-muted',
  '--omt-border',
  '--omt-outline',
  '--omt-danger',
  '--omt-on-danger',
  '--omt-state-hover',
  '--omt-state-press',
  '--omt-radius-card',
  '--omt-radius-control',
  '--omt-radius-pill',
  '--omt-font-sans',
  '--omt-font-mono',
] as const;

export type SandboxThemeTokenKey = (typeof SANDBOX_THEME_TOKEN_KEYS)[number];

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const SafeKeySchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(1),
  v.maxLength(64),
  v.check((k) => !FORBIDDEN_KEYS.has(k), 'Forbidden property key'),
);

const StorageKeySchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(1),
  v.maxLength(128),
  v.regex(/^[a-zA-Z0-9._:/-]+$/, 'Invalid storage key characters'),
  v.check((k) => !FORBIDDEN_KEYS.has(k), 'Forbidden storage key'),
);

export const SandboxThemePayloadSchema = v.object({
  paradigm: v.picklist(['zen-bento', 'material-you-m3', 'terminal-mono']),
  mode: v.picklist(['light', 'dark']),
  tokens: v.record(
    v.pipe(v.string(), v.regex(/^--omt-[a-z0-9-]+$/)),
    v.pipe(v.string(), v.maxLength(256)),
  ),
});

export const SandboxSizePayloadSchema = v.object({
  tileSize: v.picklist(['2x1', '2x2', '4x2', '4x3']),
  width: v.pipe(v.number(), v.minValue(0), v.maxValue(16384)),
  height: v.pipe(v.number(), v.minValue(0), v.maxValue(16384)),
});

export const SandboxLifecyclePayloadSchema = v.object({
  visible: v.boolean(),
  reducedMotion: v.boolean(),
});

export const SandboxConfigPayloadSchema = v.record(
  SafeKeySchema,
  v.union([v.pipe(v.string(), v.maxLength(256)), v.number(), v.boolean()]),
);

// ---------------------------------------------------------------------------
// Sandbox -> Host Frames
// ---------------------------------------------------------------------------

export const OmtReadyMessageSchema = v.object({
  type: v.literal('omt:ready'),
  sdkVersion: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(10)),
});

const RpcIdSchema = v.pipe(v.string(), v.minLength(1), v.maxLength(64));

export const OmtRpcStorageGetSchema = v.object({
  type: v.literal('omt:rpc'),
  id: RpcIdSchema,
  method: v.literal('storage.get'),
  params: v.object({
    key: StorageKeySchema,
  }),
});

export const OmtRpcStorageSetSchema = v.object({
  type: v.literal('omt:rpc'),
  id: RpcIdSchema,
  method: v.literal('storage.set'),
  params: v.object({
    key: StorageKeySchema,
    value: v.unknown(),
  }),
});

export const OmtRpcStorageRemoveSchema = v.object({
  type: v.literal('omt:rpc'),
  id: RpcIdSchema,
  method: v.literal('storage.remove'),
  params: v.object({
    key: StorageKeySchema,
  }),
});

export const OmtRpcStorageClearSchema = v.object({
  type: v.literal('omt:rpc'),
  id: RpcIdSchema,
  method: v.literal('storage.clear'),
  params: v.optional(v.object({})),
});

export const OmtRpcFetchSchema = v.object({
  type: v.literal('omt:rpc'),
  id: RpcIdSchema,
  method: v.literal('fetch'),
  params: v.object({
    url: v.pipe(v.string(), v.trim(), v.minLength(8), v.maxLength(2048)),
    method: v.optional(v.picklist(['GET', 'HEAD']), 'GET'),
    headers: v.optional(
      v.record(
        v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
        v.pipe(v.string(), v.maxLength(512)),
      ),
    ),
    timeoutMs: v.optional(
      v.pipe(
        v.number(),
        v.integer(),
        v.minValue(500),
        v.maxValue(SAFE_FETCH_MAX_TIMEOUT_MS),
      ),
    ),
  }),
});

export const OmtRpcRequestMessageSchema = v.variant('method', [
  OmtRpcStorageGetSchema,
  OmtRpcStorageSetSchema,
  OmtRpcStorageRemoveSchema,
  OmtRpcStorageClearSchema,
  OmtRpcFetchSchema,
]);

export const SandboxToHostMessageSchema = v.union([
  OmtReadyMessageSchema,
  OmtRpcRequestMessageSchema,
]);

// ---------------------------------------------------------------------------
// Host -> Sandbox Frames
// ---------------------------------------------------------------------------

export const OmtInitMessageSchema = v.object({
  type: v.literal('omt:init'),
  instanceId: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
  size: SandboxSizePayloadSchema,
  locale: v.picklist(['zh-CN', 'en-US']),
  theme: SandboxThemePayloadSchema,
  config: SandboxConfigPayloadSchema,
  lifecycle: v.optional(SandboxLifecyclePayloadSchema),
});

export const OmtThemeMessageSchema = v.object({
  type: v.literal('omt:theme'),
  payload: SandboxThemePayloadSchema,
});

export const OmtResizeMessageSchema = v.object({
  type: v.literal('omt:resize'),
  payload: SandboxSizePayloadSchema,
});

export const OmtLifecycleMessageSchema = v.object({
  type: v.literal('omt:lifecycle'),
  visible: v.boolean(),
  reducedMotion: v.boolean(),
});

export const OmtConfigMessageSchema = v.object({
  type: v.literal('omt:config'),
  config: SandboxConfigPayloadSchema,
});

export const OmtRpcResponseMessageSchema = v.object({
  type: v.literal('omt:rpc:res'),
  id: RpcIdSchema,
  ok: v.boolean(),
  data: v.optional(v.unknown()),
  error: v.optional(v.pipe(v.string(), v.maxLength(512))),
  status: v.optional(v.pipe(v.number(), v.integer(), v.minValue(100), v.maxValue(599))),
  headers: v.optional(v.record(v.string(), v.string())),
  body: v.optional(v.string()),
});

export const HostToSandboxMessageSchema = v.variant('type', [
  OmtInitMessageSchema,
  OmtThemeMessageSchema,
  OmtResizeMessageSchema,
  OmtLifecycleMessageSchema,
  OmtConfigMessageSchema,
  OmtRpcResponseMessageSchema,
]);

// ---------------------------------------------------------------------------
// Inferred Types
// ---------------------------------------------------------------------------

export type SandboxThemePayload = v.InferOutput<typeof SandboxThemePayloadSchema>;
export type SandboxSizePayload = v.InferOutput<typeof SandboxSizePayloadSchema>;
export type SandboxLifecyclePayload = v.InferOutput<
  typeof SandboxLifecyclePayloadSchema
>;
export type SandboxConfigPayload = v.InferOutput<typeof SandboxConfigPayloadSchema>;

export type OmtReadyMessage = v.InferOutput<typeof OmtReadyMessageSchema>;
export type OmtRpcRequestMessage = v.InferOutput<typeof OmtRpcRequestMessageSchema>;
export type SandboxToHostMessage = v.InferOutput<typeof SandboxToHostMessageSchema>;

export type OmtInitMessage = v.InferOutput<typeof OmtInitMessageSchema>;
export type OmtThemeMessage = v.InferOutput<typeof OmtThemeMessageSchema>;
export type OmtResizeMessage = v.InferOutput<typeof OmtResizeMessageSchema>;
export type OmtLifecycleMessage = v.InferOutput<typeof OmtLifecycleMessageSchema>;
export type OmtConfigMessage = v.InferOutput<typeof OmtConfigMessageSchema>;
export type OmtRpcResponseMessage = v.InferOutput<typeof OmtRpcResponseMessageSchema>;
export type HostToSandboxMessage = v.InferOutput<typeof HostToSandboxMessageSchema>;

// ---------------------------------------------------------------------------
// Runtime Validators
// ---------------------------------------------------------------------------

export function isOmtProtocolMessage(data: unknown): data is { type: string } {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  const candidate = (data as { type?: unknown }).type;
  return typeof candidate === 'string' && candidate.startsWith('omt:');
}

function formatIssue(issue: v.BaseIssue<unknown>): string {
  const path = issue.path?.map((p) => String(p.key)).join('.');
  return path ? `${path}: ${issue.message}` : issue.message;
}

export function parseSandboxToHostMessage(
  data: unknown,
): { ok: true; data: SandboxToHostMessage } | { ok: false; error: string } {
  if (!isOmtProtocolMessage(data)) {
    return { ok: false, error: 'Not an omt:* protocol message.' };
  }
  if (hasPrototypePollutionKey(data)) {
    return { ok: false, error: 'Forbidden prototype key detected.' };
  }
  const result = v.safeParse(SandboxToHostMessageSchema, data);
  if (!result.success) {
    return { ok: false, error: formatIssue(result.issues[0]) };
  }
  return { ok: true, data: result.output };
}

export function parseHostToSandboxMessage(
  data: unknown,
): { ok: true; data: HostToSandboxMessage } | { ok: false; error: string } {
  if (!isOmtProtocolMessage(data)) {
    return { ok: false, error: 'Not an omt:* protocol message.' };
  }
  if (hasPrototypePollutionKey(data)) {
    return { ok: false, error: 'Forbidden prototype key detected.' };
  }
  const result = v.safeParse(HostToSandboxMessageSchema, data);
  if (!result.success) {
    return { ok: false, error: formatIssue(result.issues[0]) };
  }
  return { ok: true, data: result.output };
}
