// Procedural Web Audio API Engine:
// Warm Animal Crossing (ACNH)-inspired sunny acoustic island loop (nylon guitar, wooden marimba,
// upright bass, whisper-light brushed shaker) routed through a vocal-pocket EQ so it never clashes
// with spoken Italian/Chinese, plus smooth automatic speech ducking and recording mute.

import type { BgmVolumePreset } from '../types/curriculum';

interface BarHarmony {
  bassRoot: number;
  bassFifth: number;
  guitarNotes: number[];
  // 8 eighth-note steps per bar (null = restful breathing space)
  melody: Array<number | null>;
}

// Note frequencies (Hz) in warm F Major / Lydian palette (no shrill high harmonics)
const N = {
  G2: 98.0,
  A2: 110.0,
  Bb2: 116.54,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  Bb3: 233.08,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
};

// 16-bar gentle sunny island loop (~41 seconds per cycle, seamless turnaround)
const ISLAND_SCORE: BarHarmony[] = [
  // Section A (Bars 1-8): Fmaj7 -> Em7 -> Dm7 -> G9 -> Cmaj7 -> Am7 -> Bbmaj7 -> C9sus4
  {
    bassRoot: N.F3 / 2,
    bassFifth: N.C3,
    guitarNotes: [N.F3, N.A3, N.C4, N.E4],
    melody: [N.A4, null, N.C5, null, N.E5, null, N.D5, N.C5],
  },
  {
    bassRoot: N.E3 / 2,
    bassFifth: N.B3 / 2,
    guitarNotes: [N.E3, N.G3, N.B3, N.D4],
    melody: [N.B4, null, N.G4, null, null, N.A4, N.B4, null],
  },
  {
    bassRoot: N.D3 / 2,
    bassFifth: N.A2,
    guitarNotes: [N.D3, N.A3, N.C4, N.F4],
    melody: [N.A4, null, N.F4, null, N.C5, null, N.A4, null],
  },
  {
    bassRoot: N.G2,
    bassFifth: N.D3,
    guitarNotes: [N.G3, N.B3, N.D4, N.A4],
    melody: [N.B4, null, N.A4, null, N.G4, null, null, null],
  },
  {
    bassRoot: N.C3,
    bassFifth: N.G2,
    guitarNotes: [N.C3, N.G3, N.B3, N.E4],
    melody: [N.E4, null, N.G4, N.B4, null, N.C5, null, N.E5],
  },
  {
    bassRoot: N.A2,
    bassFifth: N.E3,
    guitarNotes: [N.A3, N.C4, N.E4, N.G4],
    melody: [N.D5, null, N.C5, null, N.A4, null, N.G4, null],
  },
  {
    bassRoot: N.Bb2,
    bassFifth: N.F3,
    guitarNotes: [N.Bb3, N.D4, N.F4, N.A4],
    melody: [N.F4, null, N.A4, null, N.D5, null, N.C5, null],
  },
  {
    bassRoot: N.C3,
    bassFifth: N.G2,
    guitarNotes: [N.G3, N.C4, N.D4, N.G4],
    melody: [N.G4, null, N.A4, null, null, null, null, null],
  },
  // Section B (Bars 9-16): Dm7 -> G9 -> Cmaj7 -> A7sus4 -> Dm9 -> Bbmaj7 -> Gm7 -> C9sus4
  {
    bassRoot: N.D3 / 2,
    bassFifth: N.A2,
    guitarNotes: [N.D3, N.A3, N.C4, N.F4],
    melody: [N.F5, null, N.E5, null, N.C5, null, N.A4, null],
  },
  {
    bassRoot: N.G2,
    bassFifth: N.D3,
    guitarNotes: [N.G3, N.B3, N.D4, N.A4],
    melody: [N.D5, null, N.B4, null, N.A4, null, N.G4, null],
  },
  {
    bassRoot: N.C3,
    bassFifth: N.G2,
    guitarNotes: [N.C3, N.G3, N.B3, N.E4],
    melody: [N.E5, null, N.D5, null, N.B4, null, null, null],
  },
  {
    bassRoot: N.A2,
    bassFifth: N.E3,
    guitarNotes: [N.A3, N.D4, N.E4, N.G4],
    melody: [N.A4, null, N.C5, null, N.D5, null, N.E5, null],
  },
  {
    bassRoot: N.D3 / 2,
    bassFifth: N.A2,
    guitarNotes: [N.D3, N.A3, N.C4, N.E4],
    melody: [N.F5, null, N.D5, null, N.C5, null, N.A4, null],
  },
  {
    bassRoot: N.Bb2,
    bassFifth: N.F3,
    guitarNotes: [N.Bb3, N.D4, N.F4, N.A4],
    melody: [N.D5, null, N.C5, null, N.A4, null, N.F4, null],
  },
  {
    bassRoot: N.G2,
    bassFifth: N.D3,
    guitarNotes: [N.G3, N.Bb3, N.D4, N.F4],
    melody: [N.Bb4, null, N.A4, null, N.G4, null, N.A4, null],
  },
  {
    bassRoot: N.C3,
    bassFifth: N.G2,
    guitarNotes: [N.G3, N.C4, N.D4, N.G4],
    melody: [N.G4, null, null, N.E4, null, null, null, null],
  },
];

