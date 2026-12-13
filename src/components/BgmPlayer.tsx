import {
  MusicNotes,
  Pause,
  Play,
  SpeakerHigh,
  UploadSimple,
  X,
} from '@phosphor-icons/react';
import {
  type ChangeEvent,
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useI18n } from '@/i18n/use-i18n';
import {
  type AmbientSoundId,
  type BgmSource,
  isSafeHttpUrl,
} from '@/schemas/dotfiles-defaults';
import { loadLocalAudio, saveLocalAudio } from '@/storage/wallpaper-db';
import { useSettingsStore } from '@/stores/use-settings-store';

const AMBIENT_SOUNDS: readonly AmbientSoundId[] = ['rain', 'brown', 'ocean', 'wind'];
const BGM_SOURCES: readonly BgmSource[] = ['ambient', 'local', 'url'];

export interface BgmPlayerProps {
  compact?: boolean;
}

export function BgmPlayer({ compact = false }: BgmPlayerProps) {
  const { t } = useI18n();
  const bgm = useSettingsStore((s) => s.bgm);
  const updateBgm = useSettingsStore((s) => s.updateBgm);

  const [playing, setPlaying] = useState(false);
  const [open, setOpen] = useState(false);
  const [urlDraft, setUrlDraft] = useState(bgm.streamUrl);
  const [statusError, setStatusError] = useState<string | null>(null);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const localObjUrlRef = useRef<string | null>(null);

  const stopAll = useCallback(async () => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = '';
    }
    if (localObjUrlRef.current) {
      URL.revokeObjectURL(localObjUrlRef.current);
      localObjUrlRef.current = null;
    }
    try {
      const { ambientAudio } = await import('@/utils/ambient-audio');
      ambientAudio.stop();
    } catch {
      // Ignore cleanup errors
    }
  }, []);

  const startPlayback = async (
    nextSource = bgm.source,
    nextAmbient = bgm.ambientId,
    nextUrl = bgm.streamUrl,
  ) => {
    setStatusError(null);
    await stopAll();

    if (nextSource === 'ambient') {
      const { ambientAudio } = await import('@/utils/ambient-audio');
      ambientAudio.start(nextAmbient, bgm.volume);
      setPlaying(true);
      return;
    }

    if (!audioElRef.current) {
      audioElRef.current = new Audio();
      audioElRef.current.loop = true;
    }
    audioElRef.current.volume = bgm.volume;

    if (nextSource === 'local') {
      const blob = await loadLocalAudio();
      if (!blob) {
        setStatusError(t('bgm.noLocalFile'));
        setPlaying(false);
        return;
      }
      const objUrl = URL.createObjectURL(blob);
      localObjUrlRef.current = objUrl;
      audioElRef.current.src = objUrl;
    } else {
      if (!isSafeHttpUrl(nextUrl.trim())) {
        setStatusError(t('bgm.invalidUrl'));
        setPlaying(false);
        return;
      }
      audioElRef.current.src = nextUrl.trim();
    }

    try {
      await audioElRef.current.play();
      setPlaying(true);
    } catch {
      setStatusError(t('bgm.playFailed'));
      setPlaying(false);
    }
  };

  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.volume = bgm.volume;
    }
    if (playing && bgm.source === 'ambient') {
      void import('@/utils/ambient-audio').then(({ ambientAudio }) => {
        ambientAudio.setVolume(bgm.volume);
      });
    }
  }, [bgm.volume, bgm.source, playing]);

  useEffect(() => {
    return () => {
      void stopAll();
    };
  }, [stopAll]);

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      void stopAll();
    } else {
      void startPlayback();
    }
  };

  const handleUploadAudio = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    await saveLocalAudio(file);
    updateBgm({ source: 'local', localFileName: file.name.slice(0, 64) });
    await startPlayback('local', bgm.ambientId, bgm.streamUrl);
  };

  const handleSaveStreamUrl = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = urlDraft.trim();
    if (!isSafeHttpUrl(trimmed)) {
      setStatusError(t('bgm.invalidUrl'));
      return;
    }
    updateBgm({ source: 'url', streamUrl: trimmed });
    void startPlayback('url', bgm.ambientId, trimmed);
  };

  return (
    <div className="relative">
      <div
        className="inline-flex items-center overflow-hidden"
        style={
          compact
            ? {
                backgroundColor: playing
                  ? 'var(--omt-primary-container)'
                  : 'transparent',
                color: playing
                  ? 'var(--omt-on-primary-container)'
                  : 'var(--omt-on-surface)',
                borderRadius: '9999px',
              }
            : {
                backgroundColor: playing
                  ? 'var(--omt-primary-container)'
                  : 'var(--omt-surface-high)',
                color: playing
                  ? 'var(--omt-on-primary-container)'
                  : 'var(--omt-on-surface)',
                borderRadius: 'var(--omt-radius-pill)',
                border: '1px solid var(--omt-outline-variant)',
              }
        }
      >
        <button
          type="button"
          onClick={togglePlay}
          aria-pressed={playing}
          aria-label={playing ? t('bgm.pause') : t('bgm.play')}
          title={playing ? t('bgm.pause') : t('bgm.play')}
          className={
            compact
              ? 'omt-interactive inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full'
              : 'inline-flex cursor-pointer items-center gap-1.5 px-3 py-2 text-xs font-semibold'
          }
        >
          {playing ? (
            <Pause size={compact ? 15 : 13} weight="fill" aria-hidden="true" />
          ) : (
            <Play size={compact ? 15 : 13} weight="fill" aria-hidden="true" />
          )}
          {compact ? null : <span>{t('bgm.label')}</span>}
        </button>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label={t('bgm.settings')}
          title={t('bgm.settings')}
          className={
            compact
              ? 'omt-interactive inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full'
              : 'cursor-pointer border-l px-2 py-2'
          }
          style={compact ? undefined : { borderColor: 'var(--omt-outline-variant)' }}
        >
          <MusicNotes size={compact ? 15 : 13} aria-hidden="true" />
        </button>
      </div>

      {open ? (
        <div
          role="dialog"
          aria-label={t('bgm.settings')}
          className={`omt-card absolute z-40 flex w-72 flex-col gap-3 p-4 shadow-xl ${
            compact ? 'bottom-full left-1/2 mb-3 -translate-x-1/2' : 'right-0 mt-2'
          }`}
          style={{ backgroundColor: 'var(--omt-surface-highest)' }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">{t('bgm.title')}</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t('studio.close')}
              className="cursor-pointer p-1 opacity-70 hover:opacity-100"
            >
              <X size={13} aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1">
            {BGM_SOURCES.map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => {
                  updateBgm({ source: src });
                  if (playing && src === 'ambient') {
                    void startPlayback('ambient', bgm.ambientId, bgm.streamUrl);
                  }
                }}
                aria-pressed={bgm.source === src}
                className="cursor-pointer py-1.5 text-[11px] font-semibold"
                style={{
                  backgroundColor:
                    bgm.source === src ? 'var(--omt-primary)' : 'var(--omt-surface)',
                  color:
                    bgm.source === src
                      ? 'var(--omt-on-primary)'
                      : 'var(--omt-on-surface-variant)',
                  borderRadius: 'var(--omt-radius-pill)',
                }}
              >
                {t(`bgm.source.${src}`)}
              </button>
            ))}
          </div>

          {bgm.source === 'ambient' ? (
            <div className="grid grid-cols-2 gap-1.5">
              {AMBIENT_SOUNDS.map((sound) => (
                <button
                  key={sound}
                  type="button"
                  onClick={() => {
                    updateBgm({ ambientId: sound });
                    void startPlayback('ambient', sound, bgm.streamUrl);
                  }}
                  aria-pressed={bgm.ambientId === sound}
                  className="cursor-pointer px-2.5 py-1.5 text-xs font-medium"
                  style={{
                    backgroundColor:
                      bgm.ambientId === sound
                        ? 'var(--omt-primary-container)'
                        : 'var(--omt-surface)',
                    color:
                      bgm.ambientId === sound
                        ? 'var(--omt-on-primary-container)'
                        : 'var(--omt-on-surface)',
                    borderRadius: 'var(--omt-radius-control)',
                  }}
                >
                  {t(`bgm.ambient.${sound}`)}
                </button>
              ))}
            </div>
          ) : null}

          {bgm.source === 'local' ? (
            <div className="flex flex-col gap-2">
              <label
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--omt-primary-container)',
                  color: 'var(--omt-on-primary-container)',
                  borderRadius: 'var(--omt-radius-pill)',
                }}
              >
                <UploadSimple size={13} weight="bold" aria-hidden="true" />
                {t('bgm.uploadAudio')}
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => void handleUploadAudio(e)}
                  className="sr-only"
                />
              </label>
              {bgm.localFileName ? (
                <p
                  className="truncate text-[11px]"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  {bgm.localFileName}
                </p>
              ) : null}
            </div>
          ) : null}

          {bgm.source === 'url' ? (
            <form onSubmit={handleSaveStreamUrl} className="flex gap-1.5">
              <input
                type="text"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                placeholder={t('bgm.urlPlaceholder')}
                aria-label={t('bgm.urlPlaceholder')}
                className="min-w-0 flex-1 px-2.5 py-1.5 text-xs outline-none"
                style={{
                  backgroundColor: 'var(--omt-surface)',
                  color: 'var(--omt-on-surface)',
                  borderRadius: 'var(--omt-radius-control)',
                  border: '1px solid var(--omt-outline-variant)',
                }}
              />
              <button
                type="submit"
                className="cursor-pointer px-2.5 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--omt-primary)',
                  color: 'var(--omt-on-primary)',
                  borderRadius: 'var(--omt-radius-control)',
                }}
              >
                {t('bgm.play')}
              </button>
            </form>
          ) : null}

          <label className="flex items-center gap-2 text-xs">
            <SpeakerHigh size={14} aria-hidden="true" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={bgm.volume}
              onChange={(e) => updateBgm({ volume: Number(e.target.value) })}
              aria-label={t('bgm.volume')}
              className="flex-1 accent-[var(--omt-primary)]"
            />
            <span className="tabular-nums w-8 text-right text-[11px]">
              {Math.round(bgm.volume * 100)}%
            </span>
          </label>

          {statusError ? (
            <p
              role="alert"
              className="text-[11px] font-medium"
              style={{ color: '#ef4444' }}
            >
              {statusError}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default BgmPlayer;
