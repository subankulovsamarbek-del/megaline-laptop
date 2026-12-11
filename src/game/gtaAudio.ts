export type RadioStationId = 'head_radio' | 'nct_fm' | 'liberty_rock' | 'off';

export const RADIO_STATIONS: { id: RadioStationId; title: string; genre: string }[] = [
  { id: 'head_radio', title: 'Head Radio', genre: 'Synth Pop 97' },
  { id: 'nct_fm', title: 'N-CT FM', genre: 'East Coast Hip-Hop' },
  { id: 'liberty_rock', title: 'The Fergusons', genre: 'Liberty Rock' },
  { id: 'off', title: 'Радио выкл.', genre: 'Тишина' },
];

class GtaAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;

  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private sirenTimer: number | null = null;
  private sirenActive = false;

  private radioTimer: number | null = null;
  private radioStep = 0;
  private currentStation: RadioStationId = 'head_radio';
  private inVehicle = false;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(val: boolean): void {
    this.enabled = val;
    if (!val) {
      this.stopEngine();
      this.setPoliceSiren(false);
      this.stopRadioLoop();
    } else if (this.inVehicle && this.currentStation !== 'off') {
      this.startRadioLoop();
    }
  }

  setStation(station: RadioStationId): void {
    this.currentStation = station;
    this.stopRadioLoop();
    if (this.enabled && this.inVehicle && station !== 'off') {
      this.startRadioLoop();
    }
  }

  setInVehicle(inside: boolean): void {
    this.inVehicle = inside;
    if (inside) {
      this.startEngine();
      if (this.currentStation !== 'off') this.startRadioLoop();
    } else {
      this.stopEngine();
      this.stopRadioLoop();
    }
  }

  private startEngine(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.engineOsc) return;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 54;
    filter.type = 'lowpass';
    filter.frequency.value = 180;
    gain.gain.value = 0.035;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    this.engineOsc = osc;
    this.engineFilter = filter;
    this.engineGain = gain;
  }

  updateEngine(speedRatio: number): void {
    if (!this.ctx || !this.engineOsc || !this.engineFilter || !this.engineGain) return;
    const clamped = Math.max(0, Math.min(1.2, speedRatio));
    const now = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(52 + clamped * 110, now, 0.08);
    this.engineFilter.frequency.setTargetAtTime(160 + clamped * 520, now, 0.08);
    this.engineGain.gain.setTargetAtTime(0.03 + clamped * 0.04, now, 0.08);
  }

  private stopEngine(): void {
    try {
      this.engineOsc?.stop();
      this.engineOsc?.disconnect();
      this.engineGain?.disconnect();
    } catch {
      // Ignore
    }
    this.engineOsc = null;
    this.engineFilter = null;
    this.engineGain = null;
  }

  setPoliceSiren(active: boolean): void {
    if (active === this.sirenActive) return;
    this.sirenActive = active;
    if (!active || !this.enabled) {
      if (this.sirenTimer !== null) {
        window.clearInterval(this.sirenTimer);
        this.sirenTimer = null;
      }
      try {
        this.sirenOsc?.stop();
        this.sirenOsc?.disconnect();
      } catch {
        // Ignore
      }
      this.sirenOsc = null;
      this.sirenGain = null;
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 680;
    gain.gain.value = 0.035;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    this.sirenOsc = osc;
    this.sirenGain = gain;

    let high = true;
    this.sirenTimer = window.setInterval(() => {
      if (!this.ctx || !this.sirenOsc) return;
      high = !high;
      this.sirenOsc.frequency.setTargetAtTime(high ? 880 : 620, this.ctx.currentTime, 0.09);
    }, 420);
  }

  private startRadioLoop(): void {
    if (this.radioTimer !== null || !this.enabled || this.currentStation === 'off') return;
    this.ensureContext();
    this.radioStep = 0;

    this.radioTimer = window.setInterval(() => {
      const ctx = this.ensureContext();
      if (!ctx || this.currentStation === 'off') return;
      const now = ctx.currentTime;
      const s = this.radioStep % 16;
      this.radioStep++;

      if (this.currentStation === 'head_radio') {
        const arp = [261.6, 329.6, 392.0, 493.8, 349.2, 440.0, 523.2, 392.0];
        this.playNote(ctx, now, arp[s % arp.length], 'triangle', 0.14, 0.045);
        if (s % 4 === 0) this.playNote(ctx, now, 130.8, 'sine', 0.22, 0.07);
      } else if (this.currentStation === 'nct_fm') {
        const bass = [98.0, 98.0, 0, 116.5, 98.0, 0, 130.8, 116.5];
        const f = bass[s % bass.length];
        if (f > 0) this.playNote(ctx, now, f, 'sawtooth', 0.16, 0.055);
        if (s % 4 === 2) this.playNoiseBurst(ctx, now, 0.06, 0.035);
      } else if (this.currentStation === 'liberty_rock') {
        const riff = [110, 110, 146.8, 130.8, 110, 164.8, 146.8, 130.8];
        this.playNote(ctx, now, riff[s % riff.length], 'sawtooth', 0.15, 0.05);
        if (s % 2 === 0) this.playNoiseBurst(ctx, now, 0.04, 0.025);
      }
    }, 185);
  }

  private stopRadioLoop(): void {
    if (this.radioTimer !== null) {
      window.clearInterval(this.radioTimer);
      this.radioTimer = null;
    }
  }

  private playNote(
    ctx: AudioContext,
    time: number,
    freq: number,
    type: OscillatorType,
    dur: number,
    vol: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playNoiseBurst(ctx: AudioContext, time: number, dur: number, vol: number): void {
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(time);
  }

  gunshot(kind: 'fists' | 'pistol' | 'smg' | 'rocket'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (kind === 'fists') {
      this.playNote(ctx, now, 120, 'triangle', 0.08, 0.12);
    } else if (kind === 'rocket') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.35);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    } else {
      this.playNoiseBurst(ctx, now, kind === 'smg' ? 0.07 : 0.11, 0.16);
      this.playNote(ctx, now, kind === 'smg' ? 190 : 150, 'square', 0.07, 0.1);
    }
  }

  explosion(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNoiseBurst(ctx, now, 0.55, 0.32);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.55);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.58);
  }

  crash(intensity = 0.5): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = Math.min(0.28, 0.08 + intensity * 0.18);
    this.playNoiseBurst(ctx, now, 0.14, vol);
    this.playNote(ctx, now, 95, 'triangle', 0.12, vol);
  }

  carDoor(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNote(ctx, now, 160, 'square', 0.06, 0.09);
    this.playNote(ctx, now + 0.06, 110, 'square', 0.07, 0.1);
  }

  pickup(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNote(ctx, now, 587, 'sine', 0.09, 0.12);
    this.playNote(ctx, now + 0.07, 880, 'sine', 0.14, 0.12);
  }

  payNSpray(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNoiseBurst(ctx, now, 0.42, 0.14);
    this.playNote(ctx, now + 0.15, 523.2, 'triangle', 0.14, 0.12);
    this.playNote(ctx, now + 0.28, 783.9, 'triangle', 0.2, 0.12);
  }

  payphoneRing(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNote(ctx, now, 920, 'sine', 0.1, 0.09);
    this.playNote(ctx, now + 0.12, 1180, 'sine', 0.12, 0.09);
  }

  missionPassed(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.2, 659.2, 783.9, 1046.5].forEach((f, idx) => {
      this.playNote(ctx, now + idx * 0.09, f, 'triangle', 0.22, 0.14);
    });
  }

  wasted(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [330, 293.6, 261.6, 196].forEach((f, idx) => {
      this.playNote(ctx, now + idx * 0.13, f, 'sawtooth', 0.25, 0.11);
    });
  }

  gouranga(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.3, 739.9, 880, 1174.6].forEach((f, idx) => {
      this.playNote(ctx, now + idx * 0.06, f, 'sine', 0.18, 0.14);
    });
  }

  horn(isPolice = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (isPolice) {
      this.playNote(ctx, now, 740, 'triangle', 0.16, 0.12);
      this.playNote(ctx, now + 0.14, 590, 'triangle', 0.18, 0.12);
    } else {
      this.playNote(ctx, now, 349.2, 'sawtooth', 0.24, 0.08);
      this.playNote(ctx, now, 440.0, 'sawtooth', 0.24, 0.08);
    }
  }
}

export const gtaAudio = new GtaAudioEngine();
