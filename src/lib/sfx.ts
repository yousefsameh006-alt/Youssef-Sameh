// Synthesized arcade + cinematic sound effects & synth groove via Web Audio API.
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let verb: ConvolverNode | null = null;
let muted = false;
let musicTimer: number | null = null;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const C =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.88;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);

    verb = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 1.4);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
      }
    }
    verb.buffer = ir;
    const vg = ctx.createGain();
    vg.gain.value = 0.22;
    verb.connect(vg).connect(master);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function out(wet = 0.18): GainNode | null {
  const c = ac();
  if (!c || !master) return null;
  const g = c.createGain();
  g.connect(master);
  if (wet > 0 && verb) {
    const w = c.createGain();
    w.gain.value = wet;
    g.connect(w).connect(verb);
  }
  return g;
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType = "square",
  vol = 0.08,
  delay = 0,
  freqEnd?: number,
  wet = 0.12,
) {
  const c = ac();
  const dest = out(wet);
  if (!c || !dest || muted) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(Math.max(1, freq), t);
  if (freqEnd !== undefined) {
    o.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t + dur);
  }
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + dur + 0.03);
}

function nz(
  dur: number,
  vol = 0.2,
  freq = 800,
  filterType: BiquadFilterType = "highpass",
  delay = 0,
  freqEnd?: number,
  wet = 0.15,
) {
  const c = ac();
  const dest = out(wet);
  if (!c || !dest || muted) return;
  const t = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const b = c.createBuffer(1, len, c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < len; i++) {
    d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  }
  const s = c.createBufferSource();
  s.buffer = b;
  const f = c.createBiquadFilter();
  f.type = filterType;
  f.frequency.setValueAtTime(freq, t);
  if (freqEnd !== undefined) {
    f.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + dur);
  }
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  s.connect(f).connect(g).connect(dest);
  s.start(t);
}

export const sfx = {
  unlock: () => {
    void ac();
  },
  setMuted(m: boolean) {
    muted = m;
    if (master && ctx) {
      master.gain.setTargetAtTime(m ? 0 : 0.88, ctx.currentTime, 0.03);
    }
  },
  isMuted: () => muted,

  // Punchy arcade SFX from the original HTML prototype + refined heavy hits
  blip: () => tone(660, 0.08, "square", 0.07, 0, 880, 0.05),
  open: () => {
    nz(0.5, 0.34, 300, "highpass", 0, 2400, 0.28);
    tone(95, 0.6, "sawtooth", 0.16, 0, 520, 0.25);
    tone(523, 0.35, "triangle", 0.14, 0.18, 1046, 0.35);
  },
  whoosh: (delay = 0) => nz(0.35, 0.16, 1500, "bandpass", delay, 3600, 0.18),
  hit: () => {
    nz(0.24, 0.42, 200, "lowpass", 0, 90, 0.15);
    tone(175, 0.24, "sawtooth", 0.24, 0, 38, 0.12);
    tone(110, 0.14, "square", 0.12, 0, 42, 0.08);
  },
  punch: () => {
    nz(0.24, 0.42, 200, "lowpass", 0, 90, 0.15);
    tone(175, 0.24, "sawtooth", 0.24, 0, 38, 0.12);
    tone(110, 0.14, "square", 0.12, 0, 42, 0.08);
  },
  heavy: () => {
    nz(0.45, 0.55, 4200, "lowpass", 0, 140, 0.35);
    tone(130, 0.65, "sine", 0.55, 0, 26, 0.3);
    tone(85, 0.4, "sawtooth", 0.2, 0, 30, 0.25);
  },
  clash: () => {
    nz(0.38, 0.36, 2500, "highpass", 0, 1200, 0.3);
    tone(920, 0.28, "square", 0.11, 0, 220, 0.22);
    [1180, 1563].forEach((f, i) => tone(f, 0.55, "triangle", 0.09 - i * 0.02, 0, f * 0.98, 0.35));
  },
  powerup: () => {
    [440, 554, 659, 880].forEach((f, i) =>
      tone(f, 0.2, "triangle", 0.14, i * 0.065, f * 1.02, 0.25),
    );
  },
  up: () => {
    [330, 440, 554, 659, 880, 1108].forEach((f, i) =>
      tone(f, 0.18, "square", 0.09, i * 0.055, undefined, 0.2),
    );
  },
  fight: () => {
    tone(110, 0.5, "sawtooth", 0.22, 0, 55, 0.2);
    nz(0.3, 0.28, 400, "bandpass", 0, 1600, 0.25);
  },
  win: () => {
    [523, 659, 784, 1046, 784, 1046].forEach((f, i) =>
      tone(f, 0.24, "square", 0.09, i * 0.11, undefined, 0.28),
    );
  },
  heart: () => {
    tone(880, 0.2, "square", 0.08, 0, 220, 0.15);
    tone(660, 0.28, "square", 0.07, 0.07, 110, 0.15);
  },
  gong: () => {
    [55, 110.5, 166, 233, 351].forEach((f, i) =>
      tone(f, 2.4, "sine", 0.26 / (i + 1), 0, f * 0.995, 0.45),
    );
    nz(0.9, 0.18, 1100, "lowpass", 0, 280, 0.45);
  },
  riser: () => {
    tone(85, 0.95, "sawtooth", 0.09, 0, 880, 0.28);
    nz(0.95, 0.22, 220, "bandpass", 0, 6500, 0.3);
  },
  slam: () => {
    tone(78, 0.7, "sine", 0.6, 0, 28, 0.35);
    nz(0.45, 0.48, 2200, "lowpass", 0, 110, 0.4);
  },
  ko: () => {
    tone(95, 1.4, "sine", 0.7, 0, 22, 0.5);
    nz(1.1, 0.5, 5000, "lowpass", 0, 90, 0.55);
    [196, 247, 294].forEach((f) => tone(f, 1.3, "sawtooth", 0.08, 0.12, f / 2, 0.45));
  },
  fanfare: () => {
    [523, 659, 784, 1046, 1318].forEach((f, i) =>
      tone(f, 0.38, "triangle", 0.14, i * 0.1, undefined, 0.35),
    );
    tone(65, 1.6, "sine", 0.38, 0.42, 65, 0.35);
  },

  startMusic() {
    if (typeof window === "undefined") return;
    if (!ac()) return;
    if (musicTimer !== null) return;
    const notes = [55, 55, 82, 55, 65, 65, 98, 65];
    let step = 0;
    musicTimer = window.setInterval(() => {
      if (muted) return;
      tone(notes[step % 8]!, 0.18, "sawtooth", 0.055, 0, undefined, 0.05);
      if (step % 2 === 1) nz(0.045, 0.06, 6000, "highpass", 0, undefined, 0.04);
      if (step % 8 === 0) tone(notes[0]! * 4, 0.1, "triangle", 0.035, 0, undefined, 0.08);
      step++;
    }, 230);
  },
  stopMusic() {
    if (musicTimer !== null) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
  },
  startDrone() {
    this.startMusic();
  },
};
