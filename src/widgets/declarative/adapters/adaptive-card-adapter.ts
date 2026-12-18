import { hasPrototypePollutionKey } from '@/marketplace/registry-schema';
import type { DeclarativeBlockNode, DeclarativeWidgetSpec } from '../schema';
import type { AdapterResult } from './glance-adapter';

function convertAdaptiveElement(
  el: Record<string, unknown>,
  warnings: string[],
): DeclarativeBlockNode | null {
  const type = String(el.type ?? '');

  if (type === 'TextBlock') {
    const text = String(el.text ?? '').trim();
    if (!text) return null;
    const sizeMap: Record<string, 'xs' | 'sm' | 'md' | 'lg' | 'xl'> = {
      Small: 'xs',
      Default: 'sm',
      Medium: 'md',
      Large: 'lg',
      ExtraLarge: 'xl',
    };
    const isSubtle = Boolean(el.isSubtle);
    return {
      type: 'text',
      value: text,
      size: sizeMap[String(el.size ?? 'Default')] ?? 'sm',
      weight: el.weight === 'Bolder' ? 'semibold' : 'normal',
      tone: isSubtle ? 'muted' : 'default',
    };
  }

  if (type === 'FactSet' && Array.isArray(el.facts)) {
    const children: DeclarativeBlockNode[] = [];
    for (const fact of el.facts) {
      if (!fact || typeof fact !== 'object') continue;
      const f = fact as Record<string, unknown>;
      children.push({
        type: 'metric',
        label: String(f.title ?? ''),
        value: String(f.value ?? ''),
      });
    }
    return {
      type: 'grid',
      columns: Math.min(3, Math.max(1, children.length)),
      gap: 'sm',
      children,
    };
  }

  if (type === 'ColumnSet' && Array.isArray(el.columns)) {
    const children: DeclarativeBlockNode[] = [];
    for (const col of el.columns) {
      if (!col || typeof col !== 'object') continue;
      const items = (col as { items?: unknown[] }).items;
      if (!Array.isArray(items)) continue;
      const colChildren = items
        .filter((i): i is Record<string, unknown> =>
          Boolean(i && typeof i === 'object'),
        )
        .map((i) => convertAdaptiveElement(i, warnings))
        .filter((n): n is DeclarativeBlockNode => n !== null);
      if (colChildren.length > 0) {
        children.push({
          type: 'stack',
          direction: 'vertical',
          gap: 'xs',
          children: colChildren,
        });
      }
    }
    return {
      type: 'grid',
      columns: Math.min(4, Math.max(1, children.length)),
      gap: 'sm',
      children,
    };
  }

  if (type === 'Container' && Array.isArray(el.items)) {
    const children = el.items
      .filter((i): i is Record<string, unknown> => Boolean(i && typeof i === 'object'))
      .map((i) => convertAdaptiveElement(i, warnings))
      .filter((n): n is DeclarativeBlockNode => n !== null);
    return {
      type: 'stack',
      direction: 'vertical',
      gap: 'xs',
      children,
    };
  }

  warnings.push(`Skipped unsupported Adaptive Card element "${type}".`);
  return null;
}

/**
 * Converts a Microsoft Adaptive Card JSON document into a safe OhMyTab DeclarativeWidgetSpec.
 */
export function adaptAdaptiveCardJson(
  rawJson: string,
  widgetName = 'Adaptive Card',
): AdapterResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson.trim());
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? `Invalid JSON: ${err.message}` : 'Invalid JSON',
    };
  }

  if (hasPrototypePollutionKey(parsed)) {
    return { ok: false, error: 'Forbidden prototype key detected.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Adaptive Card root must be a JSON object.' };
  }

  const card = parsed as Record<string, unknown>;
  if (card.type !== 'AdaptiveCard' || !Array.isArray(card.body)) {
    return {
      ok: false,
      error: 'Expected AdaptiveCard JSON with "type": "AdaptiveCard" and "body" array.',
    };
  }

  const warnings: string[] = [];
  const children: DeclarativeBlockNode[] = [
    { type: 'header', title: widgetName, icon: 'ph:Cube' },
  ];

  for (const el of card.body) {
    if (!el || typeof el !== 'object') continue;
    const node = convertAdaptiveElement(el as Record<string, unknown>, warnings);
    if (node) children.push(node);
  }

  if (Array.isArray(card.actions)) {
    const links: Array<{ title: string; url: string }> = [];
    for (const act of card.actions) {
      if (!act || typeof act !== 'object') continue;
      const a = act as Record<string, unknown>;
      if (
        a.type === 'Action.OpenUrl' &&
        typeof a.url === 'string' &&
        /^https?:\/\//i.test(a.url)
      ) {
        links.push({ title: String(a.title ?? 'Open'), url: a.url });
      }
    }
    if (links.length > 0) {
      children.push({
        type: 'link-grid',
        items: 'data.actions',
        columns: Math.min(3, links.length),
      });
    }
  }

  const id = `ac-${
    widgetName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 40) || 'card'
  }`;
  const spec: DeclarativeWidgetSpec = {
    schemaVersion: 1,
    id,
    version: '1.0.0',
    name: widgetName,
    description: 'Imported from Adaptive Card JSON',
    author: 'Adaptive Card Import',
    category: 'productivity',
    icon: 'ph:Cube',
    defaultSize: '4x2',
    supportedSizes: ['2x2', '4x2', '4x3'],
    surfaceStyle: 'card',
    permissions: { storage: false, domains: [], browser: [], lan: false },
    configSchema: [],
    sources: {
      actions: {
        type: 'static',
        data: Array.isArray(card.actions)
          ? card.actions
              .filter((a): a is Record<string, unknown> =>
                Boolean(
                  a &&
                    typeof a === 'object' &&
                    (a as Record<string, unknown>).type === 'Action.OpenUrl',
                ),
              )
              .map((a) => ({
                title: String(a.title ?? 'Open'),
                url: String(a.url ?? ''),
              }))
              .filter((a) => /^https?:\/\//i.test(a.url))
          : [],
      },
    },
    actions: {},
    layout: {
      type: 'stack',
      direction: 'vertical',
      gap: 'sm',
      children,
    },
  };

  return { ok: true, specs: [spec], warnings };
}
