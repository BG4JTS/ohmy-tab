import { buildMaterialYouM3Tokens } from '@omt/themes/m3-engine';
import { buildTerminalMonoTokens, buildZenBentoTokens } from '@omt/themes/presets';
import type { ResolvedColorMode, ThemeParadigm } from '@omt/themes/types';
import { Check, Copy, DownloadSimple, Play } from '@phosphor-icons/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useReveal } from '@/hooks/useReveal';
import type { SiteLocale } from '@/i18n/copy';
import {
  buildPlaygroundSrcDoc,
  PLAYGROUND_SIZES,
  PLAYGROUND_TEMPLATES,
  type PlaygroundTileSize,
  wrapSingleFileWidgetJs,
} from './playground-templates';

interface WidgetPlaygroundSectionProps {
  locale: SiteLocale;
}

const PARADIGMS: readonly { id: ThemeParadigm; label: string }[] = [
  { id: 'zen-bento', label: 'Zen' },
  { id: 'material-you-m3', label: 'M3' },
  { id: 'terminal-mono', label: 'Mono' },
];

const SIZES: readonly PlaygroundTileSize[] = ['2x1', '2x2', '4x2', '4x3'];

export function WidgetPlaygroundSection({ locale }: WidgetPlaygroundSectionProps) {
  const reveal = useReveal(0.12);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const [templateId, setTemplateId] = useState(PLAYGROUND_TEMPLATES[0].id);
  const [paradigm, setParadigm] = useState<ThemeParadigm>('material-you-m3');
  const [mode, setMode] = useState<ResolvedColorMode>('dark');
  const [size, setSize] = useState<PlaygroundTileSize>('2x2');
  const [code, setCode] = useState(PLAYGROUND_TEMPLATES[0].code);
  const [appliedCode, setAppliedCode] = useState(PLAYGROUND_TEMPLATES[0].code);
  const [copied, setCopied] = useState(false);

  const activeTemplate =
    PLAYGROUND_TEMPLATES.find((tpl) => tpl.id === templateId) ??
    PLAYGROUND_TEMPLATES[0];

  const tokens = useMemo(() => {
    if (paradigm === 'material-you-m3') {
      return buildMaterialYouM3Tokens('#2f6f5e', mode, 'tonal-spot', 'sans');
    }
    if (paradigm === 'terminal-mono') {
      return buildTerminalMonoTokens('#22c55e', mode, 'mono');
    }
    return buildZenBentoTokens('#5e7b73', mode, 'sans');
  }, [paradigm, mode]);

  // Keep srcDoc keyed only on appliedCode so theme/size switches push live via postMessage.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const srcDoc = useMemo(
    () => buildPlaygroundSrcDoc(appliedCode, paradigm, mode, tokens, size),
    [appliedCode],
  );

  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage({ type: 'omt:theme', theme: { paradigm, mode, tokens } }, '*');
  }, [paradigm, mode, tokens]);

  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    const dims = PLAYGROUND_SIZES[size];
    win.postMessage({ type: 'omt:resize', size: { tileSize: size, ...dims } }, '*');
  }, [size]);

  const handleSelectTemplate = (id: string) => {
    const tpl = PLAYGROUND_TEMPLATES.find((item) => item.id === id);
    if (!tpl) return;
    setTemplateId(tpl.id);
    setSize(tpl.defaultSize);
    setCode(tpl.code);
    setAppliedCode(tpl.code);
  };

  const handleCopy = async () => {
    const wrapped = wrapSingleFileWidgetJs(activeTemplate, code, size);
    try {
      await navigator.clipboard?.writeText(wrapped);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts.
    }
  };

  const handleDownload = () => {
    const wrapped = wrapSingleFileWidgetJs(activeTemplate, code, size);
    const blob = new Blob([wrapped], { type: 'text/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${activeTemplate.id}.widget.js`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const dims = PLAYGROUND_SIZES[size];

  return (
    <section
      id="playground"
      className="scroll-mt-16 mx-auto max-w-[1600px] px-5 py-20 sm:px-8 sm:py-28 lg:px-12 lg:py-32"
    >
      <div ref={reveal.ref} data-visible={reveal.visible} className="reveal">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <div
              className="mono mb-3 text-xs tracking-[0.14em] uppercase"
              style={{ color: 'var(--accent)' }}
            >
              WIDGET PLAYGROUND · @OHMYTAB/WIDGET-SDK
            </div>
            <h2
              className="text-3xl font-medium leading-[1.15] tracking-[-0.035em] sm:text-4xl lg:text-5xl"
              style={{ color: 'var(--ink)' }}
            >
              {locale === 'zh'
                ? '免安装，在网页里实时试写小组件。'
                : 'Try building a widget right here.'}
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p
              className="text-sm leading-relaxed sm:text-base"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {locale === 'zh'
                ? '模拟真实的 omt:* 沙箱通信协议，切换三大范式 × 明暗模式实时预览，一键导出单文件 .js 直接拖入插件。'
                : 'Simulates the real omt:* sandbox bridge across Zen, M3 & Mono in Dark/Light mode — export a ready-to-import .js widget in one click.'}
            </p>
          </div>
        </div>

        <div className="cinema-plate mt-10 grid grid-cols-1 overflow-hidden lg:grid-cols-12">
          {/* Left: Template Selector + Code Editor */}
          <div
            className="flex flex-col border-b lg:col-span-6 lg:border-r lg:border-b-0"
            style={{
              borderColor: 'var(--hairline)',
              backgroundColor: 'rgba(9,11,14,0.9)',
            }}
          >
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <div className="flex flex-wrap items-center gap-1.5">
                {PLAYGROUND_TEMPLATES.map((tpl) => {
                  const active = tpl.id === templateId;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleSelectTemplate(tpl.id)}
                      className="mono cursor-pointer border px-2.5 py-1 text-[11px] transition-colors"
                      style={{
                        borderColor: active ? 'var(--accent)' : 'var(--hairline)',
                        color: active ? 'var(--accent)' : 'var(--ink-secondary)',
                        backgroundColor: active
                          ? 'rgba(var(--accent-rgb), 0.1)'
                          : 'transparent',
                      }}
                    >
                      {locale === 'zh' ? tpl.nameZh : tpl.nameEn}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setAppliedCode(code)}
                className="mono inline-flex cursor-pointer items-center gap-1.5 border px-2.5 py-1 text-[11px] font-medium"
                style={{
                  borderColor: 'var(--accent)',
                  color: '#06100d',
                  backgroundColor: 'var(--accent)',
                }}
              >
                <Play size={11} weight="fill" />
                {locale === 'zh' ? '运行预览' : 'Run'}
              </button>
            </div>

            <textarea
              aria-label={
                locale === 'zh' ? 'Widget JS 代码编辑器' : 'Widget JS code editor'
              }
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              rows={16}
              className="mono min-h-[340px] w-full flex-1 resize-none bg-transparent p-4 text-xs leading-relaxed outline-none"
              style={{ color: 'var(--ink)' }}
            />

            <div
              className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <span className="mono text-[11px]" style={{ color: 'var(--ink-dim)' }}>
                {'// ==OhMyTabWidget== · Null-Origin Sandbox'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="mono inline-flex cursor-pointer items-center gap-1.5 border px-2.5 py-1 text-[11px]"
                  style={{ borderColor: 'var(--hairline)', color: 'var(--ink)' }}
                >
                  {copied ? <Check size={12} /> : <Copy size={12} />}
                  {copied
                    ? locale === 'zh'
                      ? '已复制'
                      : 'Copied'
                    : locale === 'zh'
                      ? '复制 .js'
                      : 'Copy .js'}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="mono inline-flex cursor-pointer items-center gap-1.5 border px-2.5 py-1 text-[11px]"
                  style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}
                >
                  <DownloadSimple size={12} />
                  {locale === 'zh' ? '导出 .js' : 'Export .js'}
                </button>
              </div>
            </div>
          </div>

          {/* Right: Live Theme Controls + Sandboxed Iframe Preview */}
          <div
            className="flex flex-col lg:col-span-6"
            style={{
              backgroundColor: tokens['--omt-bg'],
              backgroundImage: tokens['--omt-bg-accent'],
            }}
          >
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"
              style={{
                borderColor: tokens['--omt-outline-variant'],
                backgroundColor: tokens['--omt-surface-lowest'],
              }}
            >
              <div className="flex items-center gap-1">
                {PARADIGMS.map((p) => {
                  const active = paradigm === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setParadigm(p.id)}
                      className="mono cursor-pointer px-2.5 py-1 text-[11px] font-medium"
                      style={{
                        borderRadius: tokens['--omt-radius-pill'],
                        backgroundColor: active
                          ? tokens['--omt-primary']
                          : 'transparent',
                        color: active
                          ? tokens['--omt-on-primary']
                          : tokens['--omt-on-surface-variant'],
                      }}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMode((m) => (m === 'dark' ? 'light' : 'dark'))}
                  className="mono cursor-pointer border px-2.5 py-1 text-[11px]"
                  style={{
                    borderRadius: tokens['--omt-radius-pill'],
                    borderColor: tokens['--omt-outline-variant'],
                    color: tokens['--omt-on-surface'],
                  }}
                >
                  {mode === 'dark' ? 'Dark' : 'Light'}
                </button>
                <div className="flex items-center gap-1">
                  {SIZES.map((sz) => {
                    const active = size === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSize(sz)}
                        className="mono cursor-pointer px-2 py-0.5 text-[10px]"
                        style={{
                          borderRadius: tokens['--omt-radius-control'],
                          backgroundColor: active
                            ? tokens['--omt-primary-container']
                            : 'transparent',
                          color: active
                            ? tokens['--omt-on-primary-container']
                            : tokens['--omt-on-surface-variant'],
                        }}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex min-h-[360px] flex-1 items-center justify-center p-6">
              <div
                style={{
                  width: `${dims.width}px`,
                  height: `${dims.height}px`,
                  maxWidth: '100%',
                  borderRadius: tokens['--omt-radius-card'],
                  border: `1px solid ${tokens['--omt-outline-variant']}`,
                  overflow: 'hidden',
                  boxShadow:
                    mode === 'dark'
                      ? '0 24px 60px rgba(0,0,0,0.38)'
                      : '0 18px 40px rgba(15,23,42,0.12)',
                  transition:
                    'width 220ms ease, height 220ms ease, border-radius 220ms ease',
                }}
              >
                <iframe
                  ref={iframeRef}
                  title="OhMyTab Widget Playground Preview"
                  sandbox="allow-scripts"
                  srcDoc={srcDoc}
                  className="h-full w-full border-0"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
