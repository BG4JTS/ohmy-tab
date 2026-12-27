import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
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
    re: /\bdocs\/(?:PLAN-[^\s)`'"]+|PRD\.md|ARCHITECTURE\.md|WIDGET-SDK\.md)\b/g,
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

function checkLinksAndPaths(violations, wikiFiles) {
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
            violations.push({
              rule: 'dead-wiki-link',
              file: relFile,
              line: i + 1,
              detail: `Broken link target "${target}" (does not exist).`,
            });
          }
        }
        linkMatch = mdLinkRe.exec(line);
      }

      // Inline backtick repo paths (skip generated files to avoid matching glob headers)
      if (relFile.includes('/_generated/')) continue;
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

  // Dead links, phantom paths, internal plan/privacy leak checks
  const rawLinkViolations = [];
  const allWikiFiles = collectMarkdownFiles(WIKI_DIR);
  checkLinksAndPaths(rawLinkViolations, allWikiFiles);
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
    `[PASS] ${sourceFiles.length} source files covered across ${topics.length} wiki topics, 0 dead links, 0 stale generated indexes.`,
  );
  emitSemanticDriftAdvisory(topics);
  console.log('');
}

runWikiAuditGate();
