import { buildMaterialYouM3Tokens } from '@omt/themes/m3-engine';
import { buildTerminalMonoTokens, buildZenBentoTokens } from '@omt/themes/presets';
import type {
  FontFamilyPreference,
  M3Variant,
  ResolvedColorMode,
  ThemeParadigm,
} from '@omt/themes/types';
import {
  ArrowRight,
  Check,
  CheckSquare,
  MagnifyingGlass,
  NotePencil,
  SlidersHorizontal,
  Sparkle,
} from '@phosphor-icons/react';
import { type CSSProperties, useMemo, useState } from 'react';
import { withBase } from '@/config/site-config';
import { useReveal } from '@/hooks/useReveal';
import { COPY, type SiteLocale } from '@/i18n/copy';

interface LiveStudioSectionProps {
  locale: SiteLocale;
}

const STUDIO_SEEDS = [
  '#2f6f5e',
  '#2563eb',
  '#c25738',
  '#b45309',
  '#be123c',
  '#475569',
] as const;

const STUDIO_WALLPAPERS = [
  {
    id: 'alpine',
    labelZh: '极光雪山',
    labelEn: 'Alpine WE',
    file: 'frames/wp-alpine-aurora.jpg',
    seed: '#2f6f5e',
    mode: 'dark' as const,
  },
  {
    id: 'mist',
    labelZh: '晨雾杉林',
    labelEn: 'Mist Dawn',
    file: 'frames/wp-mist-dawn.jpg',
    seed: '#2f6f5e',
    mode: 'light' as const,
  },
  {
    id: 'basalt',
    labelZh: '玄武岩崖',
    labelEn: 'Basalt Cliff',
    file: 'frames/wp-basalt-twilight.jpg',
    seed: '#c25738',
    mode: 'dark' as const,
  },
  {
    id: 'none',
    labelZh: '纯粹色底',
    labelEn: 'Pure Tone',
    file: null,
    seed: '#2563eb',
    mode: 'dark' as const,
  },
] as const;

const M3_VARIANTS: readonly {
  id: M3Variant;
  label: string;
  noteZh: string;
  noteEn: string;
}[] = [
  {
    id: 'tonal-spot',
    label: 'Tonal Spot',
    noteZh: 'Android M3 均衡默认风格',
    noteEn: 'Balanced M3 default',
  },
  {
    id: 'expressive',
    label: 'Expressive',
    noteZh: '富有表现力的跳跃第三色调',
    noteEn: 'Playful shifted tertiary',
  },
  {
    id: 'vibrant',
    label: 'Vibrant',
    noteZh: '高饱和鲜明动态强调色',
    noteEn: 'High-chroma dynamic accents',
  },
  {
    id: 'monochrome',
    label: 'Monochrome',
    noteZh: '纯粹建筑感灰度极简',
    noteEn: 'Pure architectural grayscale',
  },
];

const QUICK_LINKS = [
  { ch: 'G', name: 'GitHub' },
  { ch: 'M', name: 'MDN' },
  { ch: 'M', name: 'Material 3' },
  { ch: 'T', name: 'TypeScript' },
  { ch: 'W', name: 'WXT' },
  { ch: 'H', name: 'HN' },
] as const;

