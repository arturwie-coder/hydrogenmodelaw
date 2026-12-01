import { AppMode, ObjectKind } from '../types/bim';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private humOsc: OscillatorNode | null = null;
  private enabled = false;
  private lastTapTime = 0;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      this.ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0.22, this.ctx.currentTime, 0.15);
      }
    } else if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.1);
    }
  }

  private ensureContext(): void {
    if (this.ctx) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = this.enabled ? 0.22 : 0;
    master.connect(ctx.destination);
    this.masterGain = master;

    // Gentle low electrical/machinery hum (55 Hz + 110 Hz soft triangle)
    const humOsc = ctx.createOscillator();
    humOsc.type = 'triangle';
    humOsc.frequency.value = 58;
    const humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 160;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.0;
    humOsc.connect(humFilter);
    humFilter.connect(droneGain);
    droneGain.connect(master);
    humOsc.start();
    this.humOsc = humOsc;
    this.droneGain = droneGain;

    // Filtered noise buffer for wind turbine & rain
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
    }

    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuffer;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 260;
    windFilter.Q.value = 1.4;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.0;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSrc.start();
    this.windGain = windGain;

    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuffer;
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'highpass';
    rainFilter.frequency.value = 950;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.0;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(master);
    rainSrc.start();
    this.rainGain = rainGain;
  }

  public update(params: {
    mode: AppMode;
    activeTasksCount: number;
    windSpeedMs: number;
    isRaining: boolean;
    selectedObjectId?: ObjectKind | null;
    nowSec: number;
  }): void {
    if (!this.enabled || !this.ctx || !this.droneGain || !this.windGain || !this.rainGain) {
      return;
    }

    const t = this.ctx.currentTime;

    if (params.mode === 'simulation') {
      // Soft steady hum + wind sound proportional to wind speed
      const focusBoost = params.selectedObjectId ? 1.4 : 1.0;
      this.droneGain.gain.setTargetAtTime(0.055 * focusBoost, t, 0.3);
      const windLevel = Math.min(0.14, (params.windSpeedMs / 15) * 0.1);
      this.windGain.gain.setTargetAtTime(windLevel, t, 0.4);
      if (this.humOsc) {
        const freq =
          params.selectedObjectId === 'electrolyzer' ||
          params.selectedObjectId === 'h2_compressor_dryer'
            ? 84
            : params.selectedObjectId === 'bess_inverter_hub' ||
                params.selectedObjectId === 'grid_connection'
              ? 100
              : 58;
        this.humOsc.frequency.setTargetAtTime(freq, t, 0.3);
      }
    } else {
      // Budowa 4D: gentle site hum & periodic soft construction taps when tasks are active
      const hasWork = params.activeTasksCount > 0;
      this.droneGain.gain.setTargetAtTime(hasWork ? 0.032 : 0.01, t, 0.3);
      this.windGain.gain.setTargetAtTime(0.015, t, 0.4);

      if (hasWork && params.nowSec - this.lastTapTime > 1.8 + Math.random() * 1.4) {
        this.lastTapTime = params.nowSec;
        this.playConstructionTap();
      }
    }

    this.rainGain.gain.setTargetAtTime(params.isRaining ? 0.055 : 0.0, t, 0.5);
  }

  private playConstructionTap(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const baseFreq = 180 + Math.random() * 240;
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(65, t + 0.09);
    g.gain.setValueAtTime(0.045, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  public playSelectPing(kind: 'object' | 'pipe'): void {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(kind === 'object' ? 520 : 660, t);
    osc.frequency.exponentialRampToValueAtTime(kind === 'object' ? 780 : 880, t + 0.08);
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  public playUfoShimmer(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.linearRampToValueAtTime(510, t + 0.6);
    osc.frequency.linearRampToValueAtTime(290, t + 1.2);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.045, t + 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 1.35);
  }

  private lastHornTime = 0;

  public playVehicleHorn(): void {
    // Respects the global sound mute/unmute button in top-right corner
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const now = performance.now() / 1000;
    if (now - this.lastHornTime < 1.8) return;
    this.lastHornTime = now;

    const t = this.ctx.currentTime;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1450;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.02);
    g.gain.setValueAtTime(0.13, t + 0.16);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);

    const oscA = this.ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscA.frequency.setValueAtTime(392, t);

    const oscB = this.ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(494, t);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);

    oscA.start(t);
    oscB.start(t);
    oscA.stop(t + 0.25);
    oscB.stop(t + 0.25);
  }

  public playSheepBleat(): void {
    // Direct user touch interaction on a sheep plays a 1-second bleat ("beeee")
    this.ensureContext();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const t = this.ctx.currentTime;

    const out = this.ctx.createGain();
    out.gain.setValueAtTime(0.001, t);
    out.gain.linearRampToValueAtTime(0.16, t + 0.06);
    out.gain.setValueAtTime(0.15, t + 0.72);
    out.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
    out.connect(this.ctx.destination);

    // Formant bandpass filter giving nasal vocal sheep quality
    const formant = this.ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(860, t);
    formant.frequency.linearRampToValueAtTime(740, t + 1.0);
    formant.Q.value = 3.2;

    // Tremolo / vibrato LFO (~24 Hz characteristic sheep bleat modulation)
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 24;
    const lfoPitchGain = this.ctx.createGain();
    lfoPitchGain.gain.value = 18;
    const lfoAmpGain = this.ctx.createGain();
    lfoAmpGain.gain.value = 0.055;

    const voiceA = this.ctx.createOscillator();
    voiceA.type = 'sawtooth';
    voiceA.frequency.setValueAtTime(195, t);
    voiceA.frequency.linearRampToValueAtTime(165, t + 0.98);

    const voiceB = this.ctx.createOscillator();
    voiceB.type = 'triangle';
    voiceB.frequency.setValueAtTime(388, t);
    voiceB.frequency.linearRampToValueAtTime(328, t + 0.98);

    const voiceBGain = this.ctx.createGain();
    voiceBGain.gain.value = 0.35;

    lfo.connect(lfoPitchGain);
    lfoPitchGain.connect(voiceA.frequency);
    lfo.connect(lfoAmpGain);
    lfoAmpGain.connect(out.gain);

    voiceA.connect(formant);
    voiceB.connect(voiceBGain);
    voiceBGain.connect(formant);
    formant.connect(out);

    lfo.start(t);
    voiceA.start(t);
    voiceB.start(t);
    lfo.stop(t + 1.02);
    voiceA.stop(t + 1.02);
    voiceB.stop(t + 1.02);
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
      this.droneGain = null;
      this.windGain = null;
      this.rainGain = null;
      this.humOsc = null;
    }
  }
}
