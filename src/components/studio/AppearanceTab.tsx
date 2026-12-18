import { Check, Sparkle } from '@phosphor-icons/react';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { SEED_COLOR_PRESETS, WORKSPACE_PRESETS } from '@/themes/studio-presets';
import type {
  ColorMode,
  FontFamilyPreference,
  M3Variant,
  ThemeParadigm,
} from '@/themes/types';
import { Button, SegmentedControl, Surface } from '@/ui';

const M3_VARIANTS: readonly M3Variant[] = [
  'tonal-spot',
  'expressive',
  'vibrant',
  'monochrome',
];

const COLOR_MODES: readonly ColorMode[] = ['dark', 'light', 'system'];
const FONT_FAMILIES: readonly FontFamilyPreference[] = ['sans', 'serif', 'mono'];

export function AppearanceTab() {
  const { t } = useI18n('studio');
  const paradigm = useSettingsStore((s) => s.theme.paradigm);
  const mode = useSettingsStore((s) => s.theme.mode);
  const seedColor = useSettingsStore((s) => s.theme.seedColor);
  const m3Variant = useSettingsStore((s) => s.theme.m3Variant);
  const fontFamily = useSettingsStore((s) => s.theme.fontFamily);

  const setParadigm = useSettingsStore((s) => s.setParadigm);
  const setColorMode = useSettingsStore((s) => s.setColorMode);
  const setSeedColor = useSettingsStore((s) => s.setSeedColor);
  const setM3Variant = useSettingsStore((s) => s.setM3Variant);
  const setFontFamily = useSettingsStore((s) => s.setFontFamily);
  const applyWorkspacePreset = useSettingsStore((s) => s.applyWorkspacePreset);

  const paradigmOptions: Array<{
    id: ThemeParadigm;
    label: string;
    desc: string;
    highlight?: boolean;
  }> = [
    { id: 'zen-bento', label: 'Zen Bento', desc: t('studio.paradigm.zenDesc') },
    {
      id: 'material-you-m3',
      label: 'Material You (M3)',
      desc: t('studio.paradigm.m3Desc'),
      highlight: true,
    },
    {
      id: 'terminal-mono',
      label: 'Terminal Mono',
      desc: t('studio.paradigm.terminalDesc'),
    },
  ];

  const colorModeOptions = COLOR_MODES.map((item) => ({
    value: item,
    label: t(`studio.mode.${item}`),
  }));

  const fontOptions = FONT_FAMILIES.map((ff) => ({
    value: ff,
    label: t(`studio.font.${ff}`),
  }));

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('studio.paradigm')}
        </h3>
        <div className="flex flex-col gap-2">
          {paradigmOptions.map((opt) => {
            const selected = paradigm === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setParadigm(opt.id)}
                aria-pressed={selected}
                className={`omt-btn omt-m3-morph flex-col items-start gap-0.5 p-3 text-left ${
                  selected ? 'omt-btn-tonal' : 'omt-btn-secondary'
                }`}
                style={{
                  borderColor: selected
                    ? 'var(--omt-primary)'
                    : 'var(--omt-outline-variant)',
                }}
              >
                <span className="flex items-center gap-1.5 text-sm font-semibold">
                  {opt.highlight ? (
                    <Sparkle size={14} weight="fill" aria-hidden="true" />
                  ) : null}
                  {opt.label}
                </span>
                <span className="text-xs font-normal opacity-80">{opt.desc}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('studio.colorMode')}
        </h3>
        <SegmentedControl
          options={colorModeOptions}
          value={mode}
          onChange={setColorMode}
          ariaLabel={t('studio.colorMode')}
          size="md"
          fullWidth
        />
      </section>

      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
            {t('studio.seedColor')}
          </h3>
          <label className="inline-flex cursor-pointer items-center gap-2 font-mono text-xs">
            <span>{seedColor}</span>
            <input
              type="color"
              aria-label={t('studio.seedColor')}
              value={seedColor}
              onChange={(e) => setSeedColor(e.target.value)}
              className="h-6 w-8 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
        </div>
        <div className="grid grid-cols-6 gap-2">
          {SEED_COLOR_PRESETS.map((swatch) => {
            const active = seedColor.toLowerCase() === swatch.hex.toLowerCase();
            return (
              <button
                key={swatch.id}
                type="button"
                title={swatch.label}
                aria-label={swatch.label}
                onClick={() => setSeedColor(swatch.hex)}
                className="omt-focus-ring flex h-9 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-105"
                style={{
                  backgroundColor: swatch.hex,
                  outline: active ? '2px solid var(--omt-on-surface)' : undefined,
                  outlineOffset: active ? '2px' : undefined,
                }}
              >
                {active ? (
                  <Check
                    size={14}
                    weight="bold"
                    className="text-white"
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      {paradigm === 'material-you-m3' ? (
        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
            {t('studio.m3Variant')}
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {M3_VARIANTS.map((variant) => {
              const selected = m3Variant === variant;
              return (
                <button
                  key={variant}
                  type="button"
                  onClick={() => setM3Variant(variant)}
                  aria-pressed={selected}
                  className={`omt-btn flex-col items-start gap-0.5 p-2.5 text-left ${
                    selected ? 'omt-btn-tonal' : 'omt-btn-secondary'
                  }`}
                >
                  <span className="text-xs font-semibold">
                    {t(`studio.variant.${variant}`)}
                  </span>
                  <span className="text-[11px] font-normal opacity-75">
                    {t(`studio.variant.${variant}.desc`)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('studio.fontFamily')}
        </h3>
        <SegmentedControl
          options={fontOptions}
          value={fontFamily}
          onChange={setFontFamily}
          ariaLabel={t('studio.fontFamily')}
          size="md"
          fullWidth
        />
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('studio.presetsGallery')}
        </h3>
        <div className="flex flex-col gap-2">
          {WORKSPACE_PRESETS.map((preset) => (
            <Surface
              key={preset.id}
              variant="default"
              rounded="control"
              className="flex items-center justify-between gap-2 p-3"
            >
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-xs font-semibold">{preset.label}</span>
                <span className="text-[11px] opacity-75">{preset.desc}</span>
              </div>
              <Button
                variant="tonal"
                size="sm"
                pill
                onClick={() => applyWorkspacePreset(preset)}
              >
                {t('studio.applyPreset')}
              </Button>
            </Surface>
          ))}
        </div>
      </section>
    </div>
  );
}
