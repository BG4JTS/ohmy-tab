import { readFileSync } from 'node:fs';
import { createDiagnostic, printDiagnostics } from './lib/gate-reporter.mjs';

const msgFile = process.argv[2];
if (!msgFile) {
  console.error('Usage: node scripts/validate-commit-msg.mjs <commit-msg-file>');
  process.exit(1);
}

const raw = readFileSync(msgFile, 'utf8').trim();
const firstLine = raw.split(/\r?\n/)[0] ?? '';

const CONVENTIONAL_RE =
  /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9._/-]+\))?!?: .{3,88}$/;

const TYPE_CHEATSHEET = [
  'Common types:',
  '  feat     New user-facing feature      fix      Bug fix',
  '  docs     Documentation only           style    Formatting / lint only',
  '  refactor Code restructure (no behavior change)',
  '  perf     Performance improvement      test     Adding / updating tests',
  '  build    Build / dependencies         ci       CI workflow / hooks',
  '  chore    Maintenance / tooling        revert   Revert a previous commit',
].join('\n');

function suggestRewrites(header) {
  const cleaned = header
    .trim()
    .replace(/^[A-Z]+:\s*/i, '')
    .replace(/\.$/, '')
    .trim();
  const base = cleaned || 'update changes';
  const normalized = base.charAt(0).toLowerCase() + base.slice(1);
  const clamped = normalized.length > 72 ? `${normalized.slice(0, 69)}...` : normalized;
  const lower = normalized.toLowerCase();

  let primary = 'feat';
  let secondary = 'chore';
  if (/\b(fix|bug|broken|crash|error|patch|resolve|typo)\b/.test(lower)) {
    primary = 'fix';
    secondary = /\btypo\b/.test(lower) ? 'docs' : 'refactor';
  } else if (/\b(doc|readme|wiki|comment|changelog|guide)\b/.test(lower)) {
    primary = 'docs';
    secondary = 'chore';
  } else if (/\b(perf|fast|slow|bundle|gzip|lazy|memory|optim)\b/.test(lower)) {
    primary = 'perf';
    secondary = 'refactor';
  } else if (/\b(test|spec|vitest|playwright|e2e|coverage)\b/.test(lower)) {
    primary = 'test';
    secondary = 'chore';
  } else if (/\b(refactor|clean|split|extract|rename|simplify)\b/.test(lower)) {
    primary = 'refactor';
    secondary = 'chore';
  } else if (/\b(format|biome|lint|prettier|indent)\b/.test(lower)) {
    primary = 'style';
    secondary = 'chore';
  } else if (/\b(ci|workflow|action|hook|lefthook|pipeline)\b/.test(lower)) {
    primary = 'ci';
    secondary = 'chore';
  } else if (/\b(build|dep|deps|pnpm|package|upgrade|bump)\b/.test(lower)) {
    primary = 'build';
    secondary = 'chore';
  } else if (/\b(add|new|support|implement|create|enable)\b/.test(lower)) {
    primary = 'feat';
    secondary = 'chore';
  }

  return [`${primary}: ${clamped}`, `${secondary}(scope): ${clamped}`];
}

if (!CONVENTIONAL_RE.test(firstLine) && !firstLine.startsWith('Merge ')) {
  const candidates = suggestRewrites(firstLine);
  printDiagnostics(
    [
      createDiagnostic({
        rule: 'conventional-commit',
        file: msgFile,
        sourceLine: firstLine || '(empty commit message)',
        why: 'Commit headers must follow Conventional Commits (<type>(optional-scope): <summary>, 3-88 chars).',
        how: [
          'Try one of these valid rewrites:',
          `  1. ${candidates[0]}`,
          `  2. ${candidates[1]}`,
          '',
          TYPE_CHEATSHEET,
        ].join('\n'),
        fix: `git commit --amend -m "${candidates[0].replaceAll('"', '\\"')}"`,
      }),
    ],
    {
      banner: '[COMMIT GATE FAILED] Invalid commit message header:',
    },
  );
  process.exit(1);
}
