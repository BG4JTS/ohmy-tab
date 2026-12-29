import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { extname, join, relative } from 'node:path';

export const ROOT = process.cwd();
export const WIKI_DIR = join(ROOT, 'docs', 'wiki');
export const TOPICS_DIR = join(WIKI_DIR, 'topics');
export const GENERATED_DIR = join(WIKI_DIR, '_generated');

const TRACKED_CODE_ROOTS = [
  { dir: 'src', exts: new Set(['.ts', '.tsx', '.css', '.html']) },
  { dir: 'packages/widget-sdk/src', exts: new Set(['.ts', '.tsx', '.css']) },
  { dir: 'public', exts: new Set(['.js', '.html']) },
  { dir: 'scripts', exts: new Set(['.mjs', '.js', '.ts']) },
];

const TS_EXTS = new Set(['.ts', '.tsx']);

function asciiSort(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function toPosix(fullPath) {
  return relative(ROOT, fullPath).replaceAll('\\', '/');
}

function collectFiles(dir, allowedExts) {
  if (!existsSync(dir)) return [];
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath, allowedExts));
    } else if (allowedExts.has(extname(entry.name))) {
      results.push(fullPath);
    }
  }
  return results;
}

export function collectControlledSourceFiles() {
  const files = [];
  for (const spec of TRACKED_CODE_ROOTS) {
    const base = join(ROOT, spec.dir);
    for (const fullPath of collectFiles(base, spec.exts)) {
      files.push(toPosix(fullPath));
    }
  }
  return files.sort(asciiSort);
}

/**
 * Minimal glob matcher supporting `*`, `**`, and `{a,b}` patterns on POSIX paths.
 */
export function globToRegExp(pattern) {
  let out = '^';
  let i = 0;
  while (i < pattern.length) {
    const ch = pattern[i];
    if (ch === '*') {
      if (pattern[i + 1] === '*') {
        if (pattern[i + 2] === '/') {
          out += '(?:.*/)?';
          i += 3;
          continue;
        }
        out += '.*';
        i += 2;
        continue;
      }
      out += '[^/]*';
      i += 1;
      continue;
    }
    if (ch === '{') {
      const close = pattern.indexOf('}', i);
      if (close !== -1) {
        const alts = pattern
          .slice(i + 1, close)
          .split(',')
          .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        out += `(?:${alts.join('|')})`;
        i = close + 1;
        continue;
      }
    }
    if ('\\^$.|+()[]{}'.includes(ch)) {
      out += `\\${ch}`;
    } else {
      out += ch;
    }
    i += 1;
  }
  out += '$';
  return new RegExp(out);
}

