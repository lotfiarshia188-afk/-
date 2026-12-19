import type { DastgahMode } from './types';

// Frequencies inspired by Persian Dastgahs (subtle natural tuning)
const DASTGAH_SCALES: Record<DastgahMode, number[]> = {
  // Homayoun / Esfahan: warm, noble, emotional
  homayoun: [220, 238, 277.2, 293.7, 329.6, 349.2, 415.3, 440, 476, 554.4],
  // Shur: contemplative twilight stealth
  shur: [196, 211, 233.1, 261.6, 293.7, 311.1, 349.2, 392, 422, 466.2],
  // Chahargah: heroic, epic combat
  chahargah: [261.6, 277.2, 329.6, 349.2, 392, 415.3, 493.9, 523.3, 554.4, 659.3],
  // Mahour: uplifting victory
  mahour: [261.6, 293.7, 329.6, 349.2, 392, 440, 493.9, 523.3, 587.3, 659.3],
};

export class PersianAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private mode: DastgahMode = 'homayoun';
  private loopTimer: number | null = null;
  private step = 0;
  private unlocked = false;

  unlock(): void {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.28;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.65;
      this.sfxGain.connect(this.masterGain);

      this.buildNoiseBuffer();
      this.unlocked = true;
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      this.startLoop();
    } catch {
      // Ignore if audio unavailable in headless environments
    }
  }

  private buildNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * 0.45);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  setMode(mode: DastgahMode): void {
    this.mode = mode;
    if (this.unlocked && !this.loopTimer) {
      this.startLoop();
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.04);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  pauseMusic(): void {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  resumeMusic(): void {
    if (this.unlocked && this.loopTimer === null) {
      this.startLoop();
    }
  }

  dispose(): void {
    this.pauseMusic();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.unlocked = false;
  }

  private startLoop(): void {
    if (this.loopTimer !== null) window.clearInterval(this.loopTimer);
    // 6/8 Iranian groove feel
    const intervalMs = 265;
    this.loopTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted || this.ctx.state !== 'running') return;
      this.playMusicBeat(this.step);
      this.step = (this.step + 1) % 24;
    }, intervalMs);
  }

  private playMusicBeat(s: number): void {
    const scale = DASTGAH_SCALES[this.mode];
    const isCombat = this.mode === 'chahargah';
    const isStealth = this.mode === 'shur';

    // Tombak / Daf rhythm (6/8 cycle)
    const sub = s % 6;
    if (sub === 0) {
      this.playTombakTom(isCombat ? 0.42 : isStealth ? 0.2 : 0.26);
    } else if (sub === 3 && (isCombat || !isStealth)) {
      this.playTombakBak(isCombat ? 0.22 : 0.12);
    } else if (sub === 5 && isCombat) {
      this.playTombakBak(0.18);
    }

    // Plucked Tar / Setar motif
    const tarPattern: Record<DastgahMode, (number | null)[]> = {
      homayoun: [0, null, 2, 3, null, 4, 3, null, 2, 1, null, 0, 0, null, 4, 5, null, 4, 3, null, 2, null, 1, 0],
      shur: [0, null, null, 2, 1, null, 3, null, 2, null, 0, null, 4, null, 3, 2, null, 1, 2, null, null, 0, null, null],
      chahargah: [0, 2, 4, 5, null, 4, 6, 4, 5, 3, 2, null, 4, 6, 7, 6, 4, null, 5, 4, 2, 1, 0, null],
      mahour: [0, 2, 4, 7, null, 6, 4, 2, 4, 5, 4, null, 2, 4, 6, 7, null, 9, 7, 6, 4, 2, 0, null],
    };
    const degree = tarPattern[this.mode][s];
    if (degree !== null && degree !== undefined) {
      const freq = scale[degree % scale.length];
      this.playTarNote(freq, isCombat ? 0.22 : 0.18, s % 12 === 0);
    }

    // Expressive Ney phrase every 12 beats
    if (s === 0 || s === 12) {
      const neyIdx = s === 0 ? 4 : isCombat ? 7 : 2;
      const neyFreq = scale[neyIdx % scale.length] * (isStealth ? 1 : 1);
      this.playNeyPhrase(neyFreq, isCombat ? 0.1 : 0.14, 1.85);
    }
  }

  private playTarNote(freq: number, volume: number, ornament: boolean): void {
    if (!this.ctx || !this.musicGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 2, t);
    if (ornament) {
      osc.frequency.linearRampToValueAtTime(freq * 1.028, t + 0.08);
      osc.frequency.linearRampToValueAtTime(freq, t + 0.16);
    }

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.min(2600, freq * 3.1), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.25), t + 0.42);
    filter.Q.value = 1.9;

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.56);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(t);
    osc2.start(t);
    osc.stop(t + 0.58);
    osc2.stop(t + 0.58);
  }

  private playNeyPhrase(freq: number, volume: number, dur: number): void {
    if (!this.ctx || !this.musicGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.985, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.22);

    lfo.frequency.value = 4.9;
    lfoGain.gain.value = 3.2;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.value = 1400;

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.35);
    gain.gain.setValueAtTime(volume * 0.85, t + dur * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(t);
    lfo.start(t);
    osc.stop(t + dur + 0.04);
    lfo.stop(t + dur + 0.04);
  }

  private playTombakTom(volume: number): void {
    if (!this.ctx || !this.musicGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(126, t);
    osc.frequency.exponentialRampToValueAtTime(56, t + 0.19);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.26);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(t);
    osc.stop(t + 0.28);
  }

  private playTombakBak(volume: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1450;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.09);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(t);
    src.stop(t + 0.1);
  }

  // Weight-scaled combat & interaction SFX
  playSlash(comboStep: 1 | 2 | 3): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const baseFreq = comboStep === 3 ? 1150 : comboStep === 2 ? 1550 : 1850;
    filter.frequency.setValueAtTime(baseFreq * (0.94 + Math.random() * 0.12), t);
    filter.frequency.exponentialRampToValueAtTime(340, t + 0.16);
    filter.Q.value = 1.6;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(comboStep === 3 ? 0.34 : 0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.2);
  }

  playHit(heavy: boolean, blocked = false): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = blocked ? 'square' : 'triangle';
    const fStart = blocked ? 520 : heavy ? 190 : 240;
    osc.frequency.setValueAtTime(fStart * (0.92 + Math.random() * 0.16), t);
    osc.frequency.exponentialRampToValueAtTime(blocked ? 240 : 58, t + (heavy ? 0.16 : 0.1));
    gain.gain.setValueAtTime(heavy ? 0.36 : 0.24, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.18 : 0.12));
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  playParryClang(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const freqs = [980, 1480, 2240];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.94, t + 0.45);
      gain.gain.setValueAtTime(idx === 0 ? 0.26 : 0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.48);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  playJump(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.12);
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  playDash(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, t);
    filter.frequency.exponentialRampToValueAtTime(320, t + 0.19);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.22);
  }

  playPebble(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1420, t);
    osc.frequency.exponentialRampToValueAtTime(760, t + 0.06);
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  playHurt(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(170, t);
    osc.frequency.exponentialRampToValueAtTime(62, t + 0.22);
    gain.gain.setValueAtTime(0.26, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  playPuzzleClick(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.08);
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  playChime(success: boolean): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const notes = success ? [392, 493.9, 587.3, 784] : [311.1, 261.6, 220];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = this.ctx.currentTime + idx * 0.1;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.45);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }
}
