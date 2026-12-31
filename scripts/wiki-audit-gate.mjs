import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { extractKnownOmtTokens, syncDocs } from './docs-sync.mjs';
import { createDiagnostic, printDiagnostics } from './lib/gate-reporter.mjs';
import {
  collectControlledSourceFiles,
  loadWikiTopics,
  ROOT,
  syncWiki,
  toPosix,
  WIKI_DIR,
} from './wiki-sync.mjs';

const FIX_MODE = process.argv.includes('--fix');
const ALLOW_PENDING_DOCS = process.argv.includes('--allow-pending-docs');
const DOCS_DIR = join(ROOT, 'docs');
const DOCS_META_PATH = join(DOCS_DIR, 'docs-meta.json');
const PENDING_DOC_RE = /^docs\/(?:zh\/)?(?:user|creators|contributors)\/[^/]+\.md$/;
// Enforced on zh user manuals first; expand to docs/user/ in Phase 5 (en parity).
const USER_TRACK_RE = /^docs\/zh\/user\/.+\.md$/;
const USER_TRACK_FORBIDDEN_FIELDS = [
  'desktopItems',
  'quickLinks',
  'modeLink',
  'syncAdjustments',
  'autoExtractM3OnSwitch',
  'wePauseOnHidden',
  'wePauseOnModal',
  'weFpsLimit',
  'imageProxyBaseUrl',
  'QuantizerCelebi',
  'TEXS0001',
];
const SKIP_PHANTOM_PATH_FILES = new Set([
  'docs/good-first-issues.md',
  'docs/zh/good-first-issues.md',
]);

const TOPIC_PREFIX_HINTS = [
  ['src/themes/', 'docs/wiki/topics/03-theme-and-ui.md'],
  ['src/ui/', 'docs/wiki/topics/03-theme-and-ui.md'],
  ['src/styles/', 'docs/wiki/topics/03-theme-and-ui.md'],
  ['src/components/style-editor/', 'docs/wiki/topics/03-theme-and-ui.md'],
  ['src/stores/', 'docs/wiki/topics/02-state-and-storage.md'],
  ['src/schemas/', 'docs/wiki/topics/02-state-and-storage.md'],
  ['src/storage/', 'docs/wiki/topics/02-state-and-storage.md'],
  ['src/wallpapers/', 'docs/wiki/topics/05-wallpaper-engine.md'],
  ['src/widgets/', 'docs/wiki/topics/06-widgets-and-sandbox.md'],
  ['packages/widget-sdk/', 'docs/wiki/topics/06-widgets-and-sandbox.md'],
  ['src/marketplace/', 'docs/wiki/topics/07-marketplace-and-registry.md'],
  ['registry/', 'docs/wiki/topics/07-marketplace-and-registry.md'],
  ['src/components/debug/', 'docs/wiki/topics/01-runtime-and-boot.md'],
  ['src/entrypoints/', 'docs/wiki/topics/01-runtime-and-boot.md'],
  ['src/i18n/', 'docs/wiki/topics/01-runtime-and-boot.md'],
  ['src/commands/', 'docs/wiki/topics/01-runtime-and-boot.md'],
  ['src/services/', 'docs/wiki/topics/01-runtime-and-boot.md'],
  ['src/utils/', 'docs/wiki/topics/01-runtime-and-boot.md'],
  ['src/components/', 'docs/wiki/topics/04-desktop-grid-and-shell.md'],
  ['src/hooks/', 'docs/wiki/topics/04-desktop-grid-and-shell.md'],
  ['scripts/', 'docs/wiki/topics/08-build-testing-and-gates.md'],
];

function inferTopicForFile(relPath, topics) {
  const matchedHint = TOPIC_PREFIX_HINTS.find(([prefix]) => relPath.startsWith(prefix));
  if (matchedHint) return matchedHint[1];

  const firstTwo = relPath.split('/').slice(0, 2).join('/');
  for (const topic of topics) {
    const covers = topic.meta?.covers ?? [];
    if (covers.some((glob) => glob.startsWith(firstTwo))) {
      return topic.relPath;
    }
  }
  return 'docs/wiki/topics/04-desktop-grid-and-shell.md';
}

