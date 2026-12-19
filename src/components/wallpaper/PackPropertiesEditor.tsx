import {
  ArrowCounterClockwise,
  ShieldCheck,
  Sliders,
  Sparkle,
} from '@phosphor-icons/react';
import { useEffect, useId, useMemo, useState } from 'react';
import {
  PackPropertyField,
  PackSwitch,
} from '@/components/wallpaper/PackPropertyField';
import {
  getLibraryWallpaperMeta,
  type LocalWallpaperMeta,
} from '@/storage/wallpaper-db';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Badge, Button, Input, Surface } from '@/ui';
import {
  type MicPermissionState,
  type PackAudioBridgeState,
  type PackAudioMode,
  packAudioBridge,
  queryMicrophonePermissionState,
  savePreferredPackAudioMode,
} from '@/wallpapers/pack-audio-bridge';
import {
  evaluatePackCondition,
  rgbFloatToHex,
} from '@/wallpapers/pack-sandbox-runtime';

interface PackPropertiesEditorProps {
  isZh: boolean;
  compact?: boolean;
}

const AUDIO_OPTIONS: ReadonlyArray<{
  mode: PackAudioMode;
  zh: string;
  en: string;
}> = [
  { mode: 'off', zh: '关闭', en: 'Off' },
  { mode: 'bgm', zh: '内置 BGM', en: 'Built-in BGM' },
  { mode: 'display', zh: '标签页/系统音频', en: 'Tab / System Audio' },
  { mode: 'mic', zh: '麦克风 / 混音', en: 'Mic / Loopback' },
];

