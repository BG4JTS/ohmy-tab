export type PackAudioMode = 'off' | 'bgm' | 'display' | 'mic';
export interface PackAudioBridgeState {
  mode: PackAudioMode;
  active: boolean;
  error: string | null;
}

const ZERO_SPECTRUM = new Array<number>(128).fill(0);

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
  private out: number[] = new Array<number>(128).fill(0);
  private ambientMod: typeof import('@/utils/ambient-audio') | null = null;

  getState() {
    return this.state;
  }

  subscribeState(fn: (s: PackAudioBridgeState) => void) {
    this.stateListeners.add(fn);
    return () => {
      this.stateListeners.delete(fn);
    };
  }

  subscribeSpectrum(fn: (f: number[]) => void) {
    this.spectrumListeners.add(fn);
    if (this.state.active) this.ensureLoop();
    return () => {
      this.spectrumListeners.delete(fn);
      if (this.spectrumListeners.size === 0) this.stopLoop();
    };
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

  private cleanup() {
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
    this.cleanup();
    this.emit(ZERO_SPECTRUM);
    this.setState({ mode: 'off', active: false, error });
  }

  async start(mode: PackAudioMode): Promise<boolean> {
    if (mode === 'off') {
      this.stop(null);
      return true;
    }
    this.cleanup();

    if (mode === 'bgm') {
      this.ambientMod ??= await import('@/utils/ambient-audio');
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
      aL.smoothingTimeConstant = aR.smoothingTimeConstant = 0.78;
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
    const tick = () => {
      this.rafId = null;
      if (!this.state.active || this.spectrumListeners.size === 0) return;
      if (typeof document !== 'undefined' && !document.hidden) {
        if (this.state.mode === 'bgm') {
          const ok = this.ambientMod?.ambientAudio.readSpectrum128(this.out) ?? false;
          this.emit(ok ? this.out : ZERO_SPECTRUM);
        } else if (this.aL && this.aR && this.bL && this.bR) {
          this.aL.getByteFrequencyData(this.bL);
          this.aR.getByteFrequencyData(this.bR);
          for (let i = 0; i < 64; i += 1) {
            const l0 = this.bL[i * 2] ?? 0;
            const r0 = this.bR[i * 2] ?? 0;
            this.out[i] = (l0 + (this.bL[i * 2 + 1] ?? l0)) / 510;
            this.out[i + 64] = (r0 + (this.bR[i * 2 + 1] ?? r0)) / 510;
          }
          this.emit(this.out);
        }
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }
}

export const packAudioBridge = new PackAudioBridge();
