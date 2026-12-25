import type { AmbientSoundId } from '@/schemas/dotfiles';

/**
 * Lightweight zero-dependency Web Audio API ambient soundscape synthesizer.
 * Generates loop-seamless Rain, Brown Noise, Ocean Waves, and Forest Wind locally.
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqBuf: Uint8Array<ArrayBuffer> | null = null;
  private source: AudioBufferSourceNode | null = null;
  private lfo: OscillatorNode | null = null;
  private mediaEl: HTMLAudioElement | null = null;
  private mediaCtx: AudioContext | null = null;
  private mediaAnalyser: AnalyserNode | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;

  start(sound: AmbientSoundId, volume: number) {
    this.stop();
    const AudioCtx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Generate smooth brown/pink-ish noise buffer
    let lastOut = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      if (sound === 'brown') {
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.2;
      } else {
        lastOut = (lastOut + 0.06 * white) / 1.06;
        data[i] = lastOut * 2.1;
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    if (sound === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 0.6;
    } else if (sound === 'brown') {
      filter.type = 'lowpass';
      filter.frequency.value = 420;
    } else if (sound === 'ocean') {
      filter.type = 'lowpass';
      filter.frequency.value = 520;
    } else {
      filter.type = 'bandpass';
      filter.frequency.value = 640;
      filter.Q.value = 1.4;
    }

    const gain = ctx.createGain();
    gain.gain.value = Math.max(0, Math.min(1, volume)) * 0.45;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.78;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(analyser);
    analyser.connect(ctx.destination);

    // Gentle LFO modulation for ocean waves and forest wind
    if (sound === 'ocean' || sound === 'wind') {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = sound === 'ocean' ? 0.12 : 0.22;
      lfoGain.gain.value = sound === 'ocean' ? 280 : 220;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.lfo = lfo;
    }

    src.start();
    this.ctx = ctx;
    this.gain = gain;
    this.analyser = analyser;
    this.freqBuf = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    this.source = src;
  }

  attachMediaElement(el: HTMLAudioElement | null) {
    if (!el) {
      this.releaseMediaElement();
      return;
    }
    if (this.mediaEl === el && this.mediaSource) return;
    if (this.mediaEl && this.mediaEl !== el) {
      this.releaseMediaElement();
    }
    this.mediaEl = el;
    const AudioCtx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(el);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      this.mediaCtx = ctx;
      this.mediaSource = source;
      this.mediaAnalyser = analyser;
      if (!this.freqBuf) {
        this.freqBuf = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      }
    } catch {
      // Cross-origin streams or already-attached elements fall back cleanly
    }
  }

  releaseMediaElement(el?: HTMLAudioElement | null) {
    if (el && this.mediaEl && el !== this.mediaEl) return;
    try {
      this.mediaSource?.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    try {
      this.mediaAnalyser?.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    if (this.mediaCtx) {
      void this.mediaCtx.close().catch(() => {});
    }
    this.mediaEl = null;
    this.mediaSource = null;
    this.mediaAnalyser = null;
    this.mediaCtx = null;
  }

  /**
   * Fills a 128-element stereo float array (L 0..63, R 64..127, range 0.0..1.0)
   * from active built-in ambient synth or local BGM playback.
   */
  readSpectrum128(out: number[]): boolean {
    const activeAnalyser =
      this.analyser ??
      (this.mediaEl && !this.mediaEl.paused ? this.mediaAnalyser : null);
    if (!activeAnalyser) return false;
    if (this.mediaCtx?.state === 'suspended') {
      void this.mediaCtx.resume().catch(() => {});
    }
    if (!this.freqBuf || this.freqBuf.length !== activeAnalyser.frequencyBinCount) {
      this.freqBuf = new Uint8Array(new ArrayBuffer(activeAnalyser.frequencyBinCount));
    }
    activeAnalyser.getByteFrequencyData(this.freqBuf);
    for (let i = 0; i < 64; i += 1) {
      const low = this.freqBuf[i * 2] ?? 0;
      const high = this.freqBuf[i * 2 + 1] ?? low;
      const normalized = (low + high) / 510;
      out[i] = normalized;
      out[i + 64] = normalized;
    }
    return true;
  }

  setVolume(volume: number) {
    if (this.gain) {
      this.gain.gain.value = Math.max(0, Math.min(1, volume)) * 0.45;
    }
  }

  stop() {
    try {
      this.source?.stop();
    } catch {
      // Ignore already stopped
    }
    try {
      this.lfo?.stop();
    } catch {
      // Ignore already stopped
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
    }
    this.source = null;
    this.lfo = null;
    this.gain = null;
    this.analyser = null;
    this.ctx = null;
  }
}

export const ambientAudio = new AmbientAudioEngine();
