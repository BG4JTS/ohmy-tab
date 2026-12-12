import { ArrowUpRight, Plus, Trash, X } from '@phosphor-icons/react';
import { type FormEvent, useState } from 'react';
import { useSettingsStore } from '@/stores/use-settings-store';

function extractHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function QuickLinksWidget() {
  const quickLinks = useSettingsStore((s) => s.quickLinks);
  const addQuickLink = useSettingsStore((s) => s.addQuickLink);
  const removeQuickLink = useSettingsStore((s) => s.removeQuickLink);

  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const handleAdd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const res = addQuickLink(title, url);
    if (!res.ok) {
      setFormError(res.error ?? 'Invalid link');
      return;
    }
    setTitle('');
    setUrl('');
    setFormError(null);
    setIsAdding(false);
  };

  return (
    <section
      aria-labelledby="omt-quicklinks-heading"
      className="omt-card flex flex-col gap-4 p-5 md:p-6"
    >
      <div className="flex items-center justify-between gap-4">
        <h2
          id="omt-quicklinks-heading"
          className="text-base font-semibold tracking-tight"
          style={{ color: 'var(--omt-on-surface)' }}
        >
          Quick Links
        </h2>

        <button
          type="button"
          onClick={() => {
            setIsAdding((prev) => !prev);
            setFormError(null);
          }}
          className="omt-m3-morph inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
          style={{
            backgroundColor: isAdding
              ? 'var(--omt-secondary-container)'
              : 'var(--omt-primary-container)',
            color: isAdding
              ? 'var(--omt-on-secondary-container)'
              : 'var(--omt-on-primary-container)',
            borderRadius: 'var(--omt-radius-pill)',
          }}
        >
          {isAdding ? (
            <>
              <X size={14} weight="bold" aria-hidden="true" />
              Cancel
            </>
          ) : (
            <>
              <Plus size={14} weight="bold" aria-hidden="true" />
              Add Link
            </>
          )}
        </button>
      </div>

      {isAdding ? (
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-12"
          style={{
            backgroundColor: 'var(--omt-surface-lowest)',
            borderRadius: 'var(--omt-radius-control)',
            border: '1px solid var(--omt-outline-variant)',
          }}
        >
          <div className="flex flex-col gap-1.5 sm:col-span-4">
            <label
              htmlFor="omt-link-title"
              className="text-xs font-medium"
              style={{ color: 'var(--omt-on-surface)' }}
            >
              Title
            </label>
            <input
              id="omt-link-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Linear"
              className="px-3 py-2 text-sm outline-none"
              style={{
                backgroundColor: 'var(--omt-surface)',
                color: 'var(--omt-on-surface)',
                borderRadius: 'var(--omt-radius-control)',
                border: '1px solid var(--omt-outline-variant)',
              }}
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-6">
            <label
              htmlFor="omt-link-url"
              className="text-xs font-medium"
              style={{ color: 'var(--omt-on-surface)' }}
            >
              Destination URL
            </label>
            <input
              id="omt-link-url"
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://linear.app"
              className="px-3 py-2 text-sm outline-none"
              style={{
                backgroundColor: 'var(--omt-surface)',
                color: 'var(--omt-on-surface)',
                borderRadius: 'var(--omt-radius-control)',
                border: '1px solid var(--omt-outline-variant)',
              }}
            />
          </div>

          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              className="omt-m3-morph w-full cursor-pointer px-3 py-2 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--omt-primary)',
                color: 'var(--omt-on-primary)',
                borderRadius: 'var(--omt-radius-control)',
              }}
            >
              Save
            </button>
          </div>

          {formError ? (
            <p
              role="alert"
              className="text-xs font-medium sm:col-span-12"
              style={{ color: '#ef4444' }}
            >
              {formError}
            </p>
          ) : null}
        </form>
      ) : null}

      {quickLinks.length === 0 ? (
        <div
          className="flex flex-col items-start gap-1 p-5"
          style={{
            backgroundColor: 'var(--omt-surface)',
            borderRadius: 'var(--omt-radius-control)',
          }}
        >
          <p className="text-sm font-medium">No quick links saved yet</p>
          <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
            Add your daily workspaces above. Zero affiliate or sponsored links.
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((item) => {
            const initial = item.title.trim().charAt(0).toUpperCase() || '#';
            return (
              <li
                key={item.id}
                className="group relative flex items-center justify-between gap-2 p-3 transition-colors"
                style={{
                  backgroundColor: 'var(--omt-surface)',
                  borderRadius: 'var(--omt-radius-control)',
                }}
              >
                <a
                  href={item.url}
                  className="flex min-w-0 flex-1 items-center gap-3 no-underline outline-none"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center text-sm font-bold"
                    style={{
                      backgroundColor: 'var(--omt-primary-container)',
                      color: 'var(--omt-on-primary-container)',
                      borderRadius: 'var(--omt-radius-control)',
                    }}
                  >
                    {initial}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span
                      className="truncate text-sm font-semibold"
                      style={{ color: 'var(--omt-on-surface)' }}
                    >
                      {item.title}
                    </span>
                    <span
                      className="truncate text-xs"
                      style={{ color: 'var(--omt-on-surface-variant)' }}
                    >
                      {extractHostname(item.url)}
                    </span>
                  </span>
                </a>

                <div className="flex shrink-0 items-center gap-1">
                  <ArrowUpRight
                    size={15}
                    aria-hidden="true"
                    className="opacity-40 transition-opacity group-hover:opacity-85"
                  />
                  <button
                    type="button"
                    aria-label={`Remove ${item.title}`}
                    onClick={() => removeQuickLink(item.id)}
                    className="omt-interactive cursor-pointer p-1.5 opacity-0 focus:opacity-100 group-hover:opacity-100"
                    style={{
                      color: 'var(--omt-on-surface-variant)',
                      borderRadius: 'var(--omt-radius-control)',
                    }}
                  >
                    <Trash size={14} aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
