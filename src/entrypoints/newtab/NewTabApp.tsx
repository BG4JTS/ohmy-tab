import { Sliders, Sparkle } from '@phosphor-icons/react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useSettingsStore } from '@/stores/use-settings-store';
import { applyAndPersistTheme } from '@/themes/apply-theme';
import { ClockWidget } from '@/widgets/clock/ClockWidget';
import { OmniBarWidget } from '@/widgets/omnibar/OmniBarWidget';
import { QuickLinksWidget } from '@/widgets/quick-links/QuickLinksWidget';
import { ScratchpadWidget } from '@/widgets/scratchpad/ScratchpadWidget';

const LazyThemeStudioDrawer = lazy(() => import('@/components/ThemeStudioDrawer'));

export function NewTabApp() {
  const paradigm = useSettingsStore((s) => s.theme.paradigm);
  const mode = useSettingsStore((s) => s.theme.mode);
  const setParadigm = useSettingsStore((s) => s.setParadigm);

  const [studioOpen, setStudioOpen] = useState(false);

  useEffect(() => {
    const currentTheme = useSettingsStore.getState().theme;
    applyAndPersistTheme(currentTheme);

    if (mode !== 'system' || typeof window.matchMedia !== 'function') {
      return;
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemChange = () => {
      applyAndPersistTheme(useSettingsStore.getState().theme);
    };
    media.addEventListener('change', onSystemChange);
    return () => media.removeEventListener('change', onSystemChange);
  }, [mode]);

  const toggleM3QuickPreview = () => {
    setParadigm(paradigm === 'material-you-m3' ? 'zen-bento' : 'material-you-m3');
  };

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-6xl flex-col justify-between gap-8 px-6 py-8 md:px-10 md:py-12">
      {/* Top Bar: Clock on Left, Quick Paradigm Switch & Theme Studio Trigger on Right */}
      <header className="flex flex-wrap items-start justify-between gap-6">
        <ClockWidget />

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleM3QuickPreview}
            aria-pressed={paradigm === 'material-you-m3'}
            className="omt-m3-morph inline-flex cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
            style={{
              backgroundColor:
                paradigm === 'material-you-m3'
                  ? 'var(--omt-primary-container)'
                  : 'var(--omt-secondary-container)',
              color:
                paradigm === 'material-you-m3'
                  ? 'var(--omt-on-primary-container)'
                  : 'var(--omt-on-secondary-container)',
              borderRadius: 'var(--omt-radius-pill)',
            }}
          >
            <Sparkle
              size={14}
              weight={paradigm === 'material-you-m3' ? 'fill' : 'regular'}
              aria-hidden="true"
            />
            {paradigm === 'material-you-m3' ? 'Material You · M3' : 'Try Material 3'}
          </button>

          <button
            type="button"
            onClick={() => setStudioOpen(true)}
            aria-label="Open Theme Studio"
            className="omt-m3-morph inline-flex cursor-pointer items-center gap-2 px-3.5 py-2 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--omt-surface-high)',
              color: 'var(--omt-on-surface)',
              borderRadius: 'var(--omt-radius-pill)',
              border: '1px solid var(--omt-outline-variant)',
            }}
          >
            <Sliders size={15} weight="bold" aria-hidden="true" />
            Customize
          </button>
        </div>
      </header>

      {/* Main Content: OmniBar + Asymmetric 12-Col Bento Grid */}
      <main className="flex flex-1 flex-col justify-center gap-6">
        <OmniBarWidget />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <QuickLinksWidget />
          </div>
          <div className="lg:col-span-4">
            <ScratchpadWidget />
          </div>
        </div>
      </main>

      <footer
        className="flex items-center justify-between text-xs"
        style={{ color: 'var(--omt-on-surface-variant)' }}
      >
        <span>
          OhMyTab ·{' '}
          {paradigm === 'material-you-m3'
            ? 'Google Material Design 3 (HCT Dynamic Tonal)'
            : 'Zen Bento Default'}
        </span>
        <span>Press / or Ctrl+K to search</span>
      </footer>

      {studioOpen ? (
        <Suspense fallback={null}>
          <LazyThemeStudioDrawer onClose={() => setStudioOpen(false)} />
        </Suspense>
      ) : null}
    </div>
  );
}
