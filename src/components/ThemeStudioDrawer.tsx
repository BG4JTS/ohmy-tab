import {
  ArrowCounterClockwise,
  Check,
  DownloadSimple,
  Palette,
  Sparkle,
  UploadSimple,
  X,
} from '@phosphor-icons/react';
import { useState } from 'react';
import { useSettingsStore } from '@/stores/use-settings-store';
import { SEED_COLOR_PRESETS } from '@/themes/presets';
import type { ColorMode, M3Variant, ThemeParadigm } from '@/themes/types';

interface ThemeStudioDrawerProps {
  onClose: () => void;
}

const M3_VARIANTS: readonly { id: M3Variant; label: string; desc: string }[] = [
  { id: 'tonal-spot', label: 'Tonal Spot', desc: 'Balanced Android M3 default' },
  { id: 'expressive', label: 'Expressive', desc: 'Playful shifted tertiary hues' },
  { id: 'vibrant', label: 'Vibrant', desc: 'High-chroma dynamic accents' },
  { id: 'monochrome', label: 'Monochrome', desc: 'Pure architectural grayscale' },
];

const COLOR_MODES: readonly { id: ColorMode; label: string }[] = [
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
  { id: 'system', label: 'System' },
];

export default function ThemeStudioDrawer({ onClose }: ThemeStudioDrawerProps) {
  const paradigm = useSettingsStore((s) => s.theme.paradigm);
  const mode = useSettingsStore((s) => s.theme.mode);
  const seedColor = useSettingsStore((s) => s.theme.seedColor);
  const m3Variant = useSettingsStore((s) => s.theme.m3Variant);
  const customCss = useSettingsStore((s) => s.theme.customCss);
  const use24Hour = useSettingsStore((s) => s.clock.use24Hour);
  const showSeconds = useSettingsStore((s) => s.clock.showSeconds);

  const setParadigm = useSettingsStore((s) => s.setParadigm);
  const setColorMode = useSettingsStore((s) => s.setColorMode);
  const setSeedColor = useSettingsStore((s) => s.setSeedColor);
  const setM3Variant = useSettingsStore((s) => s.setM3Variant);
  const setCustomCss = useSettingsStore((s) => s.setCustomCss);
  const updateClock = useSettingsStore((s) => s.updateClock);
  const exportDotfilesJson = useSettingsStore((s) => s.exportDotfilesJson);
  const importDotfilesJson = useSettingsStore((s) => s.importDotfilesJson);
  const resetDefaults = useSettingsStore((s) => s.resetDefaults);

  const [dotfilesText, setDotfilesText] = useState('');
  const [importFeedback, setImportFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const selectParadigm = (next: ThemeParadigm) => {
    setParadigm(next);
  };

  const handleExportDownload = () => {
    const json = exportDotfilesJson();
    setDotfilesText(json);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'ohmytab.dotfiles.json';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleImportApply = () => {
    const result = importDotfilesJson(dotfilesText);
    if (result.ok) {
      setImportFeedback({ ok: true, message: 'Dotfiles applied.' });
    } else {
      setImportFeedback({ ok: false, message: result.error });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close Theme Studio overlay"
        onClick={onClose}
        className="fixed inset-0 cursor-default bg-black/45"
      />

      <aside
        aria-label="Theme Studio and Customization"
        className="relative z-10 flex h-full w-full max-w-md flex-col gap-6 overflow-y-auto p-6"
        style={{
          backgroundColor: 'var(--omt-surface-highest)',
          color: 'var(--omt-on-surface)',
          borderLeft: '1px solid var(--omt-outline-variant)',
        }}
      >
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Palette
              size={22}
              weight="duotone"
              aria-hidden="true"
              style={{ color: 'var(--omt-primary)' }}
            />
            <h2 className="text-lg font-semibold tracking-tight">Theme Studio</h2>
          </div>

          <button
            type="button"
            aria-label="Close Theme Studio"
            onClick={onClose}
            className="omt-interactive cursor-pointer p-2"
            style={{ borderRadius: 'var(--omt-radius-pill)' }}
          >
            <X size={18} weight="bold" aria-hidden="true" />
          </button>
        </header>

        {/* 1. Design Paradigm Selector */}
        <section className="flex flex-col gap-2.5">
          <h3 className="text-xs font-semibold tracking-wider uppercase opacity-75">
            Design Language Paradigm
          </h3>

          <div className="grid grid-cols-1 gap-2.5">
            <button
              type="button"
              onClick={() => selectParadigm('zen-bento')}
              aria-pressed={paradigm === 'zen-bento'}
              className="flex cursor-pointer flex-col items-start gap-1 p-3.5 text-left transition-colors"
              style={{
                backgroundColor:
                  paradigm === 'zen-bento'
                    ? 'var(--omt-primary-container)'
                    : 'var(--omt-surface)',
                color:
                  paradigm === 'zen-bento'
                    ? 'var(--omt-on-primary-container)'
                    : 'var(--omt-on-surface)',
                borderRadius: 'var(--omt-radius-control)',
                border: '1px solid var(--omt-outline-variant)',
              }}
            >
              <span className="flex w-full items-center justify-between text-sm font-semibold">
                <span>Zen Bento (Default)</span>
                {paradigm === 'zen-bento' ? (
                  <Check size={16} weight="bold" aria-hidden="true" />
                ) : null}
              </span>
              <span className="text-xs opacity-80">
                Calm mineral neutrals, 1px specular border, 16px geometry.
              </span>
            </button>

            <button
              type="button"
              onClick={() => selectParadigm('material-you-m3')}
              aria-pressed={paradigm === 'material-you-m3'}
              className="omt-m3-morph flex cursor-pointer flex-col items-start gap-1 p-3.5 text-left transition-colors"
              style={{
                backgroundColor:
                  paradigm === 'material-you-m3'
                    ? 'var(--omt-primary-container)'
                    : 'var(--omt-surface)',
                color:
                  paradigm === 'material-you-m3'
                    ? 'var(--omt-on-primary-container)'
                    : 'var(--omt-on-surface)',
                borderRadius: 'var(--omt-radius-control)',
                border: '1px solid var(--omt-outline-variant)',
              }}
            >
              <span className="flex w-full items-center justify-between text-sm font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkle size={15} weight="fill" aria-hidden="true" />
                  Material You (Google M3)
                </span>
                {paradigm === 'material-you-m3' ? (
                  <Check size={16} weight="bold" aria-hidden="true" />
                ) : null}
              </span>
              <span className="text-xs opacity-80">
                Authentic HCT dynamic tonal elevation, 28px organic containers &
                full-pill surfaces.
              </span>
            </button>
          </div>
        </section>

        {/* 2. Material Design 3 Variant & HCT Swatch Strip */}
        {paradigm === 'material-you-m3' ? (
          <section className="flex flex-col gap-2.5">
            <h3 className="text-xs font-semibold tracking-wider uppercase opacity-75">
              Material 3 HCT Scheme Variant
            </h3>

            <div className="grid grid-cols-2 gap-2">
              {M3_VARIANTS.map((variant) => {
                const active = m3Variant === variant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setM3Variant(variant.id)}
                    aria-pressed={active}
                    className="omt-m3-morph flex cursor-pointer flex-col items-start gap-0.5 p-3 text-left"
                    style={{
                      backgroundColor: active
                        ? 'var(--omt-primary)'
                        : 'var(--omt-surface)',
                      color: active ? 'var(--omt-on-primary)' : 'var(--omt-on-surface)',
                      borderRadius: 'var(--omt-radius-control)',
                    }}
                  >
                    <span className="text-xs font-semibold">{variant.label}</span>
                    <span className="text-[11px] opacity-80">{variant.desc}</span>
                  </button>
                );
              })}
            </div>

            <div
              role="img"
              aria-label="Live HCT dynamic tonal palette preview"
              className="grid grid-cols-5 overflow-hidden p-1"
              style={{
                backgroundColor: 'var(--omt-surface-lowest)',
                borderRadius: 'var(--omt-radius-pill)',
              }}
            >
              <span
                title="Primary"
                className="h-5"
                style={{ backgroundColor: 'var(--omt-primary)' }}
              />
              <span
                title="Primary Container"
                className="h-5"
                style={{ backgroundColor: 'var(--omt-primary-container)' }}
              />
              <span
                title="Secondary Container"
                className="h-5"
                style={{ backgroundColor: 'var(--omt-secondary-container)' }}
              />
              <span
                title="Tertiary Container"
                className="h-5"
                style={{ backgroundColor: 'var(--omt-tertiary-container)' }}
              />
              <span
                title="Surface Container High"
                className="h-5"
                style={{ backgroundColor: 'var(--omt-surface-high)' }}
              />
            </div>
          </section>
        ) : null}

        {/* 3. Seed Color & Appearance Mode */}
        <section className="flex flex-col gap-3">
          <h3 className="text-xs font-semibold tracking-wider uppercase opacity-75">
            Dynamic Seed Color & Mode
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            {SEED_COLOR_PRESETS.map((preset) => {
              const selected = seedColor.toLowerCase() === preset.hex.toLowerCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-label={`Seed color ${preset.label}`}
                  aria-pressed={selected}
                  onClick={() => setSeedColor(preset.hex)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-transform active:scale-95"
                  style={{
                    backgroundColor: preset.hex,
                    outline: selected ? '2px solid var(--omt-on-surface)' : 'none',
                    outlineOffset: '2px',
                  }}
                >
                  {selected ? <Check size={14} weight="bold" color="#ffffff" /> : null}
                </button>
              );
            })}

            <label
              htmlFor="omt-custom-seed-picker"
              className="inline-flex cursor-pointer items-center gap-2 px-3 py-1.5 text-xs font-medium"
              style={{
                backgroundColor: 'var(--omt-surface)',
                borderRadius: 'var(--omt-radius-pill)',
              }}
            >
              <span>Custom</span>
              <input
                id="omt-custom-seed-picker"
                type="color"
                value={seedColor}
                onChange={(e) => setSeedColor(e.target.value)}
                className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
              />
            </label>
          </div>

          <div
            className="grid grid-cols-3 gap-1.5 p-1"
            style={{
              backgroundColor: 'var(--omt-surface)',
              borderRadius: 'var(--omt-radius-pill)',
            }}
          >
            {COLOR_MODES.map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setColorMode(item.id)}
                  aria-pressed={active}
                  className="cursor-pointer py-1.5 text-xs font-semibold"
                  style={{
                    backgroundColor: active ? 'var(--omt-primary)' : 'transparent',
                    color: active ? 'var(--omt-on-primary)' : 'var(--omt-on-surface)',
                    borderRadius: 'var(--omt-radius-pill)',
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Clock Options */}
        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold tracking-wider uppercase opacity-75">
            Clock Format
          </h3>
          <div className="flex items-center gap-4">
            <label
              htmlFor="omt-clock-24h"
              className="inline-flex cursor-pointer items-center gap-2 text-sm"
            >
              <input
                id="omt-clock-24h"
                type="checkbox"
                checked={use24Hour}
                onChange={(e) => updateClock({ use24Hour: e.target.checked })}
              />
              24-hour clock
            </label>

            <label
              htmlFor="omt-clock-seconds"
              className="inline-flex cursor-pointer items-center gap-2 text-sm"
            >
              <input
                id="omt-clock-seconds"
                type="checkbox"
                checked={showSeconds}
                onChange={(e) => updateClock({ showSeconds: e.target.checked })}
              />
              Show seconds
            </label>
          </div>
        </section>

        {/* 5. Custom CSS */}
        <section className="flex flex-col gap-2">
          <label
            htmlFor="omt-custom-css-input"
            className="text-xs font-semibold tracking-wider uppercase opacity-75"
          >
            Custom CSS Override
          </label>
          <textarea
            id="omt-custom-css-input"
            rows={3}
            value={customCss}
            onChange={(e) => setCustomCss(e.target.value)}
            placeholder=":root { /* override --omt-* tokens */ }"
            spellCheck={false}
            className="w-full p-3 font-mono text-xs outline-none"
            style={{
              backgroundColor: 'var(--omt-surface-lowest)',
              color: 'var(--omt-on-surface)',
              borderRadius: 'var(--omt-radius-control)',
              border: '1px solid var(--omt-outline-variant)',
            }}
          />
        </section>

        {/* 6. Dotfiles Import / Export */}
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="omt-dotfiles-textarea"
              className="text-xs font-semibold tracking-wider uppercase opacity-75"
            >
              Dotfiles JSON Backup
            </label>
            <button
              type="button"
              onClick={handleExportDownload}
              className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--omt-secondary-container)',
                color: 'var(--omt-on-secondary-container)',
                borderRadius: 'var(--omt-radius-pill)',
              }}
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              Export JSON
            </button>
          </div>

          <textarea
            id="omt-dotfiles-textarea"
            rows={3}
            value={dotfilesText}
            onChange={(e) => setDotfilesText(e.target.value)}
            placeholder="Paste ohmytab.dotfiles.json content here to restore..."
            spellCheck={false}
            className="w-full p-3 font-mono text-xs outline-none"
            style={{
              backgroundColor: 'var(--omt-surface-lowest)',
              color: 'var(--omt-on-surface)',
              borderRadius: 'var(--omt-radius-control)',
              border: '1px solid var(--omt-outline-variant)',
            }}
          />

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleImportApply}
              className="inline-flex cursor-pointer items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--omt-primary)',
                color: 'var(--omt-on-primary)',
                borderRadius: 'var(--omt-radius-pill)',
              }}
            >
              <UploadSimple size={14} weight="bold" aria-hidden="true" />
              Apply Dotfiles
            </button>

            <button
              type="button"
              onClick={resetDefaults}
              className="inline-flex cursor-pointer items-center gap-1 px-3 py-1.5 text-xs font-medium"
              style={{
                backgroundColor: 'var(--omt-surface)',
                color: 'var(--omt-on-surface-variant)',
                borderRadius: 'var(--omt-radius-pill)',
              }}
            >
              <ArrowCounterClockwise size={14} aria-hidden="true" />
              Reset
            </button>
          </div>

          {importFeedback ? (
            <p
              role="status"
              className="text-xs font-medium"
              style={{
                color: importFeedback.ok ? 'var(--omt-primary)' : '#ef4444',
              }}
            >
              {importFeedback.message}
            </p>
          ) : null}
        </section>
      </aside>
    </div>
  );
}
