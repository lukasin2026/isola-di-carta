// Procedural Web Audio API Engine: gentle Studio-Ghibli-inspired music-box / electric-piano soundscape
// Zero external MP3 dependencies; safe for iPad Safari audio unlock on first pointer gesture.

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmTimer: number | null = null;
  private stepIndex = 0;
  private bgmPlaying = false;

  // F Lydian / warm pentatonic arpeggio frequencies (Hz) at ~72 BPM
  private readonly melodyPattern = [
    349.23, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0,
    349.23, 440.0, 587.33, 698.46, 659.25, 523.25, 440.0, 440.0,
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.2;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public startBgm(): void {
    if (this.bgmPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.bgmPlaying = true;
    const tickMs = 420; // ~71.4 BPM eighth notes

    const tick = () => {
      if (!this.bgmPlaying) return;
      if (this.ctx && this.ctx.state === 'running') {
        const freq = this.melodyPattern[this.stepIndex % this.melodyPattern.length];
        this.playTone(freq, 0.55, 'sine', 0.14);
        if (this.stepIndex % 4 === 0) {
          this.playTone(freq / 2, 1.1, 'triangle', 0.07);
        }
        this.stepIndex += 1;
      }
    };

    tick();
    this.bgmTimer = window.setInterval(tick, tickMs);
  }

  public stopBgm(): void {
    this.bgmPlaying = false;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public setBgmEnabled(enabled: boolean): void {
    if (enabled) {
      this.startBgm();
    } else {
      this.stopBgm();
    }
  }

  public isBgmPlaying(): boolean {
    return this.bgmPlaying;
  }

  // Soft paper tap
  public playTap(): void {
    this.playTone(580, 0.08, 'triangle', 0.16);
  }

  // Gentle clue / bilingual hint bell
  public playHint(): void {
    this.playTone(523.25, 0.18, 'sine', 0.18, 0);
    this.playTone(659.25, 0.25, 'sine', 0.18, 0.09);
  }

  // Warm muted marimba nudge (NEVER harsh error buzzer!)
  public playGentleNudge(): void {
    this.playTone(329.63, 0.18, 'triangle', 0.16, 0);
    this.playTone(392.0, 0.24, 'sine', 0.12, 0.09);
  }

  // Ascending warm harp triad
  public playSuccess(): void {
    this.playTone(523.25, 0.22, 'sine', 0.22, 0);
    this.playTone(659.25, 0.24, 'sine', 0.22, 0.09);
    this.playTone(783.99, 0.36, 'triangle', 0.22, 0.18);
  }

  // Origami fold sparkle
  public playOrigamiFold(): void {
    this.playTone(440.0, 0.16, 'triangle', 0.18, 0);
    this.playTone(587.33, 0.2, 'sine', 0.18, 0.08);
    this.playTone(880.0, 0.4, 'sine', 0.2, 0.16);
  }
}

export const audioEngine = new AudioEngine();
