import type { WidgetInstanceConfig } from '@/schemas/dotfiles-defaults';
import type { OmtContextSnapshot } from '@/services/context-bridge';
import type { StoredPackFile } from '@/storage/wallpaper-db';

export const PACK_SANDBOX_PATH = '/pack-sandbox.html';

export function getPackSandboxUrl(): string {
  try {
    const rt = (
      globalThis as unknown as {
        chrome?: { runtime?: { getURL?: (path: string) => string } };
      }
    ).chrome?.runtime;
    if (rt?.getURL) {
      return rt.getURL(PACK_SANDBOX_PATH);
    }
  } catch {
    // Web preview fallback
  }
  return PACK_SANDBOX_PATH;
}

export function postPackLoad(
  target: Window,
  entryFile: string,
  files: StoredPackFile[],
  properties: WidgetInstanceConfig,
): void {
  const transferables: Transferable[] = [];
  const payloadFiles = files.map((f) => {
    const cloned = f.data.slice(0);
    transferables.push(cloned);
    return {
      path: f.path,
      mimeType: f.mimeType,
      buffer: cloned,
    };
  });

  target.postMessage(
    {
      type: 'omt:pack:load',
      entryFile,
      files: payloadFiles,
      properties,
    },
    '*',
    transferables,
  );
}

export function postPackProperties(
  target: Window,
  properties: WidgetInstanceConfig,
): void {
  target.postMessage({ type: 'omt:pack:properties', properties }, '*');
}

export function postPackPause(target: Window, paused: boolean): void {
  target.postMessage({ type: 'omt:pack:pause', paused }, '*');
}

export type PackPointerKind =
  | 'move'
  | 'down'
  | 'up'
  | 'click'
  | 'dblclick'
  | 'wheel'
  | 'enter'
  | 'leave';

export interface PackPointerPayload {
  kind: PackPointerKind;
  x: number;
  y: number;
  nx?: number;
  ny?: number;
  movementX?: number;
  movementY?: number;
  deltaX?: number;
  deltaY?: number;
  buttons: number;
  button?: number;
  altKey?: boolean;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  metaKey?: boolean;
  showcase?: boolean;
}

export interface PointerRectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Computes rect-relative and normalized [0..1] pointer coordinates.
 */
export function computeNormalizedPointer(
  clientX: number,
  clientY: number,
  rect: PointerRectLike,
): { x: number; y: number; nx: number; ny: number } {
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const w = rect.width > 0 ? rect.width : 1;
  const h = rect.height > 0 ? rect.height : 1;
  const nx = Math.max(0, Math.min(1, x / w));
  const ny = Math.max(0, Math.min(1, y / h));
  return { x, y, nx, ny };
}

export interface LerpPointerTracker {
  setTarget: (nx: number, ny: number) => void;
  resetToCenter: () => void;
  step: (damping?: number) => { nx: number; ny: number; settled: boolean };
  getCurrent: () => { nx: number; ny: number };
}

/**
 * Smooth Lerp damping + Return-to-Center tracker for parallax/interactive wallpapers.
 */
export function createLerpPointerTracker(
  initialNx = 0.5,
  initialNy = 0.5,
): LerpPointerTracker {
  let curX = initialNx;
  let curY = initialNy;
  let targetX = initialNx;
  let targetY = initialNy;

  return {
    setTarget(nx: number, ny: number) {
      targetX = Math.max(0, Math.min(1, nx));
      targetY = Math.max(0, Math.min(1, ny));
    },
    resetToCenter() {
      targetX = 0.5;
      targetY = 0.5;
    },
    step(damping = 0.18) {
      const k = Math.max(0.01, Math.min(1, damping));
      curX += (targetX - curX) * k;
      curY += (targetY - curY) * k;
      const settled =
        Math.abs(targetX - curX) < 0.0005 && Math.abs(targetY - curY) < 0.0005;
      if (settled) {
        curX = targetX;
        curY = targetY;
      }
      return { nx: curX, ny: curY, settled };
    },
    getCurrent() {
      return { nx: curX, ny: curY };
    },
  };
}

const INTERACTIVE_TAG_RE = /^(INPUT|TEXTAREA|SELECT|BUTTON|A|LABEL)$/i;

/**
 * Foreground hit guard: blocks click/wheel/down forwarding when user interacts
 * with foreground controls or modals, EXCEPT in Showcase full-screen passthrough.
 */
