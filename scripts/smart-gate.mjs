import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { printNextSteps } from './lib/gate-reporter.mjs';

const ROOT = process.cwd();

const T0_EXACT_FILES = new Set([
  'AGENTS.md',
  'CHANGELOG.md',
  'CONTRIBUTING.md',
  'LICENSE',
  'PRIVACY.md',
  'README.md',
  'README.zh-CN.md',
  'TERMS.md',
  '.gitignore',
  '.gitattributes',
  'knip.json',
  'stryker.config.json',
  'biome.json',
  'lefthook.yml',
  'pnpm-workspace.yaml',
]);

const T0_PREFIXES = [
  '.agents/',
  '.devcontainer/',
  'prompts/',
  'docs/wiki/',
  'docs/README.md',
  'docs/docs-meta.json',
  'docs/user/',
  'docs/creators/',
  'docs/contributors/',
  'docs/zh/',
  'docs/assets/',
  'docs/WIDGET-SDK.md',
  'docs/good-first-issues.md',
  '.github/',
];

const T3_EXACT_FILES = new Set([
  'wxt.config.ts',
  'tsconfig.json',
  'vitest.config.ts',
  'public/boot.js',
  'public/pack-sandbox.html',
  'public/widget-sandbox.html',
  '.github/workflows/ci.yml',
]);

const T3_PREFIXES = ['src/entrypoints/', 'src/stores/', 'src/themes/', 'public/icon/'];

const HYGIENE_PREFIXES = [
  'src/components/',
  'src/widgets/',
  'src/ui/',
  'src/entrypoints/',
  'src/styles/',
];

const VISUAL_ADVISORY_PREFIXES = [
  'src/components/',
  'src/widgets/',
  'src/ui/',
  'src/styles/',
  'src/themes/',
  'e2e/',
];

const DOCS_OWNERSHIP_MAP = [
  {
    prefixes: ['src/wallpapers/'],
    docs: 'docs/zh/user/wallpapers.md, docs/zh/user/wallpaper-engine-guide.md',
  },
  {
    prefixes: ['registry/blueprints/', 'registry/catalog.json'],
    docs: 'Run `pnpm docs:sync` to refresh docs/zh/user/widgets-catalog.md',
  },
  {
    prefixes: ['src/widgets/omnibar/'],
    docs: 'docs/zh/user/omnibar.md (run `pnpm docs:sync` if commands changed)',
  },
  {
    prefixes: ['src/themes/style-controls-catalog.ts', 'src/themes/omt-parts.ts'],
    docs: 'Run `pnpm docs:sync` to refresh CSS tokens/parts docs',
  },
];

const BUILD_CRITICAL_DEV_DEPS = [
  'wxt',
  '@wxt-dev/',
  'tailwindcss',
  '@tailwindcss/',
  '@vitejs/',
  'vite',
];

const TYPE_OR_TEST_DEV_DEPS = [
  'typescript',
  '@types/',
  'vitest',
  '@vitest/',
  '@testing-library/',
  'jsdom',
];

