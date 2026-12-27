import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { createDiagnostic, printDiagnostics } from './lib/gate-reporter.mjs';
import { validateWidgetManifestV2 } from './validate-registry.mjs';

const ROOT = process.cwd();
const SDK_DIST_DIR = join(ROOT, 'packages', 'widget-sdk', 'dist');

function parseArgs(argv) {
  const opts = {
    id: null,
    mode: 'single',
    outDir: null,
    nameEn: null,
    nameZh: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--single') {
      opts.mode = 'single';
    } else if (arg === '--pack') {
      opts.mode = 'pack';
    } else if (arg === '--out' && argv[i + 1]) {
      opts.outDir = argv[i + 1];
      i += 1;
    } else if (arg === '--name-en' && argv[i + 1]) {
      opts.nameEn = argv[i + 1];
      i += 1;
    } else if (arg === '--name-zh' && argv[i + 1]) {
      opts.nameZh = argv[i + 1];
      i += 1;
    } else if (!arg.startsWith('-') && !opts.id) {
      opts.id = arg.trim();
    }
  }
  return opts;
}

function toTitleCase(slug) {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function fail(rule, file, why, how, fix) {
  printDiagnostics([createDiagnostic({ rule, file, why, how, fix })], {
    banner: '[NEW:WIDGET FAILED]',
  });
  process.exit(1);
}

function buildSingleFileTemplate({ id, nameEn, nameZh }) {
  return `// ==OhMyTabWidget==
// @id          ${id}
// @name        ${nameEn}
// @name:zh     ${nameZh}
// @size        2x2
// @sizes       2x1, 2x2, 4x2
// @surface     card
// @theme       adaptive
// @storage     true
// ==/OhMyTabWidget==

const app = document.getElementById('app') ?? document.body;
app.style.cssText = [
  'box-sizing:border-box',
  'height:100%',
  'margin:0',
  'padding:14px',
  'display:flex',
  'flex-direction:column',
  'justify-content:space-between',
  'gap:8px',
  'font-family:var(--omt-font-sans, system-ui, sans-serif)',
  'color:var(--omt-text, inherit)',
].join(';');

const title = document.createElement('div');
title.textContent = ${JSON.stringify(nameEn)};
title.style.cssText = 'font-size:13px;font-weight:600;opacity:0.85';

const value = document.createElement('div');
value.style.cssText =
  'font-size:28px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1';
value.textContent = '0';

const btn = document.createElement('button');
btn.type = 'button';
btn.textContent = '+1';
btn.style.cssText = [
  'align-self:flex-start',
  'border:none',
  'border-radius:var(--omt-radius-pill, 9999px)',
  'padding:6px 14px',
  'cursor:pointer',
  'font-weight:600',
  'background:var(--omt-primary, #3b82f6)',
  'color:var(--omt-on-primary, #ffffff)',
].join(';');

app.replaceChildren(title, value, btn);

let count = 0;
const render = () => {
  value.textContent = String(count);
};

async function start() {
  if (window.omt) {
    await window.omt.init();
    const saved = await window.omt.storage.get('count');
    if (typeof saved === 'number') {
      count = saved;
      render();
    }
    window.omt.onLifecycle(({ visible }) => {
      btn.disabled = !visible;
    });
  }
}

btn.addEventListener('click', async () => {
  count += 1;
  render();
  if (window.omt) {
    await window.omt.storage.set('count', count);
  }
});

void start();
`;
}

function buildPackManifest({ id, nameEn, nameZh }) {
  return {
    schemaVersion: 2,
    id,
    version: '1.0.0',
    name: { en: nameEn, zh: nameZh },
    description: {
      en: 'Custom adaptive sandboxed widget for OhMyTab.',
      zh: '适配 OhMyTab 主题令牌的自定义沙箱小组件。',
    },
    author: 'Community Contributor',
    category: 'productivity',
    defaultSize: '2x2',
    supportedSizes: ['2x1', '2x2', '4x2'],
    surfaceStyle: 'card',
    themeMode: 'adaptive',
    source: {
      kind: 'local-pack',
      packId: id.replaceAll('-', '_'),
      entryFile: 'index.html',
    },
    permissions: {
      storage: true,
      domains: [],
    },
    configSchema: [
      {
        key: 'heading',
        type: 'string',
        label: { en: 'Heading', zh: '标题' },
        default: nameEn,
      },
    ],
  };
}

function buildPackHtml({ nameEn }) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${nameEn}</title>
    <link rel="stylesheet" href="./omt-preset.css" />
    <style>
      body {
        height: 100vh;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: 14px;
        gap: 8px;
      }
      .heading {
        font-size: 13px;
        font-weight: 600;
        color: var(--omt-text-muted);
      }
      .count {
        font-size: 32px;
        font-weight: 700;
        line-height: 1;
      }
    </style>
  </head>
  <body>
    <div id="heading" class="heading">${nameEn}</div>
    <div id="count" class="count omt-tabular">0</div>
    <div>
      <button id="inc" type="button" class="omt-btn">Add +1</button>
    </div>
    <script src="./omt-sdk.iife.js"></script>
    <script>
      const headingEl = document.getElementById('heading');
      const countEl = document.getElementById('count');
      const incBtn = document.getElementById('inc');
      let count = 0;

      const render = () => {
        countEl.textContent = String(count);
      };

      omt.init().then(async (ctx) => {
        if (ctx.config && typeof ctx.config.heading === 'string') {
          headingEl.textContent = ctx.config.heading;
        }
        const saved = await omt.storage.get('count');
        if (typeof saved === 'number') {
          count = saved;
          render();
        }
      });

      omt.onConfig((cfg) => {
        if (cfg && typeof cfg.heading === 'string') {
          headingEl.textContent = cfg.heading;
        }
      });

      incBtn.addEventListener('click', async () => {
        count += 1;
        render();
        await omt.storage.set('count', count);
      });
    </script>
  </body>
</html>
`;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.id) {
    fail(
      'missing-id',
      'pnpm new:widget',
      'A widget id is required.',
      'Pass an id with --single (single-file .js) or --pack (multi-file folder + SDK).',
      'pnpm new:widget my-widget --single',
    );
  }
  if (!/^[a-z0-9-]{2,48}$/.test(opts.id)) {
    fail(
      'invalid-id',
      'pnpm new:widget',
      `Invalid widget id "${opts.id}".`,
      'Use 2–48 lowercase letters, digits, or hyphens (e.g. "focus-counter").',
      'pnpm new:widget focus-counter --single',
    );
  }

  const nameEn = opts.nameEn ?? toTitleCase(opts.id);
  const nameZh = opts.nameZh ?? nameEn;
  const baseOut = opts.outDir
    ? resolve(ROOT, opts.outDir)
    : join(ROOT, 'local-widgets');
  mkdirSync(baseOut, { recursive: true });

  if (opts.mode === 'single') {
    const targetFile = join(baseOut, `${opts.id}.js`);
    const relTarget = relative(ROOT, targetFile).replaceAll('\\', '/');
    if (existsSync(targetFile)) {
      fail(
        'already-exists',
        relTarget,
        `File "${relTarget}" already exists.`,
        'Choose another id or pass --out <dir>.',
        `pnpm new:widget ${opts.id}-v2 --single`,
      );
    }
    writeFileSync(
      targetFile,
      buildSingleFileTemplate({ id: opts.id, nameEn, nameZh }),
      'utf8',
    );
    console.log(`\n[CREATED] ${relTarget} (single-file sandboxed widget)`);
    console.log('\nNext steps:');
    console.log(
      '  1. Open OhMyTab -> Widget Gallery -> Online Market -> + Local Pack -> Import .js / .zip',
    );
    console.log(`  2. Select ${relTarget}`);
    console.log('  3. See docs/WIDGET-SDK.md for storage, fetch, and theme APIs.\n');
    return;
  }

  const packDir = join(baseOut, opts.id);
  const relPackDir = relative(ROOT, packDir).replaceAll('\\', '/');
  if (existsSync(packDir)) {
    fail(
      'already-exists',
      relPackDir,
      `Directory "${relPackDir}" already exists.`,
      'Choose another id or pass --out <dir>.',
      `pnpm new:widget ${opts.id}-v2 --pack`,
    );
  }

  const manifest = buildPackManifest({ id: opts.id, nameEn, nameZh });
  const errors = [];
  validateWidgetManifestV2(manifest, `${relPackDir}/manifest.json`, errors);
  if (errors.length > 0) {
    fail(
      'manifest-invalid',
      `${relPackDir}/manifest.json`,
      errors.join('; '),
      'Ensure the widget id matches /^[a-z0-9-]{2,48}$/.',
      `pnpm new:widget ${opts.id} --pack`,
    );
  }

  mkdirSync(packDir, { recursive: true });
  writeFileSync(
    join(packDir, 'manifest.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf8',
  );
  writeFileSync(join(packDir, 'index.html'), buildPackHtml({ nameEn }), 'utf8');

  for (const sdkFile of ['omt-sdk.iife.js', 'omt-preset.css']) {
    const src = join(SDK_DIST_DIR, sdkFile);
    if (existsSync(src)) {
      copyFileSync(src, join(packDir, sdkFile));
    }
  }

  console.log(`\n[CREATED] ${relPackDir}/ (multi-file widget pack + latest SDK)`);
  console.log(`  • ${relPackDir}/manifest.json`);
  console.log(`  • ${relPackDir}/index.html`);
  console.log(`  • ${relPackDir}/omt-sdk.iife.js`);
  console.log(`  • ${relPackDir}/omt-preset.css`);
  console.log('\nNext steps:');
  console.log(
    '  1. Open OhMyTab -> Widget Gallery -> Online Market -> + Local Pack -> Select Folder',
  );
  console.log(`  2. Pick ${relPackDir}/ to mount and live-reload locally.`);
  console.log('  3. See docs/WIDGET-SDK.md for publishing to the registry.\n');
}

main();