export function shouldForwardPointerEvent(
  kind: PackPointerKind,
  target: EventTarget | null,
  isShowcaseMode: boolean,
): boolean {
  if (isShowcaseMode) return true;
  if (kind === 'move' || kind === 'enter' || kind === 'leave') return true;
  if (!target || typeof (target as Element).closest !== 'function') return true;
  const el = target as Element;
  if (INTERACTIVE_TAG_RE.test(el.tagName)) return false;
  if (
    el.closest(
      '[role="dialog"], [data-omt-chrome="true"], [data-omt-widget="true"], button, a, input, textarea, select, [contenteditable="true"]',
    )
  ) {
    return false;
  }
  return true;
}

export function postPackAudioSpectrum(target: Window, spectrum: number[]): void {
  target.postMessage({ type: 'omt:pack:audio', spectrum }, '*');
}

export function postPackPointer(target: Window, pointer: PackPointerPayload): void {
  target.postMessage({ type: 'omt:pack:pointer', ...pointer }, '*');
}

export function postPackGeneralProperties(
  target: Window,
  properties: { fps?: number },
): void {
  target.postMessage({ type: 'omt:pack:general', properties }, '*');
}

export function postPackContext(
  target: Window,
  context: Partial<OmtContextSnapshot>,
): void {
  target.postMessage({ type: 'omt:pack:context', context }, '*');
}

export function postPackDirectoryFiles(
  target: Window,
  action: 'added' | 'removed',
  propertyName: string,
  files: string[],
): void {
  target.postMessage({ type: 'omt:pack:directory', action, propertyName, files }, '*');
}

export interface PackMediaEventPayload {
  kind: 'status' | 'properties' | 'thumbnail' | 'playback' | 'timeline';
  data: Record<string, unknown>;
}

export function postPackMediaEvent(target: Window, event: PackMediaEventPayload): void {
  target.postMessage({ type: 'omt:pack:media', ...event }, '*');
}

export function rgbFloatToHex(raw: string): string {
  const parts = raw.trim().split(/\s+/).map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return /^#[0-9a-fA-F]{6}$/.test(raw) ? raw : '#3b82f6';
  }
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n * 255)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(parts[0] ?? 0)}${toHex(parts[1] ?? 0)}${toHex(parts[2] ?? 0)}`;
}

export function hexToRgbFloat(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '0.2 0.5 0.9';
  const r = (Number.parseInt(clean.slice(0, 2), 16) / 255).toFixed(3);
  const g = (Number.parseInt(clean.slice(2, 4), 16) / 255).toFixed(3);
  const b = (Number.parseInt(clean.slice(4, 6), 16) / 255).toFixed(3);
  return `${r} ${g} ${b}`;
}

/**
 * Pure, eval-free evaluator for simple `project.json` visibility conditions
 * (e.g. `showclock.value == true`, `mode.value != 0`, `a.value && b.value == "dark"`).
 */
export function evaluatePackCondition(
  condition: string | undefined,
  values: Record<string, string | number | boolean>,
): boolean {
  if (!condition?.trim()) return true;

  const parseBoolValue = (val: string | number | boolean | undefined): boolean => {
    if (typeof val === 'boolean') return val;
    if (typeof val === 'number') return val !== 0;
    if (typeof val === 'string') {
      const normalized = val.trim().toLowerCase();
      if (normalized === 'false' || normalized === '0' || normalized === '') {
        return false;
      }
      if (normalized === 'true' || normalized === '1') {
        return true;
      }
    }
    return Boolean(val);
  };

  const evalAtom = (clause: string): boolean => {
    const trimmed = clause
      .trim()
      .replace(/^\(+|\)+$/g, '')
      .trim();
    if (!trimmed) return true;

    const cmp = /^([a-zA-Z0-9_]+)\.value\s*(===|==|!==|!=)\s*(.+)$/.exec(trimmed);
    if (cmp) {
      const key = cmp[1] ?? '';
      const op = cmp[2] ?? '==';
      const rhsRaw = (cmp[3] ?? '').trim().replace(/^['"]|['"]$/g, '');
      const lhs = values[key];
      const lhsStr = lhs === undefined ? '' : String(lhs);
      const eq =
        rhsRaw === 'true'
          ? parseBoolValue(lhs) === true
          : rhsRaw === 'false'
            ? parseBoolValue(lhs) === false
            : lhsStr === rhsRaw;
      return op === '!=' || op === '!==' ? !eq : eq;
    }

    const neg = /^!\s*([a-zA-Z0-9_]+)\.value$/.exec(trimmed);
    if (neg) {
      return !parseBoolValue(values[neg[1] ?? '']);
    }

    const truthy = /^([a-zA-Z0-9_]+)\.value$/.exec(trimmed);
    if (truthy) {
      return parseBoolValue(values[truthy[1] ?? '']);
    }

    return true;
  };

  return condition
    .split('||')
    .some((orBranch) => orBranch.split('&&').every((andAtom) => evalAtom(andAtom)));
}
