import { X } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { withBase } from '@/config/site-config';
import type { SiteLocale } from '@/i18n/copy';

interface ShowcaseEasterEggProps {
  active: boolean;
  locale: SiteLocale;
  onClose: () => void;
}

export function ShowcaseEasterEgg({ active, locale, onClose }: ShowcaseEasterEggProps) {
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString('en-GB', { hour12: false }),
  );

  useEffect(() => {
    if (!active) return;
    const tick = window.setInterval(() => {
      setClock(new Date().toLocaleTimeString('en-GB', { hour12: false }));
    }, 1000);
    return () => window.clearInterval(tick);
  }, [active]);

  if (!active) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#040506]">
      {/* Real Cropped WE Dynamic Wallpaper Playing Full-Viewport! */}
      <video
        src={withBase('media/we-demo.mp4')}
        poster={withBase('media/we-demo-poster.jpg')}
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(4,5,6,0.28) 0%, rgba(4,5,6,0.62) 100%)',
        }}
      />

      {/* Minimal Floating Clock + Exit Control */}
      <button
        type="button"
        onClick={onClose}
        className="mono fixed top-6 right-6 z-20 inline-flex cursor-pointer items-center gap-2 border px-4 py-2 text-xs transition-colors hover:bg-white hover:text-[#040506]"
        style={{
          backgroundColor: 'rgba(4, 5, 6, 0.72)',
          borderColor: 'rgba(243, 243, 239, 0.34)',
          color: 'var(--ink)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <X size={14} />
        <span>{locale === 'zh' ? '退出沉浸模式 (Esc)' : 'Exit Showcase (Esc)'}</span>
      </button>

      <div className="relative z-10 text-center select-none">
        <div
          className="mono font-light tracking-[-0.05em]"
          style={{
            fontSize: 'clamp(4rem, 15vw, 14rem)',
            lineHeight: 0.9,
            color: 'var(--ink)',
            textShadow: '0 10px 48px rgba(4, 5, 6, 0.65)',
          }}
        >
          {clock}
        </div>
        <div
          className="mono mt-5 text-xs tracking-[0.16em] uppercase"
          style={{
            color: 'rgba(243, 243, 239, 0.85)',
            textShadow: '0 2px 16px rgba(4, 5, 6, 0.7)',
          }}
        >
          {locale === 'zh'
            ? 'OhMyTab Showcase · 真实 Wallpaper Engine 动态场景'
            : 'OhMyTab Showcase · Real Wallpaper Engine Live Scene'}
        </div>
      </div>
    </div>
  );
}
