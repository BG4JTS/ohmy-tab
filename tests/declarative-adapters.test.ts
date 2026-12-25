import { describe, expect, it } from 'vitest';
import { adaptAdaptiveCardJson } from '@/widgets/declarative/adapters/adaptive-card-adapter';
import {
  adaptOpmlXml,
  buildFeedWidgetSpec,
} from '@/widgets/declarative/adapters/feed-and-opml-builder';
import { adaptGlanceYaml } from '@/widgets/declarative/adapters/glance-adapter';
import { adaptHomepageYaml } from '@/widgets/declarative/adapters/homepage-adapter';
import { validateDeclarativeWidgetSpec } from '@/widgets/declarative/schema';
import {
  jsonToYaml,
  parseYaml,
  stringifyYaml,
  yamlToJson,
} from '@/widgets/declarative/yaml-codec';

describe('4+1 Ecosystem Adapters (A6)', () => {
  it('converts Glance YAML RSS and bookmarks safely with zero raw HTML', () => {
    const yaml = `
widgets:
  - type: rss
    title: Tech Feeds
    feeds:
      - url: https://hnrss.org/frontpage
  - type: custom-api
    title: Unsupported HTML
`;
    const res = adaptGlanceYaml(yaml);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.specs).toHaveLength(1);
      expect(res.warnings.length).toBeGreaterThan(0);
      expect(validateDeclarativeWidgetSpec(res.specs[0]).ok).toBe(true);
    }
  });

  it('converts Homepage services.yaml with icon URI normalization', () => {
    const yaml = `
- Homelab:
    - Portainer:
        href: https://portainer.example.com
        icon: portainer.svg
        description: Container UI
`;
    const res = adaptHomepageYaml(yaml);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.specs).toHaveLength(1);
      expect(validateDeclarativeWidgetSpec(res.specs[0]).ok).toBe(true);
    }
  });

  it('converts Microsoft Adaptive Card JSON into valid DeclarativeWidgetSpec', () => {
    const card = JSON.stringify({
      type: 'AdaptiveCard',
      version: '1.5',
      body: [
        {
          type: 'TextBlock',
          text: 'Deployment Ready',
          size: 'Large',
          weight: 'Bolder',
        },
        {
          type: 'FactSet',
          facts: [
            { title: 'Env', value: 'Prod' },
            { title: 'Region', value: 'US-East' },
          ],
        },
      ],
      actions: [
        { type: 'Action.OpenUrl', title: 'View Logs', url: 'https://example.com/logs' },
      ],
    });
    const res = adaptAdaptiveCardJson(card, 'Deploy Status');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(validateDeclarativeWidgetSpec(res.specs[0]).ok).toBe(true);
    }
  });

  it('builds feed specs for rsshub:// and converts OPML XML', () => {
    const rsshub = buildFeedWidgetSpec('rsshub://github/trending', 'GitHub Trending');
    expect(rsshub.ok).toBe(true);
    if (rsshub.ok) {
      expect(validateDeclarativeWidgetSpec(rsshub.spec).ok).toBe(true);
    }

    const opml = `<opml><body><outline text="HN" xmlUrl="https://hnrss.org/frontpage" /></body></opml>`;
    const opmlRes = adaptOpmlXml(opml);
    expect(opmlRes.ok).toBe(true);
    if (opmlRes.ok) {
      expect(opmlRes.specs).toHaveLength(1);
    }
  });
});

describe('yaml-codec edge cases & error paths (SLOP-P1-09)', () => {
  it('parses scalars, flow collections, block strings, comments, and document markers', () => {
    const empty = parseYaml('---\n# comment only\n...\n');
    expect(empty).toEqual({ ok: true, data: null });

    const doc = parseYaml(`---
nullVal: ~
flagTrue: true
flagFalse: false
num: -1.5e2
single: 'it''s ok'
double: "line\\nbreak"
flowArr: [1, "a, b", {nested: true}, []]
flowObj: {}
literal: |
  first
    indented
folded: >
  hello
  world
items:
  -
  -
    nested: 1
  - name: item1 # inline comment
    value: 2
`);
    expect(doc.ok).toBe(true);
    if (doc.ok) {
      expect(doc.data).toEqual({
        nullVal: null,
        flagTrue: true,
        flagFalse: false,
        num: -150,
        single: "it's ok",
        double: 'line\nbreak',
        flowArr: [1, 'a, b', { nested: true }, []],
        flowObj: {},
        literal: 'first\n  indented',
        folded: 'hello world',
        items: [null, { nested: 1 }, { name: 'item1', value: 2 }],
      });
    }
  });

  it('rejects tabs, duplicate/forbidden keys, unclosed syntax, and bad indentation', () => {
    expect(parseYaml('\tbad: 1').ok).toBe(false);
    expect(parseYaml('a: 1\na: 2').ok).toBe(false);
    expect(parseYaml('__proto__: bad').ok).toBe(false);
    expect(parseYaml('obj: {constructor: bad}').ok).toBe(false);
    expect(parseYaml('obj: {noColon}').ok).toBe(false);
    expect(parseYaml('s: "unclosed').ok).toBe(false);
    expect(parseYaml('s: "bad\\q"').ok).toBe(false);
    expect(parseYaml("s: 'unclosed").ok).toBe(false);
    expect(parseYaml('a: [1, 2').ok).toBe(false);
    expect(parseYaml('a: [1, 2]]').ok).toBe(false);
    expect(parseYaml('a: {k: 1').ok).toBe(false);
    expect(parseYaml('a: [1, "unclosed]').ok).toBe(false);
    expect(parseYaml('- 1\n  - 2').ok).toBe(false);
    expect(parseYaml('a: 1\n  b: 2').ok).toBe(false);
    expect(parseYaml('a: 1\njust-scalar').ok).toBe(false);
    expect(parseYaml('"": emptyKey').ok).toBe(false);
    expect(parseYaml('a: 1\n- extra').ok).toBe(false);
  });

  it('round-trips stringifyYaml, yamlToJson, and jsonToYaml cleanly', () => {
    const input = {
      empty: '',
      boolStr: 'true',
      numStr: '42',
      spaced: ' pad ',
      special: 'a: b',
      multiline: 'x\ny',
      emptyArr: [],
      emptyObj: {},
      list: [[], {}, { nested: 'ok' }, null],
      'key:quoted': 'val',
      constructor: 'ignored',
      undef: undefined,
    };
    const yaml = stringifyYaml(input);
    expect(yaml).not.toContain('constructor');
    const converted = yamlToJson(yaml);
    expect(converted.ok).toBe(true);
    if (converted.ok) {
      expect(converted.data).toMatchObject({
        empty: '',
        boolStr: 'true',
        numStr: '42',
        spaced: ' pad ',
        special: 'a: b',
        multiline: 'x\ny',
        emptyArr: [],
        emptyObj: {},
        'key:quoted': 'val',
      });
    }

    expect(yamlToJson('\tbad').ok).toBe(false);
    expect(jsonToYaml('{"a":1}').ok).toBe(true);
    expect(jsonToYaml('{invalid').ok).toBe(false);
  });
});
