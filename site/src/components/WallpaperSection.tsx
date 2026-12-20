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

const WE_ARCHITECTURE_ZH = [
  {
    code: '01',
    title: 'PKGV 流式解包器 · 本地 OPFS 持久化',
    spec: 'pkg-unpacker.ts · PKGV\\d{4} · Blob.slice · 可执行文件拦截',
    detail:
      '直接拖入 Steam 创意工坊下载的 Wallpaper Engine .pkg 2D 场景包，通过 Blob.slice 分片流式解包至本地 OPFS（/packs/<id>/），不占爆内存，下次开新标签毫秒级冷恢复。',
  },
  {
    code: '02',
    title: '全格式 TEX 纹理硬件解码引擎',
    spec: 'tex-decoder.ts · TEXV / TEXI / TEXB0001–0004 / TEXS0001–0003',
    detail:
      '完整支持内嵌 PNG / WebP / JPEG / GIF / MP4、S3TC DXT1/3/5 与 BC7 GPU 压缩纹理直传、RGBA/Float 原始格式以及多帧精灵图（Sprite Sheets）。',
  },
  {
    code: '03',
    title: '12 种原生 WebGL2 GLSL 特效 & 2D 粒子发射器',
    spec: 'waterripple · waterwaves · foliage · godrays · bloom · shake · scroll · blur · tint · pulse · blend · opacity',
    detail:
      '完整解析 scene.json → models/*.json → materials/*.json → *.tex 三级资产链，硬件加速渲染正交图层、12 种着色器特效、2D 粒子系统、鼠标视差与 BGM FFT 音频律动。',
  },
  {
    code: '04',
    title: 'WE Web 交互包 & 4K 视频壁纸 · Null-Origin 沙箱',
    spec: 'pack-sandbox.html · project.json 属性实时调校 · 无同源权限',
    detail:
      '完整兼容 Wallpaper Engine 的 Web 与 Video 类型动态包，运行在严格隔离的 MV3 Null-Origin 沙箱中，自动解析 project.json 生成颜色、滑块、开关与下拉实时控件。',
  },
  {
    code: '05',
    title: '7 大壁纸来源 · 深浅模式双场景独立绑定',
    spec: 'WE .pkg · WE Web/Video · 7 套生成式画布 · Bing · Unsplash · Wallhaven · NASA / Pexels',
    detail:
      '为浅色与深色模式分别绑定独立动态场景，随系统昼夜自动切换并可选联动 M3 重新取色；所有配置直接写入纯文本 Dotfiles。',
  },
  {
    code: '06',
    title: '切后台 0% GPU 休眠 · 一键进入 Showcase 沉浸赏图',
    spec: 'visibilitychange 自动挂起 · 零后台常驻进程 · Hold Space / 全屏沉浸',
    detail:
      '不需要在电脑后台常驻任何重型桌面客户端。当你离开新标签页的瞬间，WebGL2 / Canvas / 视频循环全部自动挂起归零；点击全屏按钮或长按 Space 立即隐藏全部 UI 纯粹欣赏动态壁纸。',
  },
] as const;

