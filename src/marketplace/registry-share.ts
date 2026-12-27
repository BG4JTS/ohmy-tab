import type { DotfilesThemeConfig } from '@/schemas/dotfiles-defaults';
import type { DeclarativeWidgetSpec } from '@/widgets/declarative/schema';

export const GITHUB_REPO_URL = 'https://github.com/BG4JTS/ohmy-tab';

const MAX_ISSUE_BODY_CHARS = 5000;
const MAX_ISSUE_URL_CHARS = 7500;

function makeSafeFence(content: string): string {
  const matches = content.match(/`{3,}/g);
  const longest = matches ? Math.max(...matches.map((m) => m.length)) : 2;
  return '`'.repeat(longest + 1);
}

function slugifyId(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'custom-preset';
}

export function buildPresetEntryJson(
  theme: Pick<DotfilesThemeConfig, 'paradigm' | 'seedColor'>,
  options?: { id?: string; nameEn?: string; nameZh?: string; tags?: string[] },
): string {
  const id = slugifyId(
    options?.id ?? `seed-${theme.paradigm}-${theme.seedColor.slice(1)}`,
  );
  const entry = {
    id,
    name: {
      en: options?.nameEn?.trim() || 'Community Seed Preset',
      zh: options?.nameZh?.trim() || '社区配色预设',
    },
    paradigm: theme.paradigm,
    seedColor: theme.seedColor.toUpperCase(),
    tags: options?.tags?.length ? options.tags : ['community', theme.paradigm],
  };
  return JSON.stringify(entry, null, 2);
}

export function buildGitHubIssueUrl(params: {
  title: string;
  body: string;
  labels?: string[];
  template?: string;
}): string {
  const buildUrl = (bodyText: string): string => {
    const search = new URLSearchParams();
    if (params.template) search.set('template', params.template);
    search.set('title', params.title);
    if (params.labels?.length) search.set('labels', params.labels.join(','));
    search.set('body', bodyText);
    return `${GITHUB_REPO_URL}/issues/new?${search.toString()}`;
  };

  let safeBody =
    params.body.length > MAX_ISSUE_BODY_CHARS
      ? `${params.body.slice(0, MAX_ISSUE_BODY_CHARS)}\n\n<!-- Truncated to fit URL length; full snippet copied to clipboard. -->`
      : params.body;
  let url = buildUrl(safeBody);

  if (url.length > MAX_ISSUE_URL_CHARS) {
    const fallbackNote =
      '<!-- Snippet omitted to stay within GitHub URL limits; paste the full content from your clipboard. -->';
    let limit = Math.min(safeBody.length, 2500);
    while (url.length > MAX_ISSUE_URL_CHARS && limit > 200) {
      limit = Math.floor(limit * 0.6);
      safeBody = `${params.body.slice(0, limit)}\n\n${fallbackNote}`;
      url = buildUrl(safeBody);
    }
    if (url.length > MAX_ISSUE_URL_CHARS) {
      url = buildUrl(fallbackNote);
    }
  }

  return url;
}

export function buildBlueprintIssueUrl(
  spec: DeclarativeWidgetSpec,
  source: string,
  format: 'yaml' | 'json',
): string {
  const lang = format === 'yaml' ? 'yaml' : 'json';
  const trimmedSource = source.trim();
  const fence = makeSafeFence(trimmedSource);
  const displayName =
    typeof spec.name === 'string' ? spec.name : spec.name.en || spec.name.zh;
  const title = `[Registry Blueprint] ${displayName} (${spec.id})`;
  const body = [
    '### Blueprint Summary',
    `- **ID**: \`${spec.id}\``,
    `- **Version**: \`${spec.version}\``,
    `- **Category**: \`${spec.category}\``,
    `- **Sizes**: ${spec.supportedSizes.map((s) => `\`${s}\``).join(', ')}`,
    `- **Target path**: \`registry/blueprints/${spec.id}.yaml\``,
    '',
    '### Blueprint Source',
    `${fence}${lang}`,
    trimmedSource,
    fence,
    '',
    '### Checklist',
    '- [ ] No hardcoded secrets, tracking, or unsafe URLs',
    '- [ ] Verified with `pnpm validate:registry` (optional — maintainers can run this)',
  ].join('\n');

  return buildGitHubIssueUrl({
    title,
    body,
    labels: ['good-first-issue:L1', 'registry'],
  });
}

export function buildPresetIssueUrl(
  theme: Pick<DotfilesThemeConfig, 'paradigm' | 'seedColor'>,
): string {
  const snippet = buildPresetEntryJson(theme);
  const title = `[Registry Preset] ${theme.paradigm} (${theme.seedColor.toUpperCase()})`;
  const body = [
    '### Theme Seed Preset',
    `- **Paradigm**: \`${theme.paradigm}\``,
    `- **Seed Color**: \`${theme.seedColor.toUpperCase()}\``,
    '- **Target file**: `registry/presets.json` → `themeSeeds`',
    '',
    '### JSON Snippet',
    '```json',
    snippet,
    '```',
    '',
    '### Checklist',
    '- [ ] Contrast looks readable in both Light & Dark modes',
    '- [ ] Verified with `pnpm validate:registry` (optional — maintainers can run this)',
  ].join('\n');

  return buildGitHubIssueUrl({
    title,
    body,
    labels: ['good-first-issue:L0', 'registry'],
  });
}