export default function PackPropertiesEditor({
  isZh,
  compact = false,
}: PackPropertiesEditorProps) {
  const source = useSettingsStore((s) => s.wallpaper.source);
  const activePackId = useSettingsStore((s) => s.wallpaper.packId);
  const autoExtractM3 = useSettingsStore((s) => s.wallpaper.autoExtractM3);
  const pointerBridge = useSettingsStore((s) => s.wallpaper.packPointerBridge ?? true);
  const rawPackProperties = useSettingsStore((s) => s.wallpaper.packProperties);
  const packProperties = useMemo(() => rawPackProperties ?? {}, [rawPackProperties]);
  const updateWallpaper = useSettingsStore((s) => s.updateWallpaper);
  const setSeedColor = useSettingsStore((s) => s.setSeedColor);
  const setParadigm = useSettingsStore((s) => s.setParadigm);
  const uid = useId();

  const [packMeta, setPackMeta] = useState<LocalWallpaperMeta | null>(null);
  const [filterText, setFilterText] = useState('');
  const [audioState, setAudioState] = useState<PackAudioBridgeState>(() =>
    packAudioBridge.getState(),
  );
  const [audioBusy, setAudioBusy] = useState(false);
  const [micPerm, setMicPerm] = useState<MicPermissionState>('unknown');

  useEffect(() => packAudioBridge.subscribeState(setAudioState), []);

  useEffect(() => {
    let cancelled = false;
    void queryMicrophonePermissionState().then((st) => {
      if (!cancelled) setMicPerm(st);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (source !== 'pack' || !activePackId) {
      setPackMeta(null);
      return;
    }
    let cancelled = false;
    void getLibraryWallpaperMeta(activePackId).then((meta) => {
      if (!cancelled) setPackMeta(meta);
    });
    return () => {
      cancelled = true;
    };
  }, [source, activePackId]);

  const specs = packMeta?.packProperties ?? [];

  const mergedValues = useMemo(() => {
    const map: Record<string, string | number | boolean> = {};
    for (const spec of specs) {
      if (spec.type !== 'section')
        map[spec.key] = packProperties[spec.key] ?? spec.value;
    }
    return map;
  }, [specs, packProperties]);

  const visibleSpecs = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return specs.filter((s) => {
      if (!evaluatePackCondition(s.condition, mergedValues)) return false;
      if (!q) return true;
      return (
        s.type !== 'section' &&
        (s.label.toLowerCase().includes(q) || s.key.toLowerCase().includes(q))
      );
    });
  }, [specs, mergedValues, filterText]);

  if (source !== 'pack' || !activePackId) return null;

  const handlePropertyChange = (
    key: string,
    value: string | number | boolean,
    isColor = false,
  ) => {
    updateWallpaper({ packProperties: { ...packProperties, [key]: value } });
    if (isColor && autoExtractM3 && typeof value === 'string') {
      const hex = rgbFloatToHex(value);
      if (/^#[0-9a-fA-F]{6}$/.test(hex)) setSeedColor(hex);
    }
  };

  const handleResetDefaults = () => {
    const defaults: Record<string, string | number | boolean> = {};
    for (const s of specs) {
      if (s.type !== 'section') defaults[s.key] = s.value;
    }
    updateWallpaper({ packProperties: defaults });
  };

  const handleAudioMode = async (mode: PackAudioMode) => {
    setAudioBusy(true);
    try {
      const ok = await packAudioBridge.start(mode);
      if (ok || mode === 'off') {
        if (activePackId) {
          savePreferredPackAudioMode(activePackId, mode === 'display' ? 'off' : mode);
        }
        if (mode === 'off' || mode === 'bgm' || mode === 'mic') {
          updateWallpaper({ packAudioSource: mode });
        }
      }
      if (mode === 'mic') {
        setMicPerm(await queryMicrophonePermissionState());
      }
    } finally {
      setAudioBusy(false);
    }
  };

  return (
    <Surface variant="low" rounded="control" className="flex flex-col gap-3 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <Sliders
            size={15}
            aria-hidden="true"
            style={{ color: 'var(--omt-primary)' }}
          />
          <span className="truncate text-xs font-semibold">
            {packMeta?.title ?? (isZh ? '当前动态壁纸包' : 'Active Dynamic Pack')}
          </span>
          {packMeta?.supportsAudioProcessing ? (
            <Badge tone="tertiary">{isZh ? '音频响应' : 'Audio'}</Badge>
          ) : null}
        </div>
        {specs.length > 0 ? (
          <Button
            variant="ghost"
            size="sm"
            pill
            onClick={handleResetDefaults}
            className="px-2 text-[11px]"
          >
            <ArrowCounterClockwise size={12} aria-hidden="true" />
            <span>{isZh ? '恢复默认' : 'Reset'}</span>
          </Button>
        ) : null}
      </div>

      <div
        className="flex flex-col gap-2.5 rounded-xl p-2.5"
        style={{
          backgroundColor: 'var(--omt-surface)',
          border: '1px solid var(--omt-outline-variant)',
        }}
      >
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex min-w-0 items-center gap-2">
            <Sparkle
              size={15}
              weight="fill"
              aria-hidden="true"
              style={{ color: 'var(--omt-primary)' }}
            />
            <div className="flex min-w-0 flex-col">
              <span className="font-semibold">
                {isZh ? '鼠标指针交互桥接' : 'Mouse Pointer Bridge'}
              </span>
              <span
                className="text-[11px]"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                {isZh
                  ? '转发坐标与点击到壁纸（不遮挡组件）'
                  : 'Forwards pointer events without blocking widgets'}
              </span>
            </div>
          </div>
          <PackSwitch
            checked={pointerBridge}
            label={isZh ? '鼠标指针交互桥接' : 'Mouse Pointer Bridge'}
            onToggle={() => updateWallpaper({ packPointerBridge: !pointerBridge })}
          />
        </div>

        <div
          className="flex flex-col gap-2 pt-2"
          style={{ borderTop: '1px solid var(--omt-outline-variant)' }}
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 font-semibold">
              <Sliders
                size={15}
                aria-hidden="true"
                style={{ color: 'var(--omt-primary)' }}
              />
              <span>
                {isZh ? '音频频谱桥接 (128 频段)' : 'Audio Spectrum (128-Band)'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {micPerm === 'granted' ? (
                <Badge tone="secondary">{isZh ? '麦克风已授权' : 'Mic Granted'}</Badge>
              ) : null}
              {audioState.active ? (
                <Badge tone="primary">{isZh ? '采集中' : 'Live'}</Badge>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {AUDIO_OPTIONS.map(({ mode, zh, en }) => (
              <Button
                key={mode}
                variant={audioState.mode === mode ? 'primary' : 'secondary'}
                size="sm"
                pill
                disabled={audioBusy}
                onClick={() => void handleAudioMode(mode)}
                className="px-2 text-[11px]"
              >
                <span>{isZh ? zh : en}</span>
              </Button>
            ))}
          </div>

          {audioState.error ? (
            <p
              role="alert"
              className="text-[11px] font-medium"
              style={{ color: 'var(--omt-danger)' }}
            >
              {audioState.error}
            </p>
          ) : null}

          <p
            className="flex items-start gap-1.5 text-[10px] leading-relaxed"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            <ShieldCheck size={13} aria-hidden="true" className="mt-0.5 shrink-0" />
            <span>
              {isZh
                ? '沙箱保持 MV3 零权限隔离：麦克风/虚拟声卡授权一次即可持久自动重连；标签页/系统音频受浏览器限制每次新标签需重新共享。'
                : 'MV3 zero-permission sandbox: Mic/Loopback persists after one-time grant for auto-reconnect; Tab/System audio requires per-session browser sharing.'}
            </span>
          </p>
        </div>
      </div>

      {specs.length > 0 ? (
        <div className="flex flex-col gap-2">
          {specs.length > 6 ? (
            <Input
              type="text"
              size="sm"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder={isZh ? '筛选壁纸参数...' : 'Filter properties...'}
              aria-label={isZh ? '筛选壁纸参数' : 'Filter properties'}
            />
          ) : null}

          <div
            className={`grid grid-cols-1 gap-2 ${compact ? '' : 'sm:grid-cols-2'}`.trim()}
          >
            {visibleSpecs.map((spec) => (
              <PackPropertyField
                key={spec.key}
                spec={spec}
                currentVal={mergedValues[spec.key] ?? spec.value}
                uid={uid}
                isZh={isZh}
                onChange={handlePropertyChange}
                onSyncM3Color={(hex) => {
                  setSeedColor(hex);
                  setParadigm('material-you-m3');
                }}
              />
            ))}
          </div>
        </div>
      ) : (
        <p className="text-[11px]" style={{ color: 'var(--omt-on-surface-variant)' }}>
          {isZh
            ? '该壁纸包的 project.json 未声明自定义属性。'
            : 'This pack declares no custom properties.'}
        </p>
      )}
    </Surface>
  );
}
