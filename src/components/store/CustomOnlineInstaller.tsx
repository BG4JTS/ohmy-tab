import {
  ArrowClockwise,
  FileCode,
  FolderOpen,
  Info,
  Package,
  Plus,
  Trash,
} from '@phosphor-icons/react';
import {
  type ChangeEvent,
  type FormEvent,
  useCallback,
  useEffect,
  useId,
  useState,
} from 'react';
import {
  parseSandboxedWidgetManifest,
  type SandboxedWidgetManifest,
} from '@/marketplace/registry-schema';
import { Badge, Button, IconButton, Surface } from '@/ui';
import type { LocalWidgetPackMeta } from '@/widgets/sandbox/widget-pack-storage';

export interface CustomOnlineInstallerProps {
  mode: 'local-pack' | 'json';
  isZh: boolean;
  onInstall: (manifest: SandboxedWidgetManifest) => void;
  onDone: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function CustomOnlineInstaller({
  mode,
  isZh,
  onInstall,
  onDone,
}: CustomOnlineInstallerProps) {
  const uid = useId();
  const [manifestJson, setManifestJson] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [localPacks, setLocalPacks] = useState<
    LocalWidgetPackMeta<SandboxedWidgetManifest>[]
  >([]);

  const refreshLocalPacks = useCallback(async () => {
    const importer = await import('@/widgets/sandbox/widget-pack-importer');
    const items = await importer.listLocalWidgetPacks<SandboxedWidgetManifest>();
    setLocalPacks(items);
  }, []);

  useEffect(() => {
    if (mode === 'local-pack') {
      void refreshLocalPacks();
    }
  }, [mode, refreshLocalPacks]);

  const handleInstallJson = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = parseSandboxedWidgetManifest(manifestJson);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    onInstall(parsed.data);
    setManifestJson('');
    onDone();
  };

