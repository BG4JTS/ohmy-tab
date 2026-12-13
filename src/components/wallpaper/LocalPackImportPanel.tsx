import { FolderOpen, Info, Package, Sliders } from '@phosphor-icons/react';
import { type ChangeEvent, useEffect, useId, useMemo, useState } from 'react';
import {
  getLibraryWallpaperMeta,
  type LocalWallpaperMeta,
  type PackPropertySpec,
} from '@/storage/wallpaper-db';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Badge, Input, Surface } from '@/ui';
import {
  importLocalDynamicPack,
  normalizeDirectoryFiles,
} from '@/wallpapers/pack-importer';
import { hexToRgbFloat, rgbFloatToHex } from '@/wallpapers/pack-sandbox-runtime';

interface LocalPackImportPanelProps {
  isZh: boolean;
  onPackApplied: (meta: LocalWallpaperMeta) => void;
}

export default function LocalPackImportPanel({
  isZh,
  onPackApplied,
}: LocalPackImportPanelProps) {
  const source = useSettingsStore((s) => s.wallpaper.source);
  const activePackId = useSettingsStore((s) => s.wallpaper.packId);
  const rawPackProperties = useSettingsStore((s) => s.wallpaper.packProperties);
  const packProperties = useMemo(() => rawPackProperties ?? {}, [rawPackProperties]);
  const updateWallpaper = useSettingsStore((s) => s.updateWallpaper);
  const uid = useId();

  const [importing, setImporting] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
    packType?: string;
  } | null>(null);
  const [activeSpecs, setActiveSpecs] = useState<PackPropertySpec[]>([]);

  useEffect(() => {
    if (source !== 'pack' || !activePackId) {
      setActiveSpecs([]);
      return;
    }
    let cancelled = false;
    void getLibraryWallpaperMeta(activePackId).then((meta) => {
      if (!cancelled) {
        setActiveSpecs(meta?.packProperties ?? []);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [source, activePackId]);

  const handleFolderSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setImporting(true);
    setFeedback(null);
    try {
      const normalized = normalizeDirectoryFiles(fileList);
      const res = await importLocalDynamicPack(normalized);
      if (res.ok && res.meta) {
        setFeedback({
          ok: true,
          packType: res.packType,
          text:
            res.notice ??
            (isZh
              ? '本地动态壁纸包已导入。'
              : 'Local dynamic wallpaper pack imported.'),
        });
        window.dispatchEvent(new Event('omt:wallpaper-library-updated'));
        onPackApplied(res.meta);
      } else {
        setFeedback({
          ok: false,
          packType: res.packType,
          text:
            res.error ??
            (isZh
              ? '导入失败，请检查目录内容。'
              : 'Import failed. Check folder contents.'),
        });
      }
    } finally {
      e.target.value = '';
      setImporting(false);
    }
  };

  const handlePropertyChange = (key: string, value: string | number | boolean) => {
    updateWallpaper({
      packProperties: {
        ...packProperties,
        [key]: value,
      },
    });
  };

  return (
    <Surface variant="low" rounded="control" className="flex flex-col gap-3 p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <Package
            size={18}
            weight="duotone"
            aria-hidden="true"
            className="mt-0.5 shrink-0"
            style={{ color: 'var(--omt-primary)' }}
          />
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold">
                {isZh
                  ? '本地动态壁纸包导入 · 兼容 project.json 格式'
                  : 'Local Dynamic Wallpaper Pack Importer (project.json)'}
              </span>
              <Badge tone="secondary">Video</Badge>
              <Badge tone="tertiary">Web Sandbox</Badge>
              <Badge tone="secondary">Preview</Badge>
            </div>
            <p
              className="text-[11px] leading-relaxed"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {isZh
                ? '纯离线本地播放器（非官方兼容）。仅解析明文 project.json、MP4/WebM 视频、本地 HTML/WebGL（独立 null 源 MV3 沙箱）及明文 preview.jpg/gif；绝不解析或逆向 .pkg / .exe 专有文件。'
                : 'Offline local player (unofficial compatibility). Parses plaintext project.json, MP4/WebM video, local HTML/WebGL in an isolated MV3 sandbox, and plaintext preview images. Proprietary .pkg / .exe files are never unpacked.'}
            </p>
          </div>
        </div>

        <label
          className="omt-btn omt-btn-tonal omt-m3-morph shrink-0 cursor-pointer px-3.5 py-1.5 text-xs font-semibold"
          style={{ borderRadius: 'var(--omt-radius-pill)' }}
        >
          <FolderOpen size={14} weight="bold" aria-hidden="true" />
          <span>
            {importing
              ? isZh
                ? '解析中...'
                : 'Importing...'
              : isZh
                ? '选择本地壁纸包目录'
                : 'Select Pack Folder'}
          </span>
          <input
            type="file"
            multiple
            webkitdirectory=""
            onChange={(e) => void handleFolderSelect(e)}
            className="sr-only"
          />
        </label>
      </div>

      {feedback ? (
        <div
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs"
          style={{
            backgroundColor: feedback.ok
              ? 'var(--omt-primary-container)'
              : 'var(--omt-danger-container)',
            color: feedback.ok
              ? 'var(--omt-on-primary-container)'
              : 'var(--omt-on-danger-container)',
          }}
        >
          <Info size={14} aria-hidden="true" className="shrink-0" />
          <span className="min-w-0 flex-1">{feedback.text}</span>
          {feedback.packType ? (
            <Badge tone="secondary">{feedback.packType.toUpperCase()}</Badge>
          ) : null}
        </div>
      ) : null}

      {activeSpecs.length > 0 ? (
        <div
          className="flex flex-col gap-2.5 pt-2"
          style={{ borderTop: '1px solid var(--omt-outline-variant)' }}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <Sliders
              size={14}
              aria-hidden="true"
              style={{ color: 'var(--omt-primary)' }}
            />
            <span>{isZh ? '当前动态壁纸属性实时调节' : 'Active Pack Properties'}</span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {activeSpecs.map((spec) => {
              const currentVal = packProperties[spec.key] ?? spec.value;
              if (spec.type === 'bool') {
                return (
                  <label
                    key={spec.key}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span>{spec.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(currentVal)}
                      onChange={(e) => handlePropertyChange(spec.key, e.target.checked)}
                      className="accent-[var(--omt-primary)]"
                    />
                  </label>
                );
              }
              if (spec.type === 'slider') {
                const numVal =
                  typeof currentVal === 'number' ? currentVal : Number(spec.value) || 0;
                return (
                  <label key={spec.key} className="flex flex-col gap-1 text-xs">
                    <span className="flex justify-between">
                      <span>{spec.label}</span>
                      <span className="tabular-nums">{numVal}</span>
                    </span>
                    <input
                      type="range"
                      min={spec.min ?? 0}
                      max={spec.max ?? 100}
                      step={spec.step ?? 1}
                      value={numVal}
                      onChange={(e) =>
                        handlePropertyChange(spec.key, Number(e.target.value))
                      }
                      className="accent-[var(--omt-primary)]"
                    />
                  </label>
                );
              }
              if (spec.type === 'color') {
                const hex = rgbFloatToHex(String(currentVal));
                return (
                  <label
                    key={spec.key}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span>{spec.label}</span>
                    <input
                      type="color"
                      value={hex}
                      onChange={(e) =>
                        handlePropertyChange(spec.key, hexToRgbFloat(e.target.value))
                      }
                      className="h-7 w-10 cursor-pointer rounded border-0 bg-transparent"
                    />
                  </label>
                );
              }
              const fieldId = `${uid}-${spec.key}`;
              return (
                <label
                  key={spec.key}
                  htmlFor={fieldId}
                  className="flex flex-col gap-1 text-xs"
                >
                  <span>{spec.label}</span>
                  <Input
                    id={fieldId}
                    type="text"
                    size="sm"
                    value={String(currentVal)}
                    onChange={(e) => handlePropertyChange(spec.key, e.target.value)}
                  />
                </label>
              );
            })}
          </div>
        </div>
      ) : null}
    </Surface>
  );
}
