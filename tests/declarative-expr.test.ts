import { describe, expect, it } from 'vitest';
import {
  evaluateCondition,
  evaluateExpr,
  interpolateTemplate,
  resolveEachItems,
  resolvePath,
} from '@/widgets/declarative/expr-engine';
import {
  parseDeclarativeWidgetJson,
  validateDeclarativeWidgetSpec,
} from '@/widgets/declarative/schema';
import {
  jsonToYaml,
  parseYaml,
  stringifyYaml,
  yamlToJson,
} from '@/widgets/declarative/yaml-codec';

describe('Declarative Schema, Expression Engine & YAML Codec (A1)', () => {
  it('validates a declarative widget spec and rejects prototype pollution', () => {
    const valid = validateDeclarativeWidgetSpec({
      schemaVersion: 1,
      id: 'demo-card',
      name: 'Demo',
      layout: {
        type: 'stack',
        children: [{ type: 'text', value: 'Hello {{config.user}}' }],
      },
    });
    expect(valid.ok).toBe(true);

    const polluted = parseDeclarativeWidgetJson(
      '{"schemaVersion":1,"id":"bad","name":"Bad","__proto__":{"polluted":true},"layout":{"type":"divider"}}',
    );
    expect(polluted.ok).toBe(false);
  });

  it('rejects layout trees exceeding MAX_LAYOUT_DEPTH', () => {
    let node: Record<string, unknown> = { type: 'divider' };
    for (let i = 0; i < 12; i += 1) {
      node = { type: 'stack', children: [node] };
    }
    const res = validateDeclarativeWidgetSpec({
      schemaVersion: 1,
      id: 'too-deep',
      name: 'Too Deep',
      layout: node,
    });
    expect(res.ok).toBe(false);
  });

  it('evaluates paths, pipes, calc(), conditions, and each loops without eval', () => {
    const ctx = {
      data: {
        stars: 12450,
        ratio: Math.PI,
        title: 'OhMyTab Declarative Widget Engine',
        items: [{ name: 'A' }, { name: 'B' }, { name: 'C' }],
        count: 5,
      },
      config: { mult: 2 },
    };

    expect(resolvePath(ctx, 'data.items[1].name')).toBe('B');
    expect(resolvePath(ctx, 'data.__proto__')).toBeUndefined();
    expect(interpolateTemplate('{{data.stars | compactNumber}}', ctx)).toBe('12.4K');
    expect(interpolateTemplate('{{data.ratio | fixed:2}}', ctx)).toBe('3.14');
    expect(interpolateTemplate('{{data.title | truncate:10}}', ctx)).toBe('OhMyTab D…');
    expect(interpolateTemplate('{{data.missing | default:"N/A"}}', ctx)).toBe('N/A');
    expect(evaluateExpr('calc(data.count * config.mult + 3)', ctx)).toBe(13);

    expect(evaluateCondition('data.count >= 5 && !data.missing', ctx)).toBe(true);
    expect(evaluateCondition('data.count < 2 || data.stars > 1000', ctx)).toBe(true);
    expect(resolveEachItems('data.items', ctx, 2)).toHaveLength(2);
  });

  it('roundtrips YAML <-> JSON and reports line-number diagnostics on invalid YAML', () => {
    const obj = {
      schemaVersion: 1,
      id: 'roundtrip-test',
      name: { en: 'Hello', zh: '你好' },
      tags: ['alpha', 'beta'],
      enabled: true,
    };
    const yaml = stringifyYaml(obj);
    const back = yamlToJson(yaml);
    expect(back.ok).toBe(true);
    if (back.ok) {
      expect(back.data).toEqual(obj);
    }

    const fromJson = jsonToYaml(JSON.stringify(obj));
    expect(fromJson.ok).toBe(true);

    const badTabs = parseYaml('a: 1\n\tb: 2');
    expect(badTabs.ok).toBe(false);
    if (!badTabs.ok) {
      expect(badTabs.line).toBe(2);
    }
  });
});