const WE_ARCHITECTURE_EN = [
  {
    code: '01',
    title: 'PKGV Streaming Unpacker · Local OPFS Storage',
    spec: 'pkg-unpacker.ts · PKGV\\d{4} · Blob.slice · Executable Blocking',
    detail:
      'Drop Wallpaper Engine .pkg 2D scene archives straight into the browser. Stream-unpacks via Blob.slice into local OPFS (/packs/<id>/) with zero RAM spikes and instant cold restore.',
  },
  {
    code: '02',
    title: 'Full TEX Hardware Texture Decoder',
    spec: 'tex-decoder.ts · TEXV / TEXI / TEXB0001–0004 / TEXS0001–0003',
    detail:
      'Decodes embedded PNG / WebP / JPEG / GIF / MP4, direct GPU upload for S3TC DXT1/3/5 and BC7 compressed textures, raw RGBA/Float formats, and multi-frame sprite sheets.',
  },
  {
    code: '03',
    title: '12 Native WebGL2 GLSL Effects & 2D Particle Emitters',
    spec: 'waterripple · waterwaves · foliage · godrays · bloom · shake · scroll · blur · tint · pulse · blend · opacity',
    detail:
      'Resolves the full 3-tier asset chain (scene.json → models → materials → .tex), rendering orthographic layers, 12 GLSL shaders, 2D particle emitters, pointer parallax, and BGM FFT audio reactivity.',
  },
  {
    code: '04',
    title: 'WE Web & 4K Video Packs · Null-Origin MV3 Sandbox',
    spec: 'pack-sandbox.html · Live project.json Properties · Strict Isolation',
    detail:
      'Runs Wallpaper Engine Web and Video packs inside a strict null-origin MV3 sandbox, auto-generating live color, slider, toggle, and dropdown controls from project.json.',
  },
  {
    code: '05',
    title: '7 Backdrop Engines · Light / Dark Dual-Scene Linking',
    spec: 'WE .pkg · WE Web/Video · 7 Procedural Canvases · Bing · Unsplash · Wallhaven · NASA / Pexels',
    detail:
      'Bind independent dynamic scenes to Light and Dark modes with optional automatic Material You M3 seed extraction on system switch.',
  },
  {
    code: '06',
    title: '0% GPU When Hidden · One-Click Showcase Mode',
    spec: 'visibilitychange Instant Suspend · Zero Resident Daemon · Hold Space',
    detail:
      'No heavy resident desktop app burning power in the background. The instant you switch tabs, WebGL2, canvas, and video loops freeze to 0% GPU. Open Showcase anytime to dissolve all UI.',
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
      {/* Monumental WE Pillar Header — Exact Same Display Sans Font as Hero */}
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
              className="text-2xl font-medium leading-[1.16] tracking-[-0.03em] sm:text-4xl"
              style={{ color: 'var(--ink)' }}
            >
              {locale === 'zh'
                ? '把 Wallpaper Engine 装进浏览器，切后台 0% GPU。'
                : 'Native Wallpaper Engine inside your browser. 0% GPU when hidden.'}
            </h2>
          </div>
          <div className="lg:col-span-6">
            <p
              className="text-sm leading-relaxed sm:text-base"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {locale === 'zh'
                ? '无需常驻桌面客户端、零常驻后台进程。直接导入你的 Wallpaper Engine .pkg 2D 场景包、Web 交互壁纸与 4K 视频壁纸，在本地浏览器中以 WebGL2 60fps 运行，并自动为 Material Design 3 实时提取环境色。'
                : 'Zero resident desktop daemon. Import Wallpaper Engine .pkg 2D scenes, Web packs, and 4K videos straight into local OPFS, running at 60fps WebGL2 with automatic Material You M3 palette extraction.'}
            </p>
          </div>
        </div>

        {/* Interactive 3-Scene WE Showcase Stage with Visible Full-Screen Showcase Trigger */}
        <div ref={stageRef} className="mt-14">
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

            {/* Visible WOW Trigger: Full-Viewport Live WE Showcase Mode */}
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

          {/* Hairline 3-Scene Selector Rail */}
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

          {/* Clear Wallpaper Copyright & Demo Disclaimer */}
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

      {/* Complete 6-Layer WE Technical Architecture Atlas */}
      <div
        ref={specReveal.ref}
        data-visible={specReveal.visible}
        className="reveal mt-20"
      >
        <div
          className="rule hidden grid-cols-12 gap-6 border-b py-3 text-[11px] tracking-wider uppercase md:grid"
          style={{ color: 'var(--ink-dim)' }}
        >
          <span className="mono col-span-1">#</span>
          <span className="col-span-4">
            {locale === 'zh' ? '核心子系统' : 'Engine Subsystem'}
          </span>
          <span className="col-span-7">
            {locale === 'zh' ? '原生架构与实时特性' : 'Native Pipeline & Capabilities'}
          </span>
        </div>

        <dl className="m-0">
          {rows.map((row) => (
            <div
              key={row.code}
              className="rule grid grid-cols-1 gap-3 border-b py-7 transition-colors hover:bg-white/[0.02] md:grid-cols-12 md:items-baseline md:gap-6"
            >
              <span
                className="mono hidden text-xs md:col-span-1 md:block"
                style={{ color: 'var(--ink-dim)' }}
              >
                {row.code}
              </span>
              <dt className="md:col-span-4">
                <div className="text-base font-medium" style={{ color: 'var(--ink)' }}>
                  {row.title}
                </div>
                <div
                  className="mono mt-2 text-[11px] leading-relaxed"
                  style={{ color: 'var(--accent)' }}
                >
                  {row.spec}
                </div>
              </dt>
              <dd
                className="m-0 text-sm leading-relaxed md:col-span-7"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {row.detail}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