export function parseFrontmatter(markdown) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(markdown);
  if (!match) return null;
  const raw = match[1];
  const data = { id: '', title: '', summary: '', covers: [] };
  let inCovers = false;

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trimEnd();
    if (!line.trim()) continue;
    if (/^\s*-\s+/.test(line) && inCovers) {
      const val = line
        .replace(/^\s*-\s+/, '')
        .trim()
        .replace(/^['"]|['"]$/g, '');
      if (val) data.covers.push(val);
      continue;
    }
    inCovers = false;
    const kv = /^([a-zA-Z0-9_-]+):\s*(.*)$/.exec(line.trim());
    if (!kv) continue;
    const key = kv[1];
    const value = kv[2].trim().replace(/^['"]|['"]$/g, '');
    if (key === 'covers') {
      inCovers = true;
    } else if (key === 'id' || key === 'title' || key === 'summary') {
      data[key] = value;
    }
  }
  return data;
}

export function loadWikiTopics() {
  if (!existsSync(TOPICS_DIR)) return [];
  const topicFiles = readdirSync(TOPICS_DIR)
    .filter((f) => f.endsWith('.md'))
    .sort(asciiSort);

  return topicFiles.map((fileName) => {
    const fullPath = join(TOPICS_DIR, fileName);
    const relPath = toPosix(fullPath);
    const content = readFileSync(fullPath, 'utf8');
    const meta = parseFrontmatter(content);
    const matchers = (meta?.covers ?? []).map((glob) => globToRegExp(glob));
    return {
      fileName,
      relPath,
      fullPath,
      content,
      meta,
      matchers,
    };
  });
}

function countLines(relPath) {
  const raw = readFileSync(join(ROOT, relPath), 'utf8');
  if (!raw) return 0;
  const parts = raw.split(/\r?\n/);
  return raw.endsWith('\n') ? parts.length - 1 : parts.length;
}

function groupForFile(relPath) {
  const parts = relPath.split('/');
  if (parts[0] === 'src' && parts.length > 2) {
    if (parts[1] === 'components' && parts.length > 3) {
      return `src/components/${parts[2]}`;
    }
    if (parts[1] === 'widgets' && parts.length > 3) {
      return `src/widgets/${parts[2]}`;
    }
    return `${parts[0]}/${parts[1]}`;
  }
  if (parts[0] === 'packages') return 'packages/widget-sdk/src';
  return parts[0];
}

function stripComments(source) {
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

function extractExportsFromTs(relPath) {
  const fullPath = join(ROOT, relPath);
  const code = stripComments(readFileSync(fullPath, 'utf8'));
  const exportsList = [];

  for (const m of code.matchAll(
    /^export\s+(default\s+)?(?:async\s+)?(function|class|const|let|var|interface|type|enum)\s+([A-Za-z0-9_$]+)/gm,
  )) {
    const isDefault = Boolean(m[1]);
    const kind = m[2] === 'function' ? 'fn' : m[2];
    exportsList.push(`${isDefault ? 'default ' : ''}${kind}:${m[3]}`);
  }

  for (const m of code.matchAll(
    /^export\s+default\s+(?!(?:async\s+)?(?:function|class|const|let|var|interface|type|enum)\b)([A-Za-z0-9_$]+)/gm,
  )) {
    exportsList.push(`default:${m[1]}`);
  }

  for (const m of code.matchAll(/^export\s+\*\s+from\s+['"]([^'"]+)['"]/gm)) {
    exportsList.push(`* from ${m[1]}`);
  }

  for (const m of code.matchAll(/^export\s+(?:type\s+)?\{([^}]+)\}/gm)) {
    const specs = m[1]
      .split(',')
      .map((s) => s.replace(/\btype\s+/, '').trim())
      .filter(Boolean);
    for (const spec of specs) {
      const asMatch = /\bas\s+([A-Za-z0-9_$]+)$/.exec(spec);
      const name = asMatch ? asMatch[1] : spec;
      if (name) exportsList.push(`re:${name}`);
    }
  }

  return Array.from(new Set(exportsList));
}

function buildCodeMapMd(sourceFiles, topics) {
  const groups = new Map();
  for (const relPath of sourceFiles) {
    const group = groupForFile(relPath);
    if (!groups.has(group)) groups.set(group, []);
    const owner = topics.find((t) => t.matchers.some((rx) => rx.test(relPath)));
    groups.get(group).push({
      relPath,
      lines: countLines(relPath),
      ownerFile: owner ? owner.fileName : 'UNCOVERED',
    });
  }

  const out = [
    '<!-- AUTO-GENERATED by scripts/wiki-sync.mjs. Do not edit manually. Run `pnpm wiki:sync`. -->',
    '# Generated Code Map',
    '',
    `Controlled source files: **${sourceFiles.length}**`,
    '',
  ];

  for (const group of Array.from(groups.keys()).sort(asciiSort)) {
    const items = groups.get(group);
    const totalLines = items.reduce((acc, item) => acc + item.lines, 0);
    out.push(`## \`${group}\` (${items.length} files, ${totalLines} lines)`);
    out.push('');
    out.push('| File | Lines | Topic |');
    out.push('| :--- | ---: | :--- |');
    for (const item of items) {
      const topicLink =
        item.ownerFile === 'UNCOVERED'
          ? 'UNCOVERED'
          : `[${item.ownerFile}](../topics/${item.ownerFile})`;
      out.push(`| \`${item.relPath}\` | ${item.lines} | ${topicLink} |`);
    }
    out.push('');
  }

  return `${out.join('\n').trimEnd()}\n`;
}

function buildSymbolsMd(sourceFiles) {
  const tsFiles = sourceFiles.filter((f) => TS_EXTS.has(extname(f)));
  const groups = new Map();

  for (const relPath of tsFiles) {
    const exportsList = extractExportsFromTs(relPath);
    if (exportsList.length === 0) continue;
    const group = groupForFile(relPath);
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push({ relPath, exportsList });
  }

  const out = [
    '<!-- AUTO-GENERATED by scripts/wiki-sync.mjs. Do not edit manually. Run `pnpm wiki:sync`. -->',
    '# Generated Symbol Index',
    '',
    'Compact AST-extracted export index for `src/` and `packages/widget-sdk/src/`.',
    '',
  ];

  for (const group of Array.from(groups.keys()).sort(asciiSort)) {
    out.push(`## \`${group}\``);
    out.push('');
    for (const entry of groups.get(group)) {
      const formatted = entry.exportsList.map((s) => `\`${s}\``).join(', ');
      out.push(`- \`${entry.relPath}\`: ${formatted}`);
    }
    out.push('');
  }

  return `${out.join('\n').trimEnd()}\n`;
}

function extractInterfaceMembers(relPath, interfaceName) {
  const fullPath = join(ROOT, relPath);
  if (!existsSync(fullPath)) return [];
  const code = stripComments(readFileSync(fullPath, 'utf8'));
  const startRe = new RegExp(`export\\s+interface\\s+${interfaceName}[^{]*\\{`);
  const match = startRe.exec(code);
  if (!match) return [];

  let depth = 1;
  let i = match.index + match[0].length;
  const bodyStart = i;
  while (i < code.length && depth > 0) {
    if (code[i] === '{') depth += 1;
    else if (code[i] === '}') depth -= 1;
    i += 1;
  }
  const body = code.slice(bodyStart, i - 1);
  const members = [];
  for (const m of body.matchAll(/^ {2}([a-zA-Z0-9_$]+)\??\s*[:(]/gm)) {
    members.push(m[1]);
  }
  return members;
}

function extractStorageKeys(sourceFiles) {
  const keyMap = new Map();
  const re = /['"`](omt:(?:l1|l2|l3|cache|widget):[a-zA-Z0-9._:-]+)['"`]/g;

  for (const relPath of sourceFiles) {
    if (!relPath.startsWith('src/') && relPath !== 'public/boot.js') continue;
    const content = readFileSync(join(ROOT, relPath), 'utf8');
    let match = re.exec(content);
    while (match !== null) {
      const key = match[1];
      if (!keyMap.has(key)) keyMap.set(key, new Set());
      keyMap.get(key).add(relPath);
      match = re.exec(content);
    }
  }
  return keyMap;
}

function extractSandboxProtocolTypes() {
  const relPath = 'src/widgets/sandbox/protocol.ts';
  const fullPath = join(ROOT, relPath);
  if (!existsSync(fullPath)) return [];
  const content = readFileSync(fullPath, 'utf8');
  const types = new Set();
  const re = /v\.literal\(['"](omt:[a-z:]+)['"]\)/g;
  let match = re.exec(content);
  while (match !== null) {
    types.add(match[1]);
    match = re.exec(content);
  }
  return Array.from(types).sort(asciiSort);
}

function extractCoreBlueprintIds() {
  const relPath = 'src/widgets/declarative/core-blueprints.ts';
  const fullPath = join(ROOT, relPath);
  if (!existsSync(fullPath)) return [];
  const code = stripComments(readFileSync(fullPath, 'utf8'));
  const startMatch = /export const CORE_BLUEPRINTS[\s\S]*?=\s*\[/.exec(code);
  if (!startMatch) return [];
  const tail = code.slice(startMatch.index + startMatch[0].length);
  const endIdx = tail.indexOf('\n];');
  const section = endIdx >= 0 ? tail.slice(0, endIdx) : tail;
  const ids = [];
  for (const m of section.matchAll(/^ {4}id:\s*['"]([^'"]+)['"]\s*,/gm)) {
    ids.push(m[1]);
  }
  return ids;
}

function buildRuntimeContractsMd(sourceFiles) {
  const storageKeys = extractStorageKeys(sourceFiles);
  const settingsActions = extractInterfaceMembers(
    'src/stores/use-settings-store.ts',
    'SettingsState',
  );
  const debugMembers = extractInterfaceMembers(
    'src/stores/use-debug-store.ts',
    'DebugStoreState',
  );
  const previewMembers = extractInterfaceMembers(
    'src/stores/use-wallpaper-preview-store.ts',
    'WallpaperPreviewStoreState',
  );
  const widgetIds = extractCoreBlueprintIds();
  const protocolTypes = extractSandboxProtocolTypes();

  const out = [
    '<!-- AUTO-GENERATED by scripts/wiki-sync.mjs. Do not edit manually. Run `pnpm wiki:sync`. -->',
    '# Generated Runtime Contracts',
    '',
    '## Storage & Cache Keys (`omt:*`)',
    '',
    '| Key | Referenced In |',
    '| :--- | :--- |',
  ];

  for (const key of Array.from(storageKeys.keys()).sort(asciiSort)) {
    const refs = Array.from(storageKeys.get(key))
      .sort(asciiSort)
      .map((f) => `\`${f}\``)
      .join(', ');
    out.push(`| \`${key}\` | ${refs} |`);
  }

  out.push(
    '',
    '## Built-in Core Blueprints (`src/widgets/declarative/core-blueprints.ts`)',
    '',
  );
  out.push(widgetIds.map((id) => `- \`${id}\``).join('\n'));

  out.push(
    '',
    '## Sandbox Protocol Frame Types (`src/widgets/sandbox/protocol.ts`)',
    '',
  );
  out.push(protocolTypes.map((t) => `- \`${t}\``).join('\n'));

  out.push('', '## Zustand Store Interfaces', '');
  out.push(
    `- \`useSettingsStore\` (\`src/stores/use-settings-store.ts\` -> \`SettingsState\`, ${settingsActions.length} actions): ${settingsActions.map((m) => `\`${m}\``).join(', ')}`,
  );
  if (debugMembers.length > 0) {
    out.push(
      `- \`useDebugStore\` (\`src/stores/use-debug-store.ts\` -> \`DebugStoreState\`): ${debugMembers.map((m) => `\`${m}\``).join(', ')}`,
    );
  }
  if (previewMembers.length > 0) {
    out.push(
      `- \`useWallpaperPreviewStore\` (\`src/stores/use-wallpaper-preview-store.ts\` -> \`WallpaperPreviewStoreState\`): ${previewMembers.map((m) => `\`${m}\``).join(', ')}`,
    );
  }
  out.push('');

  return `${out.join('\n').trimEnd()}\n`;
}

function buildGatesAndScriptsMd() {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const qualityGateSrc = readFileSync(join(ROOT, 'scripts/quality-gate.mjs'), 'utf8');
  const hygieneGateSrc = readFileSync(
    join(ROOT, 'scripts/design-hygiene-gate.mjs'),
    'utf8',
  );

  const budgetConsts = [];
  for (const match of qualityGateSrc.matchAll(
    /^const\s+(MAX_[A-Z0-9_]+)\s*=\s*([^;]+);/gm,
  )) {
    budgetConsts.push([match[1], match[2].trim()]);
  }
  for (const match of hygieneGateSrc.matchAll(
    /^const\s+(MAX_[A-Z0-9_]+)\s*=\s*([^;]+);/gm,
  )) {
    budgetConsts.push([match[1], match[2].trim()]);
  }

  const coldPreloadsMatch = /FORBIDDEN_COLD_PRELOADS\s*=\s*\[([\s\S]*?)\];/.exec(
    qualityGateSrc,
  );
  const coldPreloads = coldPreloadsMatch
    ? Array.from(coldPreloadsMatch[1].matchAll(/['"]([^'"]+)['"]/g)).map((m) => m[1])
    : [];

  const out = [
    '<!-- AUTO-GENERATED by scripts/wiki-sync.mjs. Do not edit manually. Run `pnpm wiki:sync`. -->',
    '# Generated Scripts & Gate Thresholds',
    '',
    '## `package.json` Scripts',
    '',
    '| Script | Command |',
    '| :--- | :--- |',
  ];

  for (const [name, cmd] of Object.entries(pkg.scripts ?? {})) {
    out.push(`| \`pnpm ${name}\` | \`${cmd}\` |`);
  }

  out.push('', '## Gate Budget & Hygiene Thresholds', '');
  out.push('| Constant | Value |');
  out.push('| :--- | :--- |');
  for (const [k, v] of budgetConsts) {
    out.push(`| \`${k}\` | \`${v}\` |`);
  }

  if (coldPreloads.length > 0) {
    out.push('', '## Forbidden Cold-Start Preload Chunks', '');
    out.push(coldPreloads.map((c) => `- \`${c}\``).join('\n'));
  }
  out.push('');

  return `${out.join('\n').trimEnd()}\n`;
}

