export type PackAudioMode = 'off' | 'bgm' | 'display' | 'mic';

export interface PackAudioBridgeState {
  mode: PackAudioMode;
  active: boolean;
  error: string | null;
}

export interface PackAudioProcessingOptions {
  gain?: number; // 0..3
  smoothing?: number; // 0..0.98
  bassBoost?: number; // 0..2
}

const ZERO_SPECTRUM = new Array<number>(128).fill(0);
const AUDIO_PREF_PREFIX = 'omt:pack:audio-mode:';

export function loadPreferredPackAudioMode(packId: string): PackAudioMode {
  if (typeof localStorage === 'undefined' || !packId) return 'off';
  try {
    const val = localStorage.getItem(`${AUDIO_PREF_PREFIX}${packId}`);
    if (val === 'bgm' || val === 'mic' || val === 'display' || val === 'off') {
      return val;
    }
  } catch {
    // Ignore restricted storage
  }
  return 'off';
}

export type MicPermissionState = 'granted' | 'prompt' | 'denied' | 'unknown';

export async function queryMicrophonePermissionState(): Promise<MicPermissionState> {
  if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
    return 'unknown';
  }
  try {
    const status = await navigator.permissions.query({
      name: 'microphone' as PermissionName,
    });
    if (
      status.state === 'granted' ||
      status.state === 'prompt' ||
      status.state === 'denied'
    ) {
      return status.state;
    }
  } catch {
    // Some browsers/environments reject microphone permission queries
  }
  return 'unknown';
}

export function savePreferredPackAudioMode(packId: string, mode: PackAudioMode): void {
  if (typeof localStorage === 'undefined' || !packId) return;
  try {
    localStorage.setItem(`${AUDIO_PREF_PREFIX}${packId}`, mode);
  } catch {
    // Ignore quota errors
  }
}

/**
 * Scans pack files and metadata at import time to detect audio-reactive capabilities
 * (`supportsaudioprocessing`, `wallpaperRegisterAudioListener`, or `.pkg` audio nodes).
 */
export async function scanPackAudioSupport(
  projectFlag: boolean,
  files: ReadonlyArray<{ relativePath: string; file: Blob; size: number }>,
): Promise<boolean> {
  if (projectFlag) return true;
  for (const entry of files) {
    if (entry.size > 512 * 1024) continue;
    const lower = entry.relativePath.toLowerCase();
    if (lower.endsWith('.html') || lower.endsWith('.js') || lower.endsWith('.mjs')) {
      try {
        const text = await entry.file.text();
        if (text.includes('wallpaperRegisterAudioListener')) return true;
      } catch {
        // Ignore read error
      }
    } else if (lower === 'scene.json') {
      try {
        const text = await entry.file.text();
        if (text.includes('"audioprocessing"') || text.includes('"sound"')) return true;
      } catch {
        // Ignore
      }
    }
  }
  return false;
}

class PackAudioBridge {
  private state: PackAudioBridgeState = { mode: 'off', active: false, error: null };
  private stateListeners = new Set<(s: PackAudioBridgeState) => void>();
  private spectrumListeners = new Set<(f: number[]) => void>();
  private stream: MediaStream | null = null;
  private ctx: AudioContext | null = null;
  private aL: AnalyserNode | null = null;
  private aR: AnalyserNode | null = null;
  private bL: Uint8Array<ArrayBuffer> | null = null;
  private bR: Uint8Array<ArrayBuffer> | null = null;
  private rafId: number | null = null;
  private idleStopTimer: ReturnType<typeof setTimeout> | null = null;
  private startEpoch = 0;
  private out: number[] = new Array<number>(128).fill(0);
  private ambientMod: typeof import('@/utils/ambient-audio') | null = null;
  private gain = 1;
  private smoothing = 0.78;
  private bassBoost = 0.35;

  getState() {
    return this.state;
  }

  configure(opts: PackAudioProcessingOptions) {
    if (typeof opts.gain === 'number' && Number.isFinite(opts.gain)) {
      this.gain = Math.max(0, Math.min(3, opts.gain));
    }
    if (typeof opts.smoothing === 'number' && Number.isFinite(opts.smoothing)) {
      this.smoothing = Math.max(0, Math.min(0.98, opts.smoothing));
      if (this.aL) this.aL.smoothingTimeConstant = this.smoothing;
      if (this.aR) this.aR.smoothingTimeConstant = this.smoothing;
    }
    if (typeof opts.bassBoost === 'number' && Number.isFinite(opts.bassBoost)) {
      this.bassBoost = Math.max(0, Math.min(2, opts.bassBoost));
    }
  }

  subscribeState(fn: (s: PackAudioBridgeState) => void) {
    this.stateListeners.add(fn);
    return () => {
      this.stateListeners.delete(fn);
    };
  }

  subscribeSpectrum(fn: (f: number[]) => void) {
    this.clearIdleStopTimer();
    this.spectrumListeners.add(fn);
    if (this.state.active) this.ensureLoop();
    return () => {
      this.spectrumListeners.delete(fn);
      if (this.spectrumListeners.size === 0) {
        this.stopLoop();
        if (this.state.mode === 'mic' || this.state.mode === 'display') {
          this.scheduleIdleStop();
        }
      }
    };
  }

  private clearIdleStopTimer() {
    if (this.idleStopTimer !== null) {
      clearTimeout(this.idleStopTimer);
      this.idleStopTimer = null;
    }
  }

