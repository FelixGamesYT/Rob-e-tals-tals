import type { GameSettings, VesperTone } from './types';

export class ColdAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;

  private droneOscA: OscillatorNode | null = null;
  private droneOscB: OscillatorNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private muted = false;
  private silenceCut = false;
  private currentSettings: GameSettings | null = null;

  public unlock(): void {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.voiceGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.voiceGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.startAmbience();
      if (this.currentSettings) {
        this.applySettings(this.currentSettings);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private startAmbience(): void {
    if (!this.ctx || !this.musicGain) return;
    this.droneFilter = this.ctx.createBiquadFilter();
    this.droneFilter.type = 'lowpass';
    this.droneFilter.frequency.value = 180;

    this.droneOscA = this.ctx.createOscillator();
    this.droneOscA.type = 'sawtooth';
    this.droneOscA.frequency.value = 52;

    this.droneOscB = this.ctx.createOscillator();
    this.droneOscB.type = 'triangle';
    this.droneOscB.frequency.value = 26;

    const subGain = this.ctx.createGain();
    subGain.gain.value = 0.14;

    this.droneOscA.connect(this.droneFilter);
    this.droneOscB.connect(this.droneFilter);
    this.droneFilter.connect(subGain);
    subGain.connect(this.musicGain);

    this.droneOscA.start();
    this.droneOscB.start();
  }

  public applySettings(settings: GameSettings): void {
    this.currentSettings = settings;
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain || !this.voiceGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const master = this.muted ? 0 : settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.04);
    this.musicGain.gain.setTargetAtTime(
      this.silenceCut ? 0.001 : settings.musicVolume * 0.65,
      now,
      0.08,
    );
    this.sfxGain.gain.setTargetAtTime(settings.sfxVolume, now, 0.04);
    this.voiceGain.gain.setTargetAtTime(settings.voiceVolume, now, 0.04);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.currentSettings) this.applySettings(this.currentSettings);
  }

  public setPaused(paused: boolean): void {
    if (!this.ctx) return;
    if (paused && this.ctx.state === 'running') {
      void this.ctx.suspend();
    } else if (!paused && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setSectorAmbience(sector: number): void {
    if (!this.ctx || !this.droneOscA || !this.droneOscB) return;
    const freqMap: Record<number, number> = { 1: 52, 2: 60, 3: 68, 4: 44, 5: 38 };
    const f = freqMap[sector] ?? 52;
    const now = this.ctx.currentTime;
    this.droneOscA.frequency.setTargetAtTime(f, now, 0.8);
    this.droneOscB.frequency.setTargetAtTime(f * 0.5, now, 0.8);
  }

  public triggerSilenceCut(durationSec = 1.6): void {
    this.silenceCut = true;
    if (this.currentSettings) this.applySettings(this.currentSettings);
    window.setTimeout(() => {
      this.silenceCut = false;
      if (this.currentSettings) this.applySettings(this.currentSettings);
    }, durationSec * 1000);
  }

  private playOsc(
    freq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    channel: 'sfx' | 'voice' = 'sfx',
  ): void {
    if (!this.ctx) return;
    const dest = channel === 'voice' ? this.voiceGain : this.sfxGain;
    if (!dest) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public playFootstep(sprinting: boolean): void {
    const jitter = 0.92 + Math.random() * 0.16;
    const base = (sprinting ? 132 : 98) * jitter;
    this.playOsc(base, base * 0.65, 0.075, 'triangle', sprinting ? 0.18 : 0.12);
  }

  public playInteract(): void {
    this.playOsc(540, 680, 0.07, 'sine', 0.16);
  }

  public playDoorOpen(): void {
    this.playOsc(140, 58, 0.42, 'sawtooth', 0.22);
  }

  public playAlarm(): void {
    this.playOsc(760, 480, 0.22, 'square', 0.18);
  }

  public playSteamHiss(): void {
    if (!this.ctx || !this.sfxGain) return;
    const dur = 0.45;
    const sr = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, Math.floor(sr * dur), sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.value = 0.14;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start();
  }

  public playVesperTone(tone: VesperTone): void {
    if (tone === 'irritated') {
      this.playOsc(220, 160, 0.26, 'sawtooth', 0.18, 'voice');
    } else if (tone === 'curious') {
      this.playOsc(390, 520, 0.22, 'sine', 0.18, 'voice');
    } else if (tone === 'manipulative') {
      this.playOsc(320, 290, 0.24, 'triangle', 0.18, 'voice');
    } else {
      this.playOsc(340, 340, 0.18, 'sine', 0.16, 'voice');
    }
  }

  public dispose(): void {
    try {
      this.droneOscA?.stop();
      this.droneOscB?.stop();
      void this.ctx?.close();
    } catch {
      // ignore close errors
    }
    this.ctx = null;
  }
}
