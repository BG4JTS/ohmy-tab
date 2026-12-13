import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const REGISTRY_DIR = join(process.cwd(), 'registry');
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const ALLOWED_SIZES = new Set(['2x1', '2x2', '4x2', '4x3']);
const ALLOWED_TEMPLATES = new Set(['feed-list', 'metric-grid', 'progress-card']);

function isHttpsUrl(url) {
  if (typeof url !== 'string') return false;
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

function checkNoForbiddenKeys(value, path, errors) {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      checkNoForbiddenKeys(value[i], `${path}[${i}]`, errors);
    }
    return;
  }
  for (const key of Object.keys(value)) {
    if (FORBIDDEN_KEYS.has(key)) {
      errors.push(`${path}: forbidden prototype key "${key}"`);
    }
    checkNoForbiddenKeys(value[key], `${path}.${key}`, errors);
  }
}

function validateWidgetManifest(w, label, errors) {
  if (!w || typeof w !== 'object') {
    errors.push(`${label}: must be an object`);
    return;
  }
  if (typeof w.id !== 'string' || !/^[a-z0-9-]{2,48}$/.test(w.id)) {
    errors.push(`${label}: invalid widget id "${w.id}"`);
  }
  if (!w.name?.en || !w.name?.zh) {
    errors.push(`${label}: missing bilingual name.{en,zh}`);
  }
  if (!ALLOWED_SIZES.has(w.defaultSize)) {
    errors.push(`${label}: invalid defaultSize "${w.defaultSize}"`);
  }
  if (w.runtime === 'declarative') {
    if (!ALLOWED_TEMPLATES.has(w.template)) {
      errors.push(`${label}: unsupported declarative template "${w.template}"`);
    }
    if (w.source?.kind !== 'computed' && !isHttpsUrl(w.source?.url)) {
      errors.push(`${label}: declarative source.url must be a valid https:// URL`);
    }
  } else if (w.runtime === 'embed') {
    if (!isHttpsUrl(w.embedUrl)) {
      errors.push(`${label}: embedUrl must be a valid https:// URL`);
    }
  } else {
    errors.push(
      `${label}: invalid runtime "${w.runtime}" (expected declarative or embed)`,
    );
  }
}

function run() {
  const errors = [];

  const catalogPath = join(REGISTRY_DIR, 'catalog.json');
  const curatedPath = join(REGISTRY_DIR, 'wallpapers-curated.json');
  const bingPath = join(REGISTRY_DIR, 'bing-daily.json');

  for (const required of [catalogPath, curatedPath, bingPath]) {
    if (!existsSync(required)) {
      errors.push(`Missing required registry file: ${required}`);
    }
  }

  if (existsSync(catalogPath)) {
    const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
    checkNoForbiddenKeys(catalog, 'catalog.json', errors);
    if (!Array.isArray(catalog.widgets) || catalog.widgets.length === 0) {
      errors.push('catalog.json: widgets must be a non-empty array');
    } else {
      const seenIds = new Set();
      for (const widget of catalog.widgets) {
        if (seenIds.has(widget.id)) {
          errors.push(`catalog.json: duplicate widget id "${widget.id}"`);
        }
        seenIds.add(widget.id);
        validateWidgetManifest(widget, `catalog.json[${widget.id}]`, errors);
      }
    }
  }

  if (existsSync(curatedPath)) {
    const curated = JSON.parse(readFileSync(curatedPath, 'utf8'));
    checkNoForbiddenKeys(curated, 'wallpapers-curated.json', errors);
    for (const item of curated.items ?? []) {
      if (!isHttpsUrl(item.thumbUrl) || !isHttpsUrl(item.fullUrl)) {
        errors.push(`wallpapers-curated.json[${item.id}]: URLs must use https://`);
      }
      if (!/^#[0-9a-fA-F]{6}$/.test(item.dominantColor ?? '')) {
        errors.push(`wallpapers-curated.json[${item.id}]: invalid dominantColor`);
      }
    }
  }

  if (existsSync(bingPath)) {
    const bing = JSON.parse(readFileSync(bingPath, 'utf8'));
    checkNoForbiddenKeys(bing, 'bing-daily.json', errors);
    for (const item of bing.items ?? []) {
      if (!isHttpsUrl(item.url1920)) {
        errors.push(`bing-daily.json[${item.index}]: url1920 must use https://`);
      }
    }
  }

  const widgetsDir = join(REGISTRY_DIR, 'widgets');
  if (existsSync(widgetsDir)) {
    for (const file of readdirSync(widgetsDir)) {
      if (!file.endsWith('.json')) continue;
      const manifest = JSON.parse(readFileSync(join(widgetsDir, file), 'utf8'));
      checkNoForbiddenKeys(manifest, `widgets/${file}`, errors);
      validateWidgetManifest(manifest, `widgets/${file}`, errors);
    }
  }

  if (errors.length > 0) {
    console.error('\n[REGISTRY VALIDATION FAILED]');
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    '\n[PASS] All OhMyTab static registry manifests passed schema & security validation.\n',
  );
}

run();