  private scheduleIdleStop() {
    this.clearIdleStopTimer();
    this.idleStopTimer = setTimeout(() => {
      this.idleStopTimer = null;
      if (
        this.spectrumListeners.size === 0 &&
        (this.state.mode === 'mic' || this.state.mode === 'display')
      ) {
        this.stop(null);
      }
    }, 250);
  }

  private setState(next: PackAudioBridgeState) {
    this.state = next;
    for (const fn of this.stateListeners) {
      try {
        fn(next);
      } catch {}
    }
  }

  private emit(frame: number[]) {
    for (const fn of this.spectrumListeners) {
      try {
        fn(frame);
      } catch {}
    }
  }

  private applyGainAndBass(raw: number[]) {
    for (let i = 0; i < 128; i += 1) {
      const band = i % 64;
      const bassFactor = band < 10 ? 1 + this.bassBoost * (1 - band / 10) : 1;
      const val = (raw[i] ?? 0) * this.gain * bassFactor;
      this.out[i] = Math.max(0, Math.min(1.5, val));
    }
  }

  private cleanup() {
    this.clearIdleStopTimer();
    this.stopLoop();
    if (this.stream) {
      for (const t of this.stream.getTracks()) {
        try {
          t.stop();
        } catch {}
      }
      this.stream = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.aL = this.aR = this.bL = this.bR = null;
  }

  stop(error: string | null = null) {
    this.startEpoch += 1;
    this.cleanup();
    this.emit(ZERO_SPECTRUM);
    this.setState({ mode: 'off', active: false, error });
  }

  async start(mode: PackAudioMode): Promise<boolean> {
    if (mode === 'off') {
      this.stop(null);
      return true;
    }
    const epoch = ++this.startEpoch;
    this.cleanup();

    if (mode === 'bgm') {
      this.ambientMod ??= await import('@/utils/ambient-audio');
      if (epoch !== this.startEpoch) return false;
      this.setState({ mode: 'bgm', active: true, error: null });
      this.ensureLoop();
      return true;
    }

    const md = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
    const AudioCtx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!md || !AudioCtx) {
      this.setState({
        mode: 'off',
        active: false,
        error: 'Audio capture unavailable.',
      });
      return false;
    }

    try {
      const stream =
        mode === 'display'
          ? await md.getDisplayMedia({ audio: true, video: true })
          : await md.getUserMedia({
              audio: {
                echoCancellation: false,
                noiseSuppression: false,
                autoGainControl: false,
              },
            });

      if (epoch !== this.startEpoch) {
        for (const t of stream.getTracks()) {
          try {
            t.stop();
          } catch {}
        }
        return false;
      }

      if (mode === 'display') {
        for (const vt of stream.getVideoTracks()) {
          vt.stop();
          stream.removeTrack(vt);
        }
        if (stream.getAudioTracks().length === 0) {
          for (const t of stream.getTracks()) t.stop();
          this.setState({
            mode: 'off',
            active: false,
            error: 'No audio track shared. Check "Share audio" in the picker.',
          });
          return false;
        }
      }

      const ctx = new AudioCtx();
      const splitter = ctx.createChannelSplitter(2);
      const aL = ctx.createAnalyser();
      const aR = ctx.createAnalyser();
      aL.fftSize = aR.fftSize = 256;
      aL.smoothingTimeConstant = aR.smoothingTimeConstant = this.smoothing;
      ctx.createMediaStreamSource(stream).connect(splitter);
      splitter.connect(aL, 0);
      splitter.connect(aR, 1);

      const track = stream.getAudioTracks()[0];
      if (track) {
        track.onended = () => {
          if (this.stream === stream) this.stop(null);
        };
      }

      this.stream = stream;
      this.ctx = ctx;
      this.aL = aL;
      this.aR = aR;
      this.bL = new Uint8Array(new ArrayBuffer(aL.frequencyBinCount));
      this.bR = new Uint8Array(new ArrayBuffer(aR.frequencyBinCount));
      this.setState({ mode, active: true, error: null });
      this.ensureLoop();
      return true;
    } catch (err) {
      const msg =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Permission cancelled or denied.'
          : err instanceof Error
            ? err.message
            : 'Audio capture failed.';
      this.setState({ mode: 'off', active: false, error: msg });
      return false;
    }
  }

  private stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private ensureLoop() {
    if (
      this.rafId !== null ||
      !this.state.active ||
      this.spectrumListeners.size === 0
    ) {
      return;
    }
    const scratch = new Array<number>(128).fill(0);
    const tick = () => {
      this.rafId = null;
      if (!this.state.active || this.spectrumListeners.size === 0) return;
      if (typeof document !== 'undefined' && !document.hidden) {
        if (this.state.mode === 'bgm') {
          const ok = this.ambientMod?.ambientAudio.readSpectrum128(scratch) ?? false;
          if (ok) {
            this.applyGainAndBass(scratch);
            this.emit(this.out);
          } else {
            this.emit(ZERO_SPECTRUM);
          }
        } else if (this.aL && this.aR && this.bL && this.bR) {
          this.aL.getByteFrequencyData(this.bL);
          this.aR.getByteFrequencyData(this.bR);
          for (let i = 0; i < 64; i += 1) {
            const l0 = this.bL[i * 2] ?? 0;
            const r0 = this.bR[i * 2] ?? 0;
            scratch[i] = (l0 + (this.bL[i * 2 + 1] ?? l0)) / 510;
            scratch[i + 64] = (r0 + (this.bR[i * 2 + 1] ?? r0)) / 510;
          }
          this.applyGainAndBass(scratch);
          this.emit(this.out);
        }
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }
}

export const packAudioBridge = new PackAudioBridge();
