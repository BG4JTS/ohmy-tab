import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';

const ROOT = process.cwd();
const LINE_LIMIT = 400;

const SCAN_ROOTS = ['src', 'packages/widget-sdk/src', 'scripts'];
const TEST_ROOTS = ['tests', 'e2e'];
const CODE_EXTS = new Set(['.ts', '.tsx', '.js', '.mjs', '.cjs']);

const DATA_ONLY_PATTERNS = [
  /dotfiles-defaults\.ts$/,
  /blueprints\.ts$/,
  /catalog\.ts$/,
  /presets\.ts$/,
  /src\/i18n\/locales\//,
];

const RELAX_SENSITIVE_FILES = new Set([
  'biome.json',
  'tsconfig.json',
  'knip.json',
  'stryker.config.json',
  'vitest.config.ts',
  'scripts/design-hygiene-gate.mjs',
  'scripts/quality-gate.mjs',
  'scripts/i18n-audit-gate.mjs',
  'scripts/wiki-audit-gate.mjs',
]);

function toPosix(fullPath) {
  return relative(ROOT, fullPath).replaceAll('\\', '/');
}

function collectFiles(dir, exts) {
  if (!existsSync(dir)) return [];
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full, exts));
    } else if (exts.has(extname(entry.name))) {
      results.push(full);
    }
  }
  return results;
}

function parseArgs(argv) {
  const opts = {
    scope: null,
    diffBase: null,
    jsonOut: null,
    verifyDiff: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--scope' && argv[i + 1]) {
      opts.scope = argv[i + 1].replaceAll('\\', '/').replace(/^\.\//, '');
      i += 1;
    } else if (arg === '--diff') {
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        opts.diffBase = next;
        i += 1;
      } else {
        opts.diffBase = 'HEAD';
      }
    } else if (arg === '--json' && argv[i + 1]) {
      opts.jsonOut = argv[i + 1];
      i += 1;
    } else if (arg === '--verify-diff') {
      opts.verifyDiff = true;
    }
  }
  return opts;
}

function getDiffChangedFiles(baseRef) {
  try {
    const args =
      baseRef === 'HEAD'
        ? ['diff', '--name-only', 'HEAD']
        : ['diff', '--name-only', `${baseRef}...HEAD`];
    const out = execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
    const tracked = out
      .split(/\r?\n/)
      .map((s) => s.trim().replaceAll('\\', '/'))
      .filter(Boolean);
    const untrackedOut = execFileSync(
      'git',
      ['ls-files', '--others', '--exclude-standard'],
      { cwd: ROOT, encoding: 'utf8' },
    );
    const untracked = untrackedOut
      .split(/\r?\n/)
      .map((s) => s.trim().replaceAll('\\', '/'))
      .filter(Boolean);
    return new Set([...tracked, ...untracked]);
  } catch {
    return null;
  }
}

function stripCommentsPreserveLines(source) {
  let out = '';
  let i = 0;
  const len = source.length;
  while (i < len) {
    const ch = source[i];
    const next = source[i + 1];
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      out += ch;
      i += 1;
      while (i < len) {
        const c = source[i];
        out += c;
        i += 1;
        if (c === '\\' && i < len) {
          out += source[i];
          i += 1;
          continue;
        }
        if (c === quote || (quote !== '`' && c === '\n')) break;
      }
      continue;
    }
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < len && source[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < len && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') out += '\n';
        i += 1;
      }
      i += 2;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

function findLineMatches(relPath, lines, regex, kind) {
  const hits = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    regex.lastIndex = 0;
    const match = regex.exec(line);
    if (match) {
      hits.push({
        kind,
        file: relPath,
        line: i + 1,
        snippet: line.trim().slice(0, 120),
      });
    }
  }
  return hits;
}

function lineNumberAt(text, index) {
  let line = 1;
  for (let i = 0; i < index; i += 1) {
    if (text[i] === '\n') line += 1;
  }
  return line;
}

function scanEmptyCatches(relPath, raw) {
  const hits = [];
  const emptyCatchRe =
    /\bcatch\s*(?:\([^)]*\))?\s*\{\s*(?:\/\*[\s\S]*?\*\/\s*|\/\/[^\n]*\s*)*\}/g;
  let match = emptyCatchRe.exec(raw);
  while (match !== null) {
    hits.push({
      kind: 'empty-catch',
      file: relPath,
      line: lineNumberAt(raw, match.index),
      snippet: match[0].replace(/\s+/g, ' ').slice(0, 120),
    });
    match = emptyCatchRe.exec(raw);
  }

  const noopPromiseCatchRe =
    /\.catch\s*\(\s*(?:\([^)]*\)|[\w$]+)?\s*=>\s*(?:\{\s*(?:\/\*[\s\S]*?\*\/\s*|\/\/[^\n]*\s*)*\}|undefined|null|void\s+0)\s*\)/g;
  match = noopPromiseCatchRe.exec(raw);
  while (match !== null) {
    hits.push({
      kind: 'noop-promise-catch',
      file: relPath,
      line: lineNumberAt(raw, match.index),
      snippet: match[0].replace(/\s+/g, ' ').slice(0, 120),
    });
    match = noopPromiseCatchRe.exec(raw);
  }
  return hits;
}

