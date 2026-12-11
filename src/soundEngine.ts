class WorkshopAudioEngine {
  private ctx: AudioContext | null = null;
  private userMuted = false;
  private systemPaused = false;
  private lastClinkMs = 0;
  private mode: 'classic' | 'tide' = 'classic';

  public setMode(mode: 'classic' | 'tide'): void {
    this.mode = mode;
  }

  private getContext(): AudioContext | null {
    if (this.userMuted || this.systemPaused) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    if (this.userMuted || this.systemPaused) return;
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  public setUserMuted(muted: boolean): void {
    this.userMuted = muted;
    this.syncState();
  }

  public setSystemPaused(paused: boolean): void {
    this.systemPaused = paused;
    this.syncState();
  }

  private syncState(): void {
    if (!this.ctx) return;
    if (this.userMuted || this.systemPaused) {
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public playDrop(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (this.mode === 'tide') {
      // Crystalline cosmic pulse drop
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(290, now + 0.14);

      sub.type = 'sine';
      sub.frequency.setValueAtTime(960, now);
      sub.frequency.exponentialRampToValueAtTime(435, now + 0.14);

      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.connect(gain);
      sub.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      sub.start(now);
      osc.stop(now + 0.17);
      sub.stop(now + 0.17);
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(165, now + 0.11);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playClink(strength: number): void {
    const nowMs = performance.now();
    if (nowMs - this.lastClinkMs < 45) return;
    this.lastClinkMs = nowMs;

    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = Math.min(0.06, Math.max(0.012, strength * 0.038));

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = this.mode === 'tide' ? 'sine' : 'triangle';
    const base = this.mode === 'tide' ? 1080 + strength * 560 : 760 + strength * 420;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * (this.mode === 'tide' ? 1.08 : 0.88), now + 0.05);

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playMerge(level: number, combo: number): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (this.mode === 'tide') {
      // Shimmering Space Lydian Synth Harmonics
      const spaceScale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0, 987.77, 1174.66];
      const base = spaceScale[Math.min(spaceScale.length - 1, Math.max(0, level))];
      const comboMult = Math.pow(1.045, Math.min(7, Math.max(0, combo - 1)));
      const f1 = base * comboMult;
      const f2 = f1 * 1.5;
      const f3 = f1 * 2.006; // slight cosmic chorus detune

      [f1, f2, f3].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === 1 ? 'triangle' : 'sine';
        const t = now + idx * 0.022;
        osc.frequency.setValueAtTime(freq * 0.96, t);
        osc.frequency.exponentialRampToValueAtTime(freq, t + 0.08);
        g.gain.setValueAtTime(idx === 0 ? 0.16 : 0.09, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.46);
      });
      return;
    }

    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const base = scale[Math.min(scale.length - 1, Math.max(0, level))];
    const comboMult = Math.pow(1.04, Math.min(7, Math.max(0, combo - 1)));
    const f1 = base * comboMult;
    const f2 = f1 * 1.498;

    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(f1 * 0.92, now);
    osc1.frequency.exponentialRampToValueAtTime(f1, now + 0.05);
    g1.gain.setValueAtTime(0.2, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc1.connect(g1);
    g1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.35);

    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(f2, now + 0.025);
    g2.gain.setValueAtTime(0.001, now);
    g2.gain.linearRampToValueAtTime(0.11, now + 0.035);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc2.connect(g2);
    g2.connect(ctx.destination);
    osc2.start(now);
    osc2.stop(now + 0.34);
  }

  public playImperialSynthesis(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      const start = now + idx * 0.045;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.15, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.68);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.7);
    });

    this.playChisel();
  }

  public playOrderComplete(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes =
      this.mode === 'tide' ? [587.33, 739.99, 880.0, 1174.66] : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = this.mode === 'tide' ? 'triangle' : 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  public playHoldSwap(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = this.mode === 'tide' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(this.mode === 'tide' ? 620 : 480, now);
    osc.frequency.exponentialRampToValueAtTime(this.mode === 'tide' ? 880 : 640, now + 0.07);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playShake(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(195, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.48);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.52);
  }

  public playCosmicStorm(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Swirling Solar Wind Rush (swept bandpass noise)
    const dur = 1.65;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const windNoise = ctx.createBufferSource();
    windNoise.buffer = noiseBuffer;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.Q.setValueAtTime(2.6, now);
    windFilter.frequency.setValueAtTime(220, now);
    windFilter.frequency.exponentialRampToValueAtTime(1350, now + 0.42);
    windFilter.frequency.exponentialRampToValueAtTime(340, now + 1.6);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.01, now);
    windGain.gain.linearRampToValueAtTime(0.26, now + 0.28);
    windGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    windNoise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(ctx.destination);
    windNoise.start(now);

    // 2. Deep Plasma Storm Sub-Thunder
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(135, now);
    sub.frequency.exponentialRampToValueAtTime(44, now + 0.95);
    subGain.gain.setValueAtTime(0.26, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 1.02);

    // 3. Electric Starlight Gust Arpeggio
    const gustNotes = [440, 587.33, 739.99, 987.77, 1318.51];
    gustNotes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + 0.1 + idx * 0.08;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.25);
      g.gain.setValueAtTime(0.075, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playSupernovaStage1(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Deep cosmic boom
    const bass = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(this.mode === 'tide' ? 175 : 150, now);
    bass.frequency.exponentialRampToValueAtTime(32, now + 0.92);
    bassGain.gain.setValueAtTime(0.32, now);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    bass.connect(bassGain);
    bassGain.connect(ctx.destination);
    bass.start(now);
    bass.stop(now + 0.98);

    // Shimmering cosmic arpeggio (Aurora Lydian in Mode 2, Solar Major in Mode 1)
    const notes =
      this.mode === 'tide'
        ? [440.0, 587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0]
        : [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      const t = now + 0.08 + idx * 0.075;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.78);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.8);
    });

    if (this.mode === 'tide') {
      this.playCosmicStorm();
    }
  }

  public playUniverseFinale(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Gathering vortex sweep
    const gather = ctx.createOscillator();
    const gatherGain = ctx.createGain();
    gather.type = this.mode === 'tide' ? 'triangle' : 'sine';
    gather.frequency.setValueAtTime(this.mode === 'tide' ? 160 : 130, now);
    gather.frequency.exponentialRampToValueAtTime(this.mode === 'tide' ? 780 : 620, now + 0.85);
    gatherGain.gain.setValueAtTime(0.02, now);
    gatherGain.gain.linearRampToValueAtTime(0.22, now + 0.82);
    gatherGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    gather.connect(gatherGain);
    gatherGain.connect(ctx.destination);
    gather.start(now);
    gather.stop(now + 0.96);

    // Big Bang impact at t+0.88s
    const boomTime = now + 0.88;
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(190, boomTime);
    sub.frequency.exponentialRampToValueAtTime(26, boomTime + 1.4);
    subGain.gain.setValueAtTime(0.36, boomTime);
    subGain.gain.exponentialRampToValueAtTime(0.001, boomTime + 1.45);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(boomTime);
    sub.stop(boomTime + 1.48);

    // Heroic Starlight Fanfare (Aurora D-Lydian in Mode 2 vs Classic C-Major in Mode 1)
    const fanfare: Array<[number, number, number]> =
      this.mode === 'tide'
        ? [
            [0.92, 587.33, 0.48],
            [1.08, 739.99, 0.48],
            [1.24, 880.0, 0.48],
            [1.42, 1174.66, 0.98],
            [1.72, 1108.73, 0.38],
            [1.92, 1174.66, 1.2],
            [2.12, 1479.98, 1.2],
            [2.32, 1760.0, 1.35],
          ]
        : [
            [0.92, 523.25, 0.45],
            [1.08, 659.25, 0.45],
            [1.24, 783.99, 0.45],
            [1.42, 1046.5, 0.95],
            [1.72, 987.77, 0.35],
            [1.92, 1046.5, 1.15],
            [2.12, 1318.51, 1.15],
            [2.32, 1567.98, 1.3],
          ];
    fanfare.forEach(([offset, freq, dur]) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = this.mode === 'tide' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });
  }

  public playChisel(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(185, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.34);
    subGain.gain.setValueAtTime(0.28, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.38);

    const ping = ctx.createOscillator();
    const pingGain = ctx.createGain();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(1320, now);
    ping.frequency.exponentialRampToValueAtTime(880, now + 0.16);
    pingGain.gain.setValueAtTime(0.14, now);
    pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    ping.connect(pingGain);
    pingGain.connect(ctx.destination);
    ping.start(now);
    ping.stop(now + 0.2);

    const bufferSize = Math.floor(ctx.sampleRate * 0.25);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.32));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1500, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.16, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }

  public playGravityShift(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(196, now);
    osc.frequency.exponentialRampToValueAtTime(293.66, now + 0.28);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);
  }

  public playDangerTick(urgency: number): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const freq = 460 + urgency * 260;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.88, now + 0.065);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playGameOver(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.13;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }
}

export const soundEngine = new WorkshopAudioEngine();
