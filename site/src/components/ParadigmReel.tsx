import { useEffect, useRef, useState } from 'react';
import { withBase } from '@/config/site-config';
import { COPY, type SiteLocale } from '@/i18n/copy';

interface ParadigmReelProps {
  locale: SiteLocale;
}

const FRAME_PATHS = [
  'frames/paradigm-zen-mist.jpg',
  'frames/paradigm-m3-basalt.jpg',
  'frames/paradigm-terminal.png',
] as const;

export function ParadigmReel({ locale }: ParadigmReelProps) {
  const t = COPY[locale].paradigms;
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const totalScrollable = rect.height - window.innerHeight;
      if (totalScrollable <= 0) return;
      const progress = Math.max(0, Math.min(1, -rect.top / totalScrollable));
      const idx = progress < 0.34 ? 0 : progress < 0.68 ? 1 : 2;
      setActiveIndex((prev) => (prev === idx ? prev : idx));
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const jumpToChapter = (index: number) => {
    setActiveIndex(index);
    const el = trackRef.current;
    if (!el) return;
    const totalScrollable = el.offsetHeight - window.innerHeight;
    if (totalScrollable <= 0) return;
    const targetProgress = index === 0 ? 0.05 : index === 1 ? 0.5 : 0.92;
    window.scrollTo({
      top: el.offsetTop + totalScrollable * targetProgress,
      behavior: 'smooth',
    });
  };

  const activeItem = t.items[activeIndex] ?? t.items[0];

  return (
    <section id="paradigms" className="relative">
      {/* Desktop: Sticky Scroll Cinema with Giant Watermark Backdrop Type */}
      <div ref={trackRef} className="relative hidden lg:block lg:h-[290vh]">
        <div className="sticky top-0 flex h-[100dvh] flex-col justify-between overflow-hidden px-12 pt-20 pb-10">
          {/* Colossal Edge-to-Edge Background Watermark Typography */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 -z-10 -translate-y-1/2 text-center font-semibold tracking-[-0.06em] whitespace-nowrap select-none"
            style={{
              fontSize: 'clamp(7rem, 16vw, 18rem)',
              lineHeight: 0.85,
              color: 'rgba(243, 243, 239, 0.045)',
            }}
          >
            {activeItem.watermark}
          </div>

          <div className="mx-auto flex w-full max-w-[1600px] items-baseline justify-between gap-12">
            <div>
              <h2
                className="text-3xl font-medium tracking-[-0.03em] xl:text-4xl"
                style={{ color: 'var(--ink)' }}
              >
                {t.heading}
              </h2>
              <p className="mono mt-2 text-xs" style={{ color: 'var(--ink-dim)' }}>
                {activeItem.spec}
              </p>
            </div>
            <p
              className="max-w-md text-right text-sm leading-relaxed"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {activeItem.caption}
            </p>
          </div>

          {/* Crisp 2880x1800 Retina Crossfade Plate */}
          <div className="mx-auto flex w-full max-w-[1160px] flex-1 items-center justify-center py-5">
            <div className="cinema-plate relative aspect-[16/10] max-h-[65vh] w-full overflow-hidden bg-[#080a0d]">
              {FRAME_PATHS.map((src, i) => {
                const isCurrent = activeIndex === i;
                return (
                  <img
                    key={src}
                    src={withBase(src)}
                    alt={t.items[i]?.alt ?? ''}
                    loading={i === 0 ? 'eager' : 'lazy'}
                    className="crossfade-plate absolute inset-0 h-full w-full object-cover"
                    style={{
                      opacity: isCurrent ? 1 : 0,
                      transform: isCurrent ? 'scale(1)' : 'scale(1.015)',
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* Minimal Hairline Chapter Selector */}
          <div className="mx-auto grid w-full max-w-[1600px] grid-cols-3 gap-10">
            {t.items.map((item, i) => {
              const isCurrent = activeIndex === i;
              return (
                <button
                  key={item.index}
                  type="button"
                  onClick={() => jumpToChapter(i)}
                  className="cursor-pointer pt-4 text-left transition-opacity"
                  style={{
                    borderTop: isCurrent
                      ? '1px solid var(--ink)'
                      : '1px solid var(--hairline)',
                    opacity: isCurrent ? 1 : 0.42,
                  }}
                >
                  <div className="flex items-baseline gap-3">
                    <span className="mono text-xs" style={{ color: 'var(--ink-dim)' }}>
                      {item.index}
                    </span>
                    <span
                      className="text-sm font-medium tracking-tight"
                      style={{ color: 'var(--ink)' }}
                    >
                      {item.name}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile & Tablet: Clean Sequential 2x Retina Plates */}
      <div className="mx-auto max-w-[1600px] px-5 py-20 sm:px-8 lg:hidden">
        <h2
          className="text-3xl font-medium tracking-[-0.03em]"
          style={{ color: 'var(--ink)' }}
        >
          {t.heading}
        </h2>
        <p
          className="mt-3 max-w-xl text-sm leading-relaxed"
          style={{ color: 'var(--ink-secondary)' }}
        >
          {t.sub}
        </p>

        <div className="mt-12 space-y-16">
          {t.items.map((item, i) => (
            <figure key={item.index} className="m-0">
              <div className="cinema-plate overflow-hidden bg-[#080a0d]">
                <img
                  src={withBase(FRAME_PATHS[i] ?? FRAME_PATHS[0])}
                  alt={item.alt}
                  loading="lazy"
                  className="block aspect-[16/10] w-full object-cover"
                />
              </div>
              <figcaption className="mt-4">
                <div className="flex items-baseline gap-3">
                  <span className="mono text-xs" style={{ color: 'var(--ink-dim)' }}>
                    {item.index}
                  </span>
                  <span
                    className="text-base font-medium"
                    style={{ color: 'var(--ink)' }}
                  >
                    {item.name}
                  </span>
                </div>
                <p
                  className="mt-1.5 text-sm leading-relaxed"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {item.caption}
                </p>
                <p className="mono mt-2 text-xs" style={{ color: 'var(--ink-dim)' }}>
                  {item.spec}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
