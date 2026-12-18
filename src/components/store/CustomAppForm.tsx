import { Plus } from '@phosphor-icons/react';
import { type FormEvent, useId, useState } from 'react';
import { APP_ACCENT_SWATCHES, STORE_COPY } from '@/components/widget-store-catalog';
import { useI18n } from '@/i18n/use-i18n';
import { Button, Input } from '@/ui';

export interface CustomAppFormProps {
  onAddApp: (
    title: string,
    url: string,
    accentColor: string,
  ) => { ok: boolean; error?: string };
  onAdded: () => void;
}

export function CustomAppForm({ onAddApp, onAdded }: CustomAppFormProps) {
  const { t, resolvedLocale } = useI18n(['store', 'widgets']);
  const titleInputId = useId();
  const urlInputId = useId();
  const copy = STORE_COPY[resolvedLocale];

  const [appTitle, setAppTitle] = useState('');
  const [appUrl, setAppUrl] = useState('');
  const [appColor, setAppColor] = useState(APP_ACCENT_SWATCHES[0] ?? '');
  const [error, setError] = useState<string | null>(null);

  const previewInitial = appTitle.trim().charAt(0).toUpperCase() || 'A';

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const res = onAddApp(appTitle, appUrl, appColor);
    if (!res.ok) {
      setError(res.error ?? 'Invalid app');
      return;
    }
    setAppTitle('');
    setAppUrl('');
    setError(null);
    onAdded();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3.5 p-4"
      style={{
        backgroundColor: 'var(--omt-surface)',
        borderRadius: 'var(--omt-radius-card)',
        border: '1px solid var(--omt-outline-variant)',
      }}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold">{copy.customCardTitle}</h3>
          <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
            {copy.customCardDesc}
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <span
            aria-hidden="true"
            className="flex h-11 w-11 items-center justify-center text-base font-semibold"
            style={{
              borderRadius: 'var(--omt-radius-app-icon)',
              backgroundColor: appColor
                ? `color-mix(in srgb, ${appColor} 20%, var(--omt-surface-high))`
                : 'var(--omt-primary-container)',
              border: appColor
                ? `1px solid color-mix(in srgb, ${appColor} 45%, var(--omt-outline-variant))`
                : '1px solid var(--omt-outline-variant)',
              color: 'var(--omt-on-surface)',
            }}
          >
            {previewInitial}
          </span>
          <div className="flex flex-col">
            <span className="max-w-28 truncate text-xs font-semibold">
              {appTitle.trim() || copy.livePreview}
            </span>
            <span
              className="max-w-28 truncate text-[10px]"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {appUrl.trim() || 'https://...'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor={titleInputId} className="text-xs font-medium">
            {t('quickLinks.titleLabel')}
          </label>
          <Input
            id={titleInputId}
            type="text"
            size="sm"
            value={appTitle}
            onChange={(e) => setAppTitle(e.target.value)}
            placeholder={t('quickLinks.titlePlaceholder')}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor={urlInputId} className="text-xs font-medium">
            {t('quickLinks.urlLabel')}
          </label>
          <Input
            id={urlInputId}
            type="text"
            size="sm"
            value={appUrl}
            onChange={(e) => setAppUrl(e.target.value)}
            placeholder={t('quickLinks.urlPlaceholder')}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className="text-xs font-medium"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {t('desktop.appColor')}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {APP_ACCENT_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setAppColor(hex)}
                aria-label={hex}
                aria-pressed={appColor === hex}
                className="omt-focus-ring h-6 w-6 cursor-pointer rounded-full transition-transform hover:scale-110"
                style={{
                  backgroundColor: hex,
                  outline:
                    appColor === hex ? '2px solid var(--omt-on-surface)' : undefined,
                  outlineOffset: appColor === hex ? '2px' : undefined,
                }}
              />
            ))}
          </div>
        </div>

        <Button type="submit" variant="primary" size="sm" pill>
          <Plus size={14} weight="bold" aria-hidden="true" />
          {t('desktop.addAppBtn')}
        </Button>
      </div>

      {error ? (
        <p
          role="alert"
          className="text-xs font-medium"
          style={{ color: 'var(--omt-danger)' }}
        >
          {error}
        </p>
      ) : null}
    </form>
  );
}
