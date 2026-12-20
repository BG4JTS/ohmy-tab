import { CornersOut } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { WeDynamicLayer } from '@/components/WeDynamicLayer';
import { withBase } from '@/config/site-config';
import { useReveal } from '@/hooks/useReveal';
import type { SiteLocale } from '@/i18n/copy';

interface WallpaperSectionProps {
  locale: SiteLocale;
  onOpenShowcase: () => void;
}

const WE_SCENES = [
  {
    id: 'live-recording',
    index: '01',
    type: 'video' as const,
    videoSrc: 'media/we-demo.mp4',
    posterSrc: 'media/we-demo-poster.jpg',
    variant: 'aurora' as const,
    titleZh: '实机录屏 · Wallpaper Engine 原生动态壁纸运行效果',
    titleEn: 'Live Capture · Native Wallpaper Engine Running in OhMyTab',
    meta: 'Real Desktop Recording · WebGL2 60fps · Local OPFS · 0% GPU on Hide',
  },
  {
    id: 'mist',
    index: '02',
    type: 'image' as const,
    frame: 'frames/paradigm-zen-mist.jpg',
    variant: 'mist' as const,
    titleZh: '晨雾杉林 · 浅色 Zen Bento 磨砂折光与昼夜双绑定',
    titleEn: 'Mist Ridge · Light Zen Bento Refraction & Mode Linking',
    meta: 'Light/Dark Mode Binding · 14px Backdrop Refraction · Local OPFS',
  },
  {
    id: 'basalt',
    index: '03',
    type: 'image' as const,
    frame: 'frames/paradigm-m3-basalt.jpg',
    variant: 'twilight' as const,
    titleZh: '玄武岩海崖 · WE 壁纸实时 QuantizerCelebi 赤陶取色',
    titleEn: 'Basalt Cliffs · Live Wallpaper QuantizerCelebi Terracotta',
    meta: 'QuantizerCelebi · HCT Auto-Seed · Pointer Parallax · BGM FFT',
  },
] as const;

const WE_PUNCHLINES = [
  {
    metric: '.pkg',
    labelZh: 'WE 原生 2D 场景流式解包',
    labelEn: 'Native WE .pkg 2D scenes',
  },
  {
    metric: '12',
    labelZh: 'WebGL2 GLSL 着色器 & 粒子',
    labelEn: 'GLSL shaders & 2D particles',
  },
  {
    metric: '0% GPU',
    labelZh: '切离标签页瞬间自动休眠',
    labelEn: 'Instant suspend when hidden',
  },
  {
    metric: '0 后台',
    labelZh: '不装桌面客户端、零常驻进程',
    labelEn: 'Zero resident desktop daemon',
  },
] as const;

const WE_ARCHITECTURE_ZH = [
  {
    code: '01',
    title: 'PKGV 流式解包 → OPFS',
    lead: '拖入即跑，不爆内存。',
    highlight: 'PKGV 流式解包至本地 OPFS',
    rest: '，自动拦截可执行文件，下次开新标签毫秒级冷恢复。',
  },
  {
    code: '02',
    title: 'TEX 全格式 GPU 解码',
    lead: '原画质直传显存。',
    highlight: 'TEXV/TEXI/TEXB/TEXS 与 S3TC/BC7',
    rest: '、内嵌 MP4/WebP 及多帧精灵图全部原生解码。',
  },
  {
    code: '03',
    title: '12 种 GLSL + 2D 粒子',
    lead: '水波、飘叶、光束、音频律动。',
    highlight: 'WebGL2 60fps 硬件渲染',
    rest: '，支持鼠标视差与 BGM FFT 频谱联动。',
  },
  {
    code: '04',
    title: 'WE Web / 4K 视频沙箱',
    lead: '安全隔离，参数可调。',
    highlight: 'Null-Origin MV3 沙箱',
    rest: '运行 Web/视频包，自动解析 project.json 生成实时滑块。',
  },
  {
    code: '05',
    title: '7 大壁纸源 & 昼夜双绑定',
    lead: '深浅模式各配一套壁纸。',
    highlight: '系统切换自动联动 M3 取色',
    rest: '，同时内置 7 套生成式画布与 Bing / Unsplash / Wallhaven。',
  },
  {
    code: '06',
    title: '切后台 0% GPU 休眠',
    lead: '看时鲜活，离开归零。',
    highlight: 'visibilitychange 自动冻结渲染循环',
    rest: '，点右上角或长按 Space 即刻隐藏全部 UI 赏图。',
  },
] as const;

