import type { EqPresetConfig } from '../data/siteConfig';

export type BeepKind = 'tap' | 'confirm' | 'band' | 'knob' | 'servo' | 'power';

export interface AudioTelemetry {
  bands: number[];
  leftLevel: number;
  rightLevel: number;
  bassEnergy: number;
  isLiveAudio: boolean;
}

/**
 * Pure Web Audio API Pioneer DEH-P6400 Sound Engine:
 * - Authentic early-2000s piezo UI beeps & rotary encoder clicks
 * - Optional generative late-night Y2K highway synth radio loop
 * - Real 3-band EQ + Loudness + Volume (00..62) + AnalyserNode FFT
 * - Falls back seamlessly to EQ-reactive procedural telemetry when muted
 */
class PioneerAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private lowFilter: BiquadFilterNode | null = null;
  private midFilter: BiquadFilterNode | null = null;
  private highFilter: BiquadFilterNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqBins: Uint8Array<ArrayBuffer> | null = null;
  private musicTimer: number | null = null;
  private stepIndex = 0;

  private musicEnabled = false;
  private beepEnabled = true;
  private volume = 42; // 0..62 authentic Pioneer scale
  private attenuated = false;
  private loud = true;
  private eq: EqPresetConfig = {
    id: 'powerful',
    label: 'POWERFUL',
    short: 'PWR',
    curve: [0.88, 0.76, 0.56, 0.48, 0.62, 0.78, 0.86],
    lowDb: 6,
    midDb: -1,
    highDb: 5,
  };

  private smoothedBands: number[] = new Array(24).fill(0);
  private smoothLeft = 0.25;
  private smoothRight = 0.22;
  private pulseBoost = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      const low = ctx.createBiquadFilter();
      low.type = 'lowshelf';
      low.frequency.value = 120;

      const mid = ctx.createBiquadFilter();
      mid.type = 'peaking';
      mid.frequency.value = 1100;
      mid.Q.value = 1.1;

      const high = ctx.createBiquadFilter();
      high.type = 'highshelf';
      high.frequency.value = 6200;

      const master = ctx.createGain();
      master.gain.value = 0.16;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;

      low.connect(mid);
      mid.connect(high);
      high.connect(master);
      master.connect(analyser);
      analyser.connect(ctx.destination);

      this.ctx = ctx;
      this.lowFilter = low;
      this.midFilter = mid;
      this.highFilter = high;
      this.masterGain = master;
      this.analyser = analyser;
      this.freqBins = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      this.applyToneControls();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private applyToneControls(): void {
    if (!this.ctx || !this.lowFilter || !this.midFilter || !this.highFilter || !this.masterGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const loudLow = this.loud ? 4.5 : 0;
    const loudHigh = this.loud ? 3.0 : 0;

    this.lowFilter.gain.setTargetAtTime(this.eq.lowDb + loudLow, now, 0.04);
    this.midFilter.gain.setTargetAtTime(this.eq.midDb, now, 0.04);
    this.highFilter.gain.setTargetAtTime(this.eq.highDb + loudHigh, now, 0.04);

    const normVol = Math.max(0, Math.min(1, this.volume / 62));
    const gain = this.attenuated ? normVol * 0.045 : normVol * 0.24;
    this.masterGain.gain.setTargetAtTime(gain, now, 0.03);
  }

  public setState(params: {
    volume: number;
    attenuated: boolean;
    loud: boolean;
    eq: EqPresetConfig;
  }): void {
    this.volume = params.volume;
    this.attenuated = params.attenuated;
    this.loud = params.loud;
    this.eq = params.eq;
    this.applyToneControls();
  }

  public triggerEnergyBurst(amount = 0.35): void {
    this.pulseBoost = Math.min(1, this.pulseBoost + amount);
  }

  public setMusicEnabled(enabled: boolean): boolean {
    this.musicEnabled = enabled;
    if (enabled) {
      const ctx = this.ensureContext();
      if (!ctx) {
        this.musicEnabled = false;
        return false;
      }
      this.startSequencer();
    } else {
      this.stopSequencer();
    }
    return this.musicEnabled;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public playBeep(kind: BeepKind = 'tap'): void {
    this.triggerEnergyBurst(kind === 'confirm' ? 0.32 : 0.16);
    if (!this.beepEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const volScale = this.attenuated ? 0.015 : 0.04;

    if (kind === 'knob') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1650, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.018);
      gain.gain.setValueAtTime(volScale * 0.55, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
      osc.start(now);
      osc.stop(now + 0.024);
      return;
    }

    if (kind === 'servo') {
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.linearRampToValueAtTime(680, now + 0.24);
      osc.disconnect();
      osc.connect(filter);
      filter.connect(gain);
      osc.frequency.setValueAtTime(130, now);
      osc.frequency.linearRampToValueAtTime(215, now + 0.16);
      osc.frequency.linearRampToValueAtTime(155, now + 0.28);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volScale * 0.65, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.32);
      return;
    }

    if (kind === 'power') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1950, now);
      osc.frequency.setValueAtTime(2600, now + 0.055);
      gain.gain.setValueAtTime(volScale * 0.9, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.15);
      return;
    }

    if (kind === 'confirm') {
      // Classic Pioneer twin-chirp confirmation beep
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2380, now);
      osc.frequency.setValueAtTime(2860, now + 0.04);
      gain.gain.setValueAtTime(volScale * 0.9, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
      osc.start(now);
      osc.stop(now + 0.1);
      return;
    }

    if (kind === 'band') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2080, now);
      gain.gain.setValueAtTime(volScale * 0.85, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.start(now);
      osc.stop(now + 0.06);
      return;
    }

    // Default Pioneer DEH-P6400 key tap piezo chirp
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2480, now);
    gain.gain.setValueAtTime(volScale * 0.78, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  private startSequencer(): void {
    this.stopSequencer();
    // 118 BPM -> 16th note = ~127ms — smooth Y2K night-drive Euro-synth groove
    const stepMs = 128;
    const bassNotes = [55, 55, 65.41, 55, 73.42, 73.42, 65.41, 82.41]; // A1, C2, D2, E2
    const arpNotes = [
      220, 261.63, 329.63, 440, 392, 329.63, 261.63, 329.63,
      293.66, 349.23, 440, 523.25, 440, 392, 329.63, 293.66,
    ];

    const triggerStep = () => {
      if (!this.musicEnabled || !this.ctx || !this.lowFilter) return;
      const now = this.ctx.currentTime;
      const step = this.stepIndex % 16;

      // Soft punchy kick on 0, 4, 8, 12
      if (step % 4 === 0) {
        const kick = this.ctx.createOscillator();
        const kGain = this.ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(118, now);
        kick.frequency.exponentialRampToValueAtTime(40, now + 0.14);
        kGain.gain.setValueAtTime(0.52, now);
        kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        kick.connect(kGain);
        kGain.connect(this.lowFilter);
        kick.start(now);
        kick.stop(now + 0.22);
      }

      // Driving Y2K synth bass on 8th notes
      if (step % 2 === 0) {
        const freq = bassNotes[Math.floor(this.stepIndex / 4) % bassNotes.length];
        const osc = this.ctx.createOscillator();
        const filt = this.ctx.createBiquadFilter();
        const bGain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(520, now);
        filt.frequency.exponentialRampToValueAtTime(170, now + 0.2);
        bGain.gain.setValueAtTime(0.24, now);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(filt);
        filt.connect(bGain);
        bGain.connect(this.lowFilter);
        osc.start(now);
        osc.stop(now + 0.24);
      }

      // Glassy 2000s trance/arpeggio lead plucks
      if (step % 2 === 1 || step === 0 || step === 6) {
        const note = arpNotes[step % arpNotes.length];
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const filt = this.ctx.createBiquadFilter();
        const aGain = this.ctx.createGain();
        osc1.type = 'triangle';
        osc2.type = 'sawtooth';
        osc1.frequency.setValueAtTime(note, now);
        osc2.frequency.setValueAtTime(note * 1.004, now);
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(2400, now);
        filt.frequency.exponentialRampToValueAtTime(620, now + 0.24);
        aGain.gain.setValueAtTime(0.095, now);
        aGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.26);
        osc1.connect(filt);
        osc2.connect(filt);
        filt.connect(aGain);
        aGain.connect(this.lowFilter);
        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.28);
        osc2.stop(now + 0.28);
      }

      // Lush 4-bar chord pad shimmer on step 0
      if (step === 0) {
        const chordRoots = [110, 130.81, 146.83, 164.81];
        const root = chordRoots[Math.floor(this.stepIndex / 16) % chordRoots.length];
        [root * 2, root * 2.5, root * 3].forEach((freq) => {
          if (!this.ctx || !this.lowFilter) return;
          const pad = this.ctx.createOscillator();
          const pGain = this.ctx.createGain();
          pad.type = 'sine';
          pad.frequency.setValueAtTime(freq, now);
          pGain.gain.setValueAtTime(0.001, now);
          pGain.gain.linearRampToValueAtTime(0.042, now + 0.45);
          pGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.95);
          pad.connect(pGain);
          pGain.connect(this.lowFilter);
          pad.start(now);
          pad.stop(now + 2.0);
        });
      }

      // Crisp hi-hat tick on offbeats
      if (step % 2 === 1) {
        const bufferSize = Math.floor(this.ctx.sampleRate * 0.03);
        const noiseBuf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < bufferSize; i += 1) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = noiseBuf;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 7200;
        const hGain = this.ctx.createGain();
        hGain.gain.setValueAtTime(step % 4 === 3 ? 0.09 : 0.045, now);
        hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
        noise.connect(hp);
        hp.connect(hGain);
        hGain.connect(this.lowFilter);
        noise.start(now);
      }

      this.stepIndex += 1;
    };

    triggerStep();
    this.musicTimer = window.setInterval(triggerStep, stepMs);
  }

  private stopSequencer(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public sampleTelemetry(nowMs: number, bandCount = 24): AudioTelemetry {
    this.pulseBoost *= 0.91;
    const volFactor = this.attenuated
      ? 0.2
      : Math.max(0.14, Math.min(1.08, (this.volume / 62) * 1.12));

    // Real Web Audio FFT when live synth radio is running
    if (this.musicEnabled && this.analyser && this.freqBins && this.ctx?.state === 'running') {
      this.analyser.getByteFrequencyData(this.freqBins);
      const out = new Array<number>(bandCount);
      let leftAcc = 0;
      let rightAcc = 0;
      const usableBins = Math.min(this.freqBins.length, 88);

      for (let i = 0; i < bandCount; i += 1) {
        const start = Math.floor((i / bandCount) * usableBins);
        const end = Math.max(start + 1, Math.floor(((i + 1) / bandCount) * usableBins));
        let sum = 0;
        for (let b = start; b < end; b += 1) {
          sum += this.freqBins[b] / 255;
        }
        const raw = sum / (end - start);
        const boosted = Math.min(1, raw * 1.38 + this.pulseBoost * 0.25);
        this.smoothedBands[i] = this.smoothedBands[i] * 0.45 + boosted * 0.55;
        out[i] = this.smoothedBands[i];
        if (i % 2 === 0) leftAcc += out[i];
        else rightAcc += out[i];
      }

      this.smoothLeft = this.smoothLeft * 0.55 + (leftAcc / (bandCount / 2)) * 0.45;
      this.smoothRight = this.smoothRight * 0.55 + (rightAcc / (bandCount / 2)) * 0.45;

      return {
        bands: out,
        leftLevel: Math.min(1, this.smoothLeft * 1.35),
        rightLevel: Math.min(1, this.smoothRight * 1.35),
        bassEnergy: (out[0] + out[1] + out[2]) / 3,
        isLiveAudio: true,
      };
    }

    // Procedural Pioneer car-audio simulation shaped by real EQ curve, LOUD, VOL, and ATT
    const t = nowMs * 0.001;
    const beatPhase = (t * 1.966) % 1; // 118 BPM pulse
    const kick = Math.pow(Math.max(0, 1 - beatPhase * 3.4), 2.2);
    const snarePhase = ((t * 1.966) + 0.5) % 1;
    const snare = Math.pow(Math.max(0, 1 - snarePhase * 4.5), 2.4) * 0.65;
    const out = new Array<number>(bandCount);
    const curve = this.eq.curve;

    let leftSum = 0;
    let rightSum = 0;

    for (let i = 0; i < bandCount; i += 1) {
      const u = i / Math.max(1, bandCount - 1);
      // Sample 7-band EQ curve smoothly
      const eqPos = u * (curve.length - 1);
      const eqIdx = Math.min(curve.length - 2, Math.floor(eqPos));
      const eqFrac = eqPos - eqIdx;
      const eqWeight =
        curve[eqIdx] * (1 - eqFrac) + curve[eqIdx + 1] * eqFrac;

      const loudContour = this.loud ? 1 + 0.24 * Math.cos(u * Math.PI * 2) : 1;
      const bassComp = Math.exp(-u * 4.8) * kick * 0.85;
      const midComp =
        Math.exp(-Math.pow((u - 0.46) / 0.22, 2)) *
        (0.32 + snare * 0.6 + 0.24 * Math.sin(t * 4.7 + i * 0.65));
      const hiComp =
        Math.pow(u, 1.5) *
        (0.24 + 0.28 * Math.abs(Math.sin(t * 8.3 + i * 1.15)) + 0.14 * Math.sin(t * 13.1 + i));

      const raw =
        (bassComp + midComp + hiComp + 0.11 + this.pulseBoost * (0.4 - u * 0.15)) *
        (0.55 + eqWeight * 0.65) *
        loudContour *
        volFactor;

      const clamped = Math.max(0.04, Math.min(1, raw));
      const prev = this.smoothedBands[i] ?? 0;
      const next = clamped > prev ? prev * 0.35 + clamped * 0.65 : prev * 0.84 + clamped * 0.16;
      this.smoothedBands[i] = next;
      out[i] = next;

      const panOffset = 0.94 + 0.08 * Math.sin(t * 2.1 + i * 0.4);
      leftSum += next * panOffset;
      rightSum += next * (1.88 - panOffset);
    }

    const avgL = Math.min(1, (leftSum / bandCount) * 1.48);
    const avgR = Math.min(1, (rightSum / bandCount) * 1.48);
    this.smoothLeft = this.smoothLeft * 0.68 + avgL * 0.32;
    this.smoothRight = this.smoothRight * 0.68 + avgR * 0.32;

    return {
      bands: out,
      leftLevel: this.smoothLeft,
      rightLevel: this.smoothRight,
      bassEnergy: (out[0] + out[1] + out[2]) / 3,
      isLiveAudio: false,
    };
  }
}

export const pioneerAudio = new PioneerAudioEngine();
