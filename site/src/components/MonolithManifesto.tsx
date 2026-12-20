import { Play } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { useReveal } from '@/hooks/useReveal';
import { COPY, type SiteLocale } from '@/i18n/copy';

interface MonolithManifestoProps {
  locale: SiteLocale;
}

export function MonolithManifesto({ locale }: MonolithManifestoProps) {
  const t = COPY[locale].monolith;
  const giant = useReveal(0.15);
  const body = useReveal(0.15);

  // Real wall-clock race: 16ms OhMyTab vs 300ms Human Blink vs 1200ms Typical Bloated New Tab
  const [raceMs, setRaceMs] = useState<number | null>(null);
  const rafRef = useRef(0);

  const startBlinkRace = () => {
    cancelAnimationFrame(rafRef.current);
    const start = performance.now();
    const step = (now: number) => {
      const elapsed = now - start;
      setRaceMs(Math.min(1200, elapsed));
      if (elapsed < 1200) {
        rafRef.current = requestAnimationFrame(step);
      }
    };
    rafRef.current = requestAnimationFrame(step);
  };

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const pct = (targetMs: number) => {
    if (raceMs === null) return 0;
    return Math.min(100, (raceMs / targetMs) * 100);
  };

  return (
    <section className="mx-auto max-w-[1600px] px-5 py-24 sm:px-8 sm:py-40 lg:px-12 lg:py-52">
      {/* Colossal 22vw <16ms Figure + Discoverable Real-Time Blink Race */}
      <div ref={giant.ref} data-visible={giant.visible} className="reveal">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div
            className="mono type-giant-figure font-medium select-none"
            style={{ color: 'var(--ink)' }}
          >
            {t.figure}
          </div>

          <button
            type="button"
            onClick={startBlinkRace}
            className="btn-wire mono inline-flex shrink-0 cursor-pointer items-center gap-2 self-start px-5 py-3 text-xs font-medium lg:self-end"
          >
            <Play size={13} weight="fill" />
            <span>
              {locale === 'zh'
                ? '点击实测：16ms 与人类眨眼赛跑'
                : 'Run Real-Time Race: 16ms vs Human Blink'}
            </span>
          </button>
        </div>

        <p
          className="mt-8 max-w-2xl text-sm leading-relaxed sm:text-base"
          style={{ color: 'var(--ink-secondary)' }}
        >
          {t.caption}
        </p>

        {/* Stark Architectural 3-Track Real-Time Race (Zero Boxes) */}
        <div className="rule mt-10 border-t pt-6">
          <div className="space-y-4">
            {[
              {
                label: locale === 'zh' ? 'OhMyTab 首帧渲染' : 'OhMyTab First Paint',
                target: 16,
                tag: '16ms',
                highlight: true,
              },
              {
                label: locale === 'zh' ? '人类眨一次眼' : 'One Human Blink',
                target: 300,
                tag: '300ms (18×)',
                highlight: false,
              },
              {
                label:
                  locale === 'zh' ? '常见商业门户新标签页' : 'Typical Bloated New Tab',
                target: 1200,
                tag: '1200ms (75×)',
                highlight: false,
              },
            ].map((track) => {
              const p = pct(track.target);
              const done = raceMs !== null && raceMs >= track.target;
              return (
                <div key={track.label} className="grid grid-cols-12 items-center gap-4">
                  <span
                    className="col-span-4 text-xs sm:col-span-3 sm:text-sm"
                    style={{
                      color: track.highlight ? 'var(--ink)' : 'var(--ink-secondary)',
                    }}
                  >
                    {track.label}
                  </span>
                  <div
                    className="relative col-span-5 h-[2px] sm:col-span-7"
                    style={{ backgroundColor: 'var(--hairline)' }}
                  >
                    <div
                      className="h-full"
                      style={{
                        width: `${raceMs === null ? (track.highlight ? 100 : 0) : p}%`,
                        backgroundColor: track.highlight
                          ? 'var(--accent)'
                          : 'var(--ink-secondary)',
                      }}
                    />
                  </div>
                  <span
                    className="mono col-span-3 text-right text-xs sm:col-span-2"
                    style={{
                      color:
                        done && track.highlight ? 'var(--accent)' : 'var(--ink-dim)',
                    }}
                  >
                    {track.tag}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Deliberate Left Void (4 empty columns) + Asymmetric Manifesto */}
      <div
        ref={body.ref}
        data-visible={body.visible}
        className="reveal mt-28 grid grid-cols-1 gap-12 lg:mt-40 lg:grid-cols-12"
      >
        <div className="hidden lg:col-span-4 lg:block" aria-hidden="true" />

        <div className="lg:col-span-8">
          <p className="text-2xl font-normal leading-[1.42] tracking-[-0.025em] sm:text-4xl lg:text-[42px]">
            {locale === 'zh' ? (
              <>
                <span className="block" style={{ color: 'var(--ink-secondary)' }}>
                  你每天打开新标签页 <span className="key-sweep">五十次</span>。
                </span>
                <span className="block" style={{ color: 'var(--ink-secondary)' }}>
                  它不该用 <span className="key-sweep key-sweep-d1">广告与白屏</span>{' '}
                  消耗你的注意力，
                </span>
                <span className="mt-1 block" style={{ color: 'var(--ink)' }}>
                  也不该剥夺你{' '}
                  <span className="key-sweep key-sweep-accent key-sweep-d2">
                    调校器物的乐趣
                  </span>
                  。
                </span>
              </>
            ) : (
              <>
                <span className="block" style={{ color: 'var(--ink-secondary)' }}>
                  You open a new tab{' '}
                  <span className="key-sweep">fifty times a day</span>.
                </span>
                <span className="block" style={{ color: 'var(--ink-secondary)' }}>
                  Never{' '}
                  <span className="key-sweep key-sweep-d1">ads and white flashes</span>,
                </span>
                <span className="mt-1 block" style={{ color: 'var(--ink)' }}>
                  always{' '}
                  <span className="key-sweep key-sweep-accent key-sweep-d2">
                    built to be tuned
                  </span>
                  .
                </span>
              </>
            )}
          </p>

          <dl className="rule mt-16 grid grid-cols-1 gap-8 border-t pt-10 sm:grid-cols-2">
            {t.facts.map((fact) => (
              <div key={fact.value} className="m-0">
                <dt
                  className="mono text-3xl font-light tracking-tight sm:text-4xl"
                  style={{ color: 'var(--ink)' }}
                >
                  {fact.value}
                </dt>
                <dd
                  className="m-0 mt-2 text-sm leading-relaxed"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {fact.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
