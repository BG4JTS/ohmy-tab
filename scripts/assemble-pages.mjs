import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const siteDistDir = path.join(rootDir, 'site', 'dist');
const registryDir = path.join(rootDir, 'registry');
const outDir = path.join(rootDir, '_site');

if (!fs.existsSync(path.join(siteDistDir, 'index.html'))) {
  console.error(
    '[assemble-pages] Missing site/dist/index.html. Run `pnpm site:build` first.',
  );
  process.exit(1);
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

// 1. Copy built SPA homepage
fs.cpSync(siteDistDir, outDir, { recursive: true });

// 2. Preserve 100% backward-compatible /registry/* static API
fs.cpSync(registryDir, path.join(outDir, 'registry'), { recursive: true });

// 3. Disable Jekyll on GitHub Pages
fs.writeFileSync(path.join(outDir, '.nojekyll'), '');

// 4. Generate /privacy.html & /terms.html from root Markdown
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const renderDoc = (title, body) =>
  `${[
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '  <meta charset="utf-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1" />',
    `  <title>${title}</title>`,
    '  <style>',
    '    :root{color-scheme:light dark;--bg:#f4f4f0;--fg:#16191b;--muted:#525c61;--card:#ffffff;--border:rgba(22,25,27,0.12);--accent:#1f5c4d}',
    '    @media(prefers-color-scheme:dark){:root{--bg:#0c1012;--fg:#edf1f2;--muted:#9aa6ac;--card:#111619;--border:rgba(237,241,242,0.12);--accent:#58c4a6}}',
    '    body{font-family:Inter,system-ui,-apple-system,sans-serif;max-width:780px;margin:40px auto;padding:0 20px;background:var(--bg);color:var(--fg);line-height:1.68}',
    '    pre{white-space:pre-wrap;font-family:inherit;background:var(--card);border:1px solid var(--border);border-radius:16px;padding:24px;font-size:14px}',
    '    a{color:var(--accent);text-decoration:none;font-weight:500}',
    '    a:hover{text-decoration:underline}',
    '  </style>',
    '</head>',
    '<body>',
    '  <p><a href="./">&larr; OhMyTab Home</a></p>',
    `  <pre>${esc(body)}</pre>`,
    '</body>',
    '</html>',
  ].join('\n')}\n`;

const privacyPath = path.join(rootDir, 'PRIVACY.md');
if (fs.existsSync(privacyPath)) {
  fs.writeFileSync(
    path.join(outDir, 'privacy.html'),
    renderDoc('OhMyTab Privacy Policy', fs.readFileSync(privacyPath, 'utf8')),
  );
}

const termsPath = path.join(rootDir, 'TERMS.md');
if (fs.existsSync(termsPath)) {
  fs.writeFileSync(
    path.join(outDir, 'terms.html'),
    renderDoc('OhMyTab Terms of Use & Disclaimer', fs.readFileSync(termsPath, 'utf8')),
  );
}

// 5. Verify required backward-compatible endpoints exist
const requiredFiles = [
  'index.html',
  '.nojekyll',
  'privacy.html',
  'terms.html',
  'registry/ota-manifest.json',
  'registry/catalog.json',
  'registry/presets.json',
  'registry/runtime-config.json',
  'registry/version.json',
];

for (const rel of requiredFiles) {
  if (!fs.existsSync(path.join(outDir, rel))) {
    console.error(`[assemble-pages] Missing required output file: _site/${rel}`);
    process.exit(1);
  }
}

console.log(
  `[assemble-pages] Ready: _site/ assembled (${requiredFiles.length} core endpoints verified).`,
);
