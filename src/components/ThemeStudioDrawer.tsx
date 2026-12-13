import {
  ArrowCounterClockwise,
  Check,
  Copy,
  DownloadSimple,
  Image as ImageIcon,
  Layout,
  Palette,
  ShareNetwork,
  Sliders,
  Sparkle,
  Storefront,
  Trash,
  UploadSimple,
  X,
} from '@phosphor-icons/react';
import { type ChangeEvent, type FormEvent, useState } from 'react';
import type { LocalePreference } from '@/i18n/messages';
import { useI18n } from '@/i18n/use-i18n';
import {
  encodeShareCode,
  type LiveWallpaperId,
  type OnlineWallpaperCategory,
  parseDotfilesJson,
  type WallpaperSource,
} from '@/schemas/dotfiles';
import { clearLocalWallpaper, saveLocalWallpaper } from '@/storage/wallpaper-db';
import { useSettingsStore } from '@/stores/use-settings-store';
import { WALLPAPER_PRESETS } from '@/themes/presets';
import { SEED_COLOR_PRESETS, WORKSPACE_PRESETS } from '@/themes/studio-presets';
import type {
  ColorMode,
  FontFamilyPreference,
  M3Variant,
  ThemeParadigm,
} from '@/themes/types';
import { WIDGET_REGISTRY } from '@/widgets/registry';

interface ThemeStudioDrawerProps {
  onClose: () => void;
  onOpenStore?: () => void;
}

type StudioTab = 'appearance' | 'wallpaper' | 'layout' | 'dotfiles';

const M3_VARIANTS: readonly M3Variant[] = [
  'tonal-spot',
  'expressive',
  'vibrant',
  'monochrome',
];

const COLOR_MODES: readonly ColorMode[] = ['dark', 'light', 'system'];
const FONT_FAMILIES: readonly FontFamilyPreference[] = ['sans', 'serif', 'mono'];
const WALLPAPER_SOURCES: readonly WallpaperSource[] = [
  'none',
  'preset',
  'bing',
  'online',
  'live',
  'local',
];
const ONLINE_CATEGORIES: readonly OnlineWallpaperCategory[] = [
  'nature',
  'minimal',
  'architecture',
  'space',
  'dark',
  'custom',
];
const LIVE_WALLPAPERS: readonly LiveWallpaperId[] = [
  'aurora',
  'starfield',
  'rain',
  'waves',
];