function suggestCoverGlob(relPath) {
  const parts = relPath.split('/');
  if (parts.length <= 2) return relPath;
  return `${parts.slice(0, 2).join('/')}/**`;
}

const FORBIDDEN_PATTERNS = [
  {
    name: 'internal-doc-reference',
    re: /\bdocs\/(?:PLAN-[^\s)`'"]+|PRD\.md|ARCHITECTURE\.md)\b/g,
    detail:
      'Do not reference untracked internal planning/PRD docs from public docs/wiki.',
  },
  {
    name: 'absolute-local-path',
    re: /(?:[A-Za-z]:\\Users\\|[A-Za-z]:\\ohmy-tab|\/Users\/[^/\s]+\/|\/home\/[^/\s]+\/)/g,
    detail: 'Do not embed local workstation absolute paths in docs/wiki.',
  },
];

const REPO_PATH_PREFIXES = [
  'src/',
  'packages/',
  'public/',
  'scripts/',
  'docs/wiki/',
  'prompts/',
  'registry/',
  'tests/',
  'e2e/',
  '.github/',
];

function collectMarkdownFiles(dir) {
  if (!existsSync(dir)) return [];
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectMarkdownFiles(full));
    } else if (entry.name.endsWith('.md')) {
      results.push(full);
    }
  }
  return results;
}

function stripFencedCodeBlocks(markdown) {
  return markdown.replace(/^```[\s\S]*?^```/gm, (block) => block.replace(/[^\n]/g, ''));
}

function isPendingDocTarget(absPath) {
  if (!ALLOW_PENDING_DOCS) return false;
  const rel = toPosix(absPath);
  return PENDING_DOC_RE.test(rel);
}

function collectPublicHumanDocFiles() {
  const candidates = [
    join(DOCS_DIR, 'README.md'),
    join(DOCS_DIR, 'WIDGET-SDK.md'),
    join(DOCS_DIR, 'good-first-issues.md'),
  ];
  const files = candidates.filter((p) => existsSync(p));
  for (const sub of ['user', 'creators', 'contributors', 'zh']) {
    files.push(...collectMarkdownFiles(join(DOCS_DIR, sub)));
  }
  return Array.from(new Set(files)).sort();
}

function resolveDocsMetaLink(link, slug) {
  const zhPrefix = `/zh/${slug}/`;
  const enPrefix = `/${slug}/`;
  let rel = null;
  let baseDir = DOCS_DIR;
  if (link === `/zh/${slug}` || link === zhPrefix) {
    return join(DOCS_DIR, 'zh', 'README.md');
  }
  if (link === `/${slug}` || link === enPrefix) {
    return join(DOCS_DIR, 'README.md');
  }
  if (link.startsWith(zhPrefix)) {
    rel = link.slice(zhPrefix.length).replace(/\/$/, '');
    baseDir = join(DOCS_DIR, 'zh');
  } else if (link.startsWith(enPrefix)) {
    rel = link.slice(enPrefix.length).replace(/\/$/, '');
    baseDir = DOCS_DIR;
  } else {
    return null;
  }
  const cleanRel = rel.endsWith('.md') ? rel : `${rel}.md`;
  const direct = join(baseDir, cleanRel);
  if (existsSync(direct)) return direct;
  const indexAlt = join(baseDir, rel, 'README.md');
  if (existsSync(indexAlt)) return indexAlt;
  return direct;
}

function checkDocsMeta(diagnostics, pendingTargets) {
  if (!existsSync(DOCS_META_PATH)) return;
  const relMeta = 'docs/docs-meta.json';
  let meta;
  try {
    meta = JSON.parse(readFileSync(DOCS_META_PATH, 'utf8'));
  } catch (err) {
    diagnostics.push(
      createDiagnostic({
        rule: 'invalid-docs-meta',
        file: relMeta,
        line: 1,
        why: `Failed to parse docs/docs-meta.json: ${err instanceof Error ? err.message : String(err)}`,
        how: 'Fix JSON syntax errors in docs/docs-meta.json.',
        fix: 'pnpm audit:wiki',
      }),
    );
    return;
  }

  const requiredFields = [
    'schemaVersion',
    'slug',
    'title',
    'repo',
    'defaultBranch',
    'docsRoot',
    'include',
    'nav',
    'sidebar',
  ];
  for (const field of requiredFields) {
    if (meta[field] === undefined || meta[field] === null) {
      diagnostics.push(
        createDiagnostic({
          rule: 'invalid-docs-meta',
          file: relMeta,
          line: 1,
          why: `Missing required field "${field}" in docs/docs-meta.json.`,
          how: 'Restore the field according to the docs-meta.json v1 contract.',
          fix: 'pnpm audit:wiki',
        }),
      );
    }
  }
  if (meta.schemaVersion !== 1 || typeof meta.slug !== 'string' || !meta.slug) {
    diagnostics.push(
      createDiagnostic({
        rule: 'invalid-docs-meta',
        file: relMeta,
        line: 1,
        why: 'docs/docs-meta.json must have schemaVersion: 1 and a non-empty string slug.',
        how: 'Set "schemaVersion": 1 and a valid "slug" (e.g. "ohmytab").',
        fix: 'pnpm audit:wiki',
      }),
    );
    return;
  }

  for (const lang of ['en', 'zh']) {
    const groups = meta.sidebar?.[lang];
    if (!Array.isArray(groups)) {
      diagnostics.push(
        createDiagnostic({
          rule: 'invalid-docs-meta',
          file: relMeta,
          line: 1,
          why: `docs/docs-meta.json sidebar.${lang} must be an array.`,
          how: `Define "sidebar.${lang}" as an array of { text, items } groups.`,
          fix: 'pnpm audit:wiki',
        }),
      );
      continue;
    }
    for (const group of groups) {
      for (const item of group?.items ?? []) {
        const link = item?.link;
        if (typeof link !== 'string' || !link) continue;
        if (/^https?:\/\//.test(link)) continue;
        const resolved = resolveDocsMetaLink(link, meta.slug);
        if (!resolved) {
          diagnostics.push(
            createDiagnostic({
              rule: 'dead-docs-meta-link',
              file: relMeta,
              line: 1,
              why: `sidebar.${lang} link "${link}" does not start with /${meta.slug}/ or /zh/${meta.slug}/.`,
              how: `Update the link prefix to /${meta.slug}/ or /zh/${meta.slug}/.`,
              fix: 'pnpm audit:wiki',
            }),
          );
          continue;
        }
        if (!existsSync(resolved)) {
          if (isPendingDocTarget(resolved)) {
            pendingTargets.add(toPosix(resolved));
          } else {
            diagnostics.push(
              createDiagnostic({
                rule: 'dead-docs-meta-link',
                file: relMeta,
                line: 1,
                why: `sidebar.${lang} link "${link}" resolves to missing file "${toPosix(resolved)}".`,
                how: 'Create the target markdown file or fix the link in docs/docs-meta.json.',
                fix: 'pnpm audit:wiki',
              }),
            );
          }
        }
      }
    }
  }
}

function checkLinksAndPaths(violations, wikiFiles, pendingTargets) {
  const mdLinkRe = /\[[^\]]*\]\(([^)]+)\)/g;
  const inlineCodeRe = /`([^`\n]+)`/g;

  for (const fullPath of wikiFiles) {
    const relFile = toPosix(fullPath);
    const raw = readFileSync(fullPath, 'utf8');
    const lines = raw.split(/\r?\n/);

    // Privacy & internal doc guard across entire raw file
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      for (const rule of FORBIDDEN_PATTERNS) {
        rule.re.lastIndex = 0;
        let match = rule.re.exec(line);
        while (match !== null) {
          violations.push({
            rule: rule.name,
            file: relFile,
            line: i + 1,
            detail: `${rule.detail} Found "${match[0]}".`,
          });
          match = rule.re.exec(line);
        }
      }
    }

    const body = stripFencedCodeBlocks(raw);
    const bodyLines = body.split(/\r?\n/);

    for (let i = 0; i < bodyLines.length; i += 1) {
      const line = bodyLines[i];

      // Relative markdown links
      mdLinkRe.lastIndex = 0;
      let linkMatch = mdLinkRe.exec(line);
      while (linkMatch !== null) {
        const target = linkMatch[1].trim();
        if (
          !target ||
          target.startsWith('#') ||
          target.startsWith('http://') ||
          target.startsWith('https://') ||
          target.startsWith('mailto:')
        ) {
          linkMatch = mdLinkRe.exec(line);
          continue;
        }
        const pathOnly = target.split('#')[0].split('?')[0];
        if (pathOnly) {
          const resolved = resolve(dirname(fullPath), pathOnly);
          if (!existsSync(resolved)) {
            if (isPendingDocTarget(resolved)) {
              pendingTargets?.add(toPosix(resolved));
            } else {
              violations.push({
                rule: 'dead-wiki-link',
                file: relFile,
                line: i + 1,
                detail: `Broken link target "${target}" (does not exist).`,
              });
            }
          }
        }
        linkMatch = mdLinkRe.exec(line);
      }

      // Inline backtick repo paths (skip generated files to avoid matching glob headers)
      if (relFile.includes('/_generated/') || SKIP_PHANTOM_PATH_FILES.has(relFile))
        continue;
      inlineCodeRe.lastIndex = 0;
      let codeMatch = inlineCodeRe.exec(line);
      while (codeMatch !== null) {
        const token = codeMatch[1].trim();
        const matchesPrefix = REPO_PATH_PREFIXES.some((p) => token.startsWith(p));
        if (
          matchesPrefix &&
          !token.includes('*') &&
          !token.includes('{') &&
          !token.includes('<') &&
          !token.includes(' ')
        ) {
          const cleanToken = token.replace(/#.*$/, '').replace(/:L?\d+.*$/, '');
          if (!existsSync(join(ROOT, cleanToken))) {
            violations.push({
              rule: 'phantom-code-path',
              file: relFile,
              line: i + 1,
              detail: `Referenced path "${cleanToken}" does not exist on disk.`,
            });
          }
        }
        codeMatch = inlineCodeRe.exec(line);
      }
    }
  }
}

function checkHumanDocQuality(violations, publicHumanDocs) {
  const knownTokens = extractKnownOmtTokens();
  const cssBlockRe = /```css[^\n]*\r?\n([\s\S]*?)```/g;
  const yamlBlockRe = /```ya?ml[^\n]*\r?\n([\s\S]*?)```/g;
  const omtVarRe = /(--omt-[a-z0-9-]+)/g;
  const dangerousCssRe =
    /@import\b|@charset\b|<\/style>|expression\s*\(|behavior\s*:|-moz-binding\s*:|url\s*\(\s*['"]?https?:/i;

  for (const fullPath of publicHumanDocs) {
    const relFile = toPosix(fullPath);
    const raw = readFileSync(fullPath, 'utf8');

    // 1. CSS recipe validation (skip if block is preceded by <!-- docs-lint-ignore -->)
    cssBlockRe.lastIndex = 0;
    let cssMatch = cssBlockRe.exec(raw);
    while (cssMatch !== null) {
      const before = raw.slice(Math.max(0, cssMatch.index - 64), cssMatch.index);
      if (!before.includes('docs-lint-ignore')) {
        const snippet = cssMatch[1];
        const startLine = raw.slice(0, cssMatch.index).split(/\r?\n/).length;
        if (dangerousCssRe.test(snippet)) {
          violations.push({
            rule: 'unsafe-doc-css',
            file: relFile,
            line: startLine,
            detail:
              'CSS snippet contains blocked rule (@import, expression(), external url(), etc.).',
          });
        }
        omtVarRe.lastIndex = 0;
        let varMatch = omtVarRe.exec(snippet);
        while (varMatch !== null) {
          const token = varMatch[1];
          if (!knownTokens.has(token) && !token.endsWith('-')) {
            violations.push({
              rule: 'unknown-doc-css-token',
              file: relFile,
              line: startLine,
              detail: `CSS snippet references unknown token "${token}" (not in src/themes/types.ts).`,
            });
          }
          varMatch = omtVarRe.exec(snippet);
        }
      }
      cssMatch = cssBlockRe.exec(raw);
    }

    // 2. Full YAML declarative blueprint sanity validation
    yamlBlockRe.lastIndex = 0;
    let yamlMatch = yamlBlockRe.exec(raw);
    while (yamlMatch !== null) {
      const snippet = yamlMatch[1];
      if (/^\s*schemaVersion\s*:\s*1\b/m.test(snippet)) {
        const startLine = raw.slice(0, yamlMatch.index).split(/\r?\n/).length;
        for (const requiredKey of ['id', 'version', 'name', 'layout']) {
          if (!new RegExp(`^\\s*${requiredKey}\\s*:`, 'm').test(snippet)) {
            violations.push({
              rule: 'invalid-doc-yaml',
              file: relFile,
              line: startLine,
              detail: `Declarative YAML example is missing required top-level key "${requiredKey}".`,
            });
          }
        }
      }
      yamlMatch = yamlBlockRe.exec(raw);
    }

    // 3. User-track terminology firewall
    if (USER_TRACK_RE.test(relFile)) {
      const body = stripFencedCodeBlocks(raw);
      const bodyLines = body.split(/\r?\n/);
      for (let i = 0; i < bodyLines.length; i += 1) {
        const line = bodyLines[i];
        if (line.includes('docs/wiki/_generated/')) {
          violations.push({
            rule: 'user-track-wiki-link',
            file: relFile,
            line: i + 1,
            detail:
              'User manual must not link to internal AI index docs/wiki/_generated/.',
          });
        }
        if (/\bsrc\/[a-zA-Z0-9_/-]+/.test(line)) {
          violations.push({
            rule: 'user-track-src-path',
            file: relFile,
            line: i + 1,
            detail:
              'User manual must not expose raw src/ source paths. Move technical refs to creators/ or contributors/.',
          });
        }
        for (const field of USER_TRACK_FORBIDDEN_FIELDS) {
          if (new RegExp(`\\b${field}\\b`).test(line)) {
            violations.push({
              rule: 'user-track-internal-term',
              file: relFile,
              line: i + 1,
              detail: `User manual exposes internal field "${field}". Use the real UI label instead.`,
            });
          }
        }
      }
    }
  }
}

function emitSemanticDriftAdvisory(topics) {
  const diffBaseIdx = process.argv.indexOf('--diff-base');
  const staged = process.argv.includes('--staged');
  if (diffBaseIdx === -1 && !staged) return;

  let changedFiles = [];
  try {
    const args = staged
      ? ['diff', '--cached', '--name-only']
      : ['diff', '--name-only', `${process.argv[diffBaseIdx + 1]}...HEAD`];
    const stdout = execFileSync('git', args, { encoding: 'utf8' });
    changedFiles = stdout
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  } catch {
    return;
  }

  if (changedFiles.length === 0) return;
  const changedSet = new Set(changedFiles);
  const staleTopics = [];

  for (const topic of topics) {
    const touchedSources = changedFiles.filter((f) =>
      topic.matchers.some((rx) => rx.test(f)),
    );
    if (touchedSources.length > 0 && !changedSet.has(topic.relPath)) {
      staleTopics.push({ topic: topic.relPath, count: touchedSources.length });
    }
  }

  if (staleTopics.length > 0) {
    console.log('\n[WIKI ADVISORY] Covered source files changed without topic update:');
    for (const item of staleTopics) {
      console.log(
        `  • ${item.topic} (${item.count} covered file(s) changed — verify architecture/recipes still match)`,
      );
    }
  }
}

function runWikiAuditGate() {
  const startMs = performance.now();
  const diagnostics = [];

  if (!existsSync(join(WIKI_DIR, 'INDEX.md'))) {
    diagnostics.push(
      createDiagnostic({
        rule: 'missing-index',
        file: 'docs/wiki/INDEX.md',
        line: 1,
        why: 'Missing required LLM Repo Wiki entrypoint docs/wiki/INDEX.md.',
        how: 'Restore docs/wiki/INDEX.md from git history.',
        fix: 'git checkout -- docs/wiki/INDEX.md',
      }),
    );
  }

  const topics = loadWikiTopics();
  const seenIds = new Set();

  for (const topic of topics) {
    if (!topic.meta?.id || !topic.meta?.title || !topic.meta?.summary) {
      diagnostics.push(
        createDiagnostic({
          rule: 'invalid-frontmatter',
          file: topic.relPath,
          line: 1,
          why: 'Topic frontmatter must declare id, title, summary, and covers.',
          how: [
            'Add valid YAML frontmatter at the top of the file:',
            '  ---',
            '  id: wiki.example',
            '  title: Example Topic',
            '  summary: One-line description.',
            '  covers:',
            '    - src/example/**',
            '  ---',
          ].join('\n'),
          fix: 'pnpm audit:wiki',
        }),
      );
    } else if (seenIds.has(topic.meta.id)) {
      diagnostics.push(
        createDiagnostic({
          rule: 'duplicate-topic-id',
          file: topic.relPath,
          line: 1,
          why: `Duplicate topic id "${topic.meta.id}". Each wiki topic must have a unique id.`,
          how: `Rename "id:" in ${topic.relPath} frontmatter.`,
          fix: 'pnpm audit:wiki',
        }),
      );
    } else {
      seenIds.add(topic.meta.id);
    }

    if (!topic.meta?.covers || topic.meta.covers.length === 0) {
      diagnostics.push(
        createDiagnostic({
          rule: 'empty-covers',
          file: topic.relPath,
          line: 1,
          why: 'Topic frontmatter must define at least one covers glob pattern.',
          how: 'Add a `covers:` list in frontmatter (e.g. `- src/my-module/**`).',
          fix: 'pnpm audit:wiki',
        }),
      );
    }
  }

  // 100% source file coverage check
  const sourceFiles = collectControlledSourceFiles();
  for (const relPath of sourceFiles) {
    const covered = topics.some((t) => t.matchers.some((rx) => rx.test(relPath)));
    if (!covered) {
      const suggestedTopic = inferTopicForFile(relPath, topics);
      const suggestedGlob = suggestCoverGlob(relPath);
      diagnostics.push(
        createDiagnostic({
          rule: 'uncovered-source-file',
          file: relPath,
          line: 1,
          why: 'Every controlled source file must belong to a docs/wiki/topics/*.md `covers:` glob.',
          how: [
            `Likely owning topic: ${suggestedTopic}`,
            'Add one of these lines under `covers:` in its frontmatter:',
            `  - ${suggestedGlob}`,
            `  (or exact path: - ${relPath})`,
          ].join('\n'),
          fix: 'pnpm wiki:sync && pnpm audit:wiki',
        }),
      );
    }
  }

  // Generated wiki freshness check
  const { drifted } = syncWiki({ checkOnly: !FIX_MODE });
  if (FIX_MODE && drifted.length > 0) {
    console.log(
      `\n[AUTO-FIX] Regenerated ${drifted.length} stale file(s) under docs/wiki/_generated/:`,
    );
    for (const relPath of drifted) {
      console.log(`  • ${relPath}`);
    }
  } else {
    for (const relPath of drifted) {
      diagnostics.push(
        createDiagnostic({
          rule: 'stale-generated-wiki',
          file: relPath,
          line: 1,
          why: 'Auto-generated wiki index is out of date with current source files.',
          how: 'Do NOT hand-edit files under docs/wiki/_generated/. Regenerate them automatically.',
          fix: 'pnpm wiki:sync',
        }),
      );
    }
  }

  // Generated human docs (AUTO-DOCS) freshness check
  const { drifted: docsDrifted } = syncDocs({ checkOnly: !FIX_MODE });
  if (FIX_MODE && docsDrifted.length > 0) {
    console.log(
      `\n[AUTO-FIX] Regenerated ${docsDrifted.length} stale AUTO-DOCS file(s):`,
    );
    for (const relPath of docsDrifted) {
      console.log(`  • ${relPath}`);
    }
  } else {
    for (const relPath of docsDrifted) {
      diagnostics.push(
        createDiagnostic({
          rule: 'stale-auto-docs',
          file: relPath,
          line: 1,
          why: 'AUTO-DOCS generated table is out of date with current source files.',
          how: 'Do NOT hand-edit inside <!-- AUTO-DOCS:START:... --> blocks.',
          fix: 'pnpm docs:sync',
        }),
      );
    }
  }

  // Dead links, phantom paths, internal plan/privacy leak checks
  const rawLinkViolations = [];
  const pendingTargets = new Set();
  const allWikiFiles = collectMarkdownFiles(WIKI_DIR);
  const publicHumanDocs = collectPublicHumanDocFiles();
  checkLinksAndPaths(
    rawLinkViolations,
    [...allWikiFiles, ...publicHumanDocs],
    pendingTargets,
  );
  checkHumanDocQuality(rawLinkViolations, publicHumanDocs);
  checkDocsMeta(diagnostics, pendingTargets);
  for (const v of rawLinkViolations) {
    const howMap = {
      'dead-wiki-link':
        'Fix the relative markdown link target or remove the link if the file was moved/deleted.',
      'phantom-code-path':
        'Update the backticked repo path to match an existing file, or remove the stale reference.',
      'internal-doc-reference':
        'Remove references to internal planning/PRD docs so docs/wiki/ stays public-safe.',
      'absolute-local-path':
        'Replace local absolute filesystem paths with repo-relative paths.',
      'unsafe-doc-css':
        'Remove blocked CSS rules (@import, external url(), expression(), etc.) from the recipe.',
      'unknown-doc-css-token':
        'Fix the typo or verify the token exists in src/themes/types.ts.',
      'invalid-doc-yaml':
        'Add missing required declarative widget keys (id, version, name, layout).',
      'user-track-wiki-link':
        'Remove docs/wiki/_generated/ links from user manuals; describe the feature in plain UI terms.',
      'user-track-src-path':
        'Remove raw src/ paths from user manuals; use literal UI menu paths instead.',
      'user-track-internal-term':
        'Replace internal camelCase field names with real localized UI labels.',
    };
    diagnostics.push(
      createDiagnostic({
        rule: v.rule,
        file: v.file,
        line: v.line,
        why: v.detail,
        how: howMap[v.rule] ?? 'Fix the wiki document issue reported above.',
        fix: 'pnpm audit:wiki',
      }),
    );
  }

  const elapsedMs = (performance.now() - startMs).toFixed(1);
  console.log(`\n=== OhMyTab Gate 10: LLM Repo Wiki Audit (${elapsedMs} ms) ===`);

  if (diagnostics.length > 0) {
    printDiagnostics(diagnostics, {
      banner: `[WIKI AUDIT GATE FAILED] ${diagnostics.length} violation(s):`,
      footer:
        'Tip: Run `pnpm fix` (runs Biome format + `pnpm wiki:sync`) to auto-fix formatting & stale generated wiki files.',
    });
    process.exit(1);
  }

  console.log(
    `[PASS] ${sourceFiles.length} source files covered across ${topics.length} wiki topics, ${publicHumanDocs.length} public doc(s) checked, 0 dead links, 0 stale generated indexes.`,
  );
  if (pendingTargets.size > 0) {
    console.log(
      `[PENDING] ${pendingTargets.size} target(s) deferred by --allow-pending-docs:`,
    );
    for (const rel of Array.from(pendingTargets).sort()) {
      console.log(`  • ${rel}`);
    }
  }
  emitSemanticDriftAdvisory(topics);
  console.log('');
}

runWikiAuditGate();
