import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HelpCenterModal from '@/components/help/HelpCenterModal';
import { preloadI18nSync } from '@/i18n/test-helpers';
import { useSettingsStore } from '@/stores/use-settings-store';
import {
  AI_FEEDBACK_AREAS,
  AI_FEEDBACK_FENCE_TAG,
  AI_FEEDBACK_PROTOCOL_VERSION,
  buildAiFeedbackPrompt,
} from '@/utils/ai-feedback-prompt';
import {
  buildBugReportIssueUrl,
  buildCompactDiagnosticsSummary,
  FEEDBACK_ISSUES_URL,
  FEEDBACK_PORTAL_BASE_URL,
  MAX_ISSUE_URL_LENGTH,
} from '@/utils/feedback-builder';

describe('feedback-builder sanitization & URL bounds', () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.getState().resetDefaults();
    preloadI18nSync(['en-US', 'zh-CN']);
  });

  it('never leaks Custom CSS, API keys, or app URLs in compact summary', () => {
    useSettingsStore
      .getState()
      .setCustomCss('/* SECRET_CSS_TOKEN */ body { color: red; }');
    localStorage.setItem(
      'omt:private:api-keys',
      JSON.stringify({ unsplash: 'SUPER_SECRET_KEY_123' }),
    );
    useSettingsStore
      .getState()
      .addQuickLink(
        'Private Bank Portal',
        'https://private-bank.example.com/secret-account',
      );

    const summary = buildCompactDiagnosticsSummary();
    expect(summary).not.toContain('SECRET_CSS_TOKEN');
    expect(summary).not.toContain('SUPER_SECRET_KEY_123');
    expect(summary).not.toContain('private-bank.example.com');
    expect(summary).not.toContain('Private Bank Portal');
    expect(summary).toContain('**Version**');
    expect(summary).toContain('**Theme**');
  });

  it('builds portal and GitHub bug report URLs with theme sync', () => {
    document.documentElement.dataset.mode = 'dark';
    const portalRes = buildBugReportIssueUrl({
      includeDiagnostics: true,
      summary: '- **Version**: v1.0.0',
      target: 'portal',
    });
    expect(portalRes.url.startsWith(`${FEEDBACK_PORTAL_BASE_URL}/issues/new?`)).toBe(
      true,
    );
    expect(portalRes.url).toContain('theme=dark');
    expect(portalRes.url).toContain('template=bug_report.yml');
    expect(FEEDBACK_ISSUES_URL).toBe('https://fb.bg4jts.cn/ohmy-tab/issues');

    const githubRes = buildBugReportIssueUrl({
      includeDiagnostics: false,
      target: 'github',
    });
    expect(
      githubRes.url.startsWith('https://github.com/BG4JTS/ohmy-tab/issues/new?'),
    ).toBe(true);
    expect(githubRes.url).not.toContain('theme=');
  });

  it('clamps oversized GitHub issue URLs to MAX_ISSUE_URL_LENGTH', () => {
    const hugeSummary = 'x'.repeat(5000);
    const result = buildBugReportIssueUrl({
      includeDiagnostics: true,
      summary: hugeSummary,
    });
    expect(result.truncated).toBe(true);
    expect(result.url.length).toBeLessThanOrEqual(MAX_ISSUE_URL_LENGTH);
  });

  it('builds bilingual AI feedback prompts containing sanitized info and omt-feedback protocol', () => {
    useSettingsStore
      .getState()
      .setCustomCss('/* SECRET_CSS_TOKEN */ body { color: red; }');
    localStorage.setItem(
      'omt:private:api-keys',
      JSON.stringify({ unsplash: 'SUPER_SECRET_KEY_123' }),
    );
    useSettingsStore
      .getState()
      .addQuickLink('Private Bank', 'https://private-bank.example.com/secret');

    for (const locale of ['en-US', 'zh-CN'] as const) {
      const prompt = buildAiFeedbackPrompt({ locale });
      expect(prompt).toContain(`\`\`\`${AI_FEEDBACK_FENCE_TAG}`);
      expect(prompt).toContain(`omt_feedback_version: ${AI_FEEDBACK_PROTOCOL_VERSION}`);
      expect(prompt).toContain('### Steps to Reproduce');
      expect(prompt).toContain('### Expected Behavior');
      expect(prompt).toContain('### Actual Behavior');
      expect(prompt).toContain('### Sanitized Environment');
      for (const area of AI_FEEDBACK_AREAS) {
        expect(prompt).toContain(area);
      }
      expect(prompt).not.toContain('SECRET_CSS_TOKEN');
      expect(prompt).not.toContain('SUPER_SECRET_KEY_123');
      expect(prompt).not.toContain('private-bank.example.com');
      expect(prompt).not.toContain('Private Bank');
    }
  });
});

describe('HelpCenterModal', () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.getState().resetDefaults();
    preloadI18nSync(['en-US', 'zh-CN']);
  });

  afterEach(() => {
    cleanup();
    Reflect.deleteProperty(globalThis, 'chrome');
  });

  it('switches cleanly across all 4 tabs including shortcuts and privacy', async () => {
    const removeMock = vi.fn().mockResolvedValue(true);
    const getAllMock = vi.fn().mockResolvedValue({
      permissions: ['bookmarks'],
      origins: ['https://api.example.com/*'],
    });
    const containsMock = vi
      .fn()
      .mockImplementation(async (perms: { permissions?: string[] }) => {
        return Boolean(perms.permissions?.includes('bookmarks'));
      });

    (globalThis as unknown as { chrome?: unknown }).chrome = {
      permissions: {
        contains: containsMock,
        request: vi.fn().mockResolvedValue(false),
        remove: removeMock,
        getAll: getAllMock,
      },
    };

    render(<HelpCenterModal initialTab="quickstart" onClose={vi.fn()} />);

    expect(screen.getByText(/OmniBar Tricks/i)).toBeInTheDocument();

    // Switch to Shortcuts tab
    fireEvent.click(screen.getByRole('tab', { name: /Shortcuts/i }));
    expect(await screen.findByText(/Hold Space/i)).toBeInTheDocument();

    // Switch to FAQ & Privacy tab
    fireEvent.click(screen.getByRole('tab', { name: /FAQ & Privacy/i }));
    await waitFor(() => {
      expect(screen.getByText('https://api.example.com/*')).toBeInTheDocument();
    });

    // Revoke the granted origin
    const revokeButtons = screen.getAllByRole('button', { name: 'Revoke' });
    const lastRevoke = revokeButtons[revokeButtons.length - 1];
    expect(lastRevoke).toBeDefined();
    if (lastRevoke) fireEvent.click(lastRevoke);
    await waitFor(() => {
      expect(removeMock).toHaveBeenCalledWith({
        origins: ['https://api.example.com/*'],
      });
    });

    // Switch to Feedback & About tab
    fireEvent.click(screen.getByRole('tab', { name: /Feedback & About/i }));
    expect(await screen.findByText(/Same Queue · Equal Priority/i)).toBeInTheDocument();
    expect(screen.getByText(/AI \+ Direct Portal/i)).toBeInTheDocument();
    expect(screen.getByText(/GitHub \+ Manual/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Copy AI Prompt/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open Portal/i })).toHaveAttribute(
      'href',
      expect.stringContaining(`${FEEDBACK_PORTAL_BASE_URL}/issues/new?`),
    );
    expect(screen.getByRole('button', { name: /Report Bug/i })).toBeInTheDocument();
    await waitFor(() => {
      expect(getAllMock).toHaveBeenCalledTimes(2);
    });
  });
});