const WE_ARCHITECTURE_EN = [
  {
    code: '01',
    title: 'PKGV Streaming → OPFS',
    lead: 'Drop in, zero RAM spikes.',
    highlight: 'Stream-unpacks PKGV into local OPFS',
    rest: ' with executable blocking and instant cold restore.',
  },
  {
    code: '02',
    title: 'Hardware TEX Decoder',
    lead: 'Native GPU texture upload.',
    highlight: 'TEXV/TEXI/TEXB/TEXS, S3TC & BC7',
    rest: ', embedded MP4/WebP, and multi-frame sprite sheets.',
  },
  {
    code: '03',
    title: '12 GLSL Shaders + Particles',
    lead: 'Ripples, foliage, godrays, audio.',
    highlight: '60fps WebGL2 hardware rendering',
    rest: ' with pointer parallax and BGM FFT spectrum reactivity.',
  },
  {
    code: '04',
    title: 'WE Web & 4K Video Sandbox',
    lead: 'Isolated and live-tunable.',
    highlight: 'Null-Origin MV3 sandbox',
    rest: ' auto-generates live property sliders straight from project.json.',
  },
  {
    code: '05',
    title: '7 Sources & Mode Linking',
    lead: 'Independent Light / Dark scenes.',
    highlight: 'Auto-syncs Material You M3 seed',
    rest: ', plus 7 procedural canvases and Bing / Unsplash / Wallhaven.',
  },
  {
    code: '06',
    title: '0% GPU When Hidden',
    lead: 'Alive on focus, zero at rest.',
    highlight: 'Instant visibilitychange suspend',
    rest: ' — click Fullscreen or hold Space anytime for Showcase Mode.',
  },
] as const;

