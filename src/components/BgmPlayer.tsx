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
import { Button, IconButton, Input, Popover, SegmentedControl } from '@/ui';

const AMBIENT_SOUNDS: readonly AmbientSoundId[] = ['rain', 'brown', 'ocean', 'wind'];
const BGM_SOURCES: readonly BgmSource[] = ['ambient', 'local', 'url'];

export interface BgmPlayerProps {
  compact?: boolean;
}

export function BgmPlayer({ compact = false }: BgmPlayerProps) {
  const { t } = useI18n('desktop');
  const bgm = useSettingsStore((s) => s.bgm);
  const updateBgm = useSettingsStore((s) => s.updateBgm);

  const [playing, setPlaying] = useState(false);
  const [open, setOpen] = useState(false);
  const [urlDraft, setUrlDraft] = useState(bgm.streamUrl);
  const [statusError, setStatusError] = useState<string | null>(null);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const localObjUrlRef = useRef<string | null>(null);
  const settingsBtnRef = useRef<HTMLButtonElement>(null);
  const playGenRef = useRef(0);
  const mountedRef = useRef(true);

  const clearAudioEl = useCallback((el: HTMLAudioElement | null) => {
    if (el) {
      el.pause();
      el.src = '';
    }
    if (localObjUrlRef.current) {
      URL.revokeObjectURL(localObjUrlRef.current);
      localObjUrlRef.current = null;
    }
  }, []);

  const stopAll = useCallback(
    async (bumpGen = true) => {
      if (bumpGen) playGenRef.current += 1;
      clearAudioEl(audioElRef.current);
      try {
        const { ambientAudio } = await import('@/utils/ambient-audio');
        ambientAudio.stop();
      } catch {}
    },
    [clearAudioEl],
  );

  const startPlayback = async (
    nextSource = bgm.source,
    nextAmbient = bgm.ambientId,
    nextUrl = bgm.streamUrl,
  ) => {
    const gen = ++playGenRef.current;
    const isStale = () => !mountedRef.current || gen !== playGenRef.current;

    setStatusError(null);
    await stopAll(false);
    if (isStale()) return;

    if (nextSource === 'ambient') {
      const { ambientAudio } = await import('@/utils/ambient-audio');
      if (isStale()) return;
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
      if (isStale()) return;
      if (!blob) {
        setStatusError(t('bgm.noLocalFile'));
        setPlaying(false);
        return;
      }
      const el = audioElRef.current;
      if (!el) return;
      const objUrl = URL.createObjectURL(blob);
      localObjUrlRef.current = objUrl;
      el.src = objUrl;
      void import('@/utils/ambient-audio').then(({ ambientAudio }) => {
        if (isStale()) return;
        ambientAudio.attachMediaElement(el);
      });
    } else {
      if (!isSafeHttpUrl(nextUrl.trim())) {
        setStatusError(t('bgm.invalidUrl'));
        setPlaying(false);
        return;
      }
      audioElRef.current.src = nextUrl.trim();
    }

    const activeEl = audioElRef.current;
    if (!activeEl) return;
    try {
      await activeEl.play();
      if (isStale()) {
        activeEl.pause();
        return;
      }
      setPlaying(true);
    } catch {
      if (isStale()) return;
      setStatusError(t('bgm.playFailed'));
      setPlaying(false);
    }
  };

  useEffect(() => {
    if (audioElRef.current) audioElRef.current.volume = bgm.volume;
    if (playing && bgm.source === 'ambient') {
      void import('@/utils/ambient-audio').then((m) =>
        m.ambientAudio.setVolume(bgm.volume),
      );
    }
  }, [bgm.volume, bgm.source, playing]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      playGenRef.current += 1;
      const el = audioElRef.current;
      audioElRef.current = null;
      clearAudioEl(el);
      void import('@/utils/ambient-audio')
        .then(({ ambientAudio }) => {
          ambientAudio.stop();
          ambientAudio.releaseMediaElement(el);
        })
        .catch((err) => {
          console.debug('[OhMyTab] Failed to clean up ambient audio on unmount:', err);
        });
    };
  }, [clearAudioEl]);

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

  const sourceOptions = BGM_SOURCES.map((src) => ({
    value: src,
    label: t(`bgm.source.${src}`),
  }));

  const triggerStyle = {
    backgroundColor: playing
      ? 'var(--omt-primary-container)'
      : compact
        ? 'transparent'
        : 'var(--omt-surface-high)',
    color: playing ? 'var(--omt-on-primary-container)' : 'var(--omt-on-surface)',
    borderRadius: 'var(--omt-radius-pill)',
    ...(compact ? {} : { border: '1px solid var(--omt-outline-variant)' }),
  };

  return (
    <div className="relative flex items-center">
      <div className="inline-flex items-center overflow-hidden" style={triggerStyle}>
        {compact ? (
          <IconButton
            onClick={togglePlay}
            aria-pressed={playing}
            aria-label={playing ? t('bgm.pause') : t('bgm.play')}
            title={playing ? t('bgm.pause') : t('bgm.play')}
            variant={playing ? 'tonal' : 'ghost'}
            size="sm"
            pill
            className="h-8 w-8"
          >
            {playing ? (
              <Pause size={15} weight="fill" aria-hidden="true" />
            ) : (
              <Play size={15} weight="fill" aria-hidden="true" />
            )}
          </IconButton>
        ) : (
          <Button
            onClick={togglePlay}
            aria-pressed={playing}
            aria-label={playing ? t('bgm.pause') : t('bgm.play')}
            variant="ghost"
            size="sm"
            pill
          >
            {playing ? (
              <Pause size={13} weight="fill" aria-hidden="true" />
            ) : (
              <Play size={13} weight="fill" aria-hidden="true" />
            )}
            <span>{t('bgm.label')}</span>
          </Button>
        )}

        <IconButton
          ref={settingsBtnRef}
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label={t('bgm.settings')}
          title={t('bgm.settings')}
          variant={open ? 'tonal' : 'ghost'}
          size="sm"
          pill={compact}
          className={compact ? 'h-8 w-8' : 'border-l'}
          style={compact ? undefined : { borderColor: 'var(--omt-outline-variant)' }}
        >
          <MusicNotes size={compact ? 15 : 13} aria-hidden="true" />
        </IconButton>
      </div>

      <Popover
        open={open}
        onClose={() => setOpen(false)}
        anchorRef={settingsBtnRef}
        side={compact ? 'top' : 'bottom'}
        align={compact ? 'center' : 'end'}
        offset={12}
        role="dialog"
        ariaLabel={t('bgm.settings')}
        className="flex w-72 flex-col gap-3 p-4"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold">{t('bgm.title')}</span>
          <IconButton
            onClick={() => setOpen(false)}
            aria-label={t('bgm.close')}
            size="sm"
            pill
          >
            <X size={13} aria-hidden="true" />
          </IconButton>
        </div>

        <SegmentedControl
          options={sourceOptions}
          value={bgm.source}
          onChange={(src) => {
            updateBgm({ source: src });
            if (playing && src === 'ambient') {
              void startPlayback('ambient', bgm.ambientId, bgm.streamUrl);
            }
          }}
          ariaLabel={t('bgm.title')}
          fullWidth
        />

        {bgm.source === 'ambient' ? (
          <div className="grid grid-cols-2 gap-1.5">
            {AMBIENT_SOUNDS.map((sound) => {
              const selected = bgm.ambientId === sound;
              return (
                <Button
                  key={sound}
                  variant={selected ? 'tonal' : 'secondary'}
                  size="sm"
                  aria-pressed={selected}
                  onClick={() => {
                    updateBgm({ ambientId: sound });
                    void startPlayback('ambient', sound, bgm.streamUrl);
                  }}
                >
                  {t(`bgm.ambient.${sound}`)}
                </Button>
              );
            })}
          </div>
        ) : null}

        {bgm.source === 'local' ? (
          <div className="flex flex-col gap-2">
            <label
              className="omt-btn omt-btn-tonal omt-m3-morph px-3 py-2 text-xs font-semibold"
              style={{ borderRadius: 'var(--omt-radius-pill)' }}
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
            <Input
              type="text"
              size="sm"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder={t('bgm.urlPlaceholder')}
              aria-label={t('bgm.urlPlaceholder')}
              className="flex-1"
            />
            <Button type="submit" variant="primary" size="sm">
              {t('bgm.play')}
            </Button>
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
            style={{ color: 'var(--omt-danger)' }}
          >
            {statusError}
          </p>
        ) : null}
      </Popover>
    </div>
  );
}

export default BgmPlayer;
