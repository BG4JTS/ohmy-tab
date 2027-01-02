import { ArrowUpRight } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { SITE_CONFIG, withBase } from '@/config/site-config';
import { COPY, type SiteLocale } from '@/i18n/copy';

interface SiteHeaderProps {
  locale: SiteLocale;
  onLocaleToggle: () => void;
  onLogoEasterEgg: () => void;
}

export function SiteHeader({
  locale,
  onLocaleToggle,
  onLogoEasterEgg,
}: SiteHeaderProps) {
  const t = COPY[locale].nav;
  const [scrolled, setScrolled] = useState(false);
  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogoClick = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    tapCountRef.current += 1;
    if (tapTimerRef.current !== null) {
      window.clearTimeout(tapTimerRef.current);
    }
    if (tapCountRef.current >= 3) {
      tapCountRef.current = 0;
      onLogoEasterEgg();
      return;
    }
    tapTimerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
    }, 650);
  };

  return (
    <header
      className="chrome-dissolve fixed inset-x-0 top-0 z-40 h-14 transition-colors duration-300"
      style={{
        backgroundColor: scrolled ? 'rgba(4, 5, 6, 0.84)' : 'transparent',
        borderBottom: scrolled ? '1px solid var(--hairline)' : '1px solid transparent',
        backdropFilter: scrolled ? 'blur(16px)' : 'none',
      }}
    >
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between px-5 sm:px-8 lg:px-12">
        <button
          type="button"
          onClick={handleLogoClick}
          className="flex cursor-pointer items-center gap-2.5 text-sm font-medium tracking-tight"
          style={{ color: 'var(--ink)' }}
        >
          <img
            src={withBase('icon-128.png')}
            alt=""
            width={20}
            height={20}
            className="h-5 w-5"
          />
          <span>OhMyTab</span>
        </button>

        <nav
          aria-label="Primary"
          className="flex items-center gap-5 text-xs sm:gap-7 sm:text-[13px]"
          style={{ color: 'var(--ink-secondary)' }}
        >
          <a
            href="#wallpapers"
            className="hidden transition-colors hover:text-[#f3f3ef] lg:inline"
          >
            {t.wallpapers}
          </a>
          <a
            href="#paradigms"
            className="hidden transition-colors hover:text-[#f3f3ef] lg:inline"
          >
            {t.paradigms}
          </a>
          <a
            href="#studio"
            className="hidden transition-colors hover:text-[#f3f3ef] lg:inline"
          >
            {t.studio}
          </a>
          <a
            href="#widgets"
            className="hidden transition-colors hover:text-[#f3f3ef] md:inline"
          >
            {t.widgets}
          </a>
          <a
            href="#developers"
            className="hidden transition-colors hover:text-[#f3f3ef] xl:inline"
          >
            {locale === 'zh' ? '开发者' : 'Dev'}
          </a>
          <a
            href="#privacy"
            className="hidden transition-colors hover:text-[#f3f3ef] md:inline"
          >
            {t.privacy}
          </a>
          <a
            href={locale === 'zh' ? SITE_CONFIG.docsUrlZh : SITE_CONFIG.docsUrlEn}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-0.5 whitespace-nowrap transition-colors hover:text-[#f3f3ef] sm:inline-flex"
          >
            <span>{locale === 'zh' ? '文档' : 'Docs'}</span>
            <ArrowUpRight size={12} weight="bold" />
          </a>

          <button
            type="button"
            onClick={onLocaleToggle}
            className="mono cursor-pointer transition-colors hover:text-[#f3f3ef]"
            aria-label="Toggle language"
          >
            {locale === 'zh' ? 'EN' : '中'}
          </button>

          <a
            href={SITE_CONFIG.chromeStoreUrl ?? SITE_CONFIG.edgeStoreUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium whitespace-nowrap transition-opacity hover:opacity-80"
            style={{ color: 'var(--ink)' }}
          >
            <span>{t.install}</span>
            <ArrowUpRight size={13} weight="bold" />
          </a>
        </nav>
      </div>
    </header>
  );
}