class AudioEngine {
  private ctx: AudioContext | null = null;
  private bgmBus: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private shakerBuffer: AudioBuffer | null = null;

  private schedulerTimer: number | null = null;
  private stepIndex = 0;
  private nextNoteTime = 0;
  private bgmPlaying = false;

  private baseBgmGain = 0.24; // 'soft' default (comfortable acoustic bed)
  private isSpeechDucked = false;
  private isRecordingMuted = false;
  private unduckTimer: number | null = null;

  private currentVoiceSource: AudioBufferSourceNode | null = null;
  private currentVoiceOnEnd: (() => void) | null = null;
  private voiceAudioEl: HTMLAudioElement | null = null;
  private currentVoiceObjectUrl: string | null = null;

  private readonly eighthSec = 60 / 94 / 2; // ~0.319s at 94 BPM

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      // BGM chain with vocal-pocket EQ (~2.1 kHz dip so spoken IT/ZH always sits on top clearly)
      const bgmBus = ctx.createGain();
      bgmBus.gain.value = 1;

      const vocalDip = ctx.createBiquadFilter();
      vocalDip.type = 'peaking';
      vocalDip.frequency.value = 2100;
      vocalDip.Q.value = 0.9;
      vocalDip.gain.value = -5.5;

      const warmLowpass = ctx.createBiquadFilter();
      warmLowpass.type = 'lowpass';
      warmLowpass.frequency.value = 3600;
      warmLowpass.Q.value = 0.7;

      const bgmGain = ctx.createGain();
      bgmGain.gain.value = this.computeTargetBgmGain();

      bgmBus.connect(vocalDip);
      vocalDip.connect(warmLowpass);
      warmLowpass.connect(bgmGain);
      bgmGain.connect(ctx.destination);

      this.bgmBus = bgmBus;
      this.bgmGain = bgmGain;

      // Independent SFX bus (stays responsive regardless of BGM ducking)
      const sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.28;
      sfxGain.connect(ctx.destination);
      this.sfxGain = sfxGain;

      // Dedicated Neural TTS playback bus
      const voiceGain = ctx.createGain();
      voiceGain.gain.value = 1.0;
      voiceGain.connect(ctx.destination);
      this.voiceGain = voiceGain;

