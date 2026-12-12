import { NotePencil } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { useSettingsStore } from '@/stores/use-settings-store';

export function ScratchpadWidget() {
  const storedScratchpad = useSettingsStore((s) => s.scratchpad);
  const setScratchpad = useSettingsStore((s) => s.setScratchpad);

  const [draft, setDraft] = useState(storedScratchpad);

  useEffect(() => {
    setDraft(storedScratchpad);
  }, [storedScratchpad]);

  useEffect(() => {
    if (draft === storedScratchpad) {
      return;
    }
    const timer = window.setTimeout(() => {
      setScratchpad(draft);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [draft, storedScratchpad, setScratchpad]);

  return (
    <section
      aria-labelledby="omt-scratchpad-heading"
      className="omt-card flex h-full flex-col gap-3 p-5 md:p-6"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <NotePencil
            size={18}
            weight="duotone"
            aria-hidden="true"
            style={{ color: 'var(--omt-primary)' }}
          />
          <label
            id="omt-scratchpad-heading"
            htmlFor="omt-scratchpad-textarea"
            className="text-base font-semibold tracking-tight"
            style={{ color: 'var(--omt-on-surface)' }}
          >
            Scratchpad
          </label>
        </div>

        <span
          className="px-2.5 py-0.5 text-xs font-medium"
          style={{
            backgroundColor: 'var(--omt-tertiary-container)',
            color: 'var(--omt-on-tertiary-container)',
            borderRadius: 'var(--omt-radius-pill)',
          }}
        >
          Local-only
        </span>
      </div>

      <textarea
        id="omt-scratchpad-textarea"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Capture quick thoughts, snippets, or today's primary focus..."
        rows={6}
        className="min-h-[150px] w-full flex-1 resize-none p-3.5 text-sm leading-relaxed outline-none placeholder:opacity-55"
        style={{
          backgroundColor: 'var(--omt-surface)',
          color: 'var(--omt-on-surface)',
          borderRadius: 'var(--omt-radius-control)',
          border: '1px solid var(--omt-outline-variant)',
        }}
      />
    </section>
  );
}
