import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import {
  collectControlledSourceFiles,
  loadWikiTopics,
  ROOT,
  syncWiki,
  toPosix,
  WIKI_DIR,
} from './wiki-sync.mjs';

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
  const violations = [];

  if (!existsSync(join(WIKI_DIR, 'INDEX.md'))) {
    violations.push({
      rule: 'missing-index',
      file: 'docs/wiki/INDEX.md',
      line: 1,
      detail: 'Missing required LLM Repo Wiki entrypoint docs/wiki/INDEX.md.',
    });
  }

  const topics = loadWikiTopics();
  const seenIds = new Set();

  for (const topic of topics) {
    if (!topic.meta?.id || !topic.meta?.title || !topic.meta?.summary) {
      violations.push({
        rule: 'invalid-frontmatter',
        file: topic.relPath,
        line: 1,
        detail: 'Topic frontmatter must declare id, title, summary, and covers.',
      });
    } else if (seenIds.has(topic.meta.id)) {
      violations.push({
        rule: 'duplicate-topic-id',
        file: topic.relPath,
        line: 1,
        detail: `Duplicate topic id "${topic.meta.id}".`,
      });
    } else {
      seenIds.add(topic.meta.id);
    }

    if (!topic.meta?.covers || topic.meta.covers.length === 0) {
      violations.push({
        rule: 'empty-covers',
        file: topic.relPath,
        line: 1,
        detail: 'Topic frontmatter must define at least one covers glob pattern.',
      });
    }
  }

  // 100% source file coverage check
  const sourceFiles = collectControlledSourceFiles();
  for (const relPath of sourceFiles) {
    const covered = topics.some((t) => t.matchers.some((rx) => rx.test(relPath)));
    if (!covered) {
      violations.push({
        rule: 'uncovered-source-file',
        file: relPath,
        line: 1,
        detail:
          'Source file is not covered by any docs/wiki/topics/*.md `covers:` glob.',
      });
    }
  }

  // Generated wiki freshness check
  const { drifted } = syncWiki({ checkOnly: true });
  for (const relPath of drifted) {
    violations.push({
      rule: 'stale-generated-wiki',
      file: relPath,
      line: 1,
      detail: 'Generated wiki artifact is out of date. Run `pnpm wiki:sync`.',
    });
  }

  // Dead links, phantom paths, internal plan/privacy leak checks
  const allWikiFiles = collectMarkdownFiles(WIKI_DIR);
  checkLinksAndPaths(violations, allWikiFiles);

  const elapsedMs = (performance.now() - startMs).toFixed(1);
  console.log(`\n=== OhMyTab Gate 10: LLM Repo Wiki Audit (${elapsedMs} ms) ===`);

  if (violations.length > 0) {
    console.error(`\n[WIKI AUDIT GATE FAILED] ${violations.length} violation(s):`);
    for (const v of violations) {
      console.error(`  [${v.rule}] ${v.file}:${v.line} — ${v.detail}`);
    }
    console.error('');
    process.exit(1);
  }

  console.log(
    `[PASS] ${sourceFiles.length} source files covered across ${topics.length} wiki topics, 0 dead links, 0 stale generated indexes.`,
  );
  emitSemanticDriftAdvisory(topics);
  console.log('');
}

runWikiAuditGate();
