import { type FormEvent, useId, useState } from 'react';
import {
  buildCustomRssManifest,
  type OnlineWidgetManifest,
  parseOnlineWidgetManifest,
} from '@/marketplace/registry-schema';
import { Button, Input, Surface } from '@/ui';

interface CustomOnlineInstallerProps {
  mode: 'rss' | 'json';
  isZh: boolean;
  onInstall: (manifest: OnlineWidgetManifest) => void;
  onDone: () => void;
}

export function CustomOnlineInstaller({
  mode,
  isZh,
  onInstall,
  onDone,
}: CustomOnlineInstallerProps) {
  const uid = useId();
  const [rssTitle, setRssTitle] = useState('');
  const [rssUrl, setRssUrl] = useState('');
  const [manifestJson, setManifestJson] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleInstallRss = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const built = buildCustomRssManifest(rssTitle, rssUrl);
    if (!built.ok) {
      setError(built.error);
      return;
    }
    onInstall(built.data);
    setRssTitle('');
    setRssUrl('');
    onDone();
  };

  const handleInstallJson = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = parseOnlineWidgetManifest(manifestJson);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    onInstall(parsed.data);
    setManifestJson('');
    onDone();
  };

  if (mode === 'rss') {
    return (
      <Surface variant="low" rounded="control" className="p-3.5">
        <form onSubmit={handleInstallRss} className="flex flex-col gap-2.5">
          <span className="text-xs font-semibold">
            {isZh ? '添加自定义 RSS / Atom 订阅组件' : 'Add Custom RSS / Atom Widget'}
          </span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Input
              id={`${uid}-rss-title`}
              type="text"
              size="sm"
              value={rssTitle}
              onChange={(e) => setRssTitle(e.target.value)}
              placeholder={isZh ? '订阅名称（如 技术周刊）' : 'Feed title'}
              aria-label={isZh ? '订阅名称' : 'Feed title'}
            />
            <Input
              id={`${uid}-rss-url`}
              type="url"
              size="sm"
              value={rssUrl}
              onChange={(e) => setRssUrl(e.target.value)}
              placeholder="https://example.com/rss.xml"
              aria-label="RSS URL"
            />
          </div>
          {error ? (
            <p className="text-xs" style={{ color: 'var(--omt-danger)' }}>
              {error}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button size="sm" pill variant="primary" type="submit">
              {isZh ? '添加订阅' : 'Install Feed'}
            </Button>
          </div>
        </form>
      </Surface>
    );
  }

  return (
    <Surface variant="low" rounded="control" className="p-3.5">
      <form onSubmit={handleInstallJson} className="flex flex-col gap-2.5">
        <span className="text-xs font-semibold">
          {isZh
            ? '粘贴声明式或 Web 嵌入 JSON Manifest（纯数据，零代码执行）'
            : 'Paste Declarative or Embed JSON Manifest (Zero RCE)'}
        </span>
        <textarea
          rows={4}
          value={manifestJson}
          onChange={(e) => setManifestJson(e.target.value)}
          placeholder='{"id":"my-card","runtime":"declarative",...}'
          aria-label="Widget JSON Manifest"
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
