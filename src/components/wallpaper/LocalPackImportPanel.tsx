import { FolderOpen, Info, Package } from '@phosphor-icons/react';
import { type ChangeEvent, useState } from 'react';
import PackPropertiesEditor from '@/components/wallpaper/PackPropertiesEditor';
import type { LocalWallpaperMeta } from '@/storage/wallpaper-db';
import { Badge, Surface } from '@/ui';
import {
  importLocalDynamicPack,
  normalizeDirectoryFiles,
} from '@/wallpapers/pack-importer';

interface LocalPackImportPanelProps {
  isZh: boolean;
  onPackApplied: (meta: LocalWallpaperMeta) => void;
}

export default function LocalPackImportPanel({
  isZh,
  onPackApplied,
}: LocalPackImportPanelProps) {
  const [importing, setImporting] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
    packType?: string;
  } | null>(null);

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

  return (
    <div className="flex flex-col gap-3">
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
      </Surface>

      <PackPropertiesEditor isZh={isZh} />
    </div>
  );
}