  const runLocalImport = async (
    task: (
      importer: typeof import('@/widgets/sandbox/widget-pack-importer'),
    ) => Promise<
      import('@/widgets/sandbox/widget-pack-importer').WidgetPackImportResult
    >,
    existingPackId?: string,
  ) => {
    setBusy(true);
    setFeedback(null);
    try {
      const importer = await import('@/widgets/sandbox/widget-pack-importer');
      const res = await task(importer);
      if (res.ok && res.manifest) {
        setFeedback({
          ok: true,
          text: existingPackId
            ? isZh
              ? `已重载本地控件「${res.manifest.name.zh}」。`
              : `Reloaded local widget "${res.manifest.name.en}".`
            : isZh
              ? `已导入本地控件「${res.manifest.name.zh}」。`
              : `Imported local widget "${res.manifest.name.en}".`,
        });
        await refreshLocalPacks();
        if (!existingPackId) onInstall(res.manifest);
      } else {
        setFeedback({
          ok: false,
          text:
            res.error ??
            (isZh
              ? '导入失败，请检查文件或 manifest.json。'
              : 'Import failed. Check your file or manifest.json.'),
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleImportFolder = async (
    e: ChangeEvent<HTMLInputElement>,
    existingPackId?: string,
  ) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    await runLocalImport(
      (importer) =>
        existingPackId
          ? importer.reloadLocalWidgetPack(existingPackId, fileList)
          : importer.importLocalWidgetFiles(
              importer.normalizeWidgetDirectoryFiles(fileList),
            ),
      existingPackId,
    );
    e.target.value = '';
  };

  const handleImportFile = async (
    e: ChangeEvent<HTMLInputElement>,
    existingPackId?: string,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await runLocalImport(
      (importer) =>
        existingPackId
          ? importer.reloadLocalWidgetPack(existingPackId, file)
          : importer.importLocalWidgetFile(file),
      existingPackId,
    );
    e.target.value = '';
  };

  const handleDeletePack = async (packId: string) => {
    const importer = await import('@/widgets/sandbox/widget-pack-importer');
    await importer.deleteLocalWidgetPack(packId);
    await refreshLocalPacks();
  };

  if (mode === 'local-pack') {
    return (
      <Surface variant="low" rounded="control" className="flex flex-col gap-3 p-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-2">
            <Package
              size={18}
              weight="duotone"
              aria-hidden="true"
              className="mt-0.5 shrink-0"
              style={{ color: 'var(--omt-primary)' }}
            />
            <div className="flex min-w-0 flex-col gap-0.5 text-xs">
              <span className="font-semibold">
                {isZh
                  ? '导入本地沙箱控件（.js / .zip / 目录）'
                  : 'Import Local Sandboxed Widget (.js / .zip / Folder)'}
              </span>
              <p
                className="text-[11px] leading-relaxed"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                {isZh
                  ? '支持单文件 .js / .mjs（带 // ==OhMyTabWidget== 头部声明）、标准 .zip 或本地目录，离线存储于 OPFS / IndexedDB（上限 10 MB）并在 null 源沙箱中隔离运行。'
                  : 'Supports single-file .js / .mjs (with // ==OhMyTabWidget== header), standard .zip, or folder. Stored offline in OPFS / IndexedDB (<= 10 MB) and isolated in a null-origin sandbox.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <label
              className="omt-btn omt-btn-tonal omt-m3-morph cursor-pointer px-3 py-1.5 text-xs font-semibold"
              style={{ borderRadius: 'var(--omt-radius-pill)' }}
            >
              <FolderOpen size={14} weight="bold" aria-hidden="true" />
              <span>
                {busy
                  ? isZh
                    ? '导入中...'
                    : 'Importing...'
                  : isZh
                    ? '选择目录'
                    : 'Select Folder'}
              </span>
              <input
                type="file"
                multiple
                webkitdirectory=""
                disabled={busy}
                onChange={(e) => void handleImportFolder(e)}
                className="sr-only"
              />
            </label>

            <label
              className="omt-btn omt-btn-secondary omt-m3-morph cursor-pointer px-3 py-1.5 text-xs font-semibold"
              style={{ borderRadius: 'var(--omt-radius-pill)' }}
            >
              <FileCode size={14} weight="bold" aria-hidden="true" />
              <span>{isZh ? '导入 .js / .zip' : 'Import .js / .zip'}</span>
              <input
                type="file"
                accept=".js,.mjs,.zip"
                disabled={busy}
                onChange={(e) => void handleImportFile(e)}
                className="sr-only"
              />
            </label>
          </div>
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
          </div>
        ) : null}

        {localPacks.length > 0 ? (
          <div className="flex flex-col gap-2">
            <span
              className="text-[11px] font-medium"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {isZh
                ? `已导入的本地控件包（${localPacks.length}）`
                : `Imported Local Packs (${localPacks.length})`}
            </span>
            <div className="flex flex-col gap-1.5">
              {localPacks.map((pack) => {
                const title = isZh ? pack.manifest.name.zh : pack.manifest.name.en;
                return (
                  <div
                    key={pack.packId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs"
                    style={{
                      backgroundColor: 'var(--omt-surface)',
                      border: '1px solid var(--omt-outline-variant)',
                    }}
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold">{title}</span>
                        <Badge tone="secondary">v{pack.manifest.version}</Badge>
                        <Badge tone="secondary">
                          {pack.storageBackend.toUpperCase()}
                        </Badge>
                      </div>
                      <span
                        className="text-[11px]"
                        style={{ color: 'var(--omt-on-surface-variant)' }}
                      >
                        {pack.packId} · {pack.fileCount} files ·{' '}
                        {formatBytes(pack.totalBytes)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <label
                        title={
                          isZh
                            ? '重新加载 .js / .zip（开发者调试）'
                            : 'Reload .js / .zip (dev)'
                        }
                        className="omt-btn omt-btn-secondary cursor-pointer px-2.5 py-1 text-[11px] font-medium"
                        style={{ borderRadius: 'var(--omt-radius-pill)' }}
                      >
                        <ArrowClockwise size={12} aria-hidden="true" />
                        <span>{isZh ? '重载文件' : 'Reload File'}</span>
                        <input
                          type="file"
                          accept=".js,.mjs,.zip"
                          disabled={busy}
                          onChange={(e) => void handleImportFile(e, pack.packId)}
                          className="sr-only"
                        />
                      </label>

                      <label
                        title={
                          isZh
                            ? '重新加载本地目录（开发者调试）'
                            : 'Reload local folder (dev)'
                        }
                        className="omt-btn omt-btn-secondary cursor-pointer px-2.5 py-1 text-[11px] font-medium"
                        style={{ borderRadius: 'var(--omt-radius-pill)' }}
                      >
                        <FolderOpen size={12} aria-hidden="true" />
                        <span>{isZh ? '重载目录' : 'Folder'}</span>
                        <input
                          type="file"
                          multiple
                          webkitdirectory=""
                          disabled={busy}
                          onChange={(e) => void handleImportFolder(e, pack.packId)}
                          className="sr-only"
                        />
                      </label>

                      <Button
                        size="sm"
                        pill
                        variant="primary"
                        onClick={() => onInstall(pack.manifest)}
                      >
                        <Plus size={12} weight="bold" aria-hidden="true" />
                        <span>{isZh ? '添加' : 'Add'}</span>
                      </Button>

                      <IconButton
                        size="sm"
                        pill
                        variant="ghost"
                        aria-label={
                          isZh ? `删除本地包 ${title}` : `Delete local pack ${title}`
                        }
                        onClick={() => void handleDeletePack(pack.packId)}
                      >
                        <Trash size={13} aria-hidden="true" />
                      </IconButton>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </Surface>
    );
  }

  return (
    <Surface variant="low" rounded="control" className="p-3.5">
      <form onSubmit={handleInstallJson} className="flex flex-col gap-2.5">
        <label htmlFor={`${uid}-manifest-json`} className="text-xs font-semibold">
          {isZh
            ? '粘贴 v2 沙箱控件 JSON Manifest（零特权隔离运行）'
            : 'Paste v2 Sandboxed Widget JSON Manifest (Isolated Sandbox)'}
        </label>
        <textarea
          id={`${uid}-manifest-json`}
          rows={4}
          value={manifestJson}
          onChange={(e) => setManifestJson(e.target.value)}
          placeholder='{"schemaVersion":2,"id":"my-widget","version":"1.0.0",...}'
          aria-label="Sandboxed Widget JSON Manifest"
          className="omt-input omt-focus-ring w-full p-2.5 font-mono text-xs"
        />
        {error ? (
          <p className="text-xs" style={{ color: 'var(--omt-danger)' }}>
            {error}
          </p>
        ) : null}
        <div className="flex justify-end">
          <Button size="sm" pill variant="primary" type="submit">
            {isZh ? '校验并安装' : 'Validate & Install'}
          </Button>
        </div>
      </form>
    </Surface>
  );
}