      // Precompute short brushed-shaker noise buffer
      const length = Math.floor(ctx.sampleRate * 0.045);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }
      this.shakerBuffer = buffer;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
    if (typeof window !== 'undefined' && !this.voiceAudioEl && typeof Audio !== 'undefined') {
      const el = new Audio();
      el.preload = 'auto';
      (el as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
      this.voiceAudioEl = el;
    }
  }

  private computeTargetBgmGain(): number {
    if (this.isRecordingMuted) return 0.0001;
    if (this.isSpeechDucked) return Math.max(0.015, this.baseBgmGain * 0.16);
    return this.baseBgmGain;
  }

  private rampBgmGain(rampSec: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    const gainParam = this.bgmGain.gain;
    const current = Math.max(0.0001, gainParam.value);
    const target = this.computeTargetBgmGain();
    gainParam.cancelScheduledValues(now);
    gainParam.setValueAtTime(current, now);
    gainParam.linearRampToValueAtTime(target, now + rampSec);
  }

  public setBgmVolume(preset: BgmVolumePreset): void {
    this.baseBgmGain = preset === 'medium' ? 0.36 : 0.24;
    this.rampBgmGain(0.35);
  }

  // Called by ttsService when reading IT/ZH text: quick gentle duck down, graceful swell back
  public setSpeechDucking(active: boolean): void {
    if (this.unduckTimer !== null) {
      window.clearTimeout(this.unduckTimer);
      this.unduckTimer = null;
    }
    if (active) {
      if (!this.isSpeechDucked) {
        this.isSpeechDucked = true;
        this.rampBgmGain(0.18);
      }
    } else {
      // Short 320ms hold so clause pauses don't pump BGM volume up and down
      this.unduckTimer = window.setTimeout(() => {
        this.unduckTimer = null;
        this.isSpeechDucked = false;
        this.rampBgmGain(0.85);
      }, 320);
    }
  }

  // Called by VoceGame during microphone recording so BGM never leaks into mic input
  public setRecordingMute(muted: boolean): void {
    if (this.isRecordingMuted === muted) return;
    this.isRecordingMuted = muted;
    this.rampBgmGain(muted ? 0.12 : 0.55);
  }

  public pauseForBackground(): void {
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend().catch(() => undefined);
    }
  }

  public resumeFromBackground(): void {
    if (this.ctx && this.ctx.state === 'suspended' && (this.bgmPlaying || this.currentVoiceSource)) {
      void this.ctx.resume().catch(() => undefined);
    }
  }

  // Nylon guitar / ukulele warm strummed chord
  private scheduleGuitarChord(notes: number[], time: number, accentGain: number): void {
    if (!this.ctx || !this.bgmBus) return;
    const ctx = this.ctx;

    notes.forEach((freq, idx) => {
      const t = time + idx * 0.016;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1450, t);
      filter.frequency.exponentialRampToValueAtTime(520, t + 0.42);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(accentGain, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmBus!);

      osc.start(t);
      osc.stop(t + 0.55);
    });
  }

  // Wooden marimba / kalimba island melody note (sine fundamental + short woody overtone)
  private scheduleMarimbaNote(freq: number, time: number, duration = 0.34): void {
    if (!this.ctx || !this.bgmBus) return;
    const ctx = this.ctx;

    const fundOsc = ctx.createOscillator();
    const fundGain = ctx.createGain();
    fundOsc.type = 'sine';
    fundOsc.frequency.setValueAtTime(freq, time);
    fundGain.gain.setValueAtTime(0.0001, time);
    fundGain.gain.linearRampToValueAtTime(0.115, time + 0.008);
    fundGain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    fundOsc.connect(fundGain);
    fundGain.connect(this.bgmBus);
    fundOsc.start(time);
    fundOsc.stop(time + duration + 0.02);

    // Subtle 4x marimba knock transient (ultra-short 38ms decay)
    const woodyOsc = ctx.createOscillator();
    const woodyGain = ctx.createGain();
    woodyOsc.type = 'sine';
    woodyOsc.frequency.setValueAtTime(freq * 3.98, time);
    woodyGain.gain.setValueAtTime(0.0001, time);
    woodyGain.gain.linearRampToValueAtTime(0.022, time + 0.004);
    woodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.042);
    woodyOsc.connect(woodyGain);
    woodyGain.connect(this.bgmBus);
    woodyOsc.start(time);
    woodyOsc.stop(time + 0.05);
  }

  // Soft acoustic upright bass
  private scheduleWarmBass(freq: number, time: number): void {
    if (!this.ctx || !this.bgmBus) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.16, time + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.56);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmBus);

    osc.start(time);
    osc.stop(time + 0.6);
  }

  // Feather-light brushed shaker
  private scheduleShaker(time: number, accent = 0.018): void {
    if (!this.ctx || !this.bgmBus || !this.shakerBuffer) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.shakerBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 4200;
    bp.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(accent, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.bgmBus);

    src.start(time);
    src.stop(time + 0.045);
  }

  private scheduleStep(step: number, time: number): void {
    const barIdx = Math.floor(step / 8) % ISLAND_SCORE.length;
    const stepInBar = step % 8;
    const bar = ISLAND_SCORE[barIdx];

    // Gentle island swing delay on odd eighth-notes
    const swingTime = stepInBar % 2 === 1 ? time + 0.024 : time;

    // 1. Acoustic upright bass on beat 1 (root) & beat 3 (fifth)
    if (stepInBar === 0) {
      this.scheduleWarmBass(bar.bassRoot, time);
    } else if (stepInBar === 4) {
      this.scheduleWarmBass(bar.bassFifth, time);
    }

    // 2. Sunny nylon guitar chord bossa-folk strums (steps 0, 3, 6)
    if (stepInBar === 0) {
      this.scheduleGuitarChord(bar.guitarNotes, time, 0.048);
    } else if (stepInBar === 3) {
      this.scheduleGuitarChord(bar.guitarNotes.slice(1), swingTime, 0.032);
    } else if (stepInBar === 6) {
      this.scheduleGuitarChord(bar.guitarNotes, time, 0.038);
    }

    // 3. Wooden marimba island melody (with natural rests)
    const leadFreq = bar.melody[stepInBar];
    if (leadFreq) {
      this.scheduleMarimbaNote(leadFreq, swingTime, stepInBar % 2 === 0 ? 0.36 : 0.28);
    }

    // 4. Feather-light brushed shaker on off-beats
    if (stepInBar === 2 || stepInBar === 5 || stepInBar === 7) {
      this.scheduleShaker(swingTime, stepInBar === 7 ? 0.012 : 0.018);
    }
  }

  public startBgm(): void {
    if (this.bgmPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.bgmPlaying = true;
    this.nextNoteTime = ctx.currentTime + 0.08;
    this.rampBgmGain(0.5);

    const scheduleAheadSec = 0.16;
    const lookaheadMs = 28;

    const runScheduler = () => {
      if (!this.bgmPlaying || !this.ctx) return;
      if (this.ctx.state !== 'running') {
        this.nextNoteTime = this.ctx.currentTime + 0.06;
        return;
      }
      if (this.nextNoteTime < this.ctx.currentTime - 0.5) {
        this.nextNoteTime = this.ctx.currentTime + 0.05;
      }
      while (this.nextNoteTime < this.ctx.currentTime + scheduleAheadSec) {
        this.scheduleStep(this.stepIndex, this.nextNoteTime);
        this.nextNoteTime += this.eighthSec;
        this.stepIndex = (this.stepIndex + 1) % (ISLAND_SCORE.length * 8);
      }
    };

    runScheduler();
    this.schedulerTimer = window.setInterval(runScheduler, lookaheadMs);
  }

  public stopBgm(): void {
    this.bgmPlaying = false;
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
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

  // Play decoded Neural TTS audio buffer cleanly through voiceGain + automatic BGM ducking
  public async playVoiceBuffer(
    arrayBuffer: ArrayBuffer,
    playbackRate = 1.0,
    onEnd?: () => void
  ): Promise<void> {
    const ctx = this.ensureContext();
    if (!ctx || !this.voiceGain) {
      onEnd?.();
      return;
    }
    this.stopVoiceBuffer();
    this.setSpeechDucking(true);

    try {
      const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
      const source = ctx.createBufferSource();
      source.buffer = decoded;
      source.playbackRate.value = playbackRate;
      source.connect(this.voiceGain);

      this.currentVoiceSource = source;
      this.currentVoiceOnEnd = onEnd ?? null;

      source.onended = () => {
        if (this.currentVoiceSource === source) {
          this.currentVoiceSource = null;
          const cb = this.currentVoiceOnEnd;
          this.currentVoiceOnEnd = null;
          this.setSpeechDucking(false);
          cb?.();
        }
      };

      source.start(0);
    } catch (err) {
      this.setSpeechDucking(false);
      throw err;
    }
  }

  // Play pre-generated MP3 via HTMLAudioElement with preservesPitch=true (lossless 0.85x/1.0x!)
  public async playVoiceMedia(
    blob: Blob,
    playbackRate = 1.0,
    onEnd?: () => void
  ): Promise<void> {
    this.stopVoiceBuffer();
    this.setSpeechDucking(true);

    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      await this.playVoiceBuffer(await blob.arrayBuffer(), playbackRate, onEnd);
      return;
    }

    const audio = this.voiceAudioEl ?? new Audio();
    audio.preload = 'auto';
    (audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
    this.voiceAudioEl = audio;

    const applyPitchSafeRate = () => {
      audio.preservesPitch = true;
      (audio as HTMLAudioElement & { webkitPreservesPitch?: boolean }).webkitPreservesPitch = true;
      audio.playbackRate = playbackRate;
    };

    const objectUrl = URL.createObjectURL(blob);
    this.currentVoiceObjectUrl = objectUrl;
    this.currentVoiceOnEnd = onEnd ?? null;

    let finished = false;
    const cleanup = (notifyEnd: boolean) => {
      if (finished) return;
      finished = true;
      audio.onended = null;
      audio.onerror = null;
      audio.onloadedmetadata = null;
      if (this.currentVoiceObjectUrl === objectUrl) {
        this.currentVoiceObjectUrl = null;
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {
          // ignore
        }
      }
      const cb = this.currentVoiceOnEnd;
      this.currentVoiceOnEnd = null;
      this.setSpeechDucking(false);
      if (notifyEnd) cb?.();
    };

    audio.onloadedmetadata = applyPitchSafeRate;
    audio.onended = () => cleanup(true);
    audio.onerror = () => cleanup(true);

    audio.src = objectUrl;
    applyPitchSafeRate();

    try {
      await audio.play();
      // Re-apply once playback starts (iPad Safari can reset playbackRate on src swap)
      applyPitchSafeRate();
    } catch {
      cleanup(false);
      await this.playVoiceBuffer(await blob.arrayBuffer(), playbackRate, onEnd);
    }
  }

  public getActiveVoiceAudioState(): { playbackRate: number; preservesPitch: boolean } | null {
    const audio = this.voiceAudioEl;
    if (!audio || !audio.src) return null;
    const webkitPreserves = (audio as HTMLAudioElement & { webkitPreservesPitch?: boolean })
      .webkitPreservesPitch;
    return {
      playbackRate: audio.playbackRate,
      preservesPitch: Boolean(audio.preservesPitch || webkitPreserves),
    };
  }

  public stopVoiceBuffer(): void {
    const hadMedia = Boolean(this.voiceAudioEl || this.currentVoiceObjectUrl);
    if (this.voiceAudioEl) {
      const el = this.voiceAudioEl;
      el.onended = null;
      el.onerror = null;
      el.onloadedmetadata = null;
      try {
        el.pause();
        el.removeAttribute('src');
        el.load();
      } catch {
        // ignore
      }
    }
    if (this.currentVoiceObjectUrl) {
      try {
        URL.revokeObjectURL(this.currentVoiceObjectUrl);
      } catch {
        // ignore
      }
      this.currentVoiceObjectUrl = null;
    }

    if (this.currentVoiceSource) {
      const src = this.currentVoiceSource;
      this.currentVoiceSource = null;
      try {
        src.onended = null;
        src.stop();
      } catch {
        // ignore if already stopped
      }
    }
    this.currentVoiceOnEnd = null;
    if (hadMedia || this.isSpeechDucked) {
      this.setSpeechDucking(false);
    }
  }

  // Sound effects on independent sfxGain bus
  private playSfxTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  // Soft wooden paper tap
  public playTap(): void {
    this.playSfxTone(580, 0.075, 'triangle', 0.22);
  }

  // Gentle clue / bilingual hint bell
  public playHint(): void {
    this.playSfxTone(523.25, 0.18, 'sine', 0.24, 0);
    this.playSfxTone(659.25, 0.26, 'sine', 0.24, 0.09);
  }

  // Warm muted marimba nudge (NEVER harsh error buzzer!)
  public playGentleNudge(): void {
    this.playSfxTone(329.63, 0.18, 'triangle', 0.2, 0);
    this.playSfxTone(392.0, 0.24, 'sine', 0.16, 0.09);
  }

  // Ascending warm harp triad
  public playSuccess(): void {
    this.playSfxTone(523.25, 0.22, 'sine', 0.28, 0);
    this.playSfxTone(659.25, 0.24, 'sine', 0.28, 0.09);
    this.playSfxTone(783.99, 0.36, 'triangle', 0.28, 0.18);
  }

  // Origami fold sparkle
  public playOrigamiFold(): void {
    this.playSfxTone(440.0, 0.16, 'triangle', 0.24, 0);
    this.playSfxTone(587.33, 0.2, 'sine', 0.24, 0.08);
    this.playSfxTone(880.0, 0.4, 'sine', 0.26, 0.16);
  }

  // Soft paper flip pop for 3D mirror & knowledge flip-cards
  public playFlipCard(): void {
    this.playSfxTone(480.0, 0.09, 'triangle', 0.2, 0);
    this.playSfxTone(620.0, 0.12, 'sine', 0.18, 0.04);
  }

  // Ascending F-major pentatonic chime with warm fifth harmonic for streaks/matches
  public playComboChime(step: number): void {
    const scale = [349.23, 392.0, 440.0, 523.25, 587.33, 698.46];
    const idx = Math.min(Math.max(0, Math.floor(step) - 1), scale.length - 1);
    const root = scale[idx];
    this.playSfxTone(root, 0.2, 'triangle', 0.24, 0);
    this.playSfxTone(root * 1.498, 0.28, 'sine', 0.2, 0.06);
  }
}

export const audioEngine = new AudioEngine();
