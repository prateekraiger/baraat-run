// Baraat Run — audio.ts (Phase 6: real dhol sample + synth fallback)
// Groove bed is the embedded real recording (DHOL_LOOP, Johnny
// Kalsi / The Dhol Foundation, CC BY 3.0 — see AUDIO-CREDITS.md):
// decoded once on ensure(), wrap-trimmed, looped at playbackRate
// bpm/162; synth core strokes switch off while it plays, manjira/
// clap/crowd/riff layers stay (trimmed ~-3dB). Until decode lands —
// or forever, if it fails — the synth keherwa below carries the game.
// Lazy AudioContext on ensure(); complete no-op without one (Node/SSR).
// Dhol: bass dagga pitch-drops ~90->55Hz + octave harmonic (phone-
// audible body) + inharmonic membrane modes + hand slap; treble tilli
// ~220Hz + modes + stick click + shell knock; velocity layers darken/
// brighten; humanised timing/velocity, treble flam after bass on Dha.
// Groove: keherwa 8-beat (Dha Ge Na Ti | Na Ke Dhi Na), offbeat ghosts,
// fills last 2 beats of every 4th cycle + on bank (final Dha replaces
// next cycle beat 0, never doubles), layers by line (manjira/claps/
// crowd/tumbi), tempo by speed+line. Space: short dark street reverb
// (1.05s) shared by music AND sfx sends; master 0.72 -> limiter.
// API: createAudio() -> AudioEngine, plus exported `audio` singleton;
// beatPhase 0=on beat, 0.5=unknown/off-beat pre-ensure.
// Scheduler runs while muted in play so beatPhase stays truthful;
// menu/results get a soft groove after ensure() (first gesture),
// silent when muted/hidden/paused/revive. Step is never reset:
// pause/revive/menu resume the keherwa cycle where it left off.
// beatPhase is latency-compensated (heard time, not ctx time).

import { DHOL_LOOP } from './dholloop';

export interface KeherwaOffbeat {
  readonly bass: number;
  readonly treble: number;
}

export interface KeherwaStep {
  readonly beat: number;
  readonly bol: string;
  readonly bass: number;
  readonly treble: number;
  readonly accent: number;
  readonly bend?: boolean;
  readonly muted?: boolean;
  readonly off: KeherwaOffbeat;
}

export interface BeatEntry {
  t: number;
  dur: number;
  accent: number;
}

export interface SampleState {
  ready: boolean;
  failed: boolean;
  active: boolean;
  rate: number;
  bpm: number;
  loopPos: number;
}

export type AudioSfxName =
  | 'click'
  | 'join'
  | 'pickup'
  | 'coin'
  | 'blast'
  | 'onbeat'
  | 'gate'
  | 'shield'
  | 'tier'
  | 'hit'
  | 'shed'
  | 'wah'
  | 'nearmiss'
  | 'combo'
  | 'bank'
  | 'venue'
  | 'street'
  | 'revive'
  | 'over';

export interface AudioPlayOptions {
  amount?: number;
  n?: number;
  combo?: number;
  line?: number;
  count?: number;
  kind?: string;
  onBeat?: boolean;
  onbeat?: boolean;
  level?: number;
  coins?: number;
}

export interface AudioGameState {
  mode?: string;
  line?: { length: number } | readonly unknown[];
  player?: {
    lineLength?: number;
    line?: { length: number } | readonly unknown[];
    speed?: number;
    combo?: number;
    nearCombo?: number;
  };
}

export interface AudioContextLatencyLike {
  outputLatency?: number;
  baseLatency?: number;
}

export interface AudioEngine {
  muted: boolean;
  volume: number;
  readonly unlocked: boolean;
  ensure: () => boolean;
  setMuted: (m: boolean) => void;
  setVolume: (v: number) => void;
  play: (name: AudioSfxName | string, opt?: AudioPlayOptions | number) => void;
  update: (state: AudioGameState | null | undefined, dt?: number) => void;
  beatPhase: () => number;
  beatPulse: () => number;
  setHidden: (h: boolean) => void;
  stepIndex: () => number;
  sampleState: () => SampleState;
}

function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v;
}

function isNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24] as const;

function note(base: number, step: number): number {
  const s = SCALE[Math.max(0, Math.min(SCALE.length - 1, step | 0))];
  return base * Math.pow(2, s / 12);
}

// ---- pure, testable helpers (no AudioContext needed) -------------

// Keherwa 8-beat pattern. bass/treble are velocities 0..1 (0 = no stroke).
export const dholPattern: readonly KeherwaStep[] = [
  { beat: 0, bol: 'Dha', bass: 1.00, treble: 0.90, accent: 1.00, off: { bass: 0, treble: 0.28 } },
  { beat: 1, bol: 'Ge',  bass: 0.82, treble: 0,    accent: 0.62, bend: true, off: { bass: 0.36, treble: 0 } },
  { beat: 2, bol: 'Na',  bass: 0,    treble: 0.86, accent: 0.72, off: { bass: 0, treble: 0.42 } },
  { beat: 3, bol: 'Ti',  bass: 0.16, treble: 0.74, accent: 0.58, off: { bass: 0.52, treble: 0 } },
  { beat: 4, bol: 'Na',  bass: 0.22, treble: 0.92, accent: 0.86, off: { bass: 0, treble: 0.34 } },
  { beat: 5, bol: 'Ke',  bass: 0,    treble: 0.56, accent: 0.50, muted: true, off: { bass: 0.66, treble: 0 } },
  { beat: 6, bol: 'Dhi', bass: 0.90, treble: 0.80, accent: 0.90, bend: true, off: { bass: 0, treble: 0.46 } },
  { beat: 7, bol: 'Na',  bass: 0.30, treble: 0.80, accent: 0.70, off: { bass: 0.44, treble: 0.40 } },
];

export function keherwaStep(i: number): KeherwaStep {
  const n = isNum(i) ? Math.floor(i) : 0;
  return dholPattern[((n % 8) + 8) % 8];
}

// Humanisation offset in MILLISECONDS, centre-weighted (triangular).
export function humanize(amountMs = 8, rng?: () => number): number {
  const amt = isNum(amountMs) ? Math.abs(amountMs) : 8;
  if (amt === 0) return 0;
  const r = typeof rng === 'function' ? rng : Math.random;
  const u = (clamp(+r() || 0, 0, 1) + clamp(+r() || 0, 0, 1)) / 2; // 0..1, centred
  return (u * 2 - 1) * amt;
}

// Velocity variation: base scaled by 1 ± amount (default ±7%).
export function velocityJitter(base = 0, amount = 0.07, rng?: () => number): number {
  const b = isNum(base) ? base : 0;
  const amt = isNum(amount) ? Math.abs(amount) : 0.07;
  return b * (1 + humanize(amt, rng));
}

// Tempo (matra bpm, Phase 6): 154 base around the sample's native
// 162, + up to 12 for run speed, + up to 8 for line length.
export function dholTempo(speed = 250, line = 0): number {
  const sp = isNum(speed) ? speed : 250;
  const ln = isNum(line) ? line : 0;
  const bpm = 154 + clamp((sp - 220) / 220, 0, 1) * 12 + clamp(ln / 30, 0, 1) * 8;
  return clamp(bpm, 144, 174);
}

