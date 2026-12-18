import { useI18n } from '@/i18n/use-i18n';

export interface InspectorQuickSlidersProps {
  declarations: Record<string, string>;
  onSetProp: (prop: string, value: string) => void;
}

function parsePx(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? n : fallback;
}

function parseBlurPx(raw: string | undefined): number {
  if (!raw) return 0;
  const match = /blur\(\s*([\d.]+)px\s*\)/i.exec(raw);
  return match?.[1] ? Number.parseFloat(match[1]) : 0;
}

export function InspectorQuickSliders({
  declarations,
  onSetProp,
}: InspectorQuickSlidersProps) {
  const { t } = useI18n('style-editor');

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-semibold uppercase tracking-wider opacity-75">
        {t('styleEditor.inspector.quickSliders')}
      </span>
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-[11px]">
          <span>{t('styleEditor.inspector.radius')}</span>
          <input
            type="range"
            min={0}
            max={48}
            value={parsePx(declarations['border-radius'], 16)}
            onChange={(e) => onSetProp('border-radius', `${e.target.value}px`)}
            className="accent-[var(--omt-primary)]"
          />
        </label>
        <label className="flex flex-col gap-1 text-[11px]">
          <span>{t('styleEditor.inspector.opacity')}</span>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={parsePx(declarations.opacity, 1)}
            onChange={(e) => onSetProp('opacity', e.target.value)}
            className="accent-[var(--omt-primary)]"
          />
        </label>
        <label className="flex flex-col gap-1 text-[11px]">
          <span>{t('styleEditor.inspector.blur')}</span>
          <input
            type="range"
            min={0}
            max={36}
            value={parseBlurPx(declarations['backdrop-filter'])}
            onChange={(e) =>
              onSetProp(
                'backdrop-filter',
                Number(e.target.value) === 0 ? 'none' : `blur(${e.target.value}px)`,
              )
            }
            className="accent-[var(--omt-primary)]"
          />
        </label>
        <label className="flex flex-col gap-1 text-[11px]">
          <span>{t('styleEditor.inspector.padding')}</span>
          <input
            type="range"
            min={0}
            max={40}
            value={parsePx(declarations.padding, 16)}
            onChange={(e) => onSetProp('padding', `${e.target.value}px`)}
            className="accent-[var(--omt-primary)]"
          />
        </label>
      </div>
    </div>
  );
}
