import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_BIN = join(__dirname, '..', '..', 'node_modules', '.bin');
const DIST_DIR = join(__dirname, 'dist');
const ENTRY = join(__dirname, 'src', 'index.ts');
const CSS_SRC = join(__dirname, 'src', 'omt-preset.css');
const MAX_GZIP_BYTES = 2048;

const binExt = process.platform === 'win32' ? '.cmd' : '';
const rolldownBin = join(ROOT_BIN, `rolldown${binExt}`);
const tscBin = join(ROOT_BIN, `tsc${binExt}`);
const biomeBin = join(ROOT_BIN, `biome${binExt}`);

const BIOME_HEADER =
  '/* biome-ignore-all lint: generated SDK bundle */\n// biome-ignore format: generated SDK bundle\n';

mkdirSync(DIST_DIR, { recursive: true });

// 1. Build single minified IIFE bundle via rolldown
const iifePath = join(DIST_DIR, 'omt-sdk.iife.js');
execFileSync(
  rolldownBin,
  [
    ENTRY,
    '--format',
    'iife',
    '--name',
    '__omtSdkModule',
    '--minify',
    '--file',
    iifePath,
  ],
  { stdio: 'inherit', shell: process.platform === 'win32' },
);
const iifeBody = readFileSync(iifePath, 'utf8').trim();

// 2. Write IIFE (browser <script> global window.omt)
writeFileSync(
  iifePath,
  `${BIOME_HEADER}${iifeBody}\nwindow.omt = __omtSdkModule.omt;\n`,
  'utf8',
);

// 3. Write ESM (npm / <script type="module">)
const esmPath = join(DIST_DIR, 'omt-sdk.mjs');
writeFileSync(
  esmPath,
  `${BIOME_HEADER}${iifeBody}\nexport const omt = __omtSdkModule.omt;\n`,
  'utf8',
);

// 4. Preset CSS
const cssDistPath = join(DIST_DIR, 'omt-preset.css');
copyFileSync(CSS_SRC, cssDistPath);

// 5. TypeScript declarations
execFileSync(tscBin, ['-p', join(__dirname, 'tsconfig.json')], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
const dtsPath = join(DIST_DIR, 'omt-sdk.d.ts');
renameSync(join(DIST_DIR, 'index.d.ts'), dtsPath);
const dtsClean = readFileSync(dtsPath, 'utf8').replace(/\nexport \{\};\s*$/, '\n');
writeFileSync(dtsPath, dtsClean, 'utf8');

execFileSync(biomeBin, ['format', '--write', cssDistPath, dtsPath], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

// 6. Verify gzip size budget
const outputs = ['omt-sdk.mjs', 'omt-sdk.iife.js', 'omt-preset.css'];
let failed = false;
for (const file of outputs) {
  const buf = readFileSync(join(DIST_DIR, file));
  const gz = gzipSync(buf, { level: 9 }).length;
  console.log(`[widget-sdk] ${file}: ${buf.length} B raw / ${gz} B gzip`);
  if (file.endsWith('.js') || file.endsWith('.mjs')) {
    if (gz > MAX_GZIP_BYTES) {
      console.error(
        `[widget-sdk] FAIL: ${file} exceeds ${MAX_GZIP_BYTES} B gzip budget (${gz} B)`,
      );
      failed = true;
    }
  }
}
if (failed) process.exit(1);