export function buildGeneratedWikiFiles() {
  const sourceFiles = collectControlledSourceFiles();
  const topics = loadWikiTopics();

  return new Map([
    ['code-map.md', buildCodeMapMd(sourceFiles, topics)],
    ['symbols.md', buildSymbolsMd(sourceFiles)],
    ['runtime-contracts.md', buildRuntimeContractsMd(sourceFiles)],
    ['gates-and-scripts.md', buildGatesAndScriptsMd()],
  ]);
}

export function syncWiki({ checkOnly = false } = {}) {
  const expected = buildGeneratedWikiFiles();
  const drifted = [];

  if (!checkOnly) {
    mkdirSync(GENERATED_DIR, { recursive: true });
  }

  for (const [fileName, content] of expected.entries()) {
    const targetPath = join(GENERATED_DIR, fileName);
    const current = existsSync(targetPath) ? readFileSync(targetPath, 'utf8') : null;
    if (current !== content) {
      drifted.push(toPosix(targetPath));
      if (!checkOnly) {
        writeFileSync(targetPath, content, 'utf8');
      }
    }
  }

  return { drifted, total: expected.size };
}

const isMain = process.argv[1] && toPosix(process.argv[1]) === 'scripts/wiki-sync.mjs';

if (isMain) {
  const checkOnly = process.argv.includes('--check');
  const startMs = performance.now();
  const { drifted, total } = syncWiki({ checkOnly });
  const elapsedMs = (performance.now() - startMs).toFixed(1);

  if (checkOnly) {
    if (drifted.length > 0) {
      console.error(
        `[WIKI SYNC CHECK FAILED] ${drifted.length}/${total} generated file(s) out of date:`,
      );
      for (const f of drifted) console.error(`  - ${f}`);
      console.error('Run `pnpm wiki:sync` to regenerate.');
      process.exit(1);
    }
    console.log(
      `[PASS] All ${total} generated wiki files are up to date (${elapsedMs} ms).`,
    );
  } else {
    console.log(
      `[OK] Synced ${total} generated wiki files (${drifted.length} updated) in ${elapsedMs} ms.`,
    );
  }
}