export function WallpaperSection({ locale, onOpenShowcase }: WallpaperSectionProps) {
  const topReveal = useReveal(0.12);
  const specReveal = useReveal(0.12);
  const [sceneIdx, setSceneIdx] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    const stage = stageRef.current;
    if (!video || !stage) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      video.pause();
      return;
    }

    let inView = true;

    const syncPlay = () => {
      if (sceneIdx === 0 && inView && document.visibilityState === 'visible') {
        void video.play().catch(() => {});
      } else {
        video.pause();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        inView = Boolean(entries[0]?.isIntersecting);
        syncPlay();
      },
      { threshold: 0.15 },
    );

    observer.observe(stage);
    document.addEventListener('visibilitychange', syncPlay);
    syncPlay();

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', syncPlay);
    };
  }, [sceneIdx]);

  const activeScene = WE_SCENES[sceneIdx] ?? WE_SCENES[0];
  const rows = locale === 'zh' ? WE_ARCHITECTURE_ZH : WE_ARCHITECTURE_EN;

  return (
    <section
      id="wallpapers"
      className="scroll-mt-16 mx-auto max-w-[1600px] px-5 py-24 sm:px-8 sm:py-36 lg:px-12 lg:py-44"
    >
      {/* Monumental WE Pillar Header */}
      <div ref={topReveal.ref} data-visible={topReveal.visible} className="reveal">
        <div
          className="type-giant-stat font-medium select-none"
          style={{ color: 'var(--ink)' }}
        >
          {locale === 'zh' ? 'WE 动态壁纸' : 'WALLPAPER ENGINE'}
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2
              className="text-2xl font-medium leading-[1.2] tracking-[-0.03em] sm:text-4xl"
              style={{ color: 'var(--ink)' }}
            >
              {locale === 'zh' ? (
                <>
                  把{' '}
                  <span className="key-sweep key-sweep-accent">Wallpaper Engine</span>{' '}
                  装进浏览器，切后台{' '}
                  <span className="key-sweep key-sweep-d1">0% GPU</span>。
                </>
              ) : (
                <>
                  Native{' '}
                  <span className="key-sweep key-sweep-accent">Wallpaper Engine</span>{' '}
                  in your browser.{' '}
                  <span className="key-sweep key-sweep-d1">0% GPU</span> when hidden.
                </>
              )}
            </h2>
          </div>
          <div className="lg:col-span-6">
            <p
              className="text-sm leading-relaxed sm:text-base"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {locale === 'zh' ? (
                <>
                  <span className="key-sweep">不装客户端、零常驻后台</span>——直接导入{' '}
                  <span className="key-sweep key-sweep-d1">.pkg / Web / 4K 视频</span>{' '}
                  动态壁纸，以 WebGL2 60fps 本地运行，并联动 M3 实时取色。
                </>
              ) : (
                <>
                  <span className="key-sweep">Zero resident daemon</span> — import{' '}
                  <span className="key-sweep key-sweep-d1">.pkg, Web, or 4K video</span>{' '}
                  packs straight into local OPFS with live Material You M3 palette sync.
                </>
              )}
            </p>
          </div>
        </div>

        {/* 1-Glance Scannable 4-Metric Kinetic Bar */}
        <div className="rule mt-12 grid grid-cols-2 gap-6 border-y py-7 lg:grid-cols-4">
          {WE_PUNCHLINES.map((p, idx) => (
            <div
              key={p.metric}
              className="punch-item"
              style={{ transitionDelay: `${idx * 90}ms` }}
            >
              <div
                className="mono text-2xl font-medium tracking-tight sm:text-3xl"
                style={{ color: idx === 2 ? 'var(--accent)' : 'var(--ink)' }}
              >
                {p.metric}
              </div>
              <div
                className="mt-1.5 text-xs sm:text-sm"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {locale === 'zh' ? p.labelZh : p.labelEn}
              </div>
            </div>
          ))}
        </div>

        {/* Interactive 3-Scene WE Showcase Stage */}
        <div ref={stageRef} className="mt-12">
          <div className="cinema-plate relative aspect-[16/9] w-full overflow-hidden bg-[#080a0d]">
            <video
              ref={videoRef}
              src={withBase('media/we-demo.mp4')}
              poster={withBase('media/we-demo-poster.jpg')}
              muted
              loop
              playsInline
              preload="metadata"
              className="crossfade-plate absolute inset-0 h-full w-full object-cover"
              style={{
                opacity: sceneIdx === 0 ? 1 : 0,
                pointerEvents: sceneIdx === 0 ? 'auto' : 'none',
              }}
            />

            {WE_SCENES.map((sc, i) => {
              if (sc.type !== 'image') return null;
              return (
                <img
                  key={sc.id}
                  src={withBase(sc.frame)}
                  alt={locale === 'zh' ? sc.titleZh : sc.titleEn}
                  loading="lazy"
                  className="crossfade-plate absolute inset-0 h-full w-full object-cover"
                  style={{
                    opacity: sceneIdx === i ? 1 : 0,
                    transform: sceneIdx === i ? 'scale(1)' : 'scale(1.015)',
                  }}
                />
              );
            })}

            {sceneIdx > 0 && (
              <WeDynamicLayer
                variant={activeScene.variant}
                className="absolute inset-0 z-10"
              />
            )}

            <div className="absolute right-4 bottom-4 z-20 flex items-center gap-3">
              <button
                type="button"
                onClick={onOpenShowcase}
                className="mono inline-flex cursor-pointer items-center gap-2 border px-4 py-2 text-xs font-medium transition-colors hover:bg-white hover:text-[#040506]"
                style={{
                  backgroundColor: 'rgba(4, 5, 6, 0.72)',
                  borderColor: 'rgba(243, 243, 239, 0.36)',
                  color: 'var(--ink)',
                  backdropFilter: 'blur(12px)',
                }}
              >
                <CornersOut size={14} weight="bold" />
                <span>
                  {locale === 'zh'
                    ? '沉浸全屏体验 Showcase'
                    : 'Enter Fullscreen Showcase'}
                </span>
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            {WE_SCENES.map((sc, i) => {
              const active = sceneIdx === i;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSceneIdx(i)}
                  className="cursor-pointer pt-4 text-left transition-opacity"
                  style={{
                    borderTop: active
                      ? '1px solid var(--ink)'
                      : '1px solid var(--hairline)',
                    opacity: active ? 1 : 0.45,
                  }}
                >
                  <div className="flex items-baseline gap-3">
                    <span className="mono text-xs" style={{ color: 'var(--accent)' }}>
                      {sc.index}
                    </span>
                    <span
                      className="text-sm font-medium"
                      style={{ color: 'var(--ink)' }}
                    >
                      {locale === 'zh' ? sc.titleZh : sc.titleEn}
                    </span>
                  </div>
                  <div
                    className="mono mt-1.5 text-[11px]"
                    style={{ color: 'var(--ink-dim)' }}
                  >
                    {sc.meta}
                  </div>
                </button>
              );
            })}
          </div>

          <p
            className="mono mt-5 text-[11px] leading-relaxed"
            style={{ color: 'var(--ink-dim)' }}
          >
            {locale === 'zh'
              ? '* 展示画面中的壁纸素材仅用于演示动态壁纸引擎与主题取色效果，不代表本项目对壁纸内容拥有任何版权；OhMyTab 扩展安装包不包含任何第三方版权壁纸，请使用你合法获取的本地素材。'
              : '* Wallpapers shown in demos are for rendering and theming showcase only. OhMyTab claims no copyright over third-party wallpaper artwork and bundles no copyrighted wallpapers in the extension.'}
          </p>
        </div>
      </div>

      {/* Crisp Spotlight 6-Layer Architecture Matrix (Hover Illuminates & Dims Siblings) */}
      <div
        ref={specReveal.ref}
        data-visible={specReveal.visible}
        className="reveal mt-20"
      >
        <dl className="spotlight-list rule m-0 border-t">
          {rows.map((row) => (
            <div
              key={row.code}
              className="spotlight-item rule grid grid-cols-1 gap-2 border-b py-6 md:grid-cols-12 md:items-baseline md:gap-6"
            >
              <span
                className="mono hidden text-xs md:col-span-1 md:block"
                style={{ color: 'var(--ink-dim)' }}
              >
                {row.code}
              </span>
              <dt className="md:col-span-4">
                <span className="text-base font-medium" style={{ color: 'var(--ink)' }}>
                  {row.title}
                </span>
                <span className="ml-3 text-xs" style={{ color: 'var(--accent)' }}>
                  {row.lead}
                </span>
              </dt>
              <dd
                className="m-0 text-sm leading-relaxed md:col-span-7"
                style={{ color: 'var(--ink-secondary)' }}
              >
                <span className="key-sweep">{row.highlight}</span>
                {row.rest}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