function countOccurrences(text, regex) {
  const matches = text.match(regex);
  return matches ? matches.length : 0;
}

function scanResourcePairing(relPath, stripped) {
  const warnings = [];
  const pairs = [
    {
      name: 'object-url',
      alloc: /\bURL\.createObjectURL\s*\(/g,
      free: /\bURL\.revokeObjectURL\s*\(/g,
    },
    {
      name: 'event-listener',
      alloc: /\.addEventListener\s*\(/g,
      free: /\.removeEventListener\s*\(/g,
    },
    {
      name: 'interval',
      alloc: /\bsetInterval\s*\(/g,
      free: /\bclearInterval\s*\(/g,
    },
    {
      name: 'raf',
      alloc: /\brequestAnimationFrame\s*\(/g,
      free: /\bcancelAnimationFrame\s*\(/g,
    },
  ];

  for (const pair of pairs) {
    const allocCount = countOccurrences(stripped, pair.alloc);
    const freeCount = countOccurrences(stripped, pair.free);
    if (allocCount > 0 && freeCount === 0) {
      warnings.push({
        kind: `unpaired-${pair.name}`,
        file: relPath,
        allocCount,
        freeCount,
      });
    }
  }
  return warnings;
}

function scanDocDrift() {
  const findings = [];
  const pkgPath = join(ROOT, 'package.json');
  const agentsPath = join(ROOT, 'AGENTS.md');

  if (existsSync(pkgPath) && existsSync(agentsPath)) {
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
    const gateCmd = pkg.scripts?.gate ?? '';
    const gateSteps = gateCmd
      .split('&&')
      .map((s) => s.trim())
      .filter(Boolean);
    const agentsText = readFileSync(agentsPath, 'utf8');
    const gateSectionIdx = agentsText.indexOf('## 6. Mandatory Quality Gate');
    const gateSection =
      gateSectionIdx !== -1 ? agentsText.slice(gateSectionIdx) : agentsText;

    for (const step of gateSteps) {
      if (!gateSection.includes(step)) {
        findings.push({
          kind: 'agents-gate-drift',
          file: 'AGENTS.md',
          detail: `package.json scripts.gate includes "${step}", which is missing from AGENTS.md Section 6.`,
        });
      }
    }
  }

  const testFiles = collectFiles(join(ROOT, 'tests'), CODE_EXTS);
  for (const full of testFiles) {
    const rel = toPosix(full);
    if (/(?:^|\/)(?:v\d+|legacy|old|temp|tmp)[-_]/i.test(rel)) {
      findings.push({
        kind: 'legacy-test-naming',
        file: rel,
        detail: `Test filename "${rel}" carries a legacy/version prefix; verify alignment with current module naming.`,
      });
    }
  }

  return findings;
}

function runVerifyDiff() {
  let diffText = '';
  try {
    const unstaged = execFileSync('git', ['diff', '-U0'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    const staged = execFileSync('git', ['diff', '--cached', '-U0'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    diffText = `${unstaged}\n${staged}`;
  } catch (err) {
    console.error('[ANTI-SLOP VERIFY-DIFF] Failed to inspect git diff:', err);
    process.exit(1);
  }

  const cheatPatterns = [
    { name: 'as-any', re: /\bas\s+any\b/ },
    { name: 'as-unknown-as', re: /\bas\s+unknown\s+as\b/ },
    { name: 'ts-ignore', re: /@ts-ignore\b/ },
    { name: 'ts-expect-error', re: /@ts-expect-error\b/ },
    { name: 'ts-nocheck', re: /@ts-nocheck\b/ },
    { name: 'biome-ignore', re: /biome-ignore(?:-all)?\b/ },
    { name: 'eslint-disable', re: /eslint-disable\b/ },
    { name: 'test-skip', re: /\b(?:test|it|describe)\.skip\s*\(/ },
    { name: 'test-only', re: /\b(?:test|it|describe)\.only\s*\(/ },
  ];

  const delta = new Map(cheatPatterns.map((p) => [p.name, { added: 0, removed: 0 }]));
  const touchedSensitiveConfigs = new Set();
  let currentFile = '';

  for (const line of diffText.split(/\r?\n/)) {
    if (line.startsWith('+++ b/')) {
      currentFile = line.slice(6).trim();
      if (RELAX_SENSITIVE_FILES.has(currentFile)) {
        touchedSensitiveConfigs.add(currentFile);
      }
      continue;
    }
    if (line.startsWith('--- ') || line.startsWith('+++ ')) continue;
    if (currentFile.startsWith('.agents/skills/anti-slop-audit/')) continue;

    const isAdd = line.startsWith('+');
    const isDel = line.startsWith('-');
    if (!isAdd && !isDel) continue;

    const content = line.slice(1);
    for (const pattern of cheatPatterns) {
      if (pattern.re.test(content)) {
        const entry = delta.get(pattern.name);
        if (isAdd) entry.added += 1;
        else entry.removed += 1;
      }
    }
  }

  console.log('\n=== Anti-Slop Phase 2: Anti-Cheat Diff Post-Mortem ===');
  let failed = false;

  for (const [name, counts] of delta.entries()) {
    const net = counts.added - counts.removed;
    if (counts.added > 0 || counts.removed > 0) {
      const tag = net > 0 ? '[FAIL]' : '[OK]';
      console.log(
        `  ${tag} ${name}: +${counts.added} / -${counts.removed} (net ${net >= 0 ? `+${net}` : net})`,
      );
      if (net > 0) failed = true;
    }
  }

  if (touchedSensitiveConfigs.size > 0) {
    console.log('\n  [REVIEW] Gate/linter/tool configs modified in diff:');
    for (const cfg of touchedSensitiveConfigs) {
      console.log(`    • ${cfg} (confirm no thresholds or rules were relaxed)`);
    }
  }

  if (failed) {
    console.error(
      '\n[ANTI-CHEAT FAILED] Net increase in type/lint escapes or skipped tests detected.\n',
    );
    process.exit(1);
  }

  console.log('[PASS] Zero net increase in escape hatches or test skips.\n');
}

function runHardScan() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.verifyDiff) {
    runVerifyDiff();
    return;
  }

  const diffSet = opts.diffBase ? getDiffChangedFiles(opts.diffBase) : null;
  const matchesFilter = (relPath) => {
    if (opts.scope && !relPath.startsWith(opts.scope)) return false;
    if (diffSet && !diffSet.has(relPath)) return false;
    return true;
  };

  const sourceFiles = SCAN_ROOTS.flatMap((dir) =>
    collectFiles(join(ROOT, dir), CODE_EXTS),
  )
    .map((full) => ({ full, rel: toPosix(full) }))
    .filter(({ rel }) => matchesFilter(rel));

  const testFiles = TEST_ROOTS.flatMap((dir) =>
    collectFiles(join(ROOT, dir), CODE_EXTS),
  )
    .map((full) => ({ full, rel: toPosix(full) }))
    .filter(({ rel }) => matchesFilter(rel));

  const report = {
    generatedAt: new Date().toISOString(),
    scope: opts.scope ?? (opts.diffBase ? `diff:${opts.diffBase}` : 'full'),
    scannedCounts: {
      sourceFiles: sourceFiles.length,
      testFiles: testFiles.length,
    },
    oversizedFiles: [],
    escapes: [],
    silentFailures: [],
    runtimeAndSecurity: [],
    resourcePairing: [],
    zustandAntiPatterns: [],
    testCheats: [],
    weakAssertionSummary: [],
    docDrift: [],
  };

  const escapeRules = [
    { kind: 'as-any', re: /\bas\s+any\b/g, raw: false },
    { kind: 'as-unknown-as', re: /\bas\s+unknown\s+as\b/g, raw: false },
    { kind: 'ts-ignore', re: /@ts-ignore\b/g, raw: true },
    { kind: 'ts-expect-error', re: /@ts-expect-error\b/g, raw: true },
    { kind: 'ts-nocheck', re: /@ts-nocheck\b/g, raw: true },
    { kind: 'biome-ignore', re: /biome-ignore(?:-all)?\b/g, raw: true },
    { kind: 'eslint-disable', re: /eslint-disable\b/g, raw: true },
  ];

  const securityRules = [
    { kind: 'eval-call', re: /\beval\s*\(/g },
    { kind: 'new-function', re: /\bnew\s+Function\s*\(/g },
    { kind: 'dangerously-set-inner-html', re: /\bdangerouslySetInnerHTML\b/g },
    { kind: 'inner-html', re: /\.innerHTML\s*=/g },
    { kind: 'document-write', re: /\bdocument\.write\s*\(/g },
    { kind: 'javascript-uri', re: /['"`]\s*javascript:/gi },
  ];

  const unSelectorStoreRe =
    /\buse(?:Settings|Debug|StyleEditor|WallpaperPreview)Store\s*\(\s*\)/g;

  for (const { full, rel } of sourceFiles) {
    const raw = readFileSync(full, 'utf8');
    const rawLines = raw.split(/\r?\n/);
    const lineCount =
      raw.endsWith('\n') && rawLines.length > 0 ? rawLines.length - 1 : rawLines.length;

    if (lineCount > LINE_LIMIT) {
      const isDataTable = DATA_ONLY_PATTERNS.some((rx) => rx.test(rel));
      report.oversizedFiles.push({
        file: rel,
        lines: lineCount,
        category: isDataTable ? 'data-or-catalog' : 'logic-module',
      });
    }

    const stripped = stripCommentsPreserveLines(raw);
    const strippedLines = stripped.split(/\r?\n/);

    for (const rule of escapeRules) {
      const targetLines = rule.raw ? rawLines : strippedLines;
      report.escapes.push(...findLineMatches(rel, targetLines, rule.re, rule.kind));
    }

    report.silentFailures.push(...scanEmptyCatches(rel, raw));

    for (const rule of securityRules) {
      report.runtimeAndSecurity.push(
        ...findLineMatches(rel, strippedLines, rule.re, rule.kind),
      );
    }

    report.zustandAntiPatterns.push(
      ...findLineMatches(rel, strippedLines, unSelectorStoreRe, 'unscoped-store-hook'),
    );

    if (rel.startsWith('src/')) {
      report.resourcePairing.push(...scanResourcePairing(rel, stripped));
    }
  }

  const testCheatRules = [
    { kind: 'test-skip', re: /\b(?:test|it|describe)\.skip\s*\(/g },
    { kind: 'test-only', re: /\b(?:test|it|describe)\.only\s*\(/g },
    { kind: 'as-any-in-test', re: /\bas\s+any\b/g },
    { kind: 'ts-ignore-in-test', re: /@ts-(?:ignore|expect-error|nocheck)\b/g },
  ];

  for (const { full, rel } of testFiles) {
    const raw = readFileSync(full, 'utf8');
    const rawLines = raw.split(/\r?\n/);
    const stripped = stripCommentsPreserveLines(raw);
    const strippedLines = stripped.split(/\r?\n/);

    for (const rule of testCheatRules) {
      const targetLines = rule.kind.includes('ts-') ? rawLines : strippedLines;
      report.testCheats.push(...findLineMatches(rel, targetLines, rule.re, rule.kind));
    }

    const weakCount = countOccurrences(
      stripped,
      /\.(?:toBeDefined|toBeTruthy|not\.toThrow)\s*\(/g,
    );
    const totalExpects = countOccurrences(stripped, /\bexpect\s*\(/g);
    if (weakCount >= 5 && totalExpects > 0 && weakCount / totalExpects >= 0.35) {
      report.weakAssertionSummary.push({
        file: rel,
        weakCount,
        totalExpects,
        ratio: Number((weakCount / totalExpects).toFixed(2)),
      });
    }
  }

  report.oversizedFiles.sort((a, b) => b.lines - a.lines);
  if (!opts.scope && !opts.diffBase) {
    report.docDrift = scanDocDrift();
  }

  if (opts.jsonOut) {
    const outPath = resolve(ROOT, opts.jsonOut);
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  }

  const logicMonoliths = report.oversizedFiles.filter(
    (f) => f.category === 'logic-module',
  );
  const dataTables = report.oversizedFiles.filter(
    (f) => f.category === 'data-or-catalog',
  );

  console.log(`\n=== OhMyTab Anti-Slop Hard-Scan (${report.scope}) ===`);
  console.log(
    `Scanned ${sourceFiles.length} source files + ${testFiles.length} test files.`,
  );
  console.log(
    `  • Oversized (> ${LINE_LIMIT}L): ${logicMonoliths.length} logic modules, ${dataTables.length} data/catalog files`,
  );
  console.log(`  • Type / lint escapes: ${report.escapes.length}`);
  console.log(`  • Empty / no-op catches: ${report.silentFailures.length}`);
  console.log(`  • Runtime / security redlines: ${report.runtimeAndSecurity.length}`);
  console.log(`  • Unpaired resource hints: ${report.resourcePairing.length}`);
  console.log(`  • Un-scoped Zustand hooks: ${report.zustandAntiPatterns.length}`);
  console.log(
    `  • Test cheats / high weak-assertion files: ${report.testCheats.length} / ${report.weakAssertionSummary.length}`,
  );
  console.log(`  • Automated doc/naming drift flags: ${report.docDrift.length}`);
  if (opts.jsonOut) {
    console.log(`  • Raw JSON saved to: ${opts.jsonOut}`);
  }
  console.log('');
}

runHardScan();
