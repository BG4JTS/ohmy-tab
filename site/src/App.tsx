import { useCallback, useEffect, useRef, useState } from 'react';
import { ChromeInstallModal } from '@/components/ChromeInstallModal';
import { DeveloperEcosystemSection } from '@/components/DeveloperEcosystemSection';
import { LiveStudioSection } from '@/components/LiveStudioSection';
import { MonolithManifesto } from '@/components/MonolithManifesto';
import { OpeningCurtain } from '@/components/OpeningCurtain';
import { ParadigmReel } from '@/components/ParadigmReel';
import { PrivacyAndCoda } from '@/components/PrivacyAndCoda';
import { ShowcaseEasterEgg } from '@/components/ShowcaseEasterEgg';
import { SiteHeader } from '@/components/SiteHeader';
import { WallpaperSection } from '@/components/WallpaperSection';
import { WidgetAtlas } from '@/components/WidgetAtlas';
import { WidgetPlaygroundSection } from '@/components/WidgetPlaygroundSection';
import { detectLocale, type SiteLocale } from '@/i18n/copy';

const ACCENT_SEEDS = [
  { hex: '#7ad3b8', rgb: '122, 211, 184', label: 'Mineral Jade' },
  { hex: '#60a5fa', rgb: '96, 165, 250', label: 'Cobalt Fjord' },
  { hex: '#f28b66', rgb: '242, 139, 102', label: 'Kiln Terracotta' },
  { hex: '#c4b5fd', rgb: '196, 181, 253', label: 'Iris HCT' },
] as const;

export function App() {
  const [locale, setLocale] = useState<SiteLocale>(detectLocale);
  const [chromeModalOpen, setChromeModalOpen] = useState(false);
  const [showcaseActive, setShowcaseActive] = useState(false);
  const [accentIdx, setAccentIdx] = useState(0);
  const [eggToast, setEggToast] = useState<string | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const selectAccent = useCallback((idx: number) => {
    const safe =
      ((idx % ACCENT_SEEDS.length) + ACCENT_SEEDS.length) % ACCENT_SEEDS.length;
    setAccentIdx(safe);
    const seed = ACCENT_SEEDS[safe] ?? ACCENT_SEEDS[0];
    document.documentElement.style.setProperty('--accent', seed.hex);
    document.documentElement.style.setProperty('--accent-rgb', seed.rgb);
    setEggToast(`${seed.label} · ${seed.hex}`);
  }, []);

  const cycleAccent = useCallback(() => {
    setAccentIdx((prev) => {
      const next = (prev + 1) % ACCENT_SEEDS.length;
      const seed = ACCENT_SEEDS[next] ?? ACCENT_SEEDS[0];
      document.documentElement.style.setProperty('--accent', seed.hex);
      document.documentElement.style.setProperty('--accent-rgb', seed.rgb);
      setEggToast(`${seed.label} · ${seed.hex}`);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!eggToast) return;
    const id = window.setTimeout(() => setEggToast(null), 2200);
    return () => window.clearTimeout(id);
  }, [eggToast]);

  useEffect(() => {
    const seed = ACCENT_SEEDS[accentIdx] ?? ACCENT_SEEDS[0];
    document.documentElement.style.setProperty('--accent', seed.hex);
    document.documentElement.style.setProperty('--accent-rgb', seed.rgb);
  }, [accentIdx]);

  useEffect(() => {
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
    try {
      localStorage.setItem('omt-site:locale', locale);
    } catch {
      // ignore
    }
  }, [locale]);

  // Ultra-thin 1px GPU scroll progress hairline along top edge
  useEffect(() => {
    let rafId = 0;
    const flush = () => {
      rafId = 0;
      const bar = progressBarRef.current;
      if (!bar) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0;
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(flush);
    };
    flush();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Easter Eggs: Hold Space for Showcase Mode, type "m3" to shift accent beam, type "we" to jump to live WE video
  useEffect(() => {
    let keyBuffer = '';

    const isEditable = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target.isContentEditable
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        setChromeModalOpen(false);
        setShowcaseActive(false);
        return;
      }
      if (isEditable(e.target) || chromeModalOpen) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) setShowcaseActive(true);
        return;
      }

      if (e.key.length === 1) {
        keyBuffer = (keyBuffer + e.key.toLowerCase()).slice(-2);
        if (keyBuffer === 'm3') {
          keyBuffer = '';
          cycleAccent();
        } else if (keyBuffer === 'we') {
          keyBuffer = '';
          document.getElementById('wallpapers')?.scrollIntoView({ behavior: 'smooth' });
          setEggToast('Wallpaper Engine · Live Capture');
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setShowcaseActive(false);
    };

    const onBlur = () => setShowcaseActive(false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [chromeModalOpen, cycleAccent]);

  return (
    <div className={`min-h-[100dvh] ${showcaseActive ? 'showcase-on' : ''}`}>
      {/* Razor-thin 1px reading progress beam */}
      <div
        ref={progressBarRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left"
        style={{
          backgroundColor: 'var(--accent)',
          transform: 'scaleX(0)',
        }}
      />

      <SiteHeader
        locale={locale}
        onLocaleToggle={() => setLocale((l) => (l === 'zh' ? 'en' : 'zh'))}
        onLogoEasterEgg={cycleAccent}
      />

      <main className="chrome-dissolve">
        <OpeningCurtain
          locale={locale}
          accentIdx={accentIdx}
          onSelectAccent={selectAccent}
          onOpenChromeModal={() => setChromeModalOpen(true)}
        />
        <WallpaperSection
          locale={locale}
          onOpenShowcase={() => setShowcaseActive(true)}
        />
        <MonolithManifesto locale={locale} />
        <ParadigmReel locale={locale} />
        <LiveStudioSection locale={locale} />
        <WidgetAtlas locale={locale} />
        <DeveloperEcosystemSection locale={locale} />
        <WidgetPlaygroundSection locale={locale} />
        <PrivacyAndCoda
          locale={locale}
          onOpenChromeModal={() => setChromeModalOpen(true)}
        />
      </main>

      <ShowcaseEasterEgg
        active={showcaseActive}
        locale={locale}
        onClose={() => setShowcaseActive(false)}
      />

      {eggToast && (
        <output
          aria-live="polite"
          className="mono fixed right-6 bottom-6 z-50 border px-4 py-2 text-xs"
          style={{
            backgroundColor: 'rgba(10, 12, 15, 0.92)',
            borderColor: 'var(--accent)',
            color: 'var(--accent)',
          }}
        >
          {eggToast}
        </output>
      )}

      <ChromeInstallModal
        open={chromeModalOpen}
        locale={locale}
        onClose={() => setChromeModalOpen(false)}
      />
    </div>
  );
}
