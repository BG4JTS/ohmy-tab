import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DeveloperOptionsTab } from '@/components/studio/DeveloperOptionsTab';
import {
  clearSandboxEvents,
  DEFAULT_DEVELOPER_OPTIONS,
  evaluateSandboxPolicy,
  getSandboxEvents,
} from '@/developer/schema';
import { preloadI18nSync } from '@/i18n/test-helpers';
import type { SandboxedWidgetManifest } from '@/marketplace/registry-schema';
import { useSettingsStore } from '@/stores/use-settings-store';
import { handleSandboxRpcRequest } from '@/widgets/sandbox/host-bridge';
import { WidgetSandboxHost } from '@/widgets/sandbox/WidgetSandboxHost';

const SAMPLE_REMOTE_MANIFEST: SandboxedWidgetManifest = {
  schemaVersion: 2,
  id: 'sample-remote',
  version: '1.0.0',
  name: { en: 'Sample Remote', zh: '示例远程组件' },
  description: { en: 'Remote test widget', zh: '远程测试组件' },
  author: 'Tester',
  category: 'developer',
  defaultSize: '2x2',
  supportedSizes: ['2x2'],
  surfaceStyle: 'card',
  themeMode: 'adaptive',
  source: { kind: 'remote', entryUrl: 'https://example.com/widget/index.html' },
  permissions: { storage: true, domains: ['api.github.com'] },
  configSchema: [],
};

describe('Developer Options & Sandbox Security Tiers (A4)', () => {
  beforeAll(() => {
    preloadI18nSync();
  });

  beforeEach(() => {
    clearSandboxEvents();
    useSettingsStore.getState().resetDefaults();
  });

  it('enforces 4-tier security policy correctly', () => {
    expect(evaluateSandboxPolicy(DEFAULT_DEVELOPER_OPTIONS, 'local-pack').allowed).toBe(
      false,
    );

    const strictLocal = {
      ...DEFAULT_DEVELOPER_OPTIONS,
      enabled: true,
      securityLevel: 'strict-local' as const,
      allowNetworkProxy: true,
    };
    expect(evaluateSandboxPolicy(strictLocal, 'local-pack').allowed).toBe(true);
    expect(evaluateSandboxPolicy(strictLocal, 'local-pack').effectiveNetworkProxy).toBe(
      false,
    );
    expect(evaluateSandboxPolicy(strictLocal, 'remote').allowed).toBe(false);

    const allowlisted = {
      ...DEFAULT_DEVELOPER_OPTIONS,
      enabled: true,
      securityLevel: 'allowlisted' as const,
      allowNetworkProxy: true,
    };
    expect(evaluateSandboxPolicy(allowlisted, 'remote').allowed).toBe(true);
    expect(evaluateSandboxPolicy(allowlisted, 'remote').effectiveNetworkProxy).toBe(
      true,
    );
  });

  it('hard-denies and logs violations in host-bridge when sandbox policy blocks RPC', async () => {
    const res = await handleSandboxRpcRequest(
      {
        type: 'omt:rpc',
        id: 'req-1',
        method: 'storage.get',
        params: { key: 'foo' },
      },
      {
        instanceId: 'sbx-1',
        permissions: { storage: true, domains: [] },
        developerOptions: DEFAULT_DEVELOPER_OPTIONS,
        sourceKind: 'local-pack',
      },
    );
    expect(res.ok).toBe(false);
    expect(getSandboxEvents().some((e) => e.kind === 'violation')).toBe(true);
  });

  it('unloads iframe into a recoverable dormant card when Developer Options are disabled', () => {
    const { container } = render(
      <WidgetSandboxHost
        manifest={SAMPLE_REMOTE_MANIFEST}
        instanceId="sbx-dormant-1"
        size="2x2"
        editMode={false}
      />,
    );
    expect(container.querySelector('iframe')).toBeNull();
    expect(container.querySelector('[data-sandbox-dormant="true"]')).not.toBeNull();
  });

  it('allows switching security levels and triggering Kill Switch in DeveloperOptionsTab', () => {
    render(<DeveloperOptionsTab />);
    const allowlistedBtn = screen.getByRole('button', { name: /Allowlisted/i });
    fireEvent.click(allowlistedBtn);
    expect(useSettingsStore.getState().developer.securityLevel).toBe('allowlisted');
    expect(useSettingsStore.getState().developer.enabled).toBe(true);

    const killBtn = screen.getByRole('button', { name: /Kill Switch/i });
    fireEvent.click(killBtn);
    expect(useSettingsStore.getState().developer.securityLevel).toBe('disabled');
    expect(useSettingsStore.getState().developer.enabled).toBe(false);
  });
});
