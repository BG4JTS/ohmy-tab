import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const DOCS_DIR = join(ROOT, 'docs');

const CATEGORY_LABELS = {
  zh: {
    navigation: '导航与搜索',
    view: '视图与外观',
    editing: '编辑与样式',
    system: '系统与帮助',
    time: '时间与天气',
    productivity: '效率与待办',
    reading: '阅读与资讯',
    developer: '开发与运维',
    finance: '金融与行情',
    creative: '健康与灵感',
  },
  en: {
    navigation: 'Navigation',
    view: 'View & Theme',
    editing: 'Editing & Style',
    system: 'System & Help',
    time: 'Time & Weather',
    productivity: 'Productivity',
    reading: 'Reading & News',
    developer: 'Developer & Ops',
    finance: 'Finance',
    creative: 'Wellness & Creative',
  },
};

function toPosix(absPath) {
  return relative(ROOT, absPath).replaceAll('\\', '/');
}

function escapeCell(value) {
  return String(value ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' ')
    .trim();
}

function parseLocaleDict(relPath) {
  const full = join(ROOT, relPath);
  if (!existsSync(full)) return {};
  const raw = readFileSync(full, 'utf8');
  const dict = {};
  // Matches single-quoted keys mapped to single-quoted string literals (supports multiline values).
  const re = /^\s*'([^']+)'\s*:\s*(?:\r?\n\s*)?'((?:\\.|[^'\\])*)'/gm;
  let match = re.exec(raw);
  while (match !== null) {
    dict[match[1]] = match[2]
      .replace(/\\'/g, "'")
      .replace(/\\"/g, '"')
      .replace(/\\n/g, ' ')
      .replace(/\\\\/g, '\\');
    match = re.exec(raw);
  }
  return dict;
}

function extractShortcutBindings() {
  const raw = readFileSync(join(ROOT, 'src/schemas/dotfiles-defaults.ts'), 'utf8');
  const blockMatch = raw.match(
    /export const DEFAULT_SHORTCUT_BINDINGS[^=]*=\s*\{([\s\S]*?)\};/,
  );
  if (!blockMatch) return {};
  const map = {};
  const re = /'([^']+)'\s*:\s*'([^']+)'/g;
  let match = re.exec(blockMatch[1]);
  while (match !== null) {
    map[match[1]] = match[2];
    match = re.exec(blockMatch[1]);
  }
  return map;
}

function extractCommandCatalog() {
  const raw = readFileSync(join(ROOT, 'src/commands/command-catalog.ts'), 'utf8');
  const blockMatch = raw.match(/export const COMMAND_CATALOG[^=]*=\s*\[([\s\S]*?)\];/);
  if (!blockMatch) return [];
  const items = [];
  const objRe = /\{([\s\S]*?)\}/g;
  let match = objRe.exec(blockMatch[1]);
  while (match !== null) {
    const body = match[1];
    const id = body.match(/id:\s*'([^']+)'/)?.[1];
    const category = body.match(/category:\s*'([^']+)'/)?.[1];
    const descKey = body.match(/descKey:\s*'([^']+)'/)?.[1];
    const allowInInput = /allowInInput:\s*true/.test(body);
    if (id && category && descKey) {
      items.push({ id, category, descKey, allowInInput });
    }
    match = objRe.exec(blockMatch[1]);
  }
  return items;
}

function generateShortcutsTable(lang) {
  const bindings = extractShortcutBindings();
  const catalog = extractCommandCatalog();
  const dict = parseLocaleDict(
    `src/i18n/locales/${lang === 'zh' ? 'zh-CN' : 'en-US'}/desktop.ts`,
  );
  const cats = CATEGORY_LABELS[lang];

  const rows = catalog.map((item) => {
    const key = bindings[item.id] ?? '—';
    const desc = dict[item.descKey] ?? item.descKey;
    const cat = cats[item.category] ?? item.category;
    const note =
      lang === 'zh'
        ? item.allowInInput
          ? '输入框内可用'
          : '非输入状态下触发'
        : item.allowInInput
          ? 'Works in inputs'
          : 'Outside inputs';
    return `| \`${escapeCell(key)}\` | ${escapeCell(desc)} | ${escapeCell(cat)} | ${note} |`;
  });

  if (lang === 'zh') {
    const closeDesc = dict['shortcuts.closeModal'] ?? '关闭当前抽屉或弹窗';
    rows.push(`| \`Esc\` | ${escapeCell(closeDesc)} | 导航与搜索 | 通用返回键 |`);
    return [
      '| 默认快捷键 | 功能 | 分类 | 说明 |',
      '| :--- | :--- | :--- | :--- |',
      ...rows,
    ].join('\n');
  }

  const closeDesc = dict['shortcuts.closeModal'] ?? 'Close active modal or drawer';
  rows.push(`| \`Esc\` | ${escapeCell(closeDesc)} | Navigation | Universal close |`);
  return [
    '| Default Shortcut | Action | Category | Notes |',
    '| :--- | :--- | :--- | :--- |',
    ...rows,
  ].join('\n');
}

function extractOmniBarCommands() {
  const raw = readFileSync(
    join(ROOT, 'src/widgets/omnibar/omnibar-palette.ts'),
    'utf8',
  );
  const items = [];
  const objRe =
    /id:\s*'([^']+)',\s*\r?\n\s*keywords:\s*'([^']+)',\s*\r?\n\s*label:\s*t\('([^']+)'\)/g;
  let match = objRe.exec(raw);
  while (match !== null) {
    items.push({ id: match[1], keywords: match[2], labelKey: match[3] });
    match = objRe.exec(raw);
  }
  return items;
}

