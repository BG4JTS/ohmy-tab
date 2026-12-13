import { Check, Key } from '@phosphor-icons/react';
import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { Button, Input, Popover } from '@/ui';
import {
  loadWallpaperApiKeys,
  saveWallpaperApiKeys,
  type WallpaperApiKeys,
} from '@/wallpapers';

interface WallpaperApiKeysPopoverProps {
  isZh: boolean;
  onSaved?: (keys: WallpaperApiKeys) => void;
}

export function WallpaperApiKeysPopover({
  isZh,
  onSaved,
}: WallpaperApiKeysPopoverProps) {
  const [open, setOpen] = useState(false);
  const [unsplash, setUnsplash] = useState('');
  const [pexels, setPexels] = useState('');
  const [wallhaven, setWallhaven] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const anchorRef = useRef<HTMLButtonElement | null>(null);
  const uid = useId();

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void loadWallpaperApiKeys().then((keys) => {
      if (cancelled) return;
      setUnsplash(keys.unsplash ?? '');
      setPexels(keys.pexels ?? '');
      setWallhaven(keys.wallhaven ?? '');
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const saved = await saveWallpaperApiKeys({ unsplash, pexels, wallhaven });
    onSaved?.(saved);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1500);
  };

  return (
    <>
      <Button
        ref={anchorRef}
        variant="secondary"
        size="sm"
        pill
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <Key size={13} aria-hidden="true" />
        <span>{isZh ? '个人 API Key' : 'API Keys'}</span>
      </Button>

      <Popover
        open={open}
        onClose={() => setOpen(false)}
        anchorRef={anchorRef}
        align="end"
        ariaLabel={isZh ? '个人壁纸 API Key 配置' : 'Personal Wallpaper API Keys'}
        className="w-80 p-4"
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h3 className="text-xs font-semibold">
              {isZh ? '个人壁纸源 API Key（可选）' : 'Personal API Keys (Optional)'}
            </h3>
            <p
              className="text-[11px] leading-relaxed"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {isZh
                ? '仅保存在本机浏览器私有存储中，绝不会包含在 Dotfiles JSON 或 omt2: 分享码内。'
                : 'Stored strictly in local private browser storage. Never exported in Dotfiles JSON or omt2: share codes.'}
            </p>
          </div>

          <label
            htmlFor={`${uid}-unsplash`}
            className="flex flex-col gap-1 text-[11px]"
          >
            <span className="font-medium">Unsplash Access Key</span>
            <Input
              id={`${uid}-unsplash`}
              type="password"
              size="sm"
              autoComplete="off"
              value={unsplash}
              onChange={(e) => setUnsplash(e.target.value)}
              placeholder="Client-ID..."
            />
          </label>

          <label htmlFor={`${uid}-pexels`} className="flex flex-col gap-1 text-[11px]">
            <span className="font-medium">Pexels API Key</span>
            <Input
              id={`${uid}-pexels`}
              type="password"
              size="sm"
              autoComplete="off"
              value={pexels}
              onChange={(e) => setPexels(e.target.value)}
              placeholder="API Key..."
            />
          </label>

          <label
            htmlFor={`${uid}-wallhaven`}
            className="flex flex-col gap-1 text-[11px]"
          >
            <span className="font-medium">Wallhaven API Key</span>
            <Input
              id={`${uid}-wallhaven`}
              type="password"
              size="sm"
              autoComplete="off"
              value={wallhaven}
              onChange={(e) => setWallhaven(e.target.value)}
              placeholder="API Key..."
            />
          </label>

          <div className="flex items-center justify-end gap-2 pt-1">
            {savedNotice ? (
              <span
                className="inline-flex items-center gap-1 text-[11px] font-medium"
                style={{ color: 'var(--omt-primary)' }}
              >
                <Check size={12} weight="bold" aria-hidden="true" />
                {isZh ? '已保存' : 'Saved'}
              </span>
            ) : null}
            <Button type="submit" variant="primary" size="sm" pill>
              {isZh ? '保存 Key' : 'Save Keys'}
            </Button>
          </div>
        </form>
      </Popover>
    </>
  );
}