export default function ThemeStudioDrawer({
  onClose,
  onOpenStore,
}: ThemeStudioDrawerProps) {
  const { t, resolvedLocale } = useI18n();
  const locale = useSettingsStore((s) => s.locale);
  const paradigm = useSettingsStore((s) => s.theme.paradigm);
  const mode = useSettingsStore((s) => s.theme.mode);
  const seedColor = useSettingsStore((s) => s.theme.seedColor);
  const m3Variant = useSettingsStore((s) => s.theme.m3Variant);
  const fontFamily = useSettingsStore((s) => s.theme.fontFamily);
  const customCss = useSettingsStore((s) => s.theme.customCss);
  const wallpaper = useSettingsStore((s) => s.wallpaper);
  const use24Hour = useSettingsStore((s) => s.clock.use24Hour);
  const showSeconds = useSettingsStore((s) => s.clock.showSeconds);
  const desktopItems = useSettingsStore((s) => s.layout.desktopItems);
  const searchEngines = useSettingsStore((s) => s.searchEngines);

  const setLocale = useSettingsStore((s) => s.setLocale);
  const setParadigm = useSettingsStore((s) => s.setParadigm);
  const setColorMode = useSettingsStore((s) => s.setColorMode);
  const setSeedColor = useSettingsStore((s) => s.setSeedColor);
  const setM3Variant = useSettingsStore((s) => s.setM3Variant);
  const setFontFamily = useSettingsStore((s) => s.setFontFamily);
  const setCustomCss = useSettingsStore((s) => s.setCustomCss);
  const updateWallpaper = useSettingsStore((s) => s.updateWallpaper);
  const updateClock = useSettingsStore((s) => s.updateClock);
  const removeDesktopItem = useSettingsStore((s) => s.removeDesktopItem);
  const addSearchEngine = useSettingsStore((s) => s.addSearchEngine);
  const removeSearchEngine = useSettingsStore((s) => s.removeSearchEngine);
  const applyWorkspacePreset = useSettingsStore((s) => s.applyWorkspacePreset);
  const getDotfilesSnapshot = useSettingsStore((s) => s.getDotfilesSnapshot);
  const exportDotfilesJson = useSettingsStore((s) => s.exportDotfilesJson);
  const applyImportedDotfiles = useSettingsStore((s) => s.applyImportedDotfiles);
  const resetDefaults = useSettingsStore((s) => s.resetDefaults);

  const activeWidgetTiles = desktopItems.filter((item) => item.kind === 'widget');
  const activeAppCount = desktopItems.length - activeWidgetTiles.length;

  const [tab, setTab] = useState<StudioTab>('appearance');
  const [dotfilesText, setDotfilesText] = useState('');
  const [importFeedback, setImportFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [extractStatus, setExtractStatus] = useState<string | null>(null);

  const [engLabel, setEngLabel] = useState('');
  const [engPrefix, setEngPrefix] = useState('');
  const [engUrl, setEngUrl] = useState('');
  const [engError, setEngError] = useState<string | null>(null);

  const handleWallpaperUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    await saveLocalWallpaper(file);
    updateWallpaper({ source: 'local' });
    window.dispatchEvent(new Event('omt:wallpaper-updated'));

    if (wallpaper.autoExtractM3 && file.type.startsWith('image/')) {
      setExtractStatus(t('studio.wallpaper.extracting'));
      const { extractSeedColorFromBlob } = await import('@/themes/wallpaper-quantizer');
      const extracted = await extractSeedColorFromBlob(file);
      if (extracted) {
        setSeedColor(extracted);
        setParadigm('material-you-m3');
        setExtractStatus(t('studio.wallpaper.extracted', { hex: extracted }));
      } else {
        setExtractStatus(null);
      }
    }
  };

  const handleClearWallpaper = async () => {
    await clearLocalWallpaper();
    updateWallpaper({ source: 'none' });
    window.dispatchEvent(new Event('omt:wallpaper-updated'));
    setExtractStatus(null);
  };

  const handleAddEngine = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const res = addSearchEngine(engLabel, engPrefix, engUrl);
    if (!res.ok) {
      setEngError(res.error ?? 'Invalid engine');
      return;
    }
    setEngLabel('');
    setEngPrefix('');
    setEngUrl('');
    setEngError(null);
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

  const handleCopyShareCode = async () => {
    const code = encodeShareCode(getDotfilesSnapshot());
    setDotfilesText(code);
    try {
      await navigator.clipboard?.writeText(code);
      setImportFeedback({ ok: true, message: t('studio.dotfiles.copiedShare') });
    } catch {
      setImportFeedback({ ok: true, message: `${code.slice(0, 28)}...` });
    }
  };

  const handleImportApply = () => {
    const result = parseDotfilesJson(dotfilesText);
    if (result.ok) {
      applyImportedDotfiles(result.data);
      setImportFeedback({ ok: true, message: t('studio.dotfiles.applied') });
    } else {
      setImportFeedback({ ok: false, message: result.error });
    }
  };

  const tabs: Array<{ id: StudioTab; label: string; icon: typeof Palette }> = [
    { id: 'appearance', label: t('studio.tab.appearance'), icon: Palette },
    { id: 'wallpaper', label: t('studio.tab.wallpaper'), icon: ImageIcon },
    { id: 'layout', label: t('studio.tab.layout'), icon: Layout },
    { id: 'dotfiles', label: t('studio.tab.dotfiles'), icon: ShareNetwork },
  ];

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

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label={t('studio.close')}
        onClick={onClose}
        className="fixed inset-0 cursor-default bg-black/45"
      />

      <aside
        aria-label={t('studio.title')}
        className="relative z-10 flex h-full w-full max-w-md flex-col gap-5 overflow-y-auto p-6"
        style={{
          backgroundColor: 'var(--omt-surface-highest)',
          color: 'var(--omt-on-surface)',
          borderLeft: '1px solid var(--omt-outline-variant)',
        }}
      >
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Sliders
              size={20}
              weight="duotone"
              aria-hidden="true"
              style={{ color: 'var(--omt-primary)' }}
            />
            <h2 className="text-lg font-semibold tracking-tight">
              {t('studio.title')}
            </h2>
          </div>

          <button
            type="button"
            aria-label={t('studio.close')}
            onClick={onClose}
            className="omt-interactive cursor-pointer p-2"
            style={{ borderRadius: 'var(--omt-radius-pill)' }}
          >
            <X size={18} weight="bold" aria-hidden="true" />
          </button>
        </header>

        {/* Studio Navigation Tabs */}
        <nav aria-label="Studio sections" className="grid grid-cols-4 gap-1.5">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                aria-pressed={active}
                className="omt-m3-morph flex cursor-pointer flex-col items-center gap-1 px-2 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: active
                    ? 'var(--omt-primary-container)'
                    : 'var(--omt-surface)',
                  color: active
                    ? 'var(--omt-on-primary-container)'
                    : 'var(--omt-on-surface-variant)',
                  borderRadius: 'var(--omt-radius-control)',
                }}
              >
                <Icon
                  size={16}
                  weight={active ? 'fill' : 'regular'}
                  aria-hidden="true"
                />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* TAB 1: APPEARANCE */}
        {tab === 'appearance' ? (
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
                      className="omt-m3-morph flex cursor-pointer flex-col gap-0.5 p-3 text-left"
                      style={{
                        backgroundColor: selected
                          ? 'var(--omt-primary-container)'
                          : 'var(--omt-surface)',
                        color: selected
                          ? 'var(--omt-on-primary-container)'
                          : 'var(--omt-on-surface)',
                        borderRadius: 'var(--omt-radius-control)',
                        border: selected
                          ? '1px solid var(--omt-primary)'
                          : '1px solid var(--omt-outline-variant)',
                      }}
                    >
                      <span className="flex items-center gap-1.5 text-sm font-semibold">
                        {opt.highlight ? (
                          <Sparkle size={14} weight="fill" aria-hidden="true" />
                        ) : null}
                        {opt.label}
                      </span>
                      <span className="text-xs opacity-80">{opt.desc}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
                {t('studio.colorMode')}
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {COLOR_MODES.map((item) => {
                  const selected = mode === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setColorMode(item)}
                      aria-pressed={selected}
                      className="cursor-pointer py-2 text-xs font-semibold"
                      style={{
                        backgroundColor: selected
                          ? 'var(--omt-primary)'
                          : 'var(--omt-surface)',
                        color: selected
                          ? 'var(--omt-on-primary)'
                          : 'var(--omt-on-surface)',
                        borderRadius: 'var(--omt-radius-pill)',
                      }}
                    >
                      {t(`studio.mode.${item}`)}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
                  {t('studio.seedColor')}
                </h3>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-mono">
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
                      className="flex h-9 cursor-pointer items-center justify-center rounded-full"
                      style={{
                        backgroundColor: swatch.hex,
                        outline: active ? '2px solid var(--omt-on-surface)' : 'none',
                        outlineOffset: '2px',
                      }}
                    >
                      {active ? (
                        <Check
                          size={14}
                          weight="bold"
                          color="#fff"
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
                        className="flex cursor-pointer flex-col gap-0.5 p-2.5 text-left"
                        style={{
                          backgroundColor: selected
                            ? 'var(--omt-primary-container)'
                            : 'var(--omt-surface)',
                          color: selected
                            ? 'var(--omt-on-primary-container)'
                            : 'var(--omt-on-surface)',
                          borderRadius: 'var(--omt-radius-control)',
                        }}
                      >
                        <span className="text-xs font-semibold">
                          {t(`studio.variant.${variant}`)}
                        </span>
                        <span className="text-[11px] opacity-75">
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
              <div className="grid grid-cols-3 gap-2">
                {FONT_FAMILIES.map((ff) => {
                  const selected = fontFamily === ff;
                  return (
                    <button
                      key={ff}
                      type="button"
                      onClick={() => setFontFamily(ff)}
                      aria-pressed={selected}
                      className="cursor-pointer py-2 text-xs font-semibold"
                      style={{
                        backgroundColor: selected
                          ? 'var(--omt-primary-container)'
                          : 'var(--omt-surface)',
                        color: selected
                          ? 'var(--omt-on-primary-container)'
                          : 'var(--omt-on-surface)',
                        borderRadius: 'var(--omt-radius-control)',
                      }}
                    >
                      {t(`studio.font.${ff}`)}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
                {t('studio.presetsGallery')}
              </h3>
              <div className="flex flex-col gap-2">
                {WORKSPACE_PRESETS.map((preset) => (
                  <div
                    key={preset.id}
                    className="flex items-center justify-between gap-2 p-3"
                    style={{
                      backgroundColor: 'var(--omt-surface)',
                      borderRadius: 'var(--omt-radius-control)',
                    }}
                  >
                    <div className="flex flex-col">
                      <span className="text-xs font-semibold">{preset.label}</span>
                      <span className="text-[11px] opacity-75">{preset.desc}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => applyWorkspacePreset(preset)}
                      className="cursor-pointer px-3 py-1 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--omt-primary-container)',
                        color: 'var(--omt-on-primary-container)',
                        borderRadius: 'var(--omt-radius-pill)',
                      }}
                    >
                      {t('studio.applyPreset')}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : null}

        {/* TAB 2: WALLPAPER */}
        {tab === 'wallpaper' ? (
          <div className="flex flex-col gap-5">
            <section className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
                {t('studio.wallpaper.source')}
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {WALLPAPER_SOURCES.map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => updateWallpaper({ source: src })}
                    aria-pressed={wallpaper.source === src}
                    className="cursor-pointer px-1.5 py-2 text-[11px] font-semibold"
                    style={{
                      backgroundColor:
                        wallpaper.source === src
                          ? 'var(--omt-primary)'
                          : 'var(--omt-surface)',
                      color:
                        wallpaper.source === src
                          ? 'var(--omt-on-primary)'
                          : 'var(--omt-on-surface)',
                      borderRadius: 'var(--omt-radius-pill)',
                    }}
                  >
                    {t(`studio.wallpaper.${src}`)}
                  </button>
                ))}
              </div>
            </section>

            {wallpaper.source === 'bing' ? (
              <div
                className="flex items-center justify-between gap-2 p-3 text-xs"
                style={{
                  backgroundColor: 'var(--omt-surface)',
                  borderRadius: 'var(--omt-radius-control)',
                }}
              >
                <span className="font-medium">
                  {wallpaper.bingIndex === 0
                    ? t('studio.wallpaper.bingToday')
                    : t('studio.wallpaper.bingDay', { n: wallpaper.bingIndex })}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={wallpaper.bingIndex >= 7}
                    onClick={() =>
                      updateWallpaper({
                        bingIndex: Math.min(7, wallpaper.bingIndex + 1),
                      })
                    }
                    className="cursor-pointer px-2.5 py-1 text-xs font-semibold disabled:opacity-40"
                    style={{
                      backgroundColor: 'var(--omt-secondary-container)',
                      color: 'var(--omt-on-secondary-container)',
                      borderRadius: 'var(--omt-radius-pill)',
                    }}
                  >
                    {t('studio.wallpaper.bingPrev')}
                  </button>
                  <button
                    type="button"
                    disabled={wallpaper.bingIndex <= 0}
                    onClick={() =>
                      updateWallpaper({
                        bingIndex: Math.max(0, wallpaper.bingIndex - 1),
                      })
                    }
                    className="cursor-pointer px-2.5 py-1 text-xs font-semibold disabled:opacity-40"
                    style={{
                      backgroundColor: 'var(--omt-secondary-container)',
                      color: 'var(--omt-on-secondary-container)',
                      borderRadius: 'var(--omt-radius-pill)',
                    }}
                  >
                    {t('studio.wallpaper.bingNext')}
                  </button>
                </div>
              </div>
            ) : null}

            {wallpaper.source === 'online' ? (
              <div className="flex flex-col gap-2.5">
                <div className="grid grid-cols-3 gap-1.5">
                  {ONLINE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => updateWallpaper({ onlineCategory: cat })}
                      aria-pressed={wallpaper.onlineCategory === cat}
                      className="cursor-pointer py-1.5 text-xs font-semibold"
                      style={{
                        backgroundColor:
                          wallpaper.onlineCategory === cat
                            ? 'var(--omt-primary-container)'
                            : 'var(--omt-surface)',
                        color:
                          wallpaper.onlineCategory === cat
                            ? 'var(--omt-on-primary-container)'
                            : 'var(--omt-on-surface)',
                        borderRadius: 'var(--omt-radius-control)',
                      }}
                    >
                      {t(`studio.wallpaper.online.${cat}`)}
                    </button>
                  ))}
                </div>
                {wallpaper.onlineCategory === 'custom' ? (
                  <input
                    type="url"
                    value={wallpaper.customUrl}
                    onChange={(e) => updateWallpaper({ customUrl: e.target.value })}
                    placeholder={t('studio.wallpaper.customUrlPlaceholder')}
                    aria-label={t('studio.wallpaper.online.custom')}
                    className="px-3 py-2 text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--omt-surface)',
                      color: 'var(--omt-on-surface)',
                      borderRadius: 'var(--omt-radius-control)',
                      border: '1px solid var(--omt-outline-variant)',
                    }}
                  />
                ) : null}
              </div>
            ) : null}

            {wallpaper.source === 'live' ? (
              <div className="grid grid-cols-2 gap-2">
                {LIVE_WALLPAPERS.map((liveId) => (
                  <button
                    key={liveId}
                    type="button"
                    onClick={() => updateWallpaper({ liveId })}
                    aria-pressed={wallpaper.liveId === liveId}
                    className="cursor-pointer py-2.5 text-xs font-semibold"
                    style={{
                      backgroundColor:
                        wallpaper.liveId === liveId
                          ? 'var(--omt-primary-container)'
                          : 'var(--omt-surface)',
                      color:
                        wallpaper.liveId === liveId
                          ? 'var(--omt-on-primary-container)'
                          : 'var(--omt-on-surface)',
                      borderRadius: 'var(--omt-radius-control)',
                      border:
                        wallpaper.liveId === liveId
                          ? '1px solid var(--omt-primary)'
                          : '1px solid var(--omt-outline-variant)',
                    }}
                  >
                    {t(`studio.wallpaper.live.${liveId}`)}
                  </button>
                ))}
              </div>
            ) : null}

            {wallpaper.source === 'preset' ? (
              <div className="grid grid-cols-2 gap-2">
                {WALLPAPER_PRESETS.map((item) => {
                  const selected = wallpaper.presetId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => updateWallpaper({ presetId: item.id })}
                      className="flex h-16 cursor-pointer items-end p-2.5 text-left text-xs font-semibold text-white"
                      style={{
                        backgroundImage: item.darkCss,
                        borderRadius: 'var(--omt-radius-control)',
                        outline: selected ? '2px solid var(--omt-primary)' : 'none',
                      }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {wallpaper.source === 'local' ? (
              <div className="flex flex-col gap-3">
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={wallpaper.autoExtractM3}
                    onChange={(e) =>
                      updateWallpaper({ autoExtractM3: e.target.checked })
                    }
                    className="accent-[var(--omt-primary)]"
                  />
                  {t('studio.wallpaper.autoExtract')}
                </label>

                <div className="flex items-center gap-2">
                  <label
                    className="omt-m3-morph inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--omt-primary)',
                      color: 'var(--omt-on-primary)',
                      borderRadius: 'var(--omt-radius-pill)',
                    }}
                  >
                    <UploadSimple size={14} weight="bold" aria-hidden="true" />
                    {t('studio.wallpaper.upload')}
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={(e) => void handleWallpaperUpload(e)}
                      className="sr-only"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => void handleClearWallpaper()}
                    className="cursor-pointer px-3 py-2 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--omt-secondary-container)',
                      color: 'var(--omt-on-secondary-container)',
                      borderRadius: 'var(--omt-radius-pill)',
                    }}
                  >
                    {t('studio.wallpaper.clear')}
                  </button>
                </div>

                {extractStatus ? (
                  <p
                    className="text-xs font-medium"
                    style={{ color: 'var(--omt-primary)' }}
                  >
                    {extractStatus}
                  </p>
                ) : null}
              </div>
            ) : null}

            {wallpaper.source !== 'none' ? (
              <div className="flex flex-col gap-3">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="flex justify-between">
                    <span>{t('studio.wallpaper.blur')}</span>
                    <span className="tabular-nums">{wallpaper.blur}px</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={24}
                    step={1}
                    value={wallpaper.blur}
                    onChange={(e) => updateWallpaper({ blur: Number(e.target.value) })}
                    className="accent-[var(--omt-primary)]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs">
                  <span className="flex justify-between">
                    <span>{t('studio.wallpaper.dim')}</span>
                    <span className="tabular-nums">
                      {Math.round(wallpaper.dim * 100)}%
                    </span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={0.8}
                    step={0.05}
                    value={wallpaper.dim}
                    onChange={(e) => updateWallpaper({ dim: Number(e.target.value) })}
                    className="accent-[var(--omt-primary)]"
                  />
                </label>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* TAB 3: LAYOUT & WIDGETS */}
        {tab === 'layout' ? (
          <div className="flex flex-col gap-5">
            <section className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
                {t('studio.language')}
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'auto', label: t('studio.lang.auto') },
                    { id: 'zh-CN', label: t('studio.lang.zh') },
                    { id: 'en-US', label: t('studio.lang.en') },
                  ] as const satisfies readonly {
                    id: LocalePreference;
                    label: string;
                  }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLocale(item.id)}
                    aria-pressed={locale === item.id}
                    className="cursor-pointer py-2 text-xs font-semibold"
                    style={{
                      backgroundColor:
                        locale === item.id
                          ? 'var(--omt-primary-container)'
                          : 'var(--omt-surface)',
                      color:
                        locale === item.id
                          ? 'var(--omt-on-primary-container)'
                          : 'var(--omt-on-surface)',
                      borderRadius: 'var(--omt-radius-control)',
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
                {t('studio.clock')}
              </h3>
              <div className="flex flex-col gap-2">
                <div
                  className="flex items-center justify-between px-3 py-2.5 text-sm"
                  style={{
                    backgroundColor: 'var(--omt-surface)',
                    borderRadius: 'var(--omt-radius-control)',
                  }}
                >
                  <span>{t('studio.clock.24h')}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={use24Hour}
                    aria-label={t('studio.clock.24h')}
                    onClick={() => updateClock({ use24Hour: !use24Hour })}
                    className="relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors"
                    style={{
                      backgroundColor: use24Hour
                        ? 'var(--omt-primary)'
                        : 'var(--omt-outline-variant)',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="block h-4 w-4 rounded-full transition-transform"
                      style={{
                        backgroundColor: use24Hour
                          ? 'var(--omt-on-primary)'
                          : 'var(--omt-on-surface)',
                        transform: use24Hour ? 'translateX(24px)' : 'translateX(4px)',
                      }}
                    />
                  </button>
                </div>
                <div
                  className="flex items-center justify-between px-3 py-2.5 text-sm"
                  style={{
                    backgroundColor: 'var(--omt-surface)',
                    borderRadius: 'var(--omt-radius-control)',
                  }}
                >
                  <span>{t('studio.clock.seconds')}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={showSeconds}
                    aria-label={t('studio.clock.seconds')}
                    onClick={() => updateClock({ showSeconds: !showSeconds })}
                    className="relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors"
                    style={{
                      backgroundColor: showSeconds
                        ? 'var(--omt-primary)'
                        : 'var(--omt-outline-variant)',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="block h-4 w-4 rounded-full transition-transform"
                      style={{
                        backgroundColor: showSeconds
                          ? 'var(--omt-on-primary)'
                          : 'var(--omt-on-surface)',
                        transform: showSeconds ? 'translateX(24px)' : 'translateX(4px)',
                      }}
                    />
                  </button>
                </div>
              </div>
            </section>

            <section className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
                  {t('studio.bentoWidgets')}
                </h3>
                <span
                  className="tabular-nums text-[11px]"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  {resolvedLocale === 'zh-CN'
                    ? `${activeWidgetTiles.length} 组件 · ${activeAppCount} 图标`
                    : `${activeWidgetTiles.length} widgets · ${activeAppCount} apps`}
                </span>
              </div>

              {onOpenStore ? (
                <button
                  type="button"
                  onClick={onOpenStore}
                  className="omt-m3-morph flex cursor-pointer items-center justify-between gap-3 p-3.5 text-left transition-colors"
                  style={{
                    backgroundColor: 'var(--omt-primary-container)',
                    color: 'var(--omt-on-primary-container)',
                    borderRadius: 'var(--omt-radius-control)',
                    border: '1px solid var(--omt-primary)',
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <Storefront size={20} weight="duotone" aria-hidden="true" />
                    <div className="flex flex-col">
                      <span className="text-xs font-semibold">
                        {resolvedLocale === 'zh-CN'
                          ? '打开组件与应用商店'
                          : 'Open Widget & App Store'}
                      </span>
                      <span className="text-[11px] opacity-80">
                        {resolvedLocale === 'zh-CN'
                          ? '可视化预览挑选卡片尺寸，一键添加小组件或图标'
                          : 'Browse visual widget previews, pick sizes & pin apps'}
                      </span>
                    </div>
                  </div>
                  <span
                    className="shrink-0 px-2.5 py-1 text-[11px] font-semibold"
                    style={{
                      backgroundColor: 'var(--omt-primary)',
                      color: 'var(--omt-on-primary)',
                      borderRadius: 'var(--omt-radius-pill)',
                    }}
                  >
                    {resolvedLocale === 'zh-CN' ? '逛商店' : 'Browse'}
                  </span>
                </button>
              ) : null}

              {activeWidgetTiles.length > 0 ? (
                <ul className="flex flex-col gap-1.5">
                  {activeWidgetTiles.map((tile) => {
                    const meta = WIDGET_REGISTRY[tile.widgetId];
                    if (!meta) return null;
                    return (
                      <li
                        key={tile.id}
                        className="flex items-center justify-between gap-2 px-3 py-2"
                        style={{
                          backgroundColor: 'var(--omt-surface)',
                          borderRadius: 'var(--omt-radius-control)',
                        }}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="truncate text-xs font-medium">
                            {t(meta.titleKey)}
                          </span>
                          <span
                            className="tabular-nums px-1.5 py-0.5 text-[10px] font-semibold"
                            style={{
                              backgroundColor: 'var(--omt-secondary-container)',
                              color: 'var(--omt-on-secondary-container)',
                              borderRadius: 'var(--omt-radius-pill)',
                            }}
                          >
                            {tile.size}
                          </span>
                        </div>
                        <button
                          type="button"
                          aria-label={t('desktop.removeItem', {
                            name: t(meta.titleKey),
                          })}
                          onClick={() => removeDesktopItem(tile.id)}
                          className="cursor-pointer p-1 opacity-65 hover:opacity-100"
                        >
                          <Trash size={13} aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p
                  className="text-xs"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  {resolvedLocale === 'zh-CN'
                    ? '当前桌面还没有小组件，点击上方商店即可可视化添加。'
                    : 'No widgets on desktop yet. Open the Store above to browse and add.'}
                </p>
              )}
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
                {t('studio.searchEngines')}
              </h3>
              <ul className="flex flex-col gap-1.5">
                {searchEngines.map((eng) => (
                  <li
                    key={eng.id}
                    className="flex items-center justify-between px-3 py-1.5 text-xs"
                    style={{
                      backgroundColor: 'var(--omt-surface)',
                      borderRadius: 'var(--omt-radius-control)',
                    }}
                  >
                    <span>
                      <strong>{eng.label}</strong> ({eng.prefix})
                    </span>
                    {searchEngines.length > 1 ? (
                      <button
                        type="button"
                        aria-label={`Remove ${eng.label}`}
                        onClick={() => removeSearchEngine(eng.id)}
                        className="cursor-pointer opacity-70 hover:opacity-100"
                      >
                        <Trash size={13} aria-hidden="true" />
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>

              <form onSubmit={handleAddEngine} className="flex flex-col gap-1.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={engLabel}
                    onChange={(e) => setEngLabel(e.target.value)}
                    placeholder={t('studio.engineLabel')}
                    className="px-2.5 py-1.5 text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--omt-surface)',
                      borderRadius: 'var(--omt-radius-control)',
                      border: '1px solid var(--omt-outline-variant)',
                    }}
                  />
                  <input
                    type="text"
                    value={engPrefix}
                    onChange={(e) => setEngPrefix(e.target.value)}
                    placeholder={t('studio.enginePrefix')}
                    className="px-2.5 py-1.5 text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--omt-surface)',
                      borderRadius: 'var(--omt-radius-control)',
                      border: '1px solid var(--omt-outline-variant)',
                    }}
                  />
                </div>
                <input
                  type="text"
                  value={engUrl}
                  onChange={(e) => setEngUrl(e.target.value)}
                  placeholder={t('studio.engineUrl')}
                  className="px-2.5 py-1.5 text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--omt-surface)',
                    borderRadius: 'var(--omt-radius-control)',
                    border: '1px solid var(--omt-outline-variant)',
                  }}
                />
                {engError ? (
                  <p className="text-xs" style={{ color: '#ef4444' }}>
                    {engError}
                  </p>
                ) : null}
                <button
                  type="submit"
                  className="cursor-pointer py-1.5 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--omt-primary-container)',
                    color: 'var(--omt-on-primary-container)',
                    borderRadius: 'var(--omt-radius-pill)',
                  }}
                >
                  {t('studio.addEngine')}
                </button>
              </form>
            </section>
          </div>
        ) : null}

        {/* TAB 4: DOTFILES & CUSTOM CSS */}
        {tab === 'dotfiles' ? (
          <div className="flex flex-col gap-5">
            <section className="flex flex-col gap-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
                {t('studio.dotfiles.title')}
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleExportDownload}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--omt-secondary-container)',
                    color: 'var(--omt-on-secondary-container)',
                    borderRadius: 'var(--omt-radius-pill)',
                  }}
                >
                  <DownloadSimple size={14} aria-hidden="true" />
                  {t('studio.dotfiles.export')}
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyShareCode()}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--omt-primary-container)',
                    color: 'var(--omt-on-primary-container)',
                    borderRadius: 'var(--omt-radius-pill)',
                  }}
                >
                  <Copy size={14} aria-hidden="true" />
                  {t('studio.dotfiles.copyShare')}
                </button>
              </div>

              <textarea
                value={dotfilesText}
                onChange={(e) => setDotfilesText(e.target.value)}
                rows={4}
                placeholder={t('studio.dotfiles.sharePlaceholder')}
                className="w-full resize-y p-2.5 font-mono text-xs outline-none"
                style={{
                  backgroundColor: 'var(--omt-surface)',
                  color: 'var(--omt-on-surface)',
                  borderRadius: 'var(--omt-radius-control)',
                  border: '1px solid var(--omt-outline-variant)',
                }}
              />

              <button
                type="button"
                onClick={handleImportApply}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--omt-primary)',
                  color: 'var(--omt-on-primary)',
                  borderRadius: 'var(--omt-radius-pill)',
                }}
              >
                <UploadSimple size={14} aria-hidden="true" />
                {t('studio.dotfiles.import')} / {t('studio.dotfiles.importShare')}
              </button>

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

            <section className="flex flex-col gap-2">
              <label
                htmlFor="omt-custom-css"
                className="text-xs font-semibold uppercase tracking-wider opacity-75"
              >
                {t('studio.customCss')}
              </label>
              <textarea
                id="omt-custom-css"
                value={customCss}
                onChange={(e) => setCustomCss(e.target.value)}
                rows={5}
                placeholder={t('studio.customCssPlaceholder')}
                className="w-full resize-y p-2.5 font-mono text-xs outline-none"
                style={{
                  backgroundColor: 'var(--omt-surface)',
                  color: 'var(--omt-on-surface)',
                  borderRadius: 'var(--omt-radius-control)',
                  border: '1px solid var(--omt-outline-variant)',
                }}
              />
            </section>

            <button
              type="button"
              onClick={resetDefaults}
              className="mt-2 inline-flex cursor-pointer items-center justify-center gap-1.5 py-2.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--omt-surface)',
                color: 'var(--omt-on-surface-variant)',
                borderRadius: 'var(--omt-radius-pill)',
                border: '1px solid var(--omt-outline-variant)',
              }}
            >
              <ArrowCounterClockwise size={14} aria-hidden="true" />
              {t('studio.resetDefaults')}
            </button>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
