import { SquaresFour } from '@phosphor-icons/react';
import { useState } from 'react';
import { useSettingsStore } from '@/stores/use-settings-store';
import { resolveIconUri } from '@/utils/icon-uri';

interface BlockIconProps {
  uri?: string;
  size?: number;
  label?: string;
  className?: string;
}

export function BlockIcon({ uri, size = 16, label, className = '' }: BlockIconProps) {
  const iconCdnBaseUrl = useSettingsStore((s) => s.ecosystem.iconCdnBaseUrl);
  const [imgFailed, setImgFailed] = useState(false);

  if (!uri) return null;
  const mode =
    typeof document !== 'undefined' && document.documentElement.dataset.mode === 'dark'
      ? 'dark'
      : 'light';

  const resolved = resolveIconUri(uri, {
    mode,
    iconCdnBaseUrl,
    fallbackLabel: label,
  });

  if (resolved.kind === 'phosphor') {
    const Comp = resolved.component ?? SquaresFour;
    return (
      <Comp
        size={size}
        weight="duotone"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
        style={{ color: 'var(--omt-primary)' }}
      />
    );
  }

  if (resolved.kind === 'remote-svg' && !imgFailed) {
    return (
      <img
        src={resolved.url}
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`shrink-0 object-contain ${className}`}
        style={{
          width: size,
          height: size,
          filter:
            resolved.tintMode === 'monochrome' && mode === 'dark'
              ? 'invert(1)'
              : undefined,
        }}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded text-[10px] font-bold ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: 'var(--omt-primary-container)',
        color: 'var(--omt-on-primary-container)',
      }}
    >
      {resolved.fallbackLabel}
    </span>
  );
}
