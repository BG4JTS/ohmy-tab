import { ArrowUpRight, Check, Copy } from '@phosphor-icons/react';
import versionJson from '@registry/version.json';
import { useRef, useState } from 'react';
import { SITE_CONFIG, withBase } from '@/config/site-config';
import { useReveal } from '@/hooks/useReveal';
import { COPY, type SiteLocale } from '@/i18n/copy';

interface PrivacyAndCodaProps {
  locale: SiteLocale;
  onOpenChromeModal: () => void;
}

const SAMPLE_DOTFILES_CODE =
  'omt2:eyJwYXJhZGlnbSI6Im1hdGVyaWFsLXlvdS1tMyIsIm1vZGUiOiJkYXJrIiwic2VlZCI6IiMyZjZmNWUifQ';

export function PrivacyAndCoda({ locale, onOpenChromeModal }: PrivacyAndCodaProps) {
  const tp = COPY[locale].privacy;
  const tc = COPY[locale].coda;
  const tf = COPY[locale].footer;
  const reveal = useReveal(0.12);
  const [copied, setCopied] = useState(false);
  const [lockedEgg, setLockedEgg] = useState<string | null>(null);
  const brandRef = useRef<HTMLDivElement | null>(null);

  const videoLive = Boolean(SITE_CONFIG.bilibiliVideoUrl);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(SAMPLE_DOTFILES_CODE);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleBrandMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = brandRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty('--bx', `${x.toFixed(0)}px`);
    el.style.setProperty('--by', `${y.toFixed(0)}px`);
  };

  return (
    <div className="chrome-dissolve">
      {/* Real DOM Privacy & Manifest Permission Audit */}
      <section
        id="privacy"
        className="scroll-mt-16 mx-auto max-w-[1600px] px-5 py-24 sm:px-8 sm:py-40 lg:px-12 lg:py-48"
      >
        <div ref={reveal.ref} data-visible={reveal.visible} className="reveal">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2
                className="text-3xl font-medium leading-[1.15] tracking-[-0.035em] sm:text-4xl lg:text-5xl"
                style={{ color: 'var(--ink)' }}
              >
                {locale === 'zh' ? (
                  <>
                    隐私不是口号，是{' '}
                    <span className="key-sweep key-sweep-accent">两行清单</span>。
                  </>
                ) : (
                  <>
                    Privacy is{' '}
                    <span className="key-sweep key-sweep-accent">two lines</span> in
                    manifest.json.
                  </>
                )}
              </h2>
              <p
                className="mt-5 text-sm leading-relaxed sm:text-base"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {locale === 'zh' ? (
                  <>
                    默认仅声明{' '}
                    <span className="key-sweep">storage / unlimitedStorage</span>
                    ，其余敏感权限{' '}
                    <span className="key-sweep key-sweep-d1">默认全部未授权</span>
                    。代码以 GPL-3.0 完全开源。
                  </>
                ) : (
                  <>
                    Only <span className="key-sweep">storage / unlimitedStorage</span>{' '}
                    by default. Everything sensitive stays{' '}
                    <span className="key-sweep key-sweep-d1">ungranted</span> until you
                    opt in.
                  </>
                )}
              </p>
            </div>

            <div className="lg:col-span-7">
              <div className="mono mb-3 text-xs" style={{ color: 'var(--ink-dim)' }}>
                {tp.defaultLabel}
              </div>
              <div className="rule border-t">
                {(['storage', 'unlimitedStorage'] as const).map((perm) => (
                  <div
                    key={perm}
                    className="rule flex items-center justify-between gap-4 border-b py-4"
                  >
                    <span
                      className="mono text-sm font-medium"
                      style={{ color: 'var(--ink)' }}
                    >
                      {perm}
                    </span>
                    <span className="mono text-xs" style={{ color: 'var(--accent)' }}>
                      {tp.grantedText}
                    </span>
                  </div>
                ))}
              </div>

              <div
                className="mono mt-10 mb-3 text-xs"
                style={{ color: 'var(--ink-dim)' }}
              >
                {tp.optionalLabel}
              </div>
              <div className="rule border-t">
                {tp.optionalPerms.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setLockedEgg(item.key)}
                    className="rule grid w-full cursor-pointer grid-cols-1 gap-2 border-b py-4 text-left transition-colors hover:bg-white/[0.02] sm:grid-cols-12 sm:items-baseline"
                  >
                    <span
                      className="mono text-sm sm:col-span-3"
                      style={{ color: 'var(--ink)' }}
                    >
                      {item.key}
                    </span>
                    <span
                      className="text-xs leading-relaxed sm:col-span-6 sm:text-sm"
                      style={{
                        color:
                          lockedEgg === item.key
                            ? 'var(--accent)'
                            : 'var(--ink-secondary)',
                      }}
                    >
                      {lockedEgg === item.key
                        ? locale === 'zh'
                          ? `放心，即使你点了 ${item.key}，在官网我们也绝不碰你的浏览器隐私。`
                          : `Still locked. Even if you click ${item.key}, we never touch your browser data.`
                        : item.desc}
                    </span>
                    <span
                      className="mono text-xs sm:col-span-3 sm:text-right"
                      style={{ color: 'var(--ink-dim)' }}
                    >
                      {tp.notGrantedText}
                    </span>
                  </button>
                ))}
              </div>

              <div className="rule mt-12 border-t pt-8">
                <div className="flex flex-wrap items-baseline justify-between gap-4">
                  <h3 className="text-lg font-medium" style={{ color: 'var(--ink)' }}>
                    {tp.dotfilesTitle}
                  </h3>
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="mono inline-flex cursor-pointer items-center gap-1.5 text-xs underline underline-offset-4 transition-opacity hover:opacity-80"
                    style={{ color: 'var(--ink)' }}
                  >
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copied ? tp.copiedBtn : tp.copyBtn}</span>
                  </button>
                </div>
                <p
                  className="mt-2.5 text-sm leading-relaxed"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {tp.dotfilesDesc}
                </p>
                <div
                  className="mono rule mt-4 truncate border-b pb-2 text-xs"
                  style={{ color: 'var(--accent)' }}
                >
                  {SAMPLE_DOTFILES_CODE}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bilibili Film & OTA Wish Strip */}
      <section className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
        <div className="rule flex flex-col justify-between gap-4 border-y py-8 sm:flex-row sm:items-center">
          <a
            href={SITE_CONFIG.bilibiliVideoUrl ?? SITE_CONFIG.githubRepoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm font-medium transition-opacity hover:opacity-80 sm:text-base"
            style={{ color: 'var(--ink)' }}
          >
            <span>{videoLive ? tc.filmLive : tc.filmPending}</span>
            <ArrowUpRight size={15} />
          </a>

          <a
            href={SITE_CONFIG.githubIssuesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm transition-colors hover:text-[#f3f3ef]"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <span>{tc.wishLink}</span>
            <ArrowUpRight size={14} />
          </a>
        </div>
      </section>

      {/* Closing Slogan + Cursor Light-Sculpture OHMYTAB Monument */}
      <section className="mx-auto max-w-[1600px] px-5 pt-24 pb-16 sm:px-8 sm:pt-36 sm:pb-24 lg:px-12">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div>
            <p
              className="text-2xl font-medium tracking-tight sm:text-3xl"
              style={{ color: 'var(--ink)' }}
            >
              {tc.sloganLine}
            </p>
            <p
              className="mono mt-2 text-xs tracking-[0.08em]"
              style={{ color: 'var(--ink-dim)' }}
            >
              {tc.sloganSub}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3.5">
            <a
              href={SITE_CONFIG.edgeStoreUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ink inline-flex items-center gap-2 whitespace-nowrap px-7 py-3.5 text-sm font-medium"
            >
              <span>{tc.ctaEdge}</span>
              <ArrowUpRight size={15} weight="bold" />
            </a>

            {SITE_CONFIG.chromeStoreUrl ? (
              <a
                href={SITE_CONFIG.chromeStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-wire inline-flex items-center gap-2 whitespace-nowrap px-7 py-3.5 text-sm font-medium"
              >
                <span>{tc.ctaChromeLive}</span>
                <ArrowUpRight size={15} />
              </a>
            ) : (
              <button
                type="button"
                onClick={onOpenChromeModal}
                className="btn-wire inline-flex cursor-pointer items-center gap-2 whitespace-nowrap px-7 py-3.5 text-sm font-medium"
              >
                <span>{tc.ctaChromePending}</span>
              </button>
            )}

            <a
              href={SITE_CONFIG.githubRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-3.5 text-sm transition-colors hover:text-[#f3f3ef]"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {tc.ctaGithub}
            </a>
          </div>
        </div>

        {/* Cursor-Lit Giant Brand Monument */}
        <div
          ref={brandRef}
          onPointerMove={handleBrandMove}
          className="brand-monument-text type-giant-brand mt-16 font-medium tracking-[-0.06em] select-none sm:mt-24"
        >
          OHMYTAB
        </div>
      </section>

      {/* Hairline Colophon Footer */}
      <footer className="rule border-t">
        <div className="mx-auto max-w-[1600px] px-5 py-8 text-xs sm:px-8 lg:px-12">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div
              className="mono flex flex-wrap items-center gap-5"
              style={{ color: 'var(--ink-dim)' }}
            >
              <span>OhMyTab v{versionJson.version}</span>
              <span>{tf.license}</span>
              <span className="hidden xl:inline">{tc.eggHint}</span>
            </div>

            <div
              className="flex flex-wrap items-center gap-6"
              style={{ color: 'var(--ink-secondary)' }}
            >
              <a
                href={SITE_CONFIG.feedbackPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-[#f3f3ef]"
              >
                {tf.feedback}
              </a>
              <a
                href={withBase('privacy.html')}
                className="transition-colors hover:text-[#f3f3ef]"
              >
                {tf.privacy}
              </a>
              <a
                href={withBase('terms.html')}
                className="transition-colors hover:text-[#f3f3ef]"
              >
                {tf.terms}
              </a>
              <a
                href={withBase('registry/catalog.json')}
                className="mono transition-colors hover:text-[#f3f3ef]"
              >
                {tf.registry}
              </a>
              <a
                href={SITE_CONFIG.githubReleasesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-[#f3f3ef]"
              >
                {tf.releases}
              </a>
            </div>
          </div>

          <p
            className="mono rule mt-6 border-t pt-4 text-[11px] leading-relaxed"
            style={{ color: 'var(--ink-dim)' }}
          >
            {locale === 'zh'
              ? '声明：页面中展示的静态与动态壁纸画面仅用于演示 OhMyTab 渲染与取色能力，不代表本项目对其拥有版权；所有版权归原作者所有。'
              : 'Notice: Static and dynamic wallpapers shown on this page are for demonstration only and do not imply copyright ownership; all rights belong to their respective creators.'}
          </p>
        </div>
      </footer>
    </div>
  );
}
