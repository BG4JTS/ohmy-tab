import type { AmbientSoundId } from '@/schemas/dotfiles';

/**
 * Lightweight zero-dependency Web Audio API ambient soundscape synthesizer.
 * Generates loop-seamless Rain, Brown Noise, Ocean Waves, and Forest Wind locally.
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private lfo: OscillatorNode | null = null;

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

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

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
    this.source = src;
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
    this.ctx = null;
  }
}

export const ambientAudio = new AmbientAudioEngine();