function generateOmnibarCommandsTable(lang) {
  const commands = extractOmniBarCommands();
  const dict = parseLocaleDict(
    `src/i18n/locales/${lang === 'zh' ? 'zh-CN' : 'en-US'}/core.ts`,
  );

  const rows = commands.map((cmd) => {
    const label = dict[cmd.labelKey] ?? cmd.labelKey;
    return `| \`> ${escapeCell(cmd.id)}\` | ${escapeCell(label)} | \`${escapeCell(cmd.keywords)}\` |`;
  });

  if (lang === 'zh') {
    rows.push(
      '| `> en` / `> zh` 等 | 切换界面语言为对应语种 | 依据已启用语言动态生成 |',
    );
    return ['| 指令 | 功能 | 匹配关键词 |', '| :--- | :--- | :--- |', ...rows].join(
      '\n',
    );
  }

  rows.push(
    '| `> en` / `> zh`, etc. | Switch UI language | Generated from active locales |',
  );
  return [
    '| Command | Action | Match Keywords |',
    '| :--- | :--- | :--- |',
    ...rows,
  ].join('\n');
}

function extractRegistryDeclarativeWidgets() {
  const raw = readFileSync(join(ROOT, 'registry/catalog.json'), 'utf8');
  const catalog = JSON.parse(raw);
  return Array.isArray(catalog.declarativeWidgets) ? catalog.declarativeWidgets : [];
}

function formatPermissionsLabel(perms, lang) {
  const parts = [];
  if (perms?.storage) parts.push(lang === 'zh' ? '本地存储' : 'Storage');
  if (Array.isArray(perms?.browser) && perms.browser.length > 0) {
    parts.push(`${lang === 'zh' ? '浏览器' : 'Browser'}: ${perms.browser.join(', ')}`);
  }
  if (Array.isArray(perms?.domains) && perms.domains.length > 0) {
    parts.push(`${lang === 'zh' ? '域名' : 'Domain'}: ${perms.domains.join(', ')}`);
  }
  if (perms?.lan) parts.push(lang === 'zh' ? '局域网' : 'LAN');
  if (parts.length === 0) return lang === 'zh' ? '纯离线（零权限）' : 'Offline (none)';
  return parts.join('；');
}

