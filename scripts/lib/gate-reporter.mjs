/**
 * Shared mentor-style diagnostic formatter for OhMyTab quality gates.
 *
 * Output structure (inspired by Rust compiler diagnostics):
 *   [rule]
 *     WHERE: path/to/file:line
 *            | <source line context>
 *     WHY:   One-sentence rationale
 *     HOW:   Concrete fix / copy-pasteable replacement
 *     FIX:   Fastest auto-fix or targeted re-check command
 */

function indentMultiline(text, firstPrefix, restPrefix) {
  const lines = String(text ?? '').split(/\r?\n/);
  return lines
    .map((line, idx) => (idx === 0 ? `${firstPrefix}${line}` : `${restPrefix}${line}`))
    .join('\n');
}

export function readSourceLine(rawContent, lineNumber) {
  if (
    typeof rawContent !== 'string' ||
    !Number.isInteger(lineNumber) ||
    lineNumber < 1
  ) {
    return null;
  }
  const lines = rawContent.split(/\r?\n/);
  const line = lines[lineNumber - 1];
  if (line === undefined) return null;
  const trimmed = line.trim();
  if (!trimmed) return null;
  return trimmed.length > 140 ? `${trimmed.slice(0, 137)}...` : trimmed;
}

export function createDiagnostic({
  rule,
  file,
  line = null,
  sourceLine = null,
  why,
  how,
  fix,
}) {
  return {
    rule,
    file,
    line,
    sourceLine,
    why,
    how,
    fix,
  };
}

export function formatDiagnostic(diag) {
  const lines = [];
  const header = diag.rule ? `[${diag.rule}]` : '[violation]';
  lines.push(`  ${header}`);

  const location =
    diag.file && diag.line ? `${diag.file}:${diag.line}` : (diag.file ?? '<input>');
  lines.push(`    WHERE: ${location}`);
  if (diag.sourceLine) {
    lines.push(`           | ${diag.sourceLine}`);
  }
  if (diag.why) {
    lines.push(indentMultiline(diag.why, '    WHY:   ', '           '));
  }
  if (diag.how) {
    lines.push(indentMultiline(diag.how, '    HOW:   ', '           '));
  }
  if (diag.fix) {
    lines.push(indentMultiline(diag.fix, '    FIX:   ', '           '));
  }
  return lines.join('\n');
}

export function printDiagnostics(diagnostics, { banner, footer } = {}) {
  const counts = new Map();
  for (const d of diagnostics) {
    const key = d.rule ?? 'violation';
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  console.error(`\n${banner ?? `[GATE FAILED] ${diagnostics.length} violation(s):`}`);
  for (const [rule, count] of counts.entries()) {
    console.error(`  • ${rule}: ${count}`);
  }
  console.error('');
  for (const diag of diagnostics) {
    console.error(formatDiagnostic(diag));
    console.error('');
  }
  if (footer) {
    console.error(footer);
    console.error('');
  }
}

export function printNextSteps({ autoFix = [], manual = [] } = {}) {
  console.error('Next Steps:');
  if (autoFix.length > 0) {
    console.error('  Auto-fixable:');
    for (const item of autoFix) {
      console.error(`    - ${item}`);
    }
  }
  if (manual.length > 0) {
    console.error('  Needs manual fix:');
    for (const item of manual) {
      console.error(`    - ${item}`);
    }
  }
  console.error('');
}