function parseArgs(argv) {
  const opts = {
    base: 'HEAD',
    dryRun: false,
    forceFull: false,
    visual: false,
    explicitFiles: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--full') {
      opts.forceFull = true;
    } else if (arg === '--visual') {
      opts.visual = true;
    } else if (arg === '--base' && argv[i + 1]) {
      opts.base = argv[i + 1];
      i += 1;
    } else if (arg === '--files' && argv[i + 1]) {
      opts.explicitFiles = argv[i + 1]
        .split(',')
        .map((s) => s.trim().replaceAll('\\', '/').replace(/^\.\//, ''))
        .filter(Boolean);
      i += 1;
    }
  }
  return opts;
}

function runGit(args) {
  return execFileSync('git', ['-c', 'core.quotepath=false', ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function detectChangedFiles(base) {
  const files = new Set();
  const collect = (args) => {
    const out = runGit(args);
    for (const line of out.split(/\r?\n/)) {
      const trimmed = line.trim().replaceAll('\\', '/');
      if (trimmed) files.add(trimmed);
    }
  };
  const collectOptional = (args) => {
    try {
      collect(args);
    } catch {
      // Ignore if working tree query fails (e.g. unborn HEAD)
    }
  };

  if (base === 'HEAD') {
    collectOptional(['diff', '--name-only', '--no-renames', 'HEAD']);
  } else {
    if (!base || /^0+$/.test(base)) {
      return {
        files: [],
        fallbackReason: `Initial or empty git base "${base}" — fail-closed to T3`,
      };
    }
    try {
      collect(['diff', '--name-only', '--no-renames', `${base}...HEAD`]);
    } catch {
      return {
        files: [],
        fallbackReason: `Git diff against base "${base}" unavailable — fail-closed to T3`,
      };
    }
    collectOptional(['diff', '--name-only', '--no-renames', 'HEAD']);
  }
  collectOptional(['ls-files', '--others', '--exclude-standard']);
  return { files: [...files].sort(), fallbackReason: null };
}

function stableJson(val) {
  if (!val || typeof val !== 'object') return JSON.stringify(val);
  const sorted = {};
  for (const key of Object.keys(val).sort()) {
    sorted[key] = val[key];
  }
  return JSON.stringify(sorted);
}

function changedKeys(prevObj = {}, nextObj = {}) {
  const keys = new Set([...Object.keys(prevObj), ...Object.keys(nextObj)]);
  const diff = [];
  for (const key of keys) {
    if (prevObj[key] !== nextObj[key]) diff.push(key);
  }
  return diff;
}

function analyzePackageJsonChange(base) {
  const pkgPath = join(ROOT, 'package.json');
  if (!existsSync(pkgPath)) {
    return { tier: 3, reasons: ['package.json missing — fail-closed to T3'] };
  }

  let prevPkg = null;
  try {
    const prevRaw = runGit(['show', `${base}:package.json`]);
    prevPkg = JSON.parse(prevRaw);
  } catch {
    return {
      tier: 3,
      reasons: ['package.json baseline unreadable — fail-closed to T3'],
    };
  }

  const nextPkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  const result = {
    tier: 0,
    needsWiki: false,
    needsTypecheck: false,
    needsFullTests: false,
    needsSiteBuild: false,
    reasons: [],
  };

  if (stableJson(prevPkg.dependencies) !== stableJson(nextPkg.dependencies)) {
    return {
      tier: 3,
      reasons: ['package.json runtime dependencies changed'],
    };
  }

  for (const field of ['version', 'type', 'engines', 'packageManager']) {
    if (stableJson(prevPkg[field]) !== stableJson(nextPkg[field])) {
      return {
        tier: 3,
        reasons: [`package.json "${field}" changed`],
      };
    }
  }

  const scriptDiff = changedKeys(prevPkg.scripts, nextPkg.scripts);
  if (scriptDiff.length > 0) {
    result.needsWiki = true;
    for (const key of scriptDiff) {
      if (
        key === 'gate' ||
        key === 'postinstall' ||
        key.startsWith('build') ||
        key.startsWith('zip') ||
        key.startsWith('dev')
      ) {
        return {
          tier: 3,
          reasons: [`package.json critical script "${key}" changed`],
        };
      }
      if (key.startsWith('site:')) {
        result.tier = Math.max(result.tier, 1);
        result.needsSiteBuild = true;
        result.reasons.push(`package.json site script "${key}" changed`);
      } else {
        result.reasons.push(`package.json tooling script "${key}" changed`);
      }
    }
  }

  const devDepDiff = changedKeys(prevPkg.devDependencies, nextPkg.devDependencies);
  for (const dep of devDepDiff) {
    if (BUILD_CRITICAL_DEV_DEPS.some((p) => dep === p || dep.startsWith(p))) {
      return {
        tier: 3,
        reasons: [`package.json build-critical devDependency "${dep}" changed`],
      };
    }
    if (TYPE_OR_TEST_DEV_DEPS.some((p) => dep === p || dep.startsWith(p))) {
      result.tier = Math.max(result.tier, 2);
      result.needsTypecheck = true;
      result.needsFullTests = true;
      result.reasons.push(`package.json type/test devDependency "${dep}" changed`);
    } else {
      result.reasons.push(`package.json dev-only tooling "${dep}" changed`);
    }
  }

  if (result.reasons.length === 0) {
    result.reasons.push('package.json metadata changed');
  }
  return result;
}

function matchesPrefix(file, prefixes) {
  return prefixes.some((p) => file === p || file.startsWith(p));
}

function buildPlan(files, opts) {
  const plan = {
    tier: 0,
    reasons: [],
    steps: [],
    advisories: [],
  };

  if (opts.forceFull) {
    plan.tier = 3;
    plan.reasons.push('--full flag passed');
    plan.steps.push({ label: 'Full 10-layer gate', cmd: 'pnpm gate' });
    if (opts.visual) {
      plan.steps.push({
        label: 'Playwright visual/a11y gate',
        cmd: 'pnpm gate:visual',
      });
    }
    return plan;
  }

  if (opts.fallbackReason) {
    plan.tier = 3;
    plan.reasons.push(opts.fallbackReason);
    plan.steps.push({ label: 'Full 10-layer gate', cmd: 'pnpm gate' });
    if (opts.visual) {
      plan.steps.push({
        label: 'Playwright visual/a11y gate',
        cmd: 'pnpm gate:visual',
      });
    }
    return plan;
  }

  if (files.length === 0) {
    plan.reasons.push('No changed files detected — lightweight sanity check');
    plan.steps.push(
      { label: 'Gate 1: Biome check', cmd: 'pnpm check' },
      { label: 'Gate 10: Wiki audit', cmd: 'pnpm audit:wiki' },
    );
    return plan;
  }

  const needsCheck = true;
  let needsTypecheck = false;
  let needsHygiene = false;
  let needsI18n = false;
  let needsWiki = false;
  let needsRegistry = false;
  let needsSiteBuild = false;
  let needsFullTests = false;
  let needsFullGate = false;
  let visualRecommended = false;

  const relatedTestTargets = [];
  const changedScripts = [];
  const hasPackageJson = files.includes('package.json');

  for (const file of files) {
    if (matchesPrefix(file, VISUAL_ADVISORY_PREFIXES)) {
      visualRecommended = true;
    }

    for (const rule of DOCS_OWNERSHIP_MAP) {
      if (matchesPrefix(file, rule.prefixes)) {
        const msg = `Docs reminder: "${file}" changed — check ${rule.docs}`;
        if (!plan.advisories.includes(msg)) {
          plan.advisories.push(msg);
        }
      }
    }

    if (file === 'package.json') {
      const pkgAnalysis = analyzePackageJsonChange(opts.base);
      plan.tier = Math.max(plan.tier, pkgAnalysis.tier);
      plan.reasons.push(...pkgAnalysis.reasons);
      if (pkgAnalysis.tier === 3) needsFullGate = true;
      if (pkgAnalysis.needsWiki) needsWiki = true;
      if (pkgAnalysis.needsTypecheck) needsTypecheck = true;
      if (pkgAnalysis.needsFullTests) needsFullTests = true;
      if (pkgAnalysis.needsSiteBuild) needsSiteBuild = true;
      continue;
    }

    if (file === 'pnpm-lock.yaml') {
      if (!hasPackageJson) {
        plan.tier = 3;
        needsFullGate = true;
        plan.reasons.push('pnpm-lock.yaml changed without package.json — fail-closed');
      }
      continue;
    }

    if (T3_EXACT_FILES.has(file) || matchesPrefix(file, T3_PREFIXES)) {
      plan.tier = 3;
      needsFullGate = true;
      plan.reasons.push(`T3 core/build boundary touched: ${file}`);
      continue;
    }

    if (T0_EXACT_FILES.has(file) || matchesPrefix(file, T0_PREFIXES)) {
      if (file.startsWith('docs/')) {
        needsWiki = true;
      }
      continue;
    }

    if (file.startsWith('scripts/')) {
      plan.tier = Math.max(plan.tier, 1);
      needsWiki = true;
      if (file.endsWith('.mjs') || file.endsWith('.js')) {
        changedScripts.push(file);
      }
      if (file === 'scripts/design-hygiene-gate.mjs') needsHygiene = true;
      if (file === 'scripts/i18n-audit-gate.mjs') needsI18n = true;
      if (file === 'scripts/validate-registry.mjs') needsRegistry = true;
      if (file === 'scripts/quality-gate.mjs') {
        plan.tier = 3;
        needsFullGate = true;
      }
      plan.reasons.push(`T1 script modified: ${file}`);
      continue;
    }

    if (file.startsWith('registry/')) {
      plan.tier = Math.max(plan.tier, 1);
      needsRegistry = true;
      plan.reasons.push(`T1 registry manifest modified: ${file}`);
      continue;
    }

    if (file.startsWith('site/')) {
      plan.tier = Math.max(plan.tier, 1);
      needsSiteBuild = true;
      plan.reasons.push(`T1 site file modified: ${file}`);
      continue;
    }

    if (file.startsWith('examples/') || file.startsWith('promo/')) {
      plan.tier = Math.max(plan.tier, 1);
      plan.reasons.push(`T1 auxiliary asset modified: ${file}`);
      continue;
    }

    if (file.startsWith('public/_locales/')) {
      plan.tier = Math.max(plan.tier, 2);
      needsI18n = true;
      plan.reasons.push(`T2 extension locale modified: ${file}`);
      continue;
    }

    if (file.startsWith('src/') || file.startsWith('packages/widget-sdk/')) {
      plan.tier = Math.max(plan.tier, 2);
      needsTypecheck = true;
      needsWiki = true;
      if (matchesPrefix(file, HYGIENE_PREFIXES)) needsHygiene = true;
      if (file.startsWith('src/i18n/')) needsI18n = true;
      if (/\.(?:ts|tsx)$/.test(file)) {
        relatedTestTargets.push(file);
      }
      plan.reasons.push(`T2 source module modified: ${file}`);
      continue;
    }

    if (file.startsWith('tests/')) {
      plan.tier = Math.max(plan.tier, 2);
      needsTypecheck = true;
      if (file === 'tests/setup.ts') {
        needsFullTests = true;
        plan.reasons.push('T2 global test setup modified: tests/setup.ts');
      } else if (/\.(?:ts|tsx)$/.test(file)) {
        relatedTestTargets.push(file);
        plan.reasons.push(`T2 test file modified: ${file}`);
      }
      continue;
    }

    if (file.startsWith('e2e/') || file === 'playwright.config.ts') {
      plan.tier = Math.max(plan.tier, 2);
      needsTypecheck = true;
      visualRecommended = true;
      plan.reasons.push(`T2 Playwright E2E file modified: ${file}`);
      continue;
    }

    // Fail-closed: unknown file escalates to T3
    plan.tier = 3;
    needsFullGate = true;
    plan.reasons.push(`Unclassified path "${file}" — fail-closed to T3`);
  }

  if (needsFullGate) {
    plan.steps.push({ label: 'Full 10-layer gate', cmd: 'pnpm gate' });
    if (needsSiteBuild) {
      plan.steps.push({ label: 'Site build', cmd: 'pnpm site:build' });
    }
  } else {
    if (needsCheck) {
      plan.steps.push({ label: 'Gate 1: Biome check', cmd: 'pnpm check' });
    }
    for (const scriptFile of changedScripts) {
      if (existsSync(join(ROOT, scriptFile))) {
        plan.steps.push({
          label: `Syntax check (${scriptFile})`,
          cmd: `node --check "${scriptFile}"`,
        });
      }
    }
    if (needsTypecheck) {
      plan.steps.push({ label: 'Gate 2: TypeScript strict', cmd: 'pnpm typecheck' });
    }
    if (needsHygiene) {
      plan.steps.push({
        label: 'Gate 6: Design hygiene',
        cmd: 'pnpm audit:hygiene',
      });
    }
    if (needsI18n) {
      plan.steps.push({ label: 'i18n static audit', cmd: 'pnpm audit:i18n' });
    }
    if (needsWiki) {
      plan.steps.push({ label: 'Gate 10: Wiki audit', cmd: 'pnpm audit:wiki' });
    }
    if (needsRegistry) {
      plan.steps.push({
        label: 'Registry schema validation',
        cmd: 'pnpm validate:registry',
      });
    }
    if (needsSiteBuild) {
      plan.steps.push({ label: 'Site build', cmd: 'pnpm site:build' });
    }
    if (needsFullTests) {
      plan.steps.push({ label: 'Gate 3 & 7: Full Vitest suite', cmd: 'pnpm test:run' });
    } else if (relatedTestTargets.length > 0) {
      const existingTargets = relatedTestTargets.filter((f) =>
        existsSync(join(ROOT, f)),
      );
      if (existingTargets.length > 0) {
        const quoted = existingTargets.map((f) => `"${f}"`).join(' ');
        plan.steps.push({
          label: `Targeted Vitest (${existingTargets.length} changed file(s))`,
          cmd: `pnpm exec vitest related --run --passWithNoTests ${quoted}`,
        });
      }
    }
  }

  if (opts.visual) {
    plan.steps.push({
      label: 'Gate 8 & 9: Playwright visual/a11y gate',
      cmd: 'pnpm gate:visual',
    });
  } else if (visualRecommended) {
    plan.advisories.push(
      'UI/layout/theme/E2E files changed — run `pnpm gate:visual` before merging visual changes.',
    );
  }

  return plan;
}

function runCommand(cmd) {
  const result = spawnSync(cmd, {
    cwd: ROOT,
    stdio: 'inherit',
    shell: true,
  });
  return result.status ?? 1;
}

function main() {
  const startMs = performance.now();
  const opts = parseArgs(process.argv.slice(2));
  let files = opts.explicitFiles;
  if (!files) {
    const detected = detectChangedFiles(opts.base);
    files = detected.files;
    opts.fallbackReason = detected.fallbackReason;
  }
  const plan = buildPlan(files, opts);

  console.log(`\n=== OhMyTab Smart Quality Gate (Tier T${plan.tier}) ===`);
  console.log(`Changed files (${files.length}):`);
  for (const file of files.slice(0, 20)) {
    console.log(`  • ${file}`);
  }
  if (files.length > 20) {
    console.log(`  • ... and ${files.length - 20} more`);
  }

  if (plan.reasons.length > 0) {
    console.log('\nRouting rationale:');
    for (const reason of [...new Set(plan.reasons)].slice(0, 12)) {
      console.log(`  - ${reason}`);
    }
  }

  console.log(`\nSelected gates (${plan.steps.length}):`);
  for (const step of plan.steps) {
    console.log(`  [RUN] ${step.label} -> ${step.cmd}`);
  }

  if (opts.dryRun) {
    if (plan.advisories.length > 0) {
      console.log('\nAdvisories:');
      for (const note of plan.advisories) {
        console.log(`  [NOTE] ${note}`);
      }
    }
    console.log('\n[DRY-RUN] No commands executed.\n');
    return;
  }

  function buildFailureNextSteps(step) {
    const autoFix = [];
    const manual = [];
    const label = step.label;
    const cmd = step.cmd;

    if (cmd === 'pnpm check' || label.includes('Biome')) {
      autoFix.push('Run `pnpm fix` (auto-formats with Biome and syncs wiki indexes)');
      manual.push(
        'Fix any remaining lint/a11y errors shown above, then run `pnpm check`',
      );
    } else if (cmd === 'pnpm audit:wiki' || label.includes('Wiki audit')) {
      autoFix.push(
        'Run `pnpm wiki:sync` (or `pnpm fix`) if `_generated/` files are stale',
      );
      manual.push(
        'For `uncovered-source-file`, paste the suggested `covers:` glob into `docs/wiki/topics/*.md`, then run `pnpm audit:wiki`',
      );
    } else if (cmd === 'pnpm audit:i18n' || label.includes('i18n')) {
      autoFix.push(
        'Run `pnpm audit:i18n --fix` to insert `TODO:` placeholders for missing non-base locale keys',
      );
      manual.push(
        'Fix placeholder mismatches, dead keys, or core-budget overflow shown above, then run `pnpm audit:i18n`',
      );
    } else if (cmd === 'pnpm audit:hygiene' || label.includes('hygiene')) {
      manual.push(
        'Follow the `HOW:` hints above (use `--omt-*` tokens, `.omt-z-*` ladder, `useId()`, or split `>400`-line components), then run `pnpm audit:hygiene`',
      );
    } else if (cmd === 'pnpm validate:registry' || label.includes('Registry')) {
      manual.push(
        'Fix the invalid registry manifest field(s) shown above, then run `pnpm validate:registry`',
      );
    } else if (cmd === 'pnpm gate' || label.includes('Full 10-layer gate')) {
      autoFix.push(
        'Run `pnpm fix` first if the failure was Biome formatting or stale `docs/wiki/_generated/`',
      );
      autoFix.push(
        'Run `pnpm audit:i18n --fix` if only non-base translation keys are missing',
      );
      manual.push(
        'Follow the `HOW:` guidance printed by the failing gate above, then re-run that single gate or `pnpm gate:smart`',
      );
    } else {
      manual.push(`Resolve the errors above and re-run \`${cmd}\``);
    }

    return { autoFix, manual };
  }

  console.log('');
  for (const step of plan.steps) {
    console.log(`>>> ${step.label}`);
    const exitCode = runCommand(step.cmd);
    if (exitCode !== 0) {
      console.error(
        `\n[SMART GATE FAILED] "${step.label}" exited with code ${exitCode}.\n`,
      );
      printNextSteps(buildFailureNextSteps(step));
      process.exit(exitCode);
    }
  }

  const elapsedSec = ((performance.now() - startMs) / 1000).toFixed(1);
  console.log(
    `\n[PASS] Smart Gate (Tier T${plan.tier}) passed all ${plan.steps.length} check(s) in ${elapsedSec}s.`,
  );
  for (const note of plan.advisories) {
    console.log(`[ADVISORY] ${note}`);
  }
  console.log('');
}

main();
