import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { CORE_BLUEPRINTS } from '@/widgets/declarative/core-blueprints';
import { DeclarativeWidgetHost } from '@/widgets/declarative/DeclarativeWidgetHost';
import { readDeclarativeKv } from '@/widgets/declarative/data-pipeline';
import { evaluateExpr } from '@/widgets/declarative/expr-engine';
import {
  type DeclarativeWidgetSpec,
  validateDeclarativeWidgetSpec,
} from '@/widgets/declarative/schema';
import {
  buildDailySeedContext,
  buildHolidayCountdownContext,
} from '@/widgets/declarative/system-sources';

afterEach(() => {
  localStorage.clear();
});

describe('Declarative Fun Engine & 30-Widget Ecosystem', () => {
  it('validates all 21 catalog declarative widgets (30 total with 9 core offline)', () => {
    const rawCatalog = JSON.parse(
      readFileSync(join(process.cwd(), 'registry', 'catalog.json'), 'utf8'),
    ) as { declarativeWidgets: unknown[] };

    expect(CORE_BLUEPRINTS.length).toBe(9);
    expect(rawCatalog.declarativeWidgets.length).toBe(21);
    expect(CORE_BLUEPRINTS.length + rawCatalog.declarativeWidgets.length).toBe(30);

    for (const rawSpec of rawCatalog.declarativeWidgets) {
      const check = validateDeclarativeWidgetSpec(rawSpec);
      expect(check.ok, check.ok ? '' : check.error).toBe(true);
    }
  });

  it('computes deterministic daily-seed and accurate holiday countdowns offline', () => {
    const d1 = buildDailySeedContext(new Date('2026-12-20T09:00:00'));
    const d2 = buildDailySeedContext(new Date('2026-12-20T22:30:00'));
    const d3 = buildDailySeedContext(new Date('2026-12-21T09:00:00'));

    expect(d1.dateKey).toBe('2026-12-20');
    expect(d1.dayHash).toBe(d2.dayHash);
    expect(d1.luckyNumber).toBe(d2.luckyNumber);
    expect(d1.dayHash).not.toBe(d3.dayHash);

    // Wednesday 15:00 local time
    const cd = buildHolidayCountdownContext(new Date('2026-12-23T15:00:00'), 18, 25);
    expect(cd.isWeekend).toBe(false);
    expect(cd.isOffWork).toBe(false);
    expect(cd.offWorkHours).toBe(3);
    expect(cd.daysToFriday).toBe(2);
    expect(cd.daysToPayday).toBe(2);
    expect(cd.nextHolidayName).toBe('元旦');
    expect(cd.daysToNextHoliday).toBe(9);
    expect(cd.weekProgressPercent).toBeGreaterThan(30);
    expect(cd.weekProgressPercent).toBeLessThan(60);
  });

  it('supports pickByIndex, pickByDay, and split expression pipes safely', () => {
    expect(evaluateExpr('idx | pickByIndex:"甲,乙,丙"', { idx: 4 })).toBe('乙');
    expect(evaluateExpr('raw | split:"," | length', { raw: 'a,b,c' })).toBe(3);
    const dayPick = evaluateExpr('pool | pickByDay:"salt"', { pool: 'x,y,z' });
    expect(['x', 'y', 'z']).toContain(dayPick);
  });

  it('executes kv-cycle and kv-random-pick actions in DeclarativeWidgetHost', async () => {
    const rawCatalog = JSON.parse(
      readFileSync(join(process.cwd(), 'registry', 'catalog.json'), 'utf8'),
    ) as { declarativeWidgets: DeclarativeWidgetSpec[] };

    const waterSpec = rawCatalog.declarativeWidgets.find(
      (s) => s.id === 'water-intake-tracker',
    );
    expect(waterSpec).toBeDefined();

    const { unmount } = render(
      createElement(DeclarativeWidgetHost, {
        itemId: 'test-water-1',
        widgetId: 'water-intake-tracker',
        size: '2x1',
        specOverride: waterSpec,
      }),
    );

    const addCupBtn = await screen.findByRole('button', { name: '+1 Cup' });
    fireEvent.click(addCupBtn);
    await waitFor(() => {
      expect(readDeclarativeKv('test-water-1').cups).toBe(1);
    });
    unmount();

    const mealSpec = rawCatalog.declarativeWidgets.find((s) => s.id === 'meal-decider');
    expect(mealSpec).toBeDefined();
    render(
      createElement(DeclarativeWidgetHost, {
        itemId: 'test-meal-1',
        widgetId: 'meal-decider',
        size: '2x1',
        specOverride: mealSpec,
      }),
    );

    const rollBtn = await screen.findByRole('button', { name: '换一个' });
    fireEvent.click(rollBtn);
    await waitFor(() => {
      const picked = readDeclarativeKv('test-meal-1').pick;
      expect(typeof picked).toBe('string');
      expect(String(picked).length).toBeGreaterThan(0);
    });
  });
});