function generateWidgetsDirectoryTable(lang) {
  const widgets = extractRegistryDeclarativeWidgets();
  const cats = CATEGORY_LABELS[lang];
  const rows = widgets.map((w) => {
    const name =
      (typeof w.name === 'object' ? (w.name?.[lang] ?? w.name?.en) : w.name) ?? w.id;
    const desc =
      (typeof w.description === 'object'
        ? (w.description?.[lang] ?? w.description?.en)
        : w.description) ?? '';
    const cat = cats[w.category] ?? w.category ?? '';
    const sizes = Array.isArray(w.supportedSizes) ? w.supportedSizes.join(' / ') : '';
    const perms = formatPermissionsLabel(w.permissions, lang);
    return `| **${escapeCell(name)}** (\`${escapeCell(w.id)}\`) | ${escapeCell(cat)} | \`${escapeCell(sizes)}\` | ${escapeCell(perms)} | ${escapeCell(desc)} |`;
  });

  if (lang === 'zh') {
    return [
      '| 组件名称与 ID | 分类 | 支持尺寸 | 所需权限 | 简介 |',
      '| :--- | :--- | :--- | :--- | :--- |',
      ...rows,
    ].join('\n');
  }

  return [
    '| Widget & ID | Category | Sizes | Permissions | Description |',
    '| :--- | :--- | :--- | :--- | :--- |',
    ...rows,
  ].join('\n');
}

function extractStyleControls() {
  const raw = readFileSync(join(ROOT, 'src/themes/style-controls-catalog.ts'), 'utf8');
  const controls = [];
  const objRe =
    /token:\s*'(--omt-[^']+)',\s*\r?\n\s*labelKey:\s*'([^']+)',\s*\r?\n\s*kind:\s*'([^']+)'([\s\S]*?)defaultValue:\s*'([^']+)'/g;
  let match = objRe.exec(raw);
  while (match !== null) {
    const extra = match[4];
    const unit = extra.match(/unit:\s*'([^']*)'/)?.[1] ?? '';
    const min = extra.match(/min:\s*(-?\d+(?:\.\d+)?)/)?.[1];
    const max = extra.match(/max:\s*(-?\d+(?:\.\d+)?)/)?.[1];
    const contrast = extra.match(/contrastAgainstToken:\s*'(--omt-[^']+)'/)?.[1] ?? '';
    controls.push({
      token: match[1],
      labelKey: match[2],
      kind: match[3],
      unit,
      range: min !== undefined && max !== undefined ? `${min}–${max}${unit}` : '—',
      contrast,
      defaultValue: match[5],
    });
    match = objRe.exec(raw);
  }
  return controls;
}

function extractOmtParts() {
  const raw = readFileSync(join(ROOT, 'src/themes/omt-parts.ts'), 'utf8');
  const blockMatch = raw.match(
    /export const OMT_PARTS\s*=\s*\[([\s\S]*?)\]\s*as const/,
  );
  if (!blockMatch) return [];
  const parts = [];
  const re = /'([^']+)'/g;
  let match = re.exec(blockMatch[1]);
  while (match !== null) {
    parts.push(match[1]);
    match = re.exec(blockMatch[1]);
  }
  return parts;
}

function generateCssTokensAndParts(lang) {
  const controls = extractStyleControls();
  const parts = extractOmtParts();
  const dict = parseLocaleDict(
    `src/i18n/locales/${lang === 'zh' ? 'zh-CN' : 'en-US'}/style-editor.ts`,
  );

  const tokenRows = controls.map((c) => {
    const label = dict[c.labelKey] ?? c.labelKey;
    const pair = c.contrast ? `\`${c.contrast}\`` : '—';
    return `| \`${c.token}\` | ${escapeCell(label)} | \`${c.kind}\` | \`${c.defaultValue}\` | ${escapeCell(c.range)} | ${pair} |`;
  });

  const partsList = parts.map((p) => `\`[data-omt-part="${p}"]\``).join('、');

  if (lang === 'zh') {
    return [
      '### 可视化可控 CSS 令牌',
      '',
      '| 令牌 | 界面标签 | 类型 | 默认值 | 取值范围 | 对比度配对令牌 |',
      '| :--- | :--- | :--- | :--- | :--- | :--- |',
      ...tokenRows,
      '',
      '### 稳定部件选择器（`data-omt-part`）',
      '',
      partsList,
    ].join('\n');
  }

  return [
    '### Visual Style Control Tokens',
    '',
    '| Token | UI Label | Kind | Default | Range | Contrast Pair |',
    '| :--- | :--- | :--- | :--- | :--- | :--- |',
    ...tokenRows,
    '',
    '### Stable Part Selectors (`data-omt-part`)',
    '',
    parts.map((p) => `\`[data-omt-part="${p}"]\``).join(', '),
  ].join('\n');
}

