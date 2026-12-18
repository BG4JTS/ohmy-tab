import { render, screen, waitFor } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { preloadI18nSync } from '@/i18n/test-helpers';
import { DeclarativeWidgetHost } from '@/widgets/declarative/DeclarativeWidgetHost';
import type { DeclarativeWidgetSpec } from '@/widgets/declarative/schema';

describe('DeclarativeWidgetHost (A3 & A5)', () => {
  beforeAll(() => {
    preloadI18nSync();
  });

  it('renders offline core-year-progress blueprint with progressbar', async () => {
    render(
      <DeclarativeWidgetHost
        itemId="dw-year-1"
        widgetId="core-year-progress"
        size="2x1"
      />,
    );
    await waitFor(() => {
      expect(screen.getByRole('progressbar')).toBeInTheDocument();
    });
  });

  it('renders custom declarative spec with interpolation, metric, and when guard', async () => {
    const customSpec: DeclarativeWidgetSpec = {
      schemaVersion: 1,
      id: 'test-metric-card',
      version: '1.0.0',
      name: 'Test Metric',
      description: '',
      author: 'Test',
      category: 'developer',
      defaultSize: '2x2',
      supportedSizes: ['2x2'],
      surfaceStyle: 'card',
      permissions: { storage: false, domains: [], browser: [], lan: false },
      configSchema: [],
      sources: {
        stats: { type: 'static', data: { active: true, total: 4200 } },
      },
      actions: {},
      layout: {
        type: 'stack',
        direction: 'vertical',
        gap: 'sm',
        children: [
          { type: 'header', title: 'Metrics', icon: 'ph:Pulse' },
          {
            type: 'metric',
            when: 'data.stats.active',
            label: 'Total',
            value: '{{data.stats.total | compactNumber}}',
          },
          {
            type: 'text',
            when: '!data.stats.active',
            value: 'Hidden Text',
          },
        ],
      },
    };

    render(
      <DeclarativeWidgetHost
        itemId="dw-custom-1"
        widgetId="test-metric-card"
        size="2x2"
        specOverride={customSpec}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('4.2K')).toBeInTheDocument();
    });
    expect(screen.queryByText('Hidden Text')).not.toBeInTheDocument();
  });
});
