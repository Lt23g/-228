class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private userUnlocked = false;
  public enabled = true;

  constructor() {
    if (typeof window !== 'undefined') {
      const unlock = () => {
        this.userUnlocked = true;
        this.init();
        window.removeEventListener('pointerdown', unlock, true);
        window.removeEventListener('keydown', unlock, true);
      };
      window.addEventListener('pointerdown', unlock, true);
      window.addEventListener('keydown', unlock, true);
    }
  }

  public init(): void {
    if (typeof window === 'undefined') return;
    if (!this.userUnlocked) return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      const sr = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sr * 2.5, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public toggle(): boolean {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  private metalTick(time: number, pitch = 1800, vol = 0.14): void {
    if (!this.enabled || !this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, time);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.32, time + 0.028);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.032);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + 0.036);
  }

  public playCylinderSpin(): void {
    this.init();
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    let t = 0;
    const steps = 18;
    for (let i = 0; i < steps; i++) {
      const p = i / steps;
      t += 0.022 + Math.pow(p, 2.3) * 0.095;
      const pitch = 2100 - p * 520 + (Math.random() * 140 - 70);
      this.metalTick(now + t, pitch, 0.12 * (1 - p * 0.35));
    }
  }

  public playHammerCock(): void {
    this.init();
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.metalTick(now, 1150, 0.17);
    this.metalTick(now + 0.075, 2350, 0.24);
  }

  public playDryClick(): void {
    this.init();
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2800, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.03);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1900;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.22, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    noise.connect(hp).connect(ng).connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + 0.05);
  }

  public playGunshot(heavy = false, ringEars = true): void {
    this.init();
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const mult = heavy ? 1.3 : 1.0;

    // 1. Sub-bass chest punch
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(heavy ? 130 : 170, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + (heavy ? 0.45 : 0.34));
    subGain.gain.setValueAtTime(Math.min(1, 0.92 * mult), now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.52 : 0.38));
    sub.connect(subGain).connect(this.ctx.destination);
    sub.start(now);
    sub.stop(now + 0.55);

    // 2. Explosive powder crack
    const blast = this.ctx.createBufferSource();
    blast.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(heavy ? 6000 : 4800, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.72);
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(Math.min(1, 0.92 * mult), now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    blast.connect(lp).connect(bg).connect(this.ctx.destination);
    blast.start(now);
    blast.stop(now + 0.85);

    // 3. Visceral wet blood/flesh impact thud
    const thud = this.ctx.createBufferSource();
    thud.buffer = this.noiseBuffer;
    const tbp = this.ctx.createBiquadFilter();
    tbp.type = 'bandpass';
    tbp.frequency.setValueAtTime(420, now + 0.03);
    tbp.Q.value = 1.6;
    const tg = this.ctx.createGain();
    tg.gain.setValueAtTime(0.001, now);
    tg.gain.linearRampToValueAtTime(0.45, now + 0.04);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    thud.connect(tbp).connect(tg).connect(this.ctx.destination);
    thud.start(now + 0.02);
    thud.stop(now + 0.26);

    // 4. Basement concrete reverb tail
    const echo = this.ctx.createBufferSource();
    echo.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 560;
    bp.Q.value = 1.1;
    const eg = this.ctx.createGain();
    eg.gain.setValueAtTime(0.001, now);
    eg.gain.linearRampToValueAtTime(0.24, now + 0.14);
    eg.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    echo.connect(bp).connect(eg).connect(this.ctx.destination);
    echo.start(now);
    echo.stop(now + 1.5);

    // 5. High-pitched tinnitus ring
    if (ringEars) {
      const ring = this.ctx.createOscillator();
      const rg = this.ctx.createGain();
      ring.type = 'sine';
      ring.frequency.setValueAtTime(4350, now + 0.04);
      rg.gain.setValueAtTime(0.0001, now);
      rg.gain.linearRampToValueAtTime(heavy ? 0.075 : 0.05, now + 0.08);
      rg.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
      ring.connect(rg).connect(this.ctx.destination);
      ring.start(now);
      ring.stop(now + 1.95);
    }
  }

  public playReload(): void {
    this.init();
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.metalTick(now + 0.04, 880, 0.18); // latch open
    this.metalTick(now + 0.26, 2500, 0.14); // brass shell 1
    this.metalTick(now + 0.44, 2680, 0.13); // brass shell 2
    this.metalTick(now + 0.68, 1050, 0.24); // cylinder snap shut
  }

  public playShellDrop(): void {
    this.init();
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const bounces = [0, 0.11, 0.19, 0.25];
    bounces.forEach((delay, idx) => {
      this.metalTick(now + delay, 3400 + idx * 180, 0.09 / (idx + 1));
    });
  }

  public playHandcuffs(): void {
    this.init();
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Chain clink + crisp double ratchet lock
    this.metalTick(now, 2900, 0.15);
    this.metalTick(now + 0.06, 3300, 0.14);
    this.metalTick(now + 0.16, 1700, 0.22);
    this.metalTick(now + 0.22, 2200, 0.24);
    this.metalTick(now + 0.28, 2500, 0.22);
  }

  public playHacksaw(): void {
    this.init();
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.16;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400 + i * 320, t);
      bp.Q.value = 3.2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.01, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      src.connect(bp).connect(g).connect(this.ctx.destination);
      src.start(t);
      src.stop(t + 0.14);
    }
    this.metalTick(now + 0.52, 1200, 0.26);
  }

  public playMagnifier(): void {
    this.init();
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.metalTick(now, 2600, 0.1);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.4);
    g.gain.setValueAtTime(0.001, now + 0.08);
    g.gain.linearRampToValueAtTime(0.08, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now + 0.08);
    osc.stop(now + 0.48);
  }

  public playBeer(): void {
    this.init();
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    // Fizz pop
    const fizz = this.ctx.createBufferSource();
    fizz.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3200;
    const fg = this.ctx.createGain();
    fg.gain.setValueAtTime(0.18, now);
    fg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    fizz.connect(hp).connect(fg).connect(this.ctx.destination);
    fizz.start(now);
    fizz.stop(now + 0.25);

    // Gulp + metallic eject
    const gulp = this.ctx.createOscillator();
    const gg = this.ctx.createGain();
    gulp.type = 'sine';
    gulp.frequency.setValueAtTime(220, now + 0.28);
    gulp.frequency.exponentialRampToValueAtTime(100, now + 0.46);
    gg.gain.setValueAtTime(0.16, now + 0.28);
    gg.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    gulp.connect(gg).connect(this.ctx.destination);
    gulp.start(now + 0.28);
    gulp.stop(now + 0.52);

    this.metalTick(now + 0.58, 1600, 0.2);
    setTimeout(() => this.playShellDrop(), 680);
  }

  public playInverter(): void {
    this.init();
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.32);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
    this.metalTick(now + 0.18, 3100, 0.16);
  }

  public playAdrenaline(): void {
    this.init();
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const hiss = this.ctx.createBufferSource();
    hiss.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3600, now);
    bp.Q.value = 2;
    const hg = this.ctx.createGain();
    hg.gain.setValueAtTime(0.22, now);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    hiss.connect(bp).connect(hg).connect(this.ctx.destination);
    hiss.start(now);
    hiss.stop(now + 0.28);
    this.playHeartbeat(0.95);
  }

  public playVodka(): void {
    this.init();
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 6; i++) {
      const t = now + i * 0.062;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340 + i * 48, t);
      osc.frequency.exponentialRampToValueAtTime(620 + i * 52, t + 0.045);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.06);
    }
    const gulp = this.ctx.createOscillator();
    const gg = this.ctx.createGain();
    gulp.type = 'sine';
    gulp.frequency.setValueAtTime(210, now + 0.5);
    gulp.frequency.exponentialRampToValueAtTime(95, now + 0.68);
    gg.gain.setValueAtTime(0.18, now + 0.5);
    gg.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    gulp.connect(gg).connect(this.ctx.destination);
    gulp.start(now + 0.5);
    gulp.stop(now + 0.74);

    this.metalTick(now + 0.9, 1650, 0.16);
    this.metalTick(now + 0.91, 520, 0.19);
  }

  public playSmoke(): void {
    this.init();
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const lid = this.ctx.createOscillator();
    const lg = this.ctx.createGain();
    lid.type = 'triangle';
    lid.frequency.setValueAtTime(3150, now);
    lid.frequency.exponentialRampToValueAtTime(1950, now + 0.08);
    lg.gain.setValueAtTime(0.12, now);
    lg.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    lid.connect(lg).connect(this.ctx.destination);
    lid.start(now);
    lid.stop(now + 0.1);

    const spark = this.ctx.createBufferSource();
    spark.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 4200;
    hp.Q.value = 2;
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.22, now + 0.16);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    spark.connect(hp).connect(sg).connect(this.ctx.destination);
    spark.start(now + 0.16);
    spark.stop(now + 0.26);

    const puff = this.ctx.createBufferSource();
    puff.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1500, now + 0.42);
    bp.frequency.linearRampToValueAtTime(900, now + 1.15);
    bp.Q.value = 1.6;
    const pg = this.ctx.createGain();
    pg.gain.setValueAtTime(0.001, now + 0.42);
    pg.gain.linearRampToValueAtTime(0.12, now + 0.58);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
    puff.connect(bp).connect(pg).connect(this.ctx.destination);
    puff.start(now + 0.42);
    puff.stop(now + 1.3);
  }

  public playHeartbeat(intensity = 0.65): void {
    this.init();
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const thump = (delay: number, freq: number, vol: number) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + delay);
      osc.frequency.exponentialRampToValueAtTime(30, now + delay + 0.13);
      g.gain.setValueAtTime(vol * intensity, now + delay);
      g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.16);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 0.18);
    };
    thump(0, 82, 0.36);
    thump(0.19, 68, 0.25);
  }
}

export const soundEngine = new SoundEngine();
