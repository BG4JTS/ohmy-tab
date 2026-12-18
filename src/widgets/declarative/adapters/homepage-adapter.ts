import type { DeclarativeWidgetSpec } from '../schema';
import { parseYaml } from '../yaml-codec';
import type { AdapterResult } from './glance-adapter';

function slugify(raw: string, fallback: string): string {
  const s = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return s.length >= 2 ? s : fallback;
}

function normalizeHomepageIcon(rawIcon: unknown): string {
  if (typeof rawIcon !== 'string' || !rawIcon.trim()) return 'ph:Cube';
  const trimmed = rawIcon.trim();
  if (
    trimmed.startsWith('si:') ||
    trimmed.startsWith('sh:') ||
    trimmed.startsWith('di:') ||
    trimmed.startsWith('ph:')
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('si-')) return `si:${trimmed.slice(3)}`;
  if (trimmed.startsWith('sh-')) return `sh:${trimmed.slice(3)}`;
  return `di:${trimmed.replace(/\.(svg|png|webp)$/i, '')}`;
}

/**
 * Converts Homepage `services.yaml` or `bookmarks.yaml` into OhMyTab DeclarativeWidgetSpecs.
 */
export function adaptHomepageYaml(yamlSource: string): AdapterResult {
  const parsed = parseYaml(yamlSource);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }
  if (!Array.isArray(parsed.data)) {
    return {
      ok: false,
      error: 'Expected a Homepage YAML top-level list of service/bookmark groups.',
    };
  }

  const specs: DeclarativeWidgetSpec[] = [];
  const warnings: string[] = [];

  for (let gIdx = 0; gIdx < parsed.data.length; gIdx += 1) {
    const groupObj = parsed.data[gIdx];
    if (!groupObj || typeof groupObj !== 'object' || Array.isArray(groupObj)) continue;

    for (const [groupName, rawEntries] of Object.entries(
      groupObj as Record<string, unknown>,
    )) {
      if (!Array.isArray(rawEntries)) continue;
      const items: Array<{
        title: string;
        subtitle?: string;
        url: string;
        icon: string;
      }> = [];

      for (const entry of rawEntries) {
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
        for (const [svcName, svcVal] of Object.entries(
          entry as Record<string, unknown>,
        )) {
          const cfg = Array.isArray(svcVal)
            ? ((svcVal[0] as Record<string, unknown>) ?? {})
            : ((svcVal as Record<string, unknown>) ?? {});
          const href = String(cfg.href ?? cfg.url ?? '').trim();
          if (!/^https?:\/\//i.test(href)) {
            warnings.push(`Skipped "${svcName}": missing valid http(s) href.`);
            continue;
          }
          items.push({
            title: svcName,
            subtitle:
              typeof cfg.description === 'string'
                ? cfg.description
                : typeof cfg.abbr === 'string'
                  ? cfg.abbr
                  : undefined,
            url: href,
            icon: normalizeHomepageIcon(cfg.icon),
          });
        }
      }

      if (items.length === 0) continue;
      specs.push({
        schemaVersion: 1,
        id: `homepage-${slugify(groupName, `group-${gIdx + 1}`)}`,
        version: '1.0.0',
        name: groupName,
        description: 'Imported from Homepage services/bookmarks YAML',
        author: 'Homepage Import',
        category: 'developer',
        icon: 'ph:HardDrives',
        defaultSize: '4x2',
        supportedSizes: ['2x2', '4x2', '4x3'],
        surfaceStyle: 'card',
        permissions: { storage: false, domains: [], browser: [], lan: true },
        configSchema: [],
        sources: { services: { type: 'static', data: items } },
        actions: {},
        layout: {
          type: 'stack',
          direction: 'vertical',
          gap: 'sm',
          children: [
            {
              type: 'header',
              title: groupName,
              icon: 'ph:HardDrives',
              badge: String(items.length),
            },
            {
              type: 'list',
              items: 'data.services',
              titleField: 'title',
              subtitleField: 'subtitle',
              urlField: 'url',
              iconField: 'icon',
            },
          ],
        },
      });
    }
  }

  if (specs.length === 0) {
    return {
      ok: false,
      error: 'No valid services or bookmarks found in Homepage YAML.',
    };
  }
  return { ok: true, specs, warnings };
}