// Sample playbackRate for a target bpm (native 162), clamped so the
// pitch shift stays musical: 144-174 bpm maps to ~0.89-1.07.
export function sampleRateFor(bpm?: number): number {
  const native = DHOL_LOOP.bpm || 162;
  return clamp((isNum(bpm) ? bpm : native) / native, 0.89, 1.08);
}

// Beat phase (0 = dha) at a position inside the sample loop, and
// which matra (0..15) that position falls in. Pure; 0.5/-1 unknown.
export function loopPhaseAt(loopPos: number): number {
  const D = DHOL_LOOP;
  if (!D || !isNum(loopPos)) return 0.5;
  const x = (loopPos - D.dhaOffset) / (D.loopDur / D.beats);
  return x - Math.floor(x);
}

export function loopMatraAt(loopPos: number): number {
  const D = DHOL_LOOP;
  if (!D || !isNum(loopPos)) return -1;
  const x = Math.floor((loopPos - D.dhaOffset) / (D.loopDur / D.beats));
  return ((x % D.beats) + D.beats) % D.beats;
}

// Output latency (s) to subtract from ctx time so phase matches
// what the player HEARS (Bluetooth can add 100ms+). Unknown = 0.
export function outputLatencyOf(ctx: AudioContextLatencyLike | null | undefined): number {
  try {
    const o = ctx && isNum(ctx.outputLatency) ? ctx.outputLatency : 0;
    const b = ctx && isNum(ctx.baseLatency) ? ctx.baseLatency : 0;
    return clamp(Math.max(o, b), 0, 0.25);
  } catch {
    return 0;
  }
}

// Phase at heard-time `now` against scheduled beats; 0.5 unknown.
export function phaseAtTime(beats: readonly BeatEntry[] | null | undefined, now: number): number {
  if (!beats || !beats.length || !isNum(now)) return 0.5;
  let last: BeatEntry | null = null;
  let next: BeatEntry | null = null;
  for (let i = 0; i < beats.length; i++) {
    if (beats[i].t <= now) last = beats[i];
    else {
      next = beats[i];
      break;
    }
  }
  if (!last) return next ? clamp(1 - (next.t - now) / next.dur, 0, 1) : 0.5;
  const phase = (now - last.t) / last.dur;
  return phase - Math.floor(phase);
}

// ---- WebAudio engine ---------------------------------------------

interface OutOptions {
  bus?: GainNode;
  pan?: number;
  verb?: number;
}

interface StrokeOptions {
  bus?: GainNode;
  verb?: number;
  bend?: boolean;
  muted?: boolean;
  lean?: boolean;
}

type OneShotName = 'dha' | 'tilli' | 'dagga';

const MASTER_GAIN = 0.72; // headroom: SFX+dhol+verb sum here
const RIFF = [0, -1, 2, -1, 4, -1, 2, -1, 0, -1, 2, -1, 7, -1, 4, 2] as const;
const MODES = [1, 1.593, 2.136, 2.295, 2.653, 3.155] as const;

