export interface SceneScriptDiagnostic {
  safe: boolean;
  warnings: string[];
  blockedTokens: string[];
}

export interface SceneScriptTickInput {
  runtime: number;
  frametime: number;
  cursorX: number;
  cursorY: number;
  audioLevel: number;
  value: number;
}

export interface SceneScriptTickResult {
  value: number;
  error?: string;
}

const FORBIDDEN_SCRIPT_PATTERNS: ReadonlyArray<{ label: string; re: RegExp }> = [
  { label: 'fetch', re: /\bfetch\s*\(/ },
  { label: 'XMLHttpRequest', re: /\bXMLHttpRequest\b/ },
  { label: 'WebSocket', re: /\bWebSocket\b/ },
  { label: 'chrome', re: /\bchrome\s*\./ },
  { label: 'eval', re: /\beval\s*\(/ },
  { label: 'Function', re: /\bnew\s+Function\b/ },
  { label: 'importScripts', re: /\bimportScripts\b/ },
  { label: 'document.cookie', re: /\bdocument\s*\.\s*cookie\b/ },
];

/**
 * Statically inspects a Wallpaper Engine SceneScript snippet before sandboxing.
 */
export function analyzeSceneScript(source: string): SceneScriptDiagnostic {
  const blockedTokens: string[] = [];
  const warnings: string[] = [];

  if (source.length > 32_768) {
    warnings.push('SceneScript exceeds 32 KB limit.');
  }
  for (const rule of FORBIDDEN_SCRIPT_PATTERNS) {
    if (rule.re.test(source)) {
      blockedTokens.push(rule.label);
    }
  }
  if (/\bengine\.openUserShortcut\b/.test(source)) {
    warnings.push('Unsupported desktop API: engine.openUserShortcut');
  }

  return {
    safe: blockedTokens.length === 0 && source.length <= 32_768,
    warnings,
    blockedTokens,
  };
}

/**
 * Builds the HTML document for a `null`-origin sandboxed iframe (`sandbox="allow-scripts"`,
 * NO `allow-same-origin`) that evaluates a restricted SceneScript `update(value)` subset.
 */
export function buildSceneScriptSandboxHtml(scriptSource: string): string {
  const cleaned = scriptSource
    .replace(/export\s+function\s+update/g, 'function update')
    .replace(/<\/script/gi, '<\\/script');

  return `<!doctype html><html><body><script>
(() => {
  'use strict';
  const engine = { runtime: 0, frametime: 0.016, cursorPosition: { x: 0.5, y: 0.5 }, audio: 0 };
  let updateFn = null;
  try {
    ${cleaned}
    if (typeof update === 'function') updateFn = update;
  } catch (err) {
    window.parent.postMessage({ type: 'omt:scenescript:error', error: String(err) }, '*');
  }
  window.addEventListener('message', (ev) => {
    const m = ev.data;
    if (!m || m.type !== 'omt:scenescript:tick') return;
    engine.runtime = +m.runtime || 0;
    engine.frametime = +m.frametime || 0.016;
    engine.cursorPosition = { x: +m.cursorX || 0.5, y: +m.cursorY || 0.5 };
    engine.audio = +m.audioLevel || 0;
    let out = m.value;
    try {
      if (updateFn) {
        const res = updateFn(m.value);
        if (typeof res === 'number' && Number.isFinite(res)) out = res;
      }
    } catch (err) {
      window.parent.postMessage({ type: 'omt:scenescript:result', id: m.id, value: m.value, error: String(err) }, '*');
      return;
    }
    window.parent.postMessage({ type: 'omt:scenescript:result', id: m.id, value: out }, '*');
  });
  window.parent.postMessage({ type: 'omt:scenescript:ready' }, '*');
})();
</script></body></html>`;
}

/**
 * Isolated `null`-origin iframe bridge for SceneScript subset execution.
 */
export class SceneScriptSandbox {
  private iframe: HTMLIFrameElement | null = null;
  private ready = false;
  private seq = 0;
  private pending = new Map<number, (res: SceneScriptTickResult) => void>();

  constructor(source: string) {
    const diag = analyzeSceneScript(source);
    if (!diag.safe) {
      throw new Error(
        `Blocked unsafe SceneScript tokens: ${diag.blockedTokens.join(', ') || 'size limit'}`,
      );
    }
    if (typeof document === 'undefined') return;

    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts'); // strictly null-origin, NO allow-same-origin
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.display = 'none';
    iframe.srcdoc = buildSceneScriptSandboxHtml(source);
    this.iframe = iframe;
    window.addEventListener('message', this.onMessage);
    document.body.appendChild(iframe);
  }

  private onMessage = (ev: MessageEvent) => {
    if (ev.source !== this.iframe?.contentWindow) return;
    const data = ev.data as Record<string, unknown> | null;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'omt:scenescript:ready') {
      this.ready = true;
    } else if (data.type === 'omt:scenescript:result' && typeof data.id === 'number') {
      const resolve = this.pending.get(data.id);
      if (resolve) {
        this.pending.delete(data.id);
        resolve({
          value: typeof data.value === 'number' ? data.value : 0,
          error: typeof data.error === 'string' ? data.error : undefined,
        });
      }
    }
  };

  tick(input: SceneScriptTickInput): Promise<SceneScriptTickResult> {
    const win = this.iframe?.contentWindow;
    if (!win || !this.ready) {
      return Promise.resolve({ value: input.value });
    }
    const id = ++this.seq;
    return new Promise((resolve) => {
      this.pending.set(id, resolve);
      win.postMessage({ type: 'omt:scenescript:tick', id, ...input }, '*');
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          resolve({ value: input.value });
        }
      }, 100);
    });
  }

  dispose(): void {
    window.removeEventListener('message', this.onMessage);
    this.pending.clear();
    this.iframe?.remove();
    this.iframe = null;
    this.ready = false;
  }
}
