import { ArrowUpRight } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { WeDynamicLayer } from '@/components/WeDynamicLayer';
import { SITE_CONFIG, withBase } from '@/config/site-config';
import { COPY, type SiteLocale } from '@/i18n/copy';

interface OpeningCurtainProps {
  locale: SiteLocale;
  accentIdx: number;
  onSelectAccent: (idx: number) => void;
  onOpenChromeModal: () => void;
}

const ACCENT_DOTS = ['#7ad3b8', '#60a5fa', '#f28b66', '#c4b5fd'] as const;

export function OpeningCurtain({
  locale,
  accentIdx,
  onSelectAccent,
  onOpenChromeModal,
}: OpeningCurtainProps) {
  const t = COPY[locale].hero;
  const stageRef = useRef<HTMLDivElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const [timeStr, setTimeStr] = useState(() =>
    new Date().toLocaleTimeString('en-GB', { hour12: false }),
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeStr(new Date().toLocaleTimeString('en-GB', { hour12: false }));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = stageRef.current;
    if (!el) return;

    let rafId = 0;
    let mx = 0.5;
    let my = 0.45;
    let sy = 0;

    const flush = () => {
      rafId = 0;
      el.style.setProperty('--mx', `${(mx * 100).toFixed(1)}%`);
      el.style.setProperty('--my', `${(my * 100).toFixed(1)}%`);
      const img = bgImgRef.current;
      if (img) {
        const px = (mx - 0.5) * -18;
        const py = (my - 0.5) * -12 + Math.min(sy, window.innerHeight) * 0.12;
        img.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) scale(1.06)`;
      }
    };

    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      mx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      my = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      if (!rafId) rafId = requestAnimationFrame(flush);
    };

    const onScroll = () => {
      sy = window.scrollY;
      if (!rafId) rafId = requestAnimationFrame(flush);
    };

    flush();
    el.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      el.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <section id="top" className="relative w-full">
      {/* First Viewport: Full-Bleed Live WE-Style Aurora Peaks + Particle Drift + Colossal Bilingual Slogan */}
      <div
        ref={stageRef}
        className="relative flex min-h-[100dvh] w-full flex-col justify-between overflow-hidden"
      >
        {/* Scenic Wallpaper Engine Backdrop with Pointer Parallax */}
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <img
            ref={bgImgRef}
            src={withBase('frames/wp-alpine-aurora.jpg')}
            alt=""
            fetchPriority="high"
            className="h-full w-full scale-[1.06] object-cover object-center opacity-70 will-change-transform"
          />
          <WeDynamicLayer variant="aurora" className="absolute inset-0" />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(4,5,6,0.58) 0%, rgba(4,5,6,0.28) 38%, rgba(4,5,6,0.78) 78%, #040506 100%)',
            }}
          />
        </div>

        <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[1600px] flex-col justify-between px-5 pt-24 pb-8 sm:px-8 sm:pt-28 sm:pb-10 lg:px-12">
          {/* Architectural Bilingual Slogan Counterpart + Live Heartbeat */}
          <div className="curtain-fade flex items-center justify-between text-xs">
            <span
              className="mono tracking-[0.14em] uppercase"
              style={{ color: 'var(--accent)' }}
            >
              {t.sloganCounterpart}
            </span>
            <div className="hidden items-center gap-4 sm:flex">
              <span className="mono" style={{ color: 'rgba(243, 243, 239, 0.65)' }}>
                {timeStr} · WE WEBGL2 · &lt;16MS
              </span>
              <div className="flex items-center gap-1.5">
                {ACCENT_DOTS.map((hex, i) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onSelectAccent(i)}
                    aria-label={`Accent ${hex}`}
                    className="h-2.5 w-2.5 cursor-pointer transition-transform hover:scale-125"
                    style={{
                      backgroundColor: hex,
                      outline:
                        accentIdx === i
                          ? '1px solid var(--ink)'
                          : '1px solid transparent',
                      outlineOffset: '2px',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Colossal Full-Viewport Masked Slogan */}
          <div className="my-auto py-6 sm:py-10">
            <h1
              className={`font-medium select-none ${
                locale === 'zh' ? 'type-monolith-zh' : 'type-monolith-en'
              }`}
              style={{
                color: 'var(--ink)',
                textShadow: '0 12px 60px rgba(4, 5, 6, 0.55)',
              }}
            >
              <span className="block overflow-hidden pb-3">
                <span className="curtain-line-1 block">{t.line1}</span>
              </span>
              <span className="mt-1 block overflow-hidden pb-4">
                <span
                  className="curtain-line-2 block"
                  style={{ color: 'rgba(243, 243, 239, 0.72)' }}
                >
                  {t.line2}
                </span>
              </span>
            </h1>
          </div>

          {/* Single Razor Datum Line at Viewport Bottom */}
          <div className="curtain-fade rule flex flex-col justify-between gap-6 border-t pt-6 md:flex-row md:items-center">
            <p
              className="max-w-2xl text-sm sm:text-[15px]"
              style={{ color: 'rgba(243, 243, 239, 0.84)' }}
            >
              {t.descriptor}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={SITE_CONFIG.edgeStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ink inline-flex items-center gap-2 whitespace-nowrap px-6 py-3 text-sm font-medium"
              >
                <span>{t.ctaEdge}</span>
                <ArrowUpRight size={15} weight="bold" />
              </a>

              {SITE_CONFIG.chromeStoreUrl ? (
                <a
                  href={SITE_CONFIG.chromeStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-wire inline-flex items-center gap-2 whitespace-nowrap px-6 py-3 text-sm font-medium"
                >
                  <span>{t.ctaChromeLive}</span>
                  <ArrowUpRight size={15} />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={onOpenChromeModal}
                  className="btn-wire inline-flex cursor-pointer items-center gap-2 whitespace-nowrap px-6 py-3 text-sm font-medium"
                >
                  <span>{t.ctaChromePending}</span>
                </button>
              )}

              <a
                href={SITE_CONFIG.githubRepoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-3 text-sm transition-colors hover:text-[#f3f3ef]"
                style={{ color: 'rgba(243, 243, 239, 0.78)' }}
              >
                {t.ctaGithub}
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Monumental 2880x1800 Retina Real OhMyTab Over the Exact Same Alpine Aurora Scene */}
      <div className="mx-auto max-w-[1600px] px-5 pt-10 pb-20 sm:px-8 sm:pt-14 sm:pb-32 lg:px-12">
        <figure className="m-0">
          <div className="cinema-plate overflow-hidden bg-[#080a0d]">
            <img
              src={withBase('frames/hero-we-alpine.jpg')}
              alt={t.plateCaption}
              loading="eager"
              className="block aspect-[16/10] w-full object-cover"
            />
          </div>
          <figcaption
            className="mono mt-4 flex flex-wrap items-center justify-between gap-2 text-xs"
            style={{ color: 'var(--ink-dim)' }}
          >
            <span>{t.plateCaption}</span>
            <span>
              {locale === 'zh'
                ? '2880 × 1800 @2x · 演示壁纸仅用于展示，不代表版权所有'
                : '2880 × 1800 @2x · Demo wallpaper for showcase only'}
            </span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