export function LiveStudioSection({ locale }: LiveStudioSectionProps) {
  const t = COPY[locale].studio;
  const reveal = useReveal(0.12);

  const [paradigm, setParadigm] = useState<ThemeParadigm>('material-you-m3');
  const [mode, setMode] = useState<ResolvedColorMode>('dark');
  const [seedColor, setSeedColor] = useState<string>('#2f6f5e');
  const [m3Variant, setM3Variant] = useState<M3Variant>('tonal-spot');
  const [fontFamily, setFontFamily] = useState<FontFamilyPreference>('sans');
  const [wallpaperId, setWallpaperId] = useState<string>('alpine');
  const [omniQuery, setOmniQuery] = useState('');
  const [omniOutput, setOmniOutput] = useState<string | null>(null);

  const handleOmniChange = (val: string) => {
    setOmniQuery(val);
    const trimmed = val.trim();
    if (trimmed.startsWith('=')) {
      const expr = trimmed.slice(1).trim();
      if (expr && /^[0-9+\-*/().\s]+$/.test(expr)) {
        try {
          const res = Function(`"use strict"; return (${expr});`)();
          if (typeof res === 'number' && Number.isFinite(res)) {
            setOmniOutput(`= ${Number.isInteger(res) ? res : res.toFixed(2)}`);
            return;
          }
        } catch {
          // ignore partial formulas
        }
      }
      setOmniOutput(null);
      return;
    }
    setOmniOutput(null);
  };

  const handleOmniSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = omniQuery.trim().toLowerCase();
    if (cmd === '> zen' || cmd === 'zen') {
      setParadigm('zen-bento');
      setOmniOutput('→ Zen Bento');
      return;
    }
    if (cmd === '> m3' || cmd === 'm3') {
      setParadigm('material-you-m3');
      setOmniOutput('→ Material You M3');
      return;
    }
    if (cmd === '> mono' || cmd === 'mono') {
      setParadigm('terminal-mono');
      setOmniOutput('→ Terminal Mono');
      return;
    }
    if (cmd === '> dark') {
      setMode('dark');
      setOmniOutput('→ Dark');
      return;
    }
    if (cmd === '> light') {
      setMode('light');
      setOmniOutput('→ Light');
      return;
    }
    if (cmd && !cmd.startsWith('=')) {
      setOmniOutput(
        locale === 'zh' ? '试试 = 1000/60 或 > mono' : 'Try = 1000/60 or > mono',
      );
    }
  };

  const activeWallpaper =
    STUDIO_WALLPAPERS.find((w) => w.id === wallpaperId) ?? STUDIO_WALLPAPERS[0];

  const tokens = useMemo(() => {
    if (paradigm === 'material-you-m3') {
      return buildMaterialYouM3Tokens(seedColor, mode, m3Variant, fontFamily);
    }
    if (paradigm === 'terminal-mono') {
      return buildTerminalMonoTokens(seedColor, mode, fontFamily);
    }
    return buildZenBentoTokens(seedColor, mode, fontFamily);
  }, [paradigm, mode, seedColor, m3Variant, fontFamily]);

  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  return (
    <section
      id="studio"
      className="scroll-mt-16 mx-auto max-w-[1600px] px-5 py-24 sm:px-8 sm:py-36 lg:px-12 lg:py-44"
    >
      <div ref={reveal.ref} data-visible={reveal.visible} className="reveal">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <h2
              className="text-3xl font-medium leading-[1.14] tracking-[-0.035em] sm:text-5xl lg:text-[56px]"
              style={{ color: 'var(--ink)' }}
            >
              {locale === 'zh' ? (
                <>
                  把插件真正的{' '}
                  <span className="key-sweep key-sweep-accent">主题工坊</span>
                  ，直接搬到这里。
                </>
              ) : (
                <>
                  The real{' '}
                  <span className="key-sweep key-sweep-accent">Theme Studio</span>,
                  running live right here.
                </>
              )}
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p
              className="text-sm leading-relaxed sm:text-base"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {locale === 'zh' ? (
                <>
                  右侧直接运行扩展源码中的{' '}
                  <span className="key-sweep">同一套 HCT 色彩引擎</span>
                  ——点按壁纸、范式或色种，左侧画布与 OmniBar{' '}
                  <span className="key-sweep key-sweep-d1">实时响应</span>。
                </>
              ) : (
                <>
                  Powered directly by the{' '}
                  <span className="key-sweep">exact HCT color engine</span> from the
                  extension source — switch anything and watch the canvas{' '}
                  <span className="key-sweep key-sweep-d1">respond live</span>.
                </>
              )}
            </p>
          </div>
        </div>

        {/* REAL Scoped OhMyTab Viewport (with Live Scenic Wallpaper!) + REAL Theme Studio Sidebar */}
        <div
          className="cinema-plate mt-14 grid grid-cols-1 overflow-hidden lg:grid-cols-12"
          style={
            {
              ...tokens,
              backgroundColor: 'var(--omt-bg)',
              backgroundImage: 'var(--omt-bg-accent)',
              color: 'var(--omt-on-surface)',
              fontFamily: 'var(--omt-font-family)',
              transition:
                'background-color var(--omt-duration) var(--omt-ease), color var(--omt-duration) var(--omt-ease)',
            } as CSSProperties
          }
        >
          {/* Left 8 Columns: Live OhMyTab Desktop Surface Over Scenic WE Wallpapers */}
          <div className="relative flex min-h-[500px] flex-col items-center justify-center overflow-hidden px-6 py-12 sm:px-10 lg:col-span-8 lg:min-h-[680px]">
            {activeWallpaper.file && (
              <>
                <img
                  src={withBase(activeWallpaper.file)}
                  alt=""
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundColor:
                      mode === 'dark'
                        ? 'rgba(4, 6, 8, 0.34)'
                        : 'rgba(244, 246, 247, 0.16)',
                  }}
                />
              </>
            )}

            {paradigm === 'terminal-mono' && !activeWallpaper.file && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage:
                    'linear-gradient(var(--omt-outline-variant) 1px, transparent 1px), linear-gradient(90deg, var(--omt-outline-variant) 1px, transparent 1px)',
                  backgroundSize: '40px 40px',
                  opacity: 0.35,
                }}
              />
            )}

            <div className="relative z-10 flex w-full max-w-[660px] flex-col items-center">
              <div
                className="text-5xl font-light tracking-tight sm:text-6xl"
                style={{
                  color: activeWallpaper.file
                    ? mode === 'dark'
                      ? '#f5f7f8'
                      : '#141a1d'
                    : 'var(--omt-on-bg)',
                  fontVariantNumeric: 'tabular-nums',
                  textShadow: activeWallpaper.file
                    ? mode === 'dark'
                      ? '0 4px 24px rgba(0,0,0,0.45)'
                      : '0 2px 16px rgba(255,255,255,0.45)'
                    : 'none',
                }}
              >
                {timeStr}
              </div>
              <div
                className="mt-1.5 text-xs"
                style={{
                  color: activeWallpaper.file
                    ? mode === 'dark'
                      ? 'rgba(245,247,248,0.82)'
                      : 'rgba(20,26,29,0.82)'
                    : 'var(--omt-on-surface-variant)',
                }}
              >
                OhMyTab · {paradigm} · {seedColor}
              </div>

              {/* Real Interactive OmniBar Surface */}
              <form
                onSubmit={handleOmniSubmit}
                className="mt-6 flex w-full max-w-[520px] items-center gap-3 px-3.5 py-2.5"
                style={{
                  backgroundColor: 'var(--omt-surface)',
                  border:
                    'var(--omt-card-border-width, 1px) solid var(--omt-outline-variant)',
                  borderRadius: 'var(--omt-radius-pill)',
                  backdropFilter: 'blur(var(--omt-surface-blur))',
                  boxShadow: 'var(--omt-card-inset-highlight)',
                  transition: 'all var(--omt-duration) var(--omt-ease)',
                }}
              >
                <span
                  className="inline-flex shrink-0 items-center gap-1.5 px-2.5 py-1 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--omt-primary-container)',
                    color: 'var(--omt-on-primary-container)',
                    borderRadius: 'var(--omt-radius-pill)',
                  }}
                >
                  <MagnifyingGlass size={12} />
                  <span>Google</span>
                </span>
                <input
                  type="text"
                  value={omniQuery}
                  onChange={(e) => handleOmniChange(e.target.value)}
                  placeholder={t.omniPlaceholder}
                  aria-label="Live OmniBar"
                  className="min-w-0 flex-1 bg-transparent text-xs outline-none sm:text-sm"
                  style={{ color: 'var(--omt-on-surface)' }}
                />
                {omniOutput && (
                  <span
                    className="mono shrink-0 px-2 py-0.5 text-[11px] font-medium"
                    style={{
                      backgroundColor: 'var(--omt-primary)',
                      color: 'var(--omt-on-primary)',
                      borderRadius: 'var(--omt-radius-pill)',
                    }}
                  >
                    {omniOutput}
                  </span>
                )}
                <button
                  type="submit"
                  aria-label="Run OmniBar command"
                  className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center"
                  style={{
                    backgroundColor: 'var(--omt-surface-high)',
                    color: 'var(--omt-on-surface)',
                    borderRadius: 'var(--omt-radius-pill)',
                  }}
                >
                  <ArrowRight size={13} />
                </button>
              </form>

              {/* Discoverable 1-Click OmniBar Quick Commands */}
              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-[11px]">
                <span
                  className="mono opacity-75"
                  style={{
                    color: activeWallpaper.file
                      ? mode === 'dark'
                        ? '#e5e7eb'
                        : '#1f2937'
                      : 'var(--omt-on-surface-variant)',
                  }}
                >
                  {locale === 'zh' ? '点按直试:' : 'Try live:'}
                </span>
                {(['= 1000/60', '> mono', '> zen', '> light'] as const).map(
                  (presetCmd) => (
                    <button
                      key={presetCmd}
                      type="button"
                      onClick={() => {
                        setOmniQuery(presetCmd);
                        if (presetCmd === '= 1000/60') {
                          setOmniOutput('= 16.67');
                        } else if (presetCmd === '> mono') {
                          setParadigm('terminal-mono');
                          setOmniOutput('→ Terminal Mono');
                        } else if (presetCmd === '> zen') {
                          setParadigm('zen-bento');
                          setOmniOutput('→ Zen Bento');
                        } else if (presetCmd === '> light') {
                          setMode('light');
                          setOmniOutput('→ Light');
                        }
                      }}
                      className="mono cursor-pointer border px-2 py-0.5 transition-opacity hover:opacity-100"
                      style={{
                        backgroundColor: 'var(--omt-surface)',
                        borderColor: 'var(--omt-outline-variant)',
                        color: 'var(--omt-on-surface)',
                        borderRadius: 'var(--omt-radius-control)',
                      }}
                    >
                      {presetCmd}
                    </button>
                  ),
                )}
              </div>

              {/* Real QuickLinks Row */}
              <div className="mt-7 grid w-full max-w-[560px] grid-cols-3 gap-4 sm:grid-cols-6">
                {QUICK_LINKS.map((item, idx) => {
                  const bg =
                    idx % 3 === 0
                      ? 'var(--omt-primary-container)'
                      : idx % 3 === 1
                        ? 'var(--omt-secondary-container)'
                        : 'var(--omt-tertiary-container)';
                  const fg =
                    idx % 3 === 0
                      ? 'var(--omt-on-primary-container)'
                      : idx % 3 === 1
                        ? 'var(--omt-on-secondary-container)'
                        : 'var(--omt-on-tertiary-container)';
                  return (
                    <div key={item.name} className="flex flex-col items-center gap-1.5">
                      <div
                        className="flex h-12 w-12 items-center justify-center text-sm font-semibold"
                        style={{
                          backgroundColor: bg,
                          color: fg,
                          border:
                            paradigm === 'terminal-mono'
                              ? '1px solid var(--omt-outline)'
                              : '1px solid var(--omt-outline-variant)',
                          borderRadius: 'var(--omt-radius-app-icon)',
                          transition: 'all var(--omt-duration) var(--omt-ease)',
                        }}
                      >
                        {item.ch}
                      </div>
                      <span
                        className="text-[11px]"
                        style={{
                          color: activeWallpaper.file
                            ? mode === 'dark'
                              ? '#f3f4f6'
                              : '#111618'
                            : 'var(--omt-on-surface-variant)',
                        }}
                      >
                        {item.name}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Real Bento Pair */}
              <div className="mt-7 grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
                <div
                  className="p-4"
                  style={{
                    backgroundColor: 'var(--omt-surface)',
                    border:
                      'var(--omt-card-border-width, 1px) solid var(--omt-outline-variant)',
                    borderRadius: 'var(--omt-radius-card)',
                    backdropFilter: 'blur(var(--omt-surface-blur))',
                    boxShadow: 'var(--omt-card-inset-highlight)',
                    transition: 'all var(--omt-duration) var(--omt-ease)',
                  }}
                >
                  <div className="flex items-center gap-2 text-xs font-medium">
                    <CheckSquare size={15} style={{ color: 'var(--omt-primary)' }} />
                    <span>{t.tasksTitle}</span>
                  </div>
                  <div
                    className="mt-3 px-3 py-2 text-xs"
                    style={{
                      backgroundColor: 'var(--omt-surface-low)',
                      border: '1px solid var(--omt-outline-variant)',
                      borderRadius: 'var(--omt-radius-control)',
                      color: 'var(--omt-on-surface-variant)',
                    }}
                  >
                    {t.tasksPlaceholder}
                  </div>
                </div>

                <div
                  className="p-4"
                  style={{
                    backgroundColor: 'var(--omt-surface)',
                    border:
                      'var(--omt-card-border-width, 1px) solid var(--omt-outline-variant)',
                    borderRadius: 'var(--omt-radius-card)',
                    backdropFilter: 'blur(var(--omt-surface-blur))',
                    boxShadow: 'var(--omt-card-inset-highlight)',
                    transition: 'all var(--omt-duration) var(--omt-ease)',
                  }}
                >
                  <div className="flex items-center gap-2 text-xs font-medium">
                    <NotePencil size={15} style={{ color: 'var(--omt-primary)' }} />
                    <span>{t.notesTitle}</span>
                  </div>
                  <p
                    className="mt-3 text-xs leading-relaxed"
                    style={{ color: 'var(--omt-on-surface-variant)' }}
                  >
                    {t.notesBody}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right 4 Columns: OhMyTab's REAL Theme Studio Sidebar */}
          <aside
            aria-label={t.drawerTitle}
            className="flex flex-col gap-5 border-t p-6 lg:col-span-4 lg:border-t-0 lg:border-l"
            style={{
              backgroundColor: 'var(--omt-surface-lowest)',
              borderColor: 'var(--omt-outline-variant)',
            }}
          >
            <div className="flex items-center gap-2">
              <SlidersHorizontal size={17} style={{ color: 'var(--omt-primary)' }} />
              <span className="text-sm font-semibold">{t.drawerTitle}</span>
            </div>

            {/* 0. Scenic WE Wallpaper Scene Selector (Syncs HCT Seed Live!) */}
            <div>
              <div
                className="mb-2 text-[11px] font-medium tracking-wider uppercase"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                {locale === 'zh'
                  ? '壁纸场景（联动 HCT 取色）'
                  : 'WALLPAPER SCENE (HCT SYNC)'}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {STUDIO_WALLPAPERS.map((wp) => {
                  const active = wallpaperId === wp.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => {
                        setWallpaperId(wp.id);
                        setSeedColor(wp.seed);
                        setMode(wp.mode);
                      }}
                      className="cursor-pointer px-2.5 py-2 text-left text-xs font-medium"
                      style={{
                        backgroundColor: active
                          ? 'var(--omt-primary-container)'
                          : 'var(--omt-surface-low)',
                        color: active
                          ? 'var(--omt-on-primary-container)'
                          : 'var(--omt-on-surface)',
                        border: active
                          ? '1px solid var(--omt-primary)'
                          : '1px solid var(--omt-outline-variant)',
                        borderRadius: 'var(--omt-radius-control)',
                      }}
                    >
                      {locale === 'zh' ? wp.labelZh : wp.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 1. Design Paradigm */}
            <div>
              <div
                className="mb-2 text-[11px] font-medium tracking-wider uppercase"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                {t.sectionParadigm}
              </div>
              <div className="space-y-2">
                {(
                  [
                    {
                      id: 'zen-bento',
                      title: 'Zen Bento',
                      subZh: '克制矿石中性色 · 1px 边线 · 16px 圆角',
                      subEn: 'Mineral neutrals · 1px edge · 16px radius',
                    },
                    {
                      id: 'material-you-m3',
                      title: 'Material You (M3)',
                      subZh: 'Google HCT 色调表面 · 28px 容器与全胶囊控件',
                      subEn: 'Google HCT tonal surfaces · 28px & full-pill',
                    },
                    {
                      id: 'terminal-mono',
                      title: 'Terminal Mono',
                      subZh: '高对比等宽极客网格 · 4px 锐利边角 · 零模糊',
                      subEn: 'High-contrast mono grid · 4px corners · 0 blur',
                    },
                  ] as const
                ).map((item) => {
                  const active = paradigm === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setParadigm(item.id)}
                      className="w-full cursor-pointer px-3.5 py-2.5 text-left"
                      style={{
                        backgroundColor: active
                          ? 'var(--omt-primary-container)'
                          : 'var(--omt-surface-low)',
                        color: active
                          ? 'var(--omt-on-primary-container)'
                          : 'var(--omt-on-surface)',
                        border: active
                          ? '1px solid var(--omt-primary)'
                          : '1px solid var(--omt-outline-variant)',
                        borderRadius: 'var(--omt-radius-control)',
                        transition: 'all var(--omt-duration) var(--omt-ease)',
                      }}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold">
                        {item.id === 'material-you-m3' && (
                          <Sparkle size={13} weight="fill" />
                        )}
                        <span>{item.title}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] opacity-80">
                        {locale === 'zh' ? item.subZh : item.subEn}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Color Mode */}
            <div>
              <div
                className="mb-2 text-[11px] font-medium tracking-wider uppercase"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                {t.sectionMode}
              </div>
              <div
                className="grid grid-cols-2 p-1"
                style={{
                  backgroundColor: 'var(--omt-surface-low)',
                  border: '1px solid var(--omt-outline-variant)',
                  borderRadius: 'var(--omt-radius-pill)',
                }}
              >
                {(['dark', 'light'] as const).map((m) => {
                  const active = mode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      className="cursor-pointer py-1.5 text-xs font-medium"
                      style={{
                        backgroundColor: active ? 'var(--omt-primary)' : 'transparent',
                        color: active
                          ? 'var(--omt-on-primary)'
                          : 'var(--omt-on-surface-variant)',
                        borderRadius: 'var(--omt-radius-pill)',
                      }}
                    >
                      {t.modes[m]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Seed Color */}
            <div>
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span
                  className="font-medium tracking-wider uppercase"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  {t.sectionSeed}
                </span>
                <span
                  className="mono"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  {seedColor}
                </span>
              </div>
              <div className="grid grid-cols-6 gap-2">
                {STUDIO_SEEDS.map((hex) => {
                  const active = seedColor === hex;
                  return (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setSeedColor(hex)}
                      aria-label={`Seed ${hex}`}
                      className="flex h-8 cursor-pointer items-center justify-center"
                      style={{
                        backgroundColor: hex,
                        borderRadius: 'var(--omt-radius-pill)',
                        outline: active ? '2px solid var(--omt-on-surface)' : 'none',
                        outlineOffset: '2px',
                      }}
                    >
                      {active && <Check size={14} weight="bold" color="#ffffff" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. M3 Dynamic Variant */}
            {paradigm === 'material-you-m3' && (
              <div>
                <div
                  className="mb-2 text-[11px] font-medium tracking-wider uppercase"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  {t.sectionVariant}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {M3_VARIANTS.map((v) => {
                    const active = m3Variant === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setM3Variant(v.id)}
                        className="cursor-pointer px-2.5 py-2 text-left"
                        style={{
                          backgroundColor: active
                            ? 'var(--omt-primary-container)'
                            : 'var(--omt-surface-low)',
                          color: active
                            ? 'var(--omt-on-primary-container)'
                            : 'var(--omt-on-surface)',
                          border: active
                            ? '1px solid var(--omt-primary)'
                            : '1px solid var(--omt-outline-variant)',
                          borderRadius: 'var(--omt-radius-control)',
                        }}
                      >
                        <div className="text-xs font-medium">{v.label}</div>
                        <div className="mt-0.5 truncate text-[10px] opacity-75">
                          {locale === 'zh' ? v.noteZh : v.noteEn}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 5. Typography */}
            <div>
              <div
                className="mb-2 text-[11px] font-medium tracking-wider uppercase"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                {t.sectionFont}
              </div>
              <div
                className="grid grid-cols-3 p-1"
                style={{
                  backgroundColor: 'var(--omt-surface-low)',
                  border: '1px solid var(--omt-outline-variant)',
                  borderRadius: 'var(--omt-radius-pill)',
                }}
              >
                {(['sans', 'serif', 'mono'] as const).map((f) => {
                  const active = fontFamily === f;
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFontFamily(f)}
                      className="cursor-pointer py-1.5 text-[11px] font-medium"
                      style={{
                        backgroundColor: active ? 'var(--omt-primary)' : 'transparent',
                        color: active
                          ? 'var(--omt-on-primary)'
                          : 'var(--omt-on-surface-variant)',
                        borderRadius: 'var(--omt-radius-pill)',
                      }}
                    >
                      {t.fonts[f]}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>

        {/* 3-Layer Progressive Style Studio — Open Architectural Columns */}
        <div className="rule mt-16 grid grid-cols-1 gap-10 border-t pt-10 md:grid-cols-3">
          {t.layers.map((layer) => (
            <div key={layer.code}>
              <div className="flex items-baseline gap-3">
                <span className="mono text-xs" style={{ color: 'var(--accent)' }}>
                  {layer.code}
                </span>
                <h3 className="text-base font-medium" style={{ color: 'var(--ink)' }}>
                  {layer.name}
                </h3>
              </div>
              <p
                className="mt-3 text-sm leading-relaxed"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {layer.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