export function createAudio(): AudioEngine {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let noiseBuf: AudioBuffer | null = null;
  let musicGate: GainNode | null = null;
  let musicDuck: GainNode | null = null;
  let sfxBus: GainNode | null = null;
  let musicVerb: GainNode | null = null;
  let sfxVerb: GainNode | null = null;
  let musicVerbSend: GainNode | null = null;
  let sfxVerbSend: GainNode | null = null;

  let nextStepTime = 0;
  let step = 0;
  let gateOpen = false;
  let gateLevel = 0;
  let bpm = 148;
  let joinStreak = 0;
  let lastJoinAt = -10;
  let hiddenFlag = false;
  let volumeLevel = 1;

  // Real-dhol sample engine state. Anchor maps ctx time -> loop
  // position: loopPos(t) = anchorLoopPos + (t-anchorCtxT)*rate.
  let sampleGain: GainNode | null = null;
  let loopBuf: AudioBuffer | null = null;
  const oneShots: Partial<Record<OneShotName, AudioBuffer>> = {};
  let decodeStarted = false;
  let sampleReady = false;
  let sampleFailed = false;
  let loopSrc: AudioBufferSourceNode | null = null;
  let dyingSrc: AudioBufferSourceNode | null = null;
  let sampleActive = false;
  let anchorCtxT = 0;
  let anchorLoopPos = 0;
  let sampleRate = 1;
  let savedLoopPos = 0;
  let lastRateCheckT = -9;
  let bankFillAt = -9;
  let fillEndT = -1;

  // Lookahead means some are in the future; phase reads the latest.
  const beats: BeatEntry[] = [];

  const api: AudioEngine = {
    muted: false,
    get volume(): number {
      return volumeLevel;
    },
    set volume(v: number) {
      setVolume(v);
    },
    get unlocked(): boolean {
      return Boolean(ctx && ctx.state === 'running');
    },
    ensure,
    setMuted,
    setVolume,
    play,
    update,
    beatPhase,
    beatPulse,
    setHidden,
    stepIndex: () => step,
    sampleState,
  };

  function makeImpulse(c: AudioContext, dur: number, decay: number): AudioBuffer {
    const rate = c.sampleRate;
    const len = Math.floor(rate * dur);
    const buf = c.createBuffer(2, len, rate);
    const taps = [0.023, 0.041, 0.067, 0.103];
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / rate;
        const white = Math.random() * 2 - 1;
        lp += (0.30 - 0.2 * (t / dur)) * (white - lp); // darker tail, less smear
        d[i] = lp * Math.exp(-decay * t) * 0.9;
      }
      for (let k = 0; k < taps.length; k++) {
        const idx = Math.floor((taps[k] + ch * 0.004) * rate);
        if (idx < len) d[idx] += (k % 2 ? -1 : 1) * 0.32 * Math.exp(-decay * taps[k]);
      }
    }
    return buf;
  }

  function applyMasterGain(at: number): void {
    if (!ctx || !master) return;
    const target = api.muted ? 0 : MASTER_GAIN * volumeLevel;
    master.gain.cancelScheduledValues(at);
    master.gain.setTargetAtTime(target, at, 0.03);
  }

  function ensure(): boolean {
    try {
      if (!ctx) {
        const g = globalThis as unknown as {
          AudioContext?: typeof AudioContext;
          webkitAudioContext?: typeof AudioContext;
        };
        const AC = g.AudioContext || g.webkitAudioContext;
        if (!AC) return false;
        ctx = new AC();

        master = ctx.createGain();
        master.gain.value = api.muted ? 0 : MASTER_GAIN * volumeLevel;
        let tail: AudioNode = master;
        if (typeof ctx.createDynamicsCompressor === 'function') {
          const comp = ctx.createDynamicsCompressor();
          comp.threshold.value = -20; // earlier, gentler ceiling...
          comp.knee.value = 18;
          comp.ratio.value = 8; // ...so peaks limit, not clip
          comp.attack.value = 0.003;
          comp.release.value = 0.18;
          master.connect(comp);
          tail = comp;
        }
        tail.connect(ctx.destination);

        let verbIn: ConvolverNode | null = null;
        if (typeof ctx.createConvolver === 'function') {
          const conv = ctx.createConvolver();
          conv.buffer = makeImpulse(ctx, 1.05, 4.4); // short street slap, not a hall
          const verbReturn = ctx.createGain();
          verbReturn.gain.value = 0.34;
          conv.connect(verbReturn);
          verbReturn.connect(master);
          verbIn = conv;
        }

        const verbSend = (level: number): GainNode => {
          const gainNode = ctx!.createGain();
          gainNode.gain.value = verbIn ? level : 0;
          if (verbIn) gainNode.connect(verbIn);
          return gainNode;
        };

        musicDuck = ctx.createGain();
        musicDuck.gain.value = 1;
        musicDuck.connect(master);
        musicGate = ctx.createGain();
        musicGate.gain.value = 1;
        musicGate.connect(musicDuck);
        sfxBus = ctx.createGain();
        sfxBus.gain.value = 1;
        sfxBus.connect(master);
        musicVerb = verbSend(1); // gated with music in update()
        sfxVerb = verbSend(1);
        // Shared fixed sends for lean layer voices: one node each,
        // instead of a fresh verb gain + panner per voice.
        musicVerbSend = ctx.createGain();
        musicVerbSend.gain.value = 0.3;
        musicVerbSend.connect(musicVerb);

        // Sample bed: through the music gate (ducking + menu level
        // apply) with a small verb send so it sits in the street.
        sampleGain = ctx.createGain();
        sampleGain.gain.value = 0.85;
        sampleGain.connect(musicGate);
        const sampleVerb = ctx.createGain();
        sampleVerb.gain.value = 0.08;
        sampleGain.connect(sampleVerb);
        sampleVerb.connect(musicVerb);
        sfxVerbSend = ctx.createGain();
        sfxVerbSend.gain.value = 0.22;
        sfxVerbSend.connect(sfxVerb);

        const len = Math.floor(ctx.sampleRate * 1.2);
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
      decodeSamples(); // async, once; synth groove covers the wait
      return true;
    } catch {
      return false;
    }
  }

  function setMuted(m: boolean): void {
    try {
      api.muted = !!m;
      if (ctx && master) applyMasterGain(ctx.currentTime);
    } catch {
      /* no-op */
    }
  }

  function setVolume(v: number): void {
    try {
      volumeLevel = isNum(v) ? clamp(v, 0, 1) : volumeLevel;
      if (ctx && master) applyMasterGain(ctx.currentTime);
    } catch {
      /* no-op */
    }
  }

  function setHidden(h: boolean): void {
    hiddenFlag = !!h;
    try {
      // rAF stops when hidden: close the gate right now
      if (hiddenFlag && ctx) {
        stopLoop(ctx.currentTime);
        if (gateOpen) {
          setMusicGate(false, ctx.currentTime);
          gateOpen = false;
          gateLevel = 0;
        }
      }
    } catch {
      /* no-op */
    }
  }

  // ---- voice plumbing ---------------------------------------------

  function leanSend(bus: GainNode): GainNode | null {
    return bus === musicGate ? musicVerbSend : sfxVerbSend;
  }

  function out(opt?: OutOptions): GainNode {
    const c = ctx!;
    const g = c.createGain();
    const bus = (opt && opt.bus) || sfxBus!;
    let dest: AudioNode = bus;
    if (
      opt &&
      isNum(opt.pan) &&
      opt.pan !== 0 &&
      typeof c.createStereoPanner === 'function'
    ) {
      const p = c.createStereoPanner();
      p.pan.value = clamp(opt.pan, -1, 1);
      p.connect(bus);
      dest = p;
    }
    g.connect(dest);
    const verbAmt = opt && isNum(opt.verb) ? opt.verb : 0;
    if (verbAmt > 0) {
      const vg = c.createGain();
      vg.gain.value = verbAmt;
      g.connect(vg);
      vg.connect(bus === musicGate ? musicVerb! : sfxVerb!);
    }
    return g;
  }

  function envGain(at: number, dur: number, vol: number, attack?: number): GainNode {
    const g = ctx!.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), at + (attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    return g;
  }

  function partial(
    dest: AudioNode,
    type: OscillatorType,
    f0: number,
    f1: number | null | undefined,
    at: number,
    dur: number,
    vol: number,
    attack?: number,
    send?: AudioNode | null
  ): void {
    const o = ctx!.createOscillator();
    const g = envGain(at, dur, vol, attack);
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, f0), at);
    if (f1 && f1 !== f0) {
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + Math.min(dur, 0.22));
    }
    o.connect(g);
    g.connect(dest);
    if (send) g.connect(send);
    o.start(at);
    o.stop(at + dur + 0.05);
  }

  function noiseHit(
    dest: AudioNode,
    at: number,
    dur: number,
    vol: number,
    filterType?: BiquadFilterType,
    f0?: number,
    f1?: number | null,
    q?: number,
    attack?: number | null,
    send?: AudioNode | null
  ): void {
    const c = ctx!;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const flt = c.createBiquadFilter();
    flt.type = filterType || 'bandpass';
    flt.frequency.setValueAtTime(f0 || 1200, at);
    if (f1 != null && f1 !== f0) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), at + dur);
    }
    flt.Q.value = q || 0.9;
    const g = envGain(at, dur, vol, attack || Math.min(0.03, dur * 0.3));
    src.connect(flt);
    flt.connect(g);
    g.connect(dest);
    if (send) g.connect(send);
    src.start(at, Math.random() * 0.8);
    src.stop(at + dur + 0.05);
  }

  // Default verb 0.18: SFX sit in the same street space as the dhol
  // lean=true (groove layers): straight to bus + shared verb send,
  // no per-voice out/panner/verb gains (2 nodes vs 5 per voice).
  function tone(
    bus: GainNode,
    type: OscillatorType,
    f0: number,
    f1: number | null | undefined,
    at: number,
    dur: number,
    vol: number,
    attack?: number,
    pan?: number,
    verb?: number,
    lean?: boolean
  ): void {
    if (lean) {
      partial(bus, type, f0, f1, at, dur, vol, attack, leanSend(bus));
      return;
    }
    partial(
      out({ bus, pan: pan || 0, verb: verb == null ? 0.18 : verb }),
      type,
      f0,
      f1,
      at,
      dur,
      vol,
      attack
    );
  }

  function noise(
    bus: GainNode,
    at: number,
    dur: number,
    vol: number,
    filterType?: BiquadFilterType,
    f0?: number,
    f1?: number | null,
    q?: number,
    pan?: number,
    verb?: number,
    lean?: boolean
  ): void {
    if (lean) {
      noiseHit(bus, at, dur, vol, filterType, f0, f1, q, null, leanSend(bus));
      return;
    }
    noiseHit(
      out({ bus, pan: pan || 0, verb: verb == null ? 0.18 : verb }),
      at,
      dur,
      vol,
      filterType,
      f0,
      f1,
      q
    );
  }

  // ---- the dhol -----------------------------------------------------

  function dholBass(at: number, vel: number, opt: StrokeOptions = {}): void {
    const c = ctx!;
    const v = clamp(vel, 0.02, 1.25);
    const bus = opt.bus || musicGate!;
    const dest = opt.lean
      ? bus
      : out({ bus, pan: -0.12, verb: isNum(opt.verb) ? opt.verb : 0.22 });
    const send = opt.lean ? leanSend(bus) : null;
    const tune = 1 + humanize(0.006); // skin tension wanders a hair
    const fStart = (80 + v * 16) * tune; // ~90 Hz at normal velocity
    const fEnd = (49 + v * 8) * tune; // settles ~55 Hz
    const attack = 0.004 - v * 0.002; // harder hit, faster speak
    const dur = 0.34 + v * 0.14;
    const vol = 0.52 * v;

    const o = c.createOscillator();
    const g = envGain(at, dur, vol, Math.max(0.0015, attack));
    o.type = 'sine';
    o.frequency.setValueAtTime(fStart, at);
    if (opt.bend) {
      o.frequency.exponentialRampToValueAtTime(fEnd * 0.94, at + 0.07);
      o.frequency.exponentialRampToValueAtTime(fEnd * 1.16, at + 0.20);
      o.frequency.exponentialRampToValueAtTime(fEnd, at + dur);
    } else {
      o.frequency.exponentialRampToValueAtTime(fEnd, at + 0.18);
    }
    o.connect(g);
    g.connect(dest);
    if (send) g.connect(send);
    o.start(at);
    o.stop(at + dur + 0.05);

    // Octave harmonic (~180->110 Hz): phone speakers cannot reproduce sub-fundamental
    partial(
      dest,
      'triangle',
      fStart * 2,
      fEnd * 2,
      at,
      dur * 0.62,
      vol * 0.34,
      Math.max(0.0015, attack),
      send
    );

    const modes = v < 0.45 ? 3 : v > 0.85 ? 5 : 4; // top mode was inaudible
    const modeVol = [0, 0.34, 0.22, 0.15, 0.10, 0.07];
    for (let i = 1; i < modes; i++) {
      const mf = fEnd * MODES[i] * (1 + humanize(0.004));
      partial(dest, 'sine', mf * 1.12, mf, at, dur * (0.75 - i * 0.1), vol * modeVol[i], 0.003, send);
    }
    noiseHit(dest, at, 0.055, vol * (0.16 + v * 0.22), 'lowpass', 520 + v * 780, 240, 0.7, 0.002, send);
    if (!opt.lean) noiseHit(dest, at, 0.09, vol * 0.18, 'bandpass', 320, 190, 1.1, 0.003);
  }

  function dholTreble(at: number, vel: number, opt: StrokeOptions = {}): void {
    const v = clamp(vel, 0.02, 1.25);
    const bus = opt.bus || musicGate!;
    const dest = opt.lean
      ? bus
      : out({ bus, pan: 0.18, verb: isNum(opt.verb) ? opt.verb : 0.3 });
    const send = opt.lean ? leanSend(bus) : null;
    const tune = 1 + humanize(0.008);
    const fStart = (206 + v * 26) * tune; // ~220 Hz skin
    const fEnd = (182 + v * 14) * tune;
    const dur = opt.muted ? 0.07 : 0.16 + v * 0.09;
    const vol = 0.30 * v;

    partial(dest, 'sine', fStart, fEnd, at, dur, vol * (opt.muted ? 0.45 : 1), 0.002, send);
    if (!opt.muted) {
      const modes = v < 0.45 ? 2 : v > 0.85 ? 4 : 3;
      const modeVol = [0, 0.42, 0.26, 0.16, 0.10];
      for (let i = 1; i < modes; i++) {
        const mf = fEnd * MODES[i] * (1 + humanize(0.005));
        partial(dest, 'sine', mf * 1.06, mf, at, dur * (0.8 - i * 0.13), vol * modeVol[i], 0.002, send);
      }
    }
    noiseHit(dest, at, 0.018, vol * (0.35 + v * 0.4), 'highpass', 3800, null, 0.7, 0.001, send);
    noiseHit(dest, at, 0.03, vol * 0.4, 'bandpass', 2700, 1900, 2.2, 0.001, send);
    if (!opt.lean) {
      // shell knock + body: core strokes only
      noiseHit(dest, at, 0.045, vol * 0.22, 'bandpass', 920, 700, 3.5, 0.001);
      partial(dest, 'sine', 430, 380, at, 0.04, vol * 0.12, 0.001);
    }
  }

  function manjira(bus: GainNode, at: number, freq: number, vol: number, pan?: number, lean?: boolean): void {
    const dest = lean ? bus : out({ bus, pan: pan || 0, verb: 0.35 });
    const send = lean ? leanSend(bus) : null;
    partial(dest, 'square', freq, freq * 0.995, at, 0.22, vol * 0.32, 0.002, send);
    partial(dest, 'sine', freq * 2.76, freq * 2.7, at, 0.16, vol * 0.5, 0.002, send);
    if (!lean) partial(dest, 'sine', freq * 4.1, freq * 4.0, at, 0.09, vol * 0.25, 0.002);
  }

  function clap(at: number, vol: number, bus?: GainNode): void {
    // 3 lean hands read as a crowd clap
    const targetBus = bus || musicGate!;
    for (let i = 0; i < 3; i++) {
      const t = at + humanize(18) / 1000;
      noise(
        targetBus,
        t,
        0.07,
        vol * (0.75 + Math.random() * 0.5),
        'bandpass',
        1500 + Math.random() * 500,
        1050,
        1.6,
        -0.4 + i * 0.4,
        0.3,
        true
      );
    }
  }

  function crowdHo(at: number, vol: number, bus: GainNode): void {
    // lean: 2 noise + 2-3 voices
    noise(bus, at, 0.5, vol, 'bandpass', 520, 1050, 1.1, -0.25, 0.4, true);
    noise(bus, at + 0.04, 0.42, vol * 0.6, 'bandpass', 780, 1350, 1.6, 0.25, 0.4, true);
    const voices = vol >= 0.18 ? 3 : 2;
    for (let i = 0; i < voices; i++) {
      const vf = 290 + Math.random() * 230;
      tone(
        bus,
        'sawtooth',
        vf * 0.82,
        vf * 1.22,
        at + i * 0.04 + humanize(15) / 1000,
        0.3,
        vol * 0.12,
        0.07,
        -0.4 + i * 0.4,
        0.35,
        true
      );
    }
  }

  function duckMusic(at: number, depth: number, dur: number): void {
    try {
      if (!musicDuck) return;
      musicDuck.gain.cancelScheduledValues(at);
      musicDuck.gain.setTargetAtTime(depth, at, 0.02);
      musicDuck.gain.setTargetAtTime(1, at + dur, 0.18);
    } catch {
      /* no-op */
    }
  }

  function dholFill(at: number, span: number, vel: number, bus: GainNode): void {
    // 5 lean steps + landing Dha
    const n = 5;
    for (let i = 0; i < n; i++) {
      const frac = i / n;
      const t = at + span * frac * frac * 0.92; // rushes toward the end
      dholTreble(t + humanize(6) / 1000, vel * (0.45 + frac * 0.5), {
        bus,
        muted: i % 3 === 2,
        lean: true,
      });
      if (i === 2 || i === 4) {
        dholBass(t, vel * 0.55, { bus, bend: i === 4, lean: true });
      }
    }
    dholBass(at + span, vel * 1.05, { bus, lean: true });
    dholTreble(at + span + 0.004, vel * 0.95, { bus, lean: true });
  }

  // ---- real dhol sample engine ------------------------------------
  // Decode once on ensure(); synth groove plays until the loop is
  // ready, then core strokes switch off and the recording carries
  // the beat. Any failure = synth forever, never a retry loop.

  function decodeOne(
    b64: string,
    ok: (buf: AudioBuffer) => void,
    bad: (err: unknown) => void
  ): void {
    let done = false;
    const good = (b: AudioBuffer): void => {
      if (!done) {
        done = true;
        ok(b);
      }
    };
    const fail = (e: unknown): void => {
      if (!done) {
        done = true;
        bad(e);
      }
    };
    try {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const r = ctx!.decodeAudioData(bytes.buffer, good, fail);
      if (r && typeof r.then === 'function') r.then(good, fail);
    } catch (e) {
      fail(e);
    }
  }

  function trimLoop(buf: AudioBuffer): AudioBuffer {
    // cut wrap head, exact loopDur window
    const c = ctx!;
    const D = DHOL_LOOP;
    const sr = buf.sampleRate || c.sampleRate;
    const start = Math.round(D.wrapHead * sr);
    let len = Math.round(D.loopDur * sr);
    if (!buf.length || buf.length < start + len * 0.9) throw new Error('short loop');
    len = Math.min(len, buf.length - start);
    const chans = buf.numberOfChannels || 1;
    const trimmed = c.createBuffer(chans, len, sr);
    for (let ch = 0; ch < chans; ch++) {
      const data = buf.getChannelData(ch).subarray(start, start + len);
      trimmed.getChannelData(ch).set(data);
    }
    return trimmed;
  }

  function decodeSamples(): void {
    if (decodeStarted || !ctx) return;
    decodeStarted = true;
    const D = DHOL_LOOP;
    if (
      !D ||
      !D.loop ||
      typeof ctx.decodeAudioData !== 'function' ||
      typeof atob !== 'function'
    ) {
      sampleFailed = true;
      return;
    }
    decodeOne(
      D.loop,
      (buf) => {
        try {
          loopBuf = trimLoop(buf);
          sampleReady = true;
        } catch {
          sampleFailed = true;
          sampleReady = false;
        }
      },
      () => {
        sampleFailed = true;
        sampleReady = false;
      }
    );
    const names: readonly OneShotName[] = ['dha', 'tilli', 'dagga'];
    for (const name of names) {
      if (D[name]) {
        decodeOne(
          D[name],
          (buf) => {
            oneShots[name] = buf;
          },
          () => {
            /* accent just stays synth */
          }
        );
      }
    }
  }

  function loopPosAt(t: number): number {
    const D = DHOL_LOOP;
    if (!D || !sampleActive) return savedLoopPos;
    if (t < anchorCtxT) return anchorLoopPos; // start still scheduled
    const pos = anchorLoopPos + (t - anchorCtxT) * sampleRate;
    return ((pos % D.loopDur) + D.loopDur) % D.loopDur;
  }

  function startLoop(at: number, offset: number): void {
    try {
      if (dyingSrc) {
        try {
          dyingSrc.stop();
        } catch {
          /* gone */
        }
        dyingSrc = null;
      }
      const src = ctx!.createBufferSource();
      src.buffer = loopBuf;
      src.loop = true;
      if (src.playbackRate) src.playbackRate.value = sampleRate;
      src.connect(sampleGain!);
      sampleGain!.gain.cancelScheduledValues(at);
      sampleGain!.gain.setValueAtTime(0.0001, at); // fade in over synth tail
      sampleGain!.gain.setTargetAtTime(0.85, at, 0.04);
      src.start(at, offset);
      anchorCtxT = at;
      anchorLoopPos = offset;
      loopSrc = src;
      sampleActive = true;
      bpm = DHOL_LOOP.bpm * sampleRate; // layers locked to sample
      lastRateCheckT = at;
    } catch {
      sampleActive = false;
      loopSrc = null;
      sampleFailed = true;
    }
  }

  function stopLoop(now: number): void {
    // pause/hidden/revive/muted-menu
    if (!sampleActive || !loopSrc) return;
    savedLoopPos = now >= anchorCtxT ? loopPosAt(now) : anchorLoopPos;
    try {
      sampleGain!.gain.cancelScheduledValues(now);
      sampleGain!.gain.setTargetAtTime(0.0001, now, 0.015);
      loopSrc.stop(now + 0.07);
    } catch {
      try {
        loopSrc.stop();
      } catch {
        /* gone */
      }
    }
    dyingSrc = loopSrc;
    loopSrc = null;
    sampleActive = false;
  }

  // Start (or resume) the loop aligned to the scheduler grid so
  // manjira/clap/crowd layers land on the recording's dha.
  function startLoopAligned(now: number): void {
    if (!sampleReady || sampleFailed || sampleActive || !loopBuf) return;
    const D = DHOL_LOOP;
    const matra = D.loopDur / D.beats;
    sampleRate = sampleRateFor(bpm);
    if (nextStepTime === 0 || nextStepTime < now - 0.25) {
      // Scheduler was stopped too: restart at the recorded offset
      // (phase preserved) and rebase the grid onto the next dha.
      const startT = now + 0.03;
      const offset = savedLoopPos % D.loopDur;
      startLoop(startT, offset);
      if (!sampleActive) return;
      const toDha = (((D.dhaOffset - offset) % matra) + matra) % matra;
      let dhaT = startT + toDha / sampleRate;
      if (dhaT < startT + 0.02) dhaT += matra / sampleRate;
      if (step % 2 !== 0) step++; // next step = on-beat dha
      nextStepTime = dhaT;
      beats.length = 0;
      fillEndT = -1;
    } else {
      // Scheduler running (synth groove): quantise to its next
      // on-beat, starting one tilli->dha lead-in earlier, at the
      // matra nearest the recorded position.
      const beatDur = 60 / bpm;
      let beatT = step % 2 === 0 ? nextStepTime : nextStepTime + beatDur / 2;
      let guard = 0;
      while (beatT - D.dhaOffset / sampleRate < now + 0.02 && guard++ < 8) {
        beatT += beatDur;
      }
      if (beatT > now + 1.2) {
        startLoop(now + 0.03, savedLoopPos % D.loopDur);
        return;
      }
      const k = ((Math.round((savedLoopPos - D.dhaOffset) / matra) % D.beats) + D.beats) % D.beats;
      startLoop(beatT - D.dhaOffset / sampleRate, k * matra);
    }
  }

  // Tempo following: re-anchor, then ramp rate (tau 0.08). Checked
  // at most ~4x/sec and only when the move exceeds ~0.5 bpm.
  function maybeUpdateRate(now: number, desiredBpm: number): void {
    if (!sampleActive || now - lastRateCheckT < 0.25) return;
    lastRateCheckT = now;
    const want = sampleRateFor(desiredBpm);
    if (Math.abs(want - sampleRate) * DHOL_LOOP.bpm < 0.5) return;
    anchorLoopPos = loopPosAt(now);
    anchorCtxT = now;
    sampleRate = want;
    bpm = DHOL_LOOP.bpm * want;
    try {
      if (loopSrc && loopSrc.playbackRate) {
        if (typeof loopSrc.playbackRate.setTargetAtTime === 'function') {
          loopSrc.playbackRate.setTargetAtTime(want, now, 0.08);
        } else {
          loopSrc.playbackRate.value = want;
        }
      }
    } catch {
      /* rate stays; phase anchor still truthful */
    }
  }

  function sampleHit(name: OneShotName, gain: number, at?: number): void {
    // layered one-shot accent
    const buf = oneShots[name];
    if (!buf || sampleFailed || !ctx) return;
    try {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = gain;
      src.connect(g);
      g.connect(sfxBus!);
      g.connect(sfxVerbSend!);
      src.start(at || ctx.currentTime);
    } catch {
      /* accent is optional */
    }
  }

  function sampleState(): SampleState {
    return {
      ready: sampleReady,
      failed: sampleFailed,
      active: sampleActive,
      rate: sampleRate,
      bpm: (DHOL_LOOP.bpm || 162) * sampleRate,
      loopPos: ctx ? loopPosAt(ctx.currentTime) : savedLoopPos,
    };
  }

  // ---- one-shot sounds ----------------------------------------------

  function play(name: AudioSfxName | string, opt?: AudioPlayOptions | number): void {
    try {
      if (!ctx || api.muted || !sfxBus) return;
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
      const o: AudioPlayOptions =
        opt && typeof opt === 'object' ? opt : { amount: typeof opt === 'number' ? opt : 0 };
      const now = ctx.currentTime;
      const amount = +(o.amount ?? o.n ?? 0) || 0;
      const combo = +(o.combo ?? o.n ?? 0) || 0;

      switch (name) {
        case 'click':
          tone(sfxBus, 'sine', 620, 440, now, 0.07, 0.16);
          noise(sfxBus, now, 0.025, 0.05, 'highpass', 2500, null, 0.7);
          break;

        case 'join': {
          if (now - lastJoinAt > 1.4) joinStreak = 0;
          lastJoinAt = now;
          const rung =
            Math.max(combo, Math.floor((+(o.line ?? 0) || 0) / 2), joinStreak) +
            Math.min(3, Math.floor(((+(o.count ?? 1) || 1) - 1) / 3)); // coalesced multi-join sings higher
          joinStreak = Math.min(joinStreak + 1, SCALE.length - 1);
          sampleHit('tilli', 0.35, now); // real skin under the chime
          manjira(sfxBus, now, note(1568, rung), 0.16, 0.2);
          tone(sfxBus, 'sine', note(523, rung) * 0.5, note(523, rung), now, 0.14, 0.12);
          dholTreble(now, 0.35, { bus: sfxBus }); // dancer lands on the skin
          break;
        }

        case 'pickup':
        case 'coin': {
          if (o.kind === 'chai') {
            tone(sfxBus, 'triangle', 392, 392, now, 0.16, 0.2);
            tone(sfxBus, 'triangle', 587, 587, now + 0.09, 0.24, 0.2);
            noise(sfxBus, now, 0.3, 0.03, 'bandpass', 900, 1600, 2);
          } else if (o.kind === 'dj') {
            tone(sfxBus, 'sawtooth', 98, 196, now, 0.4, 0.16);
            tone(sfxBus, 'sine', 49, 98, now, 0.4, 0.22);
            manjira(sfxBus, now + 0.12, 2093, 0.12, 0.25);
            dholFill(now, 0.34, 0.7, sfxBus);
          } else if (o.kind === 'shield') {
            play('shield', o);
          } else {
            // garland / generic: two-note chime
            manjira(sfxBus, now, 1760, 0.13, -0.15);
            manjira(sfxBus, now + 0.08, 2637, 0.13, 0.15);
          }
          break;
        }

        case 'blast': {
          duckMusic(now, 0.45, 0.3);
          sampleHit('dagga', 0.7, now); // real bass head on the blast
          const onBeat = !!(o.onBeat || o.onbeat);
          dholBass(now, 1.22, { bus: sfxBus, verb: 0.5 });
          tone(sfxBus, 'sine', 150, 58, now, 0.55, 0.44, 0.004, 0, 0.3); // drop ends phone-audible
          noise(sfxBus, now, 0.4, 0.30, 'lowpass', 1900, 110, 0.7, 0, 0.35); // shockwave
          noise(sfxBus, now, 0.12, 0.16, 'bandpass', 2400, 700, 1.0, 0.1, 0.3); // crack
          dholTreble(now + 0.005, onBeat ? 1.0 : 0.7, { bus: sfxBus, verb: 0.45 });
          if (onBeat) {
            manjira(sfxBus, now + 0.01, 2637, 0.15, 0.3);
            clap(now + 0.02, 0.09, sfxBus);
          }
          break;
        }

        case 'onbeat': {
          dholTreble(now, 0.95, { bus: sfxBus, verb: 0.4 });
          manjira(sfxBus, now, note(2093, clamp(combo, 0, 6)), 0.14, 0.3);
          tone(sfxBus, 'triangle', 880, 1320, now, 0.16, 0.10, 0.004, 0.1, 0.3);
          break;
        }

        case 'gate': {
          const base =
            o.kind === 'coins'
              ? 1568
              : o.kind === 'shield'
                ? 1319
                : o.kind === 'magnet'
                  ? 1175
                  : 1047;
          for (let gi = 0; gi < 3; gi++) {
            manjira(sfxBus, now + gi * 0.06, note(base, gi * 2), 0.13, -0.2 + gi * 0.2);
          }
          dholTreble(now + 0.12, 0.6, { bus: sfxBus });
          break;
        }

        case 'shield': {
          const dest = out({ bus: sfxBus, pan: 0, verb: 0.5 });
          const partials = [523, 784, 1175, 1568, 2093];
          for (let si = 0; si < partials.length; si++) {
            partial(
              dest,
              'sine',
              partials[si],
              partials[si] * 0.998,
              now,
              0.5 - si * 0.07,
              0.11 / (si + 1),
              0.004
            );
          }
          dholBass(now, 0.5, { bus: sfxBus });
          noise(sfxBus, now, 0.25, 0.04, 'highpass', 5000, null, 0.7, 0, 0.4);
          break;
        }

        case 'tier': {
          const lvl = clamp(+(o.level ?? amount) || 1, 1, 4);
          dholFill(now, 0.36, 0.65 + lvl * 0.1, sfxBus);
          crowdHo(now + 0.1, 0.10 + lvl * 0.03, sfxBus);
          manjira(sfxBus, now + 0.38, note(1568, lvl * 2), 0.15, 0.25);
          break;
        }

        case 'hit':
        case 'shed': {
          duckMusic(now, 0.45, 0.25);
          dholBass(now, 0.85, { bus: sfxBus, muted: true, verb: 0.15 });
          tone(sfxBus, 'sine', 150, 54, now, 0.28, 0.36);
          noise(sfxBus, now, 0.22, 0.14, 'lowpass', 1400, 240, 0.8);
          const shed = clamp(amount || 2, 1, 4);
          for (let i = 0; i < shed; i++) {
            tone(
              sfxBus,
              'triangle',
              note(784, 5 - i) * (1 + humanize(0.03)),
              note(784, 3 - i),
              now + 0.05 + i * 0.07,
              0.16,
              0.07,
              0.005,
              -0.3 + i * 0.2
            );
          }
          break;
        }

        case 'wah':
        case 'nearmiss':
        case 'combo': {
          sampleHit('tilli', 0.35, now);
          const c = clamp(combo || amount || 2, 1, 10);
          const f = 520 + c * 45;
          tone(sfxBus, 'triangle', f, f * 1.6, now, 0.22, 0.18, 0.005, 0.1, 0.25);
          tone(sfxBus, 'sine', f * 2, f * 3.1, now + 0.02, 0.18, 0.06);
          noise(sfxBus, now, 0.24, 0.05 + c * 0.006, 'bandpass', 800, 1900, 1.4, -0.1, 0.3);
          if (c >= 3) clap(now, 0.06, sfxBus);
          break;
        }

        case 'bank':
        case 'venue':
        case 'street': {
          duckMusic(now, 0.4, 0.7);
          bankFillAt = now; // immediate fill is THE fill; suppress a near scheduled one
          const big = name === 'venue' || amount >= 15;
          crowdHo(now, big ? 0.30 : 0.22, sfxBus);
          if (name !== 'street') sampleHit('dha', 0.5, now + 0.5); // fill landing
          dholFill(now, 0.5, big ? 1.0 : 0.85, sfxBus);
          const coins = clamp(4 + Math.floor((+(o.coins ?? amount) || 0) / 8), 4, 6);
          for (let k = 0; k < coins; k++) {
            manjira(
              sfxBus,
              now + 0.1 + k * 0.07,
              note(1568, k + 2),
              0.14,
              -0.35 + (k % 4) * 0.23,
              true
            );
          }
          const pops = big ? 3 : 2;
          for (let pIdx = 0; pIdx < pops; pIdx++) {
            const pt = now + 0.3 + pIdx * 0.22 + Math.random() * 0.08;
            tone(sfxBus, 'sine', 160, 64, pt, 0.3, 0.26, 0.005, -0.3 + pIdx * 0.2, 0.4, true);
            noise(sfxBus, pt, 0.4, 0.15, 'highpass', 2200, 900, 0.7, 0, 0.4, true);
          }
          joinStreak = 0;
          break;
        }

        case 'revive': {
          for (let r = 0; r < 5; r++) {
            tone(
              sfxBus,
              'triangle',
              note(523, r * 2),
              note(523, r * 2),
              now + r * 0.08,
              0.3,
              0.16,
              0.005,
              -0.2 + r * 0.1,
              0.3
            );
          }
          dholBass(now, 0.9, { bus: sfxBus });
          dholTreble(now + 0.32, 0.9, { bus: sfxBus });
          manjira(sfxBus, now + 0.4, 2637, 0.16, 0.25);
          crowdHo(now, 0.12, sfxBus);
          break;
        }

        case 'over': {
          duckMusic(now, 0.2, 1.2);
          const seq = [392, 330, 262, 196];
          for (let s = 0; s < seq.length; s++) {
            tone(
              sfxBus,
              'triangle',
              seq[s],
              seq[s] * (s === 3 ? 0.82 : 0.97),
              now + s * 0.19,
              s === 3 ? 0.55 : 0.24,
              0.18,
              0.01,
              0,
              0.3
            );
          }
          dholBass(now + 0.78, 0.7, { bus: sfxBus, verb: 0.4 }); // landing thud
          noise(sfxBus, now + 0.78, 0.25, 0.08, 'lowpass', 900, 200, 0.8);
          joinStreak = 0;
          break;
        }

        default:
          break; // unknown names are silently ignored
      }
    } catch {
      /* audio must never break the game */
    }
  }

  // ---- groove scheduler ---------------------------------------------
  // Lookahead scheduling from update() (called every frame).

  function lineLength(state: AudioGameState | null | undefined): number {
    try {
      if (state && state.line && typeof state.line.length === 'number') return state.line.length;
      const p = state && state.player;
      if (p) {
        if (typeof p.lineLength === 'number') return p.lineLength;
        if (p.line && typeof p.line.length === 'number') return p.line.length;
      }
    } catch {
      /* fall through */
    }
    return 0;
  }

  function playerSpeed(state: AudioGameState | null | undefined): number {
    try {
      const p = state && state.player;
      if (p && isNum(p.speed)) return p.speed;
    } catch {
      /* fall through */
    }
    return 250;
  }

  function comboLevel(state: AudioGameState | null | undefined): number {
    try {
      const p = state && state.player;
      if (p && isNum(p.combo)) return p.combo;
      if (p && isNum(p.nearCombo)) return p.nearCombo;
    } catch {
      /* fall through */
    }
    return 0;
  }

  function scheduleStep(s: number, at: number, line: number, intensity: number): void {
    const gate = musicGate!;
    const beatIdx = Math.floor(s / 2) % 8;
    const onBeat = s % 2 === 0;
    const cycle = Math.floor(s / 16);
    const entry = keherwaStep(beatIdx);
    const velScale = 0.82 + intensity * 0.3; // groove leans in as line grows
    const isFill = cycle % 4 === 3 && beatIdx >= 6 && at - bankFillAt > 1.2;
    // Real recording carries the core groove from its start time;
    // steps before that (quantised start) keep the synth strokes.
    const sampleOn = sampleActive && at >= anchorCtxT - 0.02;
    const layerScale = sampleOn ? 0.71 : 1; // layers ~-3dB under sample

    if (sampleOn) {
      // bass/treble/ghost/fill core: the recording IS the dhol.
    } else if (isFill) {
      if (beatIdx === 6 && onBeat) {
        // Fill Dha replaces next cycle beat 0, never doubles.
        dholFill(at, (60 / bpm) * 2, 0.9 * velScale, gate);
        fillEndT = at + (60 / bpm) * 2;
      }
    } else if (beatIdx === 0 && onBeat && Math.abs(at - fillEndT) < 0.03) {
      // Fill already played this Dha; layers below still run.
    } else {
      const stroke = onBeat ? entry : entry.off;
      const accent = onBeat ? entry.accent : 0.35;
      const humMs = onBeat ? (accent > 0.8 ? 4 : 8) : 10;
      if (stroke.bass > 0) {
        const bv = velocityJitter(stroke.bass * velScale, accent > 0.8 ? 0.04 : 0.07);
        dholBass(at + humanize(humMs) / 1000, bv, {
          bend: !!(onBeat && entry.bend),
          lean: !onBeat || bv < 0.35,
        });
      }
      if (stroke.treble > 0) {
        const flam = stroke.bass > 0.4 ? 0.002 + Math.random() * 0.003 : 0;
        const tv = velocityJitter(stroke.treble * velScale, accent > 0.8 ? 0.04 : 0.07);
        dholTreble(at + flam + humanize(humMs) / 1000, tv, {
          muted: !!(onBeat && entry.muted),
          lean: !onBeat || tv < 0.35,
        });
      }
    }

    if (line >= 1 && !onBeat && beatIdx % 2 === 0) {
      manjira(
        gate,
        at + humanize(9) / 1000,
        beatIdx % 4 === 0 ? 2093 : 2637,
        0.04 * layerScale,
        beatIdx % 4 === 0 ? -0.35 : 0.35,
        true
      );
    }
    if (line >= 6 && onBeat && (beatIdx === 2 || beatIdx === 6)) {
      clap(at, 0.07 * layerScale);
    }
    if (line >= 12) {
      if (onBeat && (beatIdx === 0 || beatIdx === 4)) crowdHo(at, 0.07 * layerScale, gate);
      // Ghost chatter only until the riff layer takes over (line 20+):
      // above that it is inaudible density and pure node cost.
      if (!sampleOn && line < 20 && !onBeat && beatIdx % 2 === 1) {
        dholTreble(at + humanize(10) / 1000, 0.22 * velScale, { muted: true, lean: true });
      }
    }
    if (line >= 20) {
      if (onBeat && (beatIdx === 0 || beatIdx === 4)) clap(at, 0.05 * layerScale);
      const riffIdx = s % 16;
      if (RIFF[riffIdx] >= 0) {
        tone(
          gate,
          'triangle',
          note(659, RIFF[riffIdx]),
          note(659, RIFF[riffIdx]) * 0.99,
          at + humanize(7) / 1000,
          0.16,
          0.08 * layerScale,
          0.004,
          -0.2,
          0.25,
          true
        );
      }
      if (onBeat && beatIdx % 2 === 0) manjira(gate, at, 3136, 0.03 * layerScale, 0.4, true);
    }
  }

  function setMusicGate(open: boolean, at: number, level?: number): void {
    try {
      if (!musicGate || !musicVerb) return;
      const target = open ? (isNum(level) ? level : 1) : 0.0001;
      musicGate.gain.cancelScheduledValues(at);
      musicGate.gain.setTargetAtTime(target, at, open ? 0.03 : 0.015);
      musicVerb.gain.cancelScheduledValues(at);
      musicVerb.gain.setTargetAtTime(target, at, 0.02); // verb scales with gate
    } catch {
      /* no-op */
    }
  }

  function update(state: AudioGameState | null | undefined, _dt?: number): void {
    try {
      if (!ctx) return; // no gesture yet: menu stays silent
      const mode = state && state.mode;
      const playing = mode === 'playing';
      const menu = mode === 'ready' || mode === 'home' || mode === 'over' || mode === 'results'; // hero dances: soft groove
      const now = ctx.currentTime;
      const docHidden = typeof document !== 'undefined' && document.hidden;
      if (hiddenFlag || docHidden || (!playing && !menu) || (menu && api.muted)) {
        // Paused/revive/muted-menu/hidden: gate closed so lookahead
        // notes don't leak; step + cycle position are preserved.
        stopLoop(now); // phase recorded; resume restarts there
        if (gateOpen) {
          setMusicGate(false, now);
          gateOpen = false;
          gateLevel = 0;
        }
        return;
      }
      const level = playing ? 1 : 0.32;
      if (!gateOpen || gateLevel !== level) {
        setMusicGate(true, now, level);
        gateOpen = true;
        gateLevel = level;
      }
      // Before the rebase below: if the scheduler clock is stale,
      // the sample restarts at its recorded offset and rebases the
      // layer grid onto its next dha; if the grid is live, the
      // sample quantises onto it instead. No-op until decoded.
      startLoopAligned(now);
      if (nextStepTime === 0 || nextStepTime < now - 0.25) {
        // Rebase the clock after a pause/revive/menu gap, but resume
        // the keherwa cycle at the preserved step, never step 0.
        nextStepTime = now + 0.06;
        beats.length = 0;
        fillEndT = -1;
      }
      const line = playing ? lineLength(state) : 1; // menu: dhol + manjira only
      const target = playing ? dholTempo(playerSpeed(state), line) : 148;
      const desired = bpm + (target - bpm) * 0.04; // tempo eases, never lurches
      if (sampleActive) maybeUpdateRate(now, desired); // bpm=162*rate
      else bpm = desired;
      const intensity = playing ? clamp(line / 28 + comboLevel(state) / 40, 0, 1) : -0.3;
      let guard = 0;
      while (nextStepTime < now + 0.16 && guard++ < 32) {
        const stepDur = 60 / bpm / 2; // 8th notes
        if (step % 2 === 0) {
          beats.push({
            t: nextStepTime,
            dur: stepDur * 2,
            accent: keherwaStep(step / 2).accent,
          });
          if (beats.length > 12) beats.shift();
        }
        scheduleStep(step, nextStepTime, line, intensity);
        nextStepTime += stepDur;
        step++;
      }
      while (beats.length > 2 && beats[1].t <= now) beats.shift();
    } catch {
      /* no-op */
    }
  }

  // 0 = on the beat, ->1 just before the next. Unknown (no ctx / no
  // grid yet) returns 0.5 = safely OFF-beat.
  function heardNow(): number {
    return ctx!.currentTime - outputLatencyOf(ctx);
  }

  function beatPhase(): number {
    try {
      if (!ctx) return 0.5;
      const heard = heardNow();
      if (sampleActive && heard >= anchorCtxT) {
        return loopPhaseAt(loopPosAt(heard)); // 0 = recorded dha
      }
      if (!beats.length) return 0.5;
      return phaseAtTime(beats, heard);
    } catch {
      return 0.5;
    }
  }

  // Decaying accent pulse (1 on a full-accent beat -> 0) for hero bounce
  function beatPulse(): number {
    try {
      if (!ctx) return 0;
      const now = heardNow();
      if (sampleActive && now >= anchorCtxT) {
        const D = DHOL_LOOP;
        const pos = loopPosAt(now);
        let ph = loopPhaseAt(pos);
        let mi = loopMatraAt(pos);
        if (ph > 0.98) {
          ph -= 1;
          mi = (mi + 1) % D.beats;
        } // on the dha
        const ageS = (ph * (D.loopDur / D.beats)) / sampleRate;
        if (ageS > 0.5) return 0;
        const accent = D.accents[mi] || 0.7;
        return clamp(accent * Math.exp(-ageS / 0.09), 0, 1);
      }
      if (!beats.length) return 0;
      let last: BeatEntry | null = null;
      for (let i = 0; i < beats.length; i++) {
        if (beats[i].t <= now) last = beats[i];
        else break;
      }
      if (!last) return 0;
      const age = now - last.t;
      if (age > 0.5) return 0;
      return clamp(last.accent * Math.exp(-age / 0.09), 0, 1);
    } catch {
      return 0;
    }
  }

  return api;
}

export const audio: AudioEngine = createAudio();