const GENERATORS = {
  'shortcuts-table': generateShortcutsTable,
  'omnibar-commands': generateOmnibarCommandsTable,
  'widgets-directory': generateWidgetsDirectoryTable,
  'css-tokens-and-parts': generateCssTokensAndParts,
};

function collectMarkdownFiles(dir) {
  if (!existsSync(dir)) return [];
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'wiki' || entry.name === 'archive') continue;
      results.push(...collectMarkdownFiles(full));
    } else if (entry.name.endsWith('.md')) {
      results.push(full);
    }
  }
  return results;
}

export function extractKnownOmtTokens() {
  const raw = readFileSync(join(ROOT, 'src/themes/types.ts'), 'utf8');
  const set = new Set();
  const re = /'(--omt-[a-z0-9-]+)'/g;
  let match = re.exec(raw);
  while (match !== null) {
    set.add(match[1]);
    match = re.exec(raw);
  }
  return set;
}

function normalizeForFreshness(markdown) {
  return markdown
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed.startsWith('|')) return trimmed;
      return trimmed
        .split('|')
        .map((cell) => {
          const c = cell.trim();
          if (/^:?-+:?$/.test(c)) {
            const left = c.startsWith(':') ? ':' : '';
            const right = c.endsWith(':') ? ':' : '';
            return `${left}---${right}`;
          }
          return c;
        })
        .join('|');
    })
    .join('\n')
    .trim();
}

export function syncDocs({ checkOnly = false } = {}) {
  const files = collectMarkdownFiles(DOCS_DIR);
  const drifted = [];
  const blockRe =
    /(<!--\s*AUTO-DOCS:START:([a-z0-9-]+)(?::(zh|en))?\s*-->)([\s\S]*?)(<!--\s*AUTO-DOCS:END:\2(?::\3)?\s*-->)/g;

  for (const fullPath of files) {
    const raw = readFileSync(fullPath, 'utf8');
    if (!raw.includes('AUTO-DOCS:START:')) continue;

    const relFile = toPosix(fullPath);
    const defaultLang = relFile.startsWith('docs/zh/') ? 'zh' : 'en';
    let changed = false;

    const next = raw.replace(
      blockRe,
      (full, startTag, id, explicitLang, _body, endTag) => {
        const gen = GENERATORS[id];
        if (!gen) return full;
        const lang = explicitLang || defaultLang;
        const generated = gen(lang);
        const replacement = `${startTag}\n${generated}\n${endTag}`;
        if (normalizeForFreshness(full) !== normalizeForFreshness(replacement)) {
          changed = true;
          return replacement;
        }
        return full;
      },
    );

    if (changed) {
      drifted.push(relFile);
      if (!checkOnly) {
        writeFileSync(fullPath, next, 'utf8');
      }
    }
  }

  return { drifted };
}

const isDirectRun =
  process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const checkOnly = process.argv.includes('--check');
  const { drifted } = syncDocs({ checkOnly });
  if (checkOnly) {
    if (drifted.length > 0) {
      console.error(`[DOCS SYNC CHECK FAILED] ${drifted.length} file(s) out of date:`);
      for (const f of drifted) console.error(`  • ${f}`);
      console.error('Run `pnpm docs:sync` to regenerate.');
      process.exit(1);
    }
    console.log('[PASS] All AUTO-DOCS blocks are up to date.');
  } else if (drifted.length > 0) {
    console.log(`[DOCS SYNC] Updated ${drifted.length} file(s):`);
    for (const f of drifted) console.log(`  • ${f}`);
  } else {
    console.log('[DOCS SYNC] All AUTO-DOCS blocks already up to date.');
  }
}
