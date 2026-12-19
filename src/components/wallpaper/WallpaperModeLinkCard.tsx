import {
  Camera,
  Image as ImageIcon,
  Moon,
  Sparkle,
  Sun,
  Trash,
} from '@phosphor-icons/react';
import { useI18n } from '@/i18n/use-i18n';
import {
  DEFAULT_WALLPAPER_MODE_LINK,
  type WallpaperSceneBinding,
} from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { resolveColorMode } from '@/themes/apply-theme';
import type { ResolvedColorMode } from '@/themes/types';
import { Badge, Button, IconButton, Surface } from '@/ui';

interface WallpaperModeLinkCardProps {
  onPickForMode?: (mode: ResolvedColorMode) => void;
}

function formatAdjustmentSummary(
  binding: WallpaperSceneBinding,
  isZh: boolean,
): string | null {
  const parts: string[] = [];
  if (typeof binding.blur === 'number' && binding.blur > 0) {
    parts.push(isZh ? `模糊 ${binding.blur}px` : `Blur ${binding.blur}px`);
  }
  if (typeof binding.dim === 'number' && binding.dim > 0) {
    parts.push(
      isZh
        ? `压暗 ${Math.round(binding.dim * 100)}%`
        : `Dim ${Math.round(binding.dim * 100)}%`,
    );
  }
  if (typeof binding.surfaceOpacity === 'number' && binding.surfaceOpacity < 0.99) {
    parts.push(
      isZh
        ? `面板 ${Math.round(binding.surfaceOpacity * 100)}%`
        : `UI ${Math.round(binding.surfaceOpacity * 100)}%`,
    );
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}

export function WallpaperModeLinkCard({ onPickForMode }: WallpaperModeLinkCardProps) {
  const { t, resolvedLocale } = useI18n('wallpaper');
  const isZh = resolvedLocale === 'zh-CN';

  const modeLink = useSettingsStore(
    (s) => s.wallpaper.modeLink ?? DEFAULT_WALLPAPER_MODE_LINK,
  );
  const colorMode = useSettingsStore((s) => s.theme.mode);
  const setWallpaperModeLinkEnabled = useSettingsStore(
    (s) => s.setWallpaperModeLinkEnabled,
  );
  const updateWallpaperModeLinkOptions = useSettingsStore(
    (s) => s.updateWallpaperModeLinkOptions,
  );
  const captureCurrentWallpaperToMode = useSettingsStore(
    (s) => s.captureCurrentWallpaperToMode,
  );
  const clearWallpaperModeScene = useSettingsStore((s) => s.clearWallpaperModeScene);

  const activeResolvedMode = resolveColorMode(colorMode);

  const slots: Array<{
    mode: ResolvedColorMode;
    label: string;
    icon: typeof Sun;
    binding?: WallpaperSceneBinding;
  }> = [
    {
      mode: 'light',
      label: t('studio.wallpaper.modeLink.lightSlot'),
      icon: Sun,
      binding: modeLink.light,
    },
    {
      mode: 'dark',
      label: t('studio.wallpaper.modeLink.darkSlot'),
      icon: Moon,
      binding: modeLink.dark,
    },
  ];

  return (
    <Surface variant="low" rounded="control" className="flex flex-col gap-3 p-3.5">
      <label className="flex cursor-pointer items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-semibold">
            {t('studio.wallpaper.modeLink.title')}
          </span>
          <span
            className="text-[11px] leading-snug"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {t('studio.wallpaper.modeLink.desc')}
          </span>
        </div>
        <input
          type="checkbox"
          checked={modeLink.enabled}
          onChange={(e) =>
            setWallpaperModeLinkEnabled(e.target.checked, activeResolvedMode)
          }
          className="mt-0.5 shrink-0 accent-[var(--omt-primary)]"
        />
      </label>

      {modeLink.enabled ? (
        <>
          <div className="flex flex-col gap-2">
            {slots.map(({ mode, label, icon: Icon, binding }) => {
              const isActive = activeResolvedMode === mode;
              const summary = binding ? formatAdjustmentSummary(binding, isZh) : null;
              const sourceLabel = binding
                ? t(`studio.wallpaper.${binding.source}`)
                : null;
              const displayName = binding
                ? binding.onlineTitle ||
                  (binding.source === 'live' && binding.liveId
                    ? t(`studio.wallpaper.live.${binding.liveId}`)
                    : sourceLabel)
                : t('studio.wallpaper.modeLink.unbound');

              return (
                <div
                  key={mode}
                  className="flex flex-col gap-2 p-2.5"
                  style={{
                    backgroundColor: 'var(--omt-surface)',
                    borderRadius: 'var(--omt-radius-control)',
                    border: isActive
                      ? '1px solid var(--omt-primary)'
                      : '1px solid var(--omt-outline-variant)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <Icon
                        size={14}
                        weight="duotone"
                        aria-hidden="true"
                        style={{ color: 'var(--omt-primary)' }}
                      />
                      <span className="truncate text-xs font-semibold">{label}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {sourceLabel ? (
                        <Badge tone="secondary">{sourceLabel}</Badge>
                      ) : null}
                      {isActive ? (
                        <Badge tone="primary">
                          {t('studio.wallpaper.modeLink.activeNow')}
                        </Badge>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-col gap-0.5">
                    <span
                      className="truncate text-[11px] font-medium"
                      style={{ color: 'var(--omt-on-surface)' }}
                    >
                      {displayName}
                    </span>
                    {summary ? (
                      <span
                        className="text-[10px] tabular-nums"
                        style={{ color: 'var(--omt-on-surface-variant)' }}
                      >
                        {summary}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      pill
                      onClick={() => captureCurrentWallpaperToMode(mode)}
                      className="text-[11px]"
                    >
                      <Camera size={12} weight="bold" aria-hidden="true" />
                      <span>{t('studio.wallpaper.modeLink.captureCurrent')}</span>
                    </Button>
                    {onPickForMode ? (
                      <Button
                        variant="tonal"
                        size="sm"
                        pill
                        onClick={() => onPickForMode(mode)}
                        className="text-[11px]"
                      >
                        <ImageIcon size={12} weight="duotone" aria-hidden="true" />
                        <span>{t('studio.wallpaper.modeLink.pickGallery')}</span>
                      </Button>
                    ) : null}
                    {binding ? (
                      <IconButton
                        variant="ghost"
                        size="sm"
                        pill
                        aria-label={`${t('studio.wallpaper.modeLink.clear')} ${label}`}
                        onClick={() => clearWallpaperModeScene(mode)}
                      >
                        <Trash size={12} weight="bold" aria-hidden="true" />
                      </IconButton>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <label className="flex cursor-pointer items-center gap-2 text-[11px]">
              <input
                type="checkbox"
                checked={modeLink.syncAdjustments}
                onChange={(e) =>
                  updateWallpaperModeLinkOptions({
                    syncAdjustments: e.target.checked,
                  })
                }
                className="accent-[var(--omt-primary)]"
              />
              <span>{t('studio.wallpaper.modeLink.syncAdjustments')}</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2 text-[11px]">
              <input
                type="checkbox"
                checked={modeLink.autoExtractM3OnSwitch}
                onChange={(e) =>
                  updateWallpaperModeLinkOptions({
                    autoExtractM3OnSwitch: e.target.checked,
                  })
                }
                className="accent-[var(--omt-primary)]"
              />
              <Sparkle
                size={12}
                weight="fill"
                aria-hidden="true"
                style={{ color: 'var(--omt-primary)' }}
              />
              <span>{t('studio.wallpaper.modeLink.autoExtractM3')}</span>
            </label>
          </div>
        </>
      ) : null}
    </Surface>
  );
}
