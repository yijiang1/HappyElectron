interface Tone {
  from: number; // Hz
  to?: number; // Glides here by the end
  at?: number; // Seconds from now
  dur: number;
  gain?: number;
  type?: OscillatorType;
}

/** Every sound is synthesized, so the game stays a single offline-friendly bundle. */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private wind: { source: AudioBufferSourceNode; filter: BiquadFilterNode; gain: GainNode } | null = null;
  private muted = false;

  /** Browsers only allow audio after a gesture, so the context is created on first use. */
  private ready(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.3;
      this.master.connect(this.ctx.destination);
      this.noiseBuffer = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const samples = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  private tones(...tones: Tone[]) {
    const ctx = this.ready();
    if (!ctx) return;
    for (const { from, to = from, at = 0, dur, gain = 0.2, type = 'triangle' } of tones) {
      const start = ctx.currentTime + at;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, start);
      osc.frequency.exponentialRampToValueAtTime(to, start + dur);
      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.exponentialRampToValueAtTime(gain, start + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(amp).connect(this.master!);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    }
  }

  private noise(dur: number, freq: number, gain: number, type: BiquadFilterType = 'lowpass') {
    const ctx = this.ready();
    if (!ctx) return;
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    source.buffer = this.noiseBuffer;
    filter.type = type;
    filter.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    source.connect(filter).connect(amp).connect(this.master!);
    source.start();
    source.stop(ctx.currentTime + dur);
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.3;
    if (muted) this.stopFlight();
  }

  /** Wind that rises and falls with the electron's real speed. */
  public startFlight(speed: number) {
    this.stopFlight();
    const ctx = this.ready();
    if (!ctx) return;
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = this.noiseBuffer;
    source.loop = true;
    filter.type = 'bandpass';
    filter.Q.value = 2.5;
    gain.gain.value = 0.0001;
    source.connect(filter).connect(gain).connect(this.master!);
    source.start();
    this.wind = { source, filter, gain };
    this.updateFlightPitch(speed);
    this.noise(0.09, 900, 0.35); // Canopy pops open
    this.tones({ from: 320, to: 640, dur: 0.09, gain: 0.12, type: 'sine' });
  }

  public updateFlightPitch(speed: number) {
    if (!this.ctx || !this.wind) return;
    const now = this.ctx.currentTime;
    this.wind.filter.frequency.setTargetAtTime(Math.min(2400, 250 + speed * 2.2), now, 0.05);
    this.wind.gain.gain.setTargetAtTime(Math.min(0.42, 0.08 + speed / 1400), now, 0.08);
  }

  public stopFlight() {
    if (!this.ctx || !this.wind) return;
    this.wind.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.03);
    this.wind.source.stop(this.ctx.currentTime + 0.2);
    this.wind = null;
  }

  /** Each star in a flight chimes one step higher. */
  public playStar(index: number) {
    const note = [1046.5, 1318.5, 1568][Math.min(2, index)];
    this.tones(
      { from: note, dur: 0.35, gain: 0.22 },
      { from: note * 2, dur: 0.18, gain: 0.08, at: 0.03, type: 'sine' },
    );
  }

  public playBoing() {
    this.tones(
      { from: 170, to: 460, dur: 0.12, gain: 0.3, type: 'sine' },
      { from: 420, to: 210, dur: 0.22, gain: 0.2, at: 0.1, type: 'sine' },
    );
  }

  /** Safe landing: the fanfare grows with the stars brought home. */
  public playHit(stars: number) {
    const run = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].slice(0, 3 + stars);
    this.noise(0.12, 500, 0.3);
    this.tones(...run.map((from, i) => ({ from, at: 0.05 + i * 0.09, dur: i === run.length - 1 ? 0.7 : 0.22, gain: 0.2 })));
  }

  public playMiss() {
    this.noise(0.1, 350, 0.3);
    this.tones(
      { from: 330, to: 294, at: 0.06, dur: 0.2, gain: 0.16 },
      { from: 262, to: 196, at: 0.24, dur: 0.34, gain: 0.16 },
    );
  }

  public playAbsorbed() {
    this.noise(0.35, 420, 0.8);
    this.tones({ from: 190, to: 48, dur: 0.38, gain: 0.35, type: 'sine' });
  }

  public playBlocked() {
    this.noise(0.08, 1800, 0.6);
    this.tones({ from: 180, to: 70, dur: 0.16, gain: 0.35, type: 'square' });
  }

  public playClick() {
    this.tones({ from: 900, to: 700, dur: 0.04, gain: 0.08, type: 'sine' });
  }
}

export const sound = new SoundEngine();
