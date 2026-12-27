import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDiagnostic, printDiagnostics } from './lib/gate-reporter.mjs';

const REGISTRY_DIR = join(process.cwd(), 'registry');
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const ALLOWED_SIZES = new Set(['2x1', '2x2', '4x2', '4x3']);
const ALLOWED_SURFACE_STYLES = new Set(['card', 'minimal', 'frameless']);
const ALLOWED_THEME_MODES = new Set(['adaptive', 'custom']);
const ALLOWED_CATEGORIES = new Set([
  'productivity',
  'developer',
  'reading',
  'time',
  'finance',
  'creative',
]);
const ALLOWED_CONFIG_TYPES = new Set(['string', 'number', 'boolean', 'select']);

export function isPrivateOrLoopbackHost(rawHost) {
  const host = String(rawHost ?? '')
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  // IPv4 literal check
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map(Number);
    if (octets.some((n) => n < 0 || n > 255)) return true;
    const [a, b] = octets;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    return true; // Disallow raw IPv4 literals in registry domains
  }

  // IPv6 literal check
  if (host.includes(':')) {
    return true;
  }

  return false;
}

export function isSafePublicDomain(rawDomain) {
  if (typeof rawDomain !== 'string') return false;
  const domain = rawDomain.trim().toLowerCase();
  if (!domain || domain.length > 253) return false;
  if (
    domain.includes('*') ||
    domain.includes('/') ||
    domain.includes(':') ||
    domain.includes('?') ||
    domain.includes('#') ||
    domain.includes('@') ||
    /\s/.test(domain)
  ) {
    return false;
  }
  if (isPrivateOrLoopbackHost(domain)) return false;
  if (!domain.includes('.')) return false;
  const labels = domain.split('.');
  return labels.every(
    (label) =>
      label.length >= 1 &&
      label.length <= 63 &&
      /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label),
  );
}

