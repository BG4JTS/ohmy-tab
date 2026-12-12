import { readFileSync } from 'node:fs';

const msgFile = process.argv[2];
if (!msgFile) {
  console.error('Usage: node scripts/validate-commit-msg.mjs <commit-msg-file>');
  process.exit(1);
}

const raw = readFileSync(msgFile, 'utf8').trim();
const firstLine = raw.split(/\r?\n/)[0] ?? '';

const CONVENTIONAL_RE =
  /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9._/-]+\))?!?: .{3,88}$/;

if (!CONVENTIONAL_RE.test(firstLine) && !firstLine.startsWith('Merge ')) {
  console.error(
    `[COMMIT GATE FAILED] Invalid commit message header:\n  "${firstLine}"\nExpected Conventional Commit format: <type>(optional-scope): <summary>`,
  );
  process.exit(1);
}
