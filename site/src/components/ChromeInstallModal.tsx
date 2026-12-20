import { ArrowUpRight, X } from '@phosphor-icons/react';
import { createPortal } from 'react-dom';
import { SITE_CONFIG } from '@/config/site-config';
import { COPY, type SiteLocale } from '@/i18n/copy';

interface ChromeInstallModalProps {
  open: boolean;
  locale: SiteLocale;
  onClose: () => void;
}

export function ChromeInstallModal({ open, locale, onClose }: ChromeInstallModalProps) {
  if (!open) return null;
  const t = COPY[locale].chromeModal;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="chrome-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-5"
      style={{
        backgroundColor: 'rgba(4, 5, 6, 0.86)',
        backdropFilter: 'blur(14px)',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div
        className="cinema-plate w-full max-w-lg p-7 sm:p-9"
        style={{ backgroundColor: 'var(--void-elevated)' }}
      >
        <div className="flex items-start justify-between gap-6">
          <h2
            id="chrome-modal-title"
            className="text-xl font-medium tracking-tight"
            style={{ color: 'var(--ink)' }}
          >
            {t.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="cursor-pointer p-1 transition-opacity hover:opacity-75"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <X size={18} />
          </button>
        </div>

        <p
          className="mt-3 text-sm leading-relaxed"
          style={{ color: 'var(--ink-secondary)' }}
        >
          {t.desc}
        </p>

        <ol className="rule mt-6 border-t">
          {t.steps.map((step, i) => (
            <li
              key={step}
              className="rule flex items-baseline gap-4 border-b py-3.5 text-sm"
            >
              <span className="mono text-xs" style={{ color: 'var(--ink-dim)' }}>
                0{i + 1}
              </span>
              <span style={{ color: 'var(--ink)' }}>{step}</span>
            </li>
          ))}
        </ol>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
          <a
            href={SITE_CONFIG.githubReleasesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ink inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium"
          >
            <span>{t.openReleases}</span>
            <ArrowUpRight size={14} weight="bold" />
          </a>

          <a
            href={SITE_CONFIG.edgeStoreUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs underline underline-offset-4 transition-colors hover:text-[#f3f3ef]"
            style={{ color: 'var(--ink-secondary)' }}
          >
            {t.edgeAlt}
          </a>
        </div>
      </div>
    </div>,
    document.body,
  );
}