export function isSafeHttpsUrl(url) {
  if (typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return false;
    if (isPrivateOrLoopbackHost(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

export function checkNoForbiddenKeys(value, path, errors) {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      checkNoForbiddenKeys(value[i], `${path}[${i}]`, errors);
    }
    return;
  }
  for (const key of Object.getOwnPropertyNames(value)) {
    if (FORBIDDEN_KEYS.has(key)) {
      errors.push(`${path}: forbidden prototype key "${key}"`);
    }
    checkNoForbiddenKeys(value[key], `${path}.${key}`, errors);
  }
}

export function validateWidgetManifestV2(w, label, errors) {
  if (!w || typeof w !== 'object' || Array.isArray(w)) {
    errors.push(`${label}: must be an object`);
    return;
  }
  if (w.schemaVersion !== 2) {
    errors.push(`${label}: schemaVersion must be 2 (got ${String(w.schemaVersion)})`);
  }
  if (typeof w.id !== 'string' || !/^[a-z0-9-]{2,48}$/.test(w.id)) {
    errors.push(`${label}: invalid widget id "${String(w.id)}"`);
  }
  if (
    typeof w.version !== 'string' ||
    !/^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?$/.test(w.version)
  ) {
    errors.push(`${label}: invalid semver version "${String(w.version)}"`);
  }
  if (!w.name?.en || !w.name?.zh) {
    errors.push(`${label}: missing bilingual name.{en,zh}`);
  }
  if (!w.description?.en || !w.description?.zh) {
    errors.push(`${label}: missing bilingual description.{en,zh}`);
  }
  if (typeof w.author !== 'string' || w.author.trim().length === 0) {
    errors.push(`${label}: missing author`);
  }
  if (!ALLOWED_CATEGORIES.has(w.category)) {
    errors.push(`${label}: unsupported category "${String(w.category)}"`);
  }
  if (!ALLOWED_SIZES.has(w.defaultSize)) {
    errors.push(`${label}: invalid defaultSize "${String(w.defaultSize)}"`);
  }
  if (
    !Array.isArray(w.supportedSizes) ||
    w.supportedSizes.length === 0 ||
    w.supportedSizes.some((s) => !ALLOWED_SIZES.has(s))
  ) {
    errors.push(`${label}: invalid supportedSizes`);
  } else if (!w.supportedSizes.includes(w.defaultSize)) {
    errors.push(`${label}: supportedSizes must include defaultSize "${w.defaultSize}"`);
  }
  if (!ALLOWED_SURFACE_STYLES.has(w.surfaceStyle)) {
    errors.push(`${label}: invalid surfaceStyle "${String(w.surfaceStyle)}"`);
  }
  if (!ALLOWED_THEME_MODES.has(w.themeMode)) {
    errors.push(`${label}: invalid themeMode "${String(w.themeMode)}"`);
  }

  // Source validation
  if (!w.source || typeof w.source !== 'object') {
    errors.push(`${label}: missing source object`);
  } else if (w.source.kind === 'remote') {
    if (!isSafeHttpsUrl(w.source.entryUrl)) {
      errors.push(`${label}: source.entryUrl must be a valid public https:// URL`);
    }
  } else if (w.source.kind === 'local-pack') {
    if (
      typeof w.source.entryFile !== 'string' ||
      w.source.entryFile.includes('..') ||
      !/\.html?$/i.test(w.source.entryFile)
    ) {
      errors.push(`${label}: source.entryFile must be a safe relative HTML file`);
    }
  } else {
    errors.push(
      `${label}: invalid source.kind "${String(w.source.kind)}" (expected remote or local-pack)`,
    );
  }

  // Permissions validation
  if (!w.permissions || typeof w.permissions !== 'object') {
    errors.push(`${label}: missing permissions object`);
  } else {
    if (typeof w.permissions.storage !== 'boolean') {
      errors.push(`${label}: permissions.storage must be boolean`);
    }
    if (!Array.isArray(w.permissions.domains)) {
      errors.push(`${label}: permissions.domains must be an array`);
    } else {
      for (const domain of w.permissions.domains) {
        if (!isSafePublicDomain(domain)) {
          errors.push(
            `${label}: forbidden or invalid domain "${String(domain)}" in permissions.domains`,
          );
        }
      }
    }
  }

  // Optional configSchema validation
  if (w.configSchema !== undefined) {
    if (!Array.isArray(w.configSchema)) {
      errors.push(`${label}: configSchema must be an array`);
    } else {
      for (let i = 0; i < w.configSchema.length; i += 1) {
        const field = w.configSchema[i];
        if (!field || typeof field !== 'object') {
          errors.push(`${label}.configSchema[${i}]: must be an object`);
          continue;
        }
        if (typeof field.key !== 'string' || !/^[a-zA-Z0-9_-]{1,48}$/.test(field.key)) {
          errors.push(
            `${label}.configSchema[${i}]: invalid key "${String(field.key)}"`,
          );
        }
        if (!ALLOWED_CONFIG_TYPES.has(field.type)) {
          errors.push(
            `${label}.configSchema[${i}]: invalid type "${String(field.type)}"`,
          );
        }
        if (!field.label?.en || !field.label?.zh) {
          errors.push(`${label}.configSchema[${i}]: missing bilingual label.{en,zh}`);
        }
      }
    }
  }
}

export function validateDeclarativeWidgetSpecV1(w, label, errors) {
  if (!w || typeof w !== 'object' || Array.isArray(w)) {
    errors.push(`${label}: must be an object`);
    return;
  }
  if (w.schemaVersion !== 1) {
    errors.push(
      `${label}: declarative schemaVersion must be 1 (got ${String(w.schemaVersion)})`,
    );
  }
  if (typeof w.id !== 'string' || !/^[a-z0-9][a-z0-9-]{1,63}$/.test(w.id)) {
    errors.push(`${label}: invalid declarative widget id "${String(w.id)}"`);
  }
  if (!w.layout || typeof w.layout !== 'object' || typeof w.layout.type !== 'string') {
    errors.push(`${label}: missing valid layout block`);
  }
  if (w.permissions?.lan === true) {
    errors.push(
      `${label}: public registry declarative widgets MUST NOT enable permissions.lan`,
    );
  }
  for (const domain of w.permissions?.domains ?? []) {
    if (!isSafePublicDomain(domain)) {
      errors.push(
        `${label}: forbidden domain "${String(domain)}" in permissions.domains`,
      );
    }
  }
}

export function validateCatalogV2(catalog, errors) {
  checkNoForbiddenKeys(catalog, 'catalog.json', errors);
  if (catalog?.schemaVersion !== 2 && catalog?.schemaVersion !== 3) {
    errors.push(
      `catalog.json: schemaVersion must be 2 or 3 (got ${String(catalog?.schemaVersion)})`,
    );
  }
  const hasDecl =
    Array.isArray(catalog?.declarativeWidgets) && catalog.declarativeWidgets.length > 0;
  const hasSandbox = Array.isArray(catalog?.widgets) && catalog.widgets.length > 0;
  if (!hasDecl && !hasSandbox) {
    errors.push(
      'catalog.json: must contain at least one declarative or sandbox widget',
    );
    return;
  }
  const seenIds = new Set();
  for (const decl of catalog.declarativeWidgets ?? []) {
    if (seenIds.has(decl?.id)) {
      errors.push(
        `catalog.json: duplicate declarative widget id "${String(decl?.id)}"`,
      );
    }
    if (decl?.id) seenIds.add(decl.id);
    validateDeclarativeWidgetSpecV1(
      decl,
      `catalog.json[decl:${String(decl?.id)}]`,
      errors,
    );
  }
  for (const widget of catalog.widgets ?? []) {
    if (seenIds.has(widget?.id)) {
      errors.push(`catalog.json: duplicate widget id "${String(widget?.id)}"`);
    }
    if (widget?.id) seenIds.add(widget.id);
    validateWidgetManifestV2(widget, `catalog.json[${String(widget?.id)}]`, errors);
  }
}

async function probeRemoteEntryUrl(url, label, errors) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    let res = await fetch(url, { method: 'HEAD', signal: controller.signal });
    if (res.status === 405 || res.status === 501) {
      res = await fetch(url, { method: 'GET', signal: controller.signal });
    }
    if (!res.ok) {
      errors.push(`${label}: probe failed with HTTP ${res.status} for ${url}`);
      return;
    }
    const xfo = (res.headers.get('x-frame-options') ?? '').trim().toUpperCase();
    if (xfo === 'DENY' || xfo === 'SAMEORIGIN') {
      errors.push(`${label}: remote URL sets blocking X-Frame-Options: ${xfo}`);
    }
    const csp = res.headers.get('content-security-policy') ?? '';
    const faMatch = /frame-ancestors\s+([^;]+)/i.exec(csp);
    if (faMatch) {
      const directive = faMatch[1].trim().toLowerCase();
      if (directive === "'none'" || directive === "'self'") {
        errors.push(`${label}: CSP blocks embedding (frame-ancestors ${directive})`);
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    errors.push(`${label}: probe error for ${url} (${msg})`);
  } finally {
    clearTimeout(timer);
  }
}

export function validateVersionManifest(versionInfo, errors) {
  checkNoForbiddenKeys(versionInfo, 'version.json', errors);
  if (versionInfo.schemaVersion !== 1 && versionInfo.schemaVersion !== 2) {
    errors.push('version.json: schemaVersion must be 1 or 2');
  }
  if (
    typeof versionInfo.version !== 'string' ||
    !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(versionInfo.version)
  ) {
    errors.push(
      `version.json: invalid semver version "${String(versionInfo.version)}"`,
    );
  }
  if (!isSafeHttpsUrl(versionInfo.releaseUrl)) {
    errors.push('version.json: releaseUrl must use https://');
  }
  if (versionInfo.channels && typeof versionInfo.channels === 'object') {
    for (const [chName, ch] of Object.entries(versionInfo.channels)) {
      if (!ch || typeof ch !== 'object') {
        errors.push(`version.json.channels.${chName}: must be an object`);
        continue;
      }
      if (
        typeof ch.version !== 'string' ||
        !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(ch.version)
      ) {
        errors.push(
          `version.json.channels.${chName}: invalid semver "${String(ch.version)}"`,
        );
      }
      if (
        ch.storeUrl !== undefined &&
        ch.storeUrl !== null &&
        !isSafeHttpsUrl(ch.storeUrl)
      ) {
        errors.push(
          `version.json.channels.${chName}: storeUrl must be https:// or null`,
        );
      }
      if (
        ch.releaseUrl !== undefined &&
        ch.releaseUrl !== null &&
        !isSafeHttpsUrl(ch.releaseUrl)
      ) {
        errors.push(
          `version.json.channels.${chName}: releaseUrl must be https:// or null`,
        );
      }
    }
  }
  if (versionInfo.announcement) {
    const ann = versionInfo.announcement;
    if (!ann.id || !ann.text?.en || !ann.text?.zh) {
      errors.push('version.json.announcement: requires id and bilingual text.{en,zh}');
    }
  }
}

export function validateOtaManifest(manifest, errors) {
  checkNoForbiddenKeys(manifest, 'ota-manifest.json', errors);
  if (manifest?.schemaVersion !== 1) {
    errors.push('ota-manifest.json: schemaVersion must be 1');
  }
  if (!Number.isInteger(manifest?.revision) || manifest.revision < 1) {
    errors.push('ota-manifest.json: revision must be a positive integer');
  }
  const resources = manifest?.resources;
  if (!resources || typeof resources !== 'object' || !resources.catalog) {
    errors.push('ota-manifest.json: missing resources.catalog');
    return;
  }
  for (const [key, entry] of Object.entries(resources)) {
    if (
      !entry ||
      typeof entry !== 'object' ||
      typeof entry.path !== 'string' ||
      !/^[a-zA-Z0-9._-]+\.json$/.test(entry.path)
    ) {
      errors.push(`ota-manifest.json.resources.${key}: invalid relative JSON path`);
    }
    if (!Number.isInteger(entry?.revision) || entry.revision < 1) {
      errors.push(
        `ota-manifest.json.resources.${key}: revision must be a positive integer`,
      );
    }
  }
}

export function validateOtaPresets(presets, errors) {
  checkNoForbiddenKeys(presets, 'presets.json', errors);
  if (presets?.schemaVersion !== 1) {
    errors.push('presets.json: schemaVersion must be 1');
  }
  for (const seed of presets?.themeSeeds ?? []) {
    if (!seed?.id || !seed?.name?.en || !seed?.name?.zh) {
      errors.push(`presets.json.themeSeeds[${String(seed?.id)}]: missing id/name`);
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(seed?.seedColor ?? '')) {
      errors.push(`presets.json.themeSeeds[${String(seed?.id)}]: invalid seedColor`);
    }
  }
  for (const tpl of presets?.workspaceTemplates ?? []) {
    if (!tpl?.id || !tpl?.name?.en || !tpl?.name?.zh || !Array.isArray(tpl?.widgets)) {
      errors.push(
        `presets.json.workspaceTemplates[${String(tpl?.id)}]: missing required fields`,
      );
    }
  }
}

export function validateOtaRuntimeConfig(cfg, errors) {
  checkNoForbiddenKeys(cfg, 'runtime-config.json', errors);
  if (cfg?.schemaVersion !== 1) {
    errors.push('runtime-config.json: schemaVersion must be 1');
  }
  for (const [group, urls] of Object.entries(cfg?.mirrors ?? {})) {
    if (!Array.isArray(urls)) {
      errors.push(`runtime-config.json.mirrors.${group}: must be an array`);
      continue;
    }
    for (const url of urls) {
      if (!isSafeHttpsUrl(url)) {
        errors.push(`runtime-config.json.mirrors.${group}: URL must use https://`);
      }
    }
  }
  for (const engine of cfg?.recommendedSearchEngines ?? []) {
    if (!isSafeHttpsUrl(engine?.urlTemplate)) {
      errors.push(
        `runtime-config.json.recommendedSearchEngines[${String(engine?.id)}]: urlTemplate must use https://`,
      );
    }
  }
}

async function run() {
  const enableProbe = process.argv.includes('--probe');
  const errors = [];
  const remoteToProbe = [];

  const catalogPath = join(REGISTRY_DIR, 'catalog.json');
  const curatedPath = join(REGISTRY_DIR, 'wallpapers-curated.json');
  const bingPath = join(REGISTRY_DIR, 'bing-daily.json');
  const versionPath = join(REGISTRY_DIR, 'version.json');
  const otaManifestPath = join(REGISTRY_DIR, 'ota-manifest.json');
  const presetsPath = join(REGISTRY_DIR, 'presets.json');
  const runtimeConfigPath = join(REGISTRY_DIR, 'runtime-config.json');

  for (const required of [
    catalogPath,
    curatedPath,
    bingPath,
    versionPath,
    otaManifestPath,
    presetsPath,
    runtimeConfigPath,
  ]) {
    if (!existsSync(required)) {
      errors.push(`Missing required registry file: ${required}`);
    }
  }

  if (existsSync(catalogPath)) {
    const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
    validateCatalogV2(catalog, errors);
    if (enableProbe && Array.isArray(catalog.widgets)) {
      for (const w of catalog.widgets) {
        if (w?.source?.kind === 'remote' && isSafeHttpsUrl(w.source.entryUrl)) {
          remoteToProbe.push({
            url: w.source.entryUrl,
            label: `catalog.json[${w.id}]`,
          });
        }
      }
    }
  }

  if (existsSync(curatedPath)) {
    const curated = JSON.parse(readFileSync(curatedPath, 'utf8'));
    checkNoForbiddenKeys(curated, 'wallpapers-curated.json', errors);
    for (const item of curated.items ?? []) {
      if (!isSafeHttpsUrl(item.thumbUrl) || !isSafeHttpsUrl(item.fullUrl)) {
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
      if (!isSafeHttpsUrl(item.url1920)) {
        errors.push(`bing-daily.json[${item.index}]: url1920 must use https://`);
      }
    }
  }

  if (existsSync(versionPath)) {
    const versionInfo = JSON.parse(readFileSync(versionPath, 'utf8'));
    validateVersionManifest(versionInfo, errors);
  }

  if (existsSync(otaManifestPath)) {
    const otaManifest = JSON.parse(readFileSync(otaManifestPath, 'utf8'));
    validateOtaManifest(otaManifest, errors);
  }

  if (existsSync(presetsPath)) {
    const presets = JSON.parse(readFileSync(presetsPath, 'utf8'));
    validateOtaPresets(presets, errors);
  }

  if (existsSync(runtimeConfigPath)) {
    const runtimeConfig = JSON.parse(readFileSync(runtimeConfigPath, 'utf8'));
    validateOtaRuntimeConfig(runtimeConfig, errors);
  }

  const widgetsDir = join(REGISTRY_DIR, 'widgets');
  if (existsSync(widgetsDir)) {
    for (const entry of readdirSync(widgetsDir, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith('.json')) {
        const manifest = JSON.parse(readFileSync(join(widgetsDir, entry.name), 'utf8'));
        checkNoForbiddenKeys(manifest, `widgets/${entry.name}`, errors);
        validateWidgetManifestV2(manifest, `widgets/${entry.name}`, errors);
      } else if (entry.isDirectory()) {
        const manifestPath = join(widgetsDir, entry.name, 'manifest.json');
        if (existsSync(manifestPath)) {
          const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
          checkNoForbiddenKeys(manifest, `widgets/${entry.name}/manifest.json`, errors);
          validateWidgetManifestV2(
            manifest,
            `widgets/${entry.name}/manifest.json`,
            errors,
          );
        }
      }
    }
  }

  const blueprintsDir = join(REGISTRY_DIR, 'blueprints');
  if (existsSync(blueprintsDir)) {
    for (const entry of readdirSync(blueprintsDir, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith('.yaml')) {
        const raw = readFileSync(join(blueprintsDir, entry.name), 'utf8');
        if (!raw.includes('schemaVersion: 1') || !raw.includes('layout:')) {
          errors.push(`blueprints/${entry.name}: missing schemaVersion: 1 or layout:`);
        }
        if (/lan:\s*true/i.test(raw)) {
          errors.push(
            `blueprints/${entry.name}: public blueprints must not set lan: true`,
          );
        }
      }
    }
  }

  if (enableProbe && remoteToProbe.length > 0) {
    console.log(`Probing ${remoteToProbe.length} remote widget entry URL(s)...`);
    await Promise.all(
      remoteToProbe.map((item) => probeRemoteEntryUrl(item.url, item.label, errors)),
    );
  }

  function formatRegistryDiagnostic(rawError) {
    const colonIdx = rawError.indexOf(': ');
    const file = colonIdx > 0 ? rawError.slice(0, colonIdx) : 'registry/';
    const message = colonIdx > 0 ? rawError.slice(colonIdx + 2) : rawError;
    const lower = message.toLowerCase();

    let rule = 'registry-schema';
    let how = 'Fix the field in the referenced registry file and re-run validation.';

    if (lower.includes('forbidden prototype key')) {
      rule = 'registry-security';
      how = 'Remove __proto__, constructor, or prototype keys from the JSON payload.';
    } else if (lower.includes('schemaversion')) {
      how =
        'Use the expected integer schemaVersion (e.g. "schemaVersion": 2 for widgets, 1 for blueprints/presets).';
    } else if (
      lower.includes('invalid widget id') ||
      lower.includes('invalid declarative widget id')
    ) {
      how =
        'Use lowercase kebab-case letters, digits, and hyphens (e.g. "my-cool-widget").';
    } else if (lower.includes('semver')) {
      how = 'Use strict semver format "MAJOR.MINOR.PATCH" (e.g. "1.0.0").';
    } else if (lower.includes('bilingual')) {
      how =
        'Provide both English and Chinese strings: { "en": "Hello", "zh": "你好" }.';
    } else if (lower.includes('unsupported category')) {
      how = `Use one of: ${[...ALLOWED_CATEGORIES].join(', ')}.`;
    } else if (lower.includes('defaultsize') || lower.includes('supportedsize')) {
      how = `Use only: ${[...ALLOWED_SIZES].join(', ')} (and ensure supportedSizes includes defaultSize).`;
    } else if (lower.includes('surfacestyle')) {
      how = `Use one of: ${[...ALLOWED_SURFACE_STYLES].join(', ')}.`;
    } else if (lower.includes('thememode')) {
      how = `Use one of: ${[...ALLOWED_THEME_MODES].join(', ')}.`;
    } else if (lower.includes('permissions.lan') || lower.includes('lan: true')) {
      rule = 'registry-security';
      how = 'Remove "lan: true" — public registry widgets must not request LAN access.';
    } else if (lower.includes('domain') || lower.includes('https://')) {
      rule = 'registry-security';
      how =
        'Use a public HTTPS URL / bare domain (e.g. "api.example.com"); localhost, raw IPs, and wildcards are forbidden.';
    } else if (lower.includes('dominantcolor') || lower.includes('seedcolor')) {
      how = 'Use a 6-digit hex color string (e.g. "#3b8f77").';
    } else if (lower.includes('duplicate')) {
      how =
        'Pick a unique widget id that is not already used in registry/catalog.json.';
    } else if (lower.includes('missing schemaVersion') || lower.includes('layout:')) {
      how =
        'Include "schemaVersion: 1" and a top-level "layout:" block in the blueprint YAML.';
    }

    return createDiagnostic({
      rule,
      file,
      why: message,
      how,
      fix: 'pnpm validate:registry',
    });
  }

  if (errors.length > 0) {
    printDiagnostics(errors.map(formatRegistryDiagnostic), {
      banner: `[REGISTRY VALIDATION FAILED] ${errors.length} issue(s):`,
      footer:
        'Tip: Check existing examples under registry/widgets/ and registry/blueprints/ for valid templates.',
    });
    process.exit(1);
  }

  console.log(
    '\n[PASS] All OhMyTab v2 static registry manifests passed schema & security validation.\n',
  );
}

const isDirectRun =
  process.argv[1] &&
  resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1]);

if (isDirectRun) {
  void run();
}
