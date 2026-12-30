/**
 * The continuous part of a ride's sound (round 50; made anew on 2026-11-28, asked: it "sounds static", "too loud and annoying after some
 * time"): what a few short sounds a second cannot make. It was white noise three ways (a low roar, a roll under a low-pass pulsing at the
 * wheel's turn, a band of wind swelling on a 4.3 s sine) and, for the car, a drone of oscillators. Now:
 *   the wheels: grit under the rim, a loop of it for each ground (rideTextures.ts) read by two heads a little apart in rate and panned
 *     apart (two wheels are never in step), at the rate the speed asks; the grounds crossfaded as they change, a soaked ground's wash beneath;
 *   the body's rumble: those same wheels through its low resonance, so it is bumpy where they are, not a noise of its own;
 *   the air: its speed against the rider's (the rig's less the world's wind, and the very gust the grass bends to: mountAudio.ts),
 *     low and soft (260 to 900 Hz), not a band where the realm's own wind and crickets are;
 *   the motor car's engine (carEngine.ts), and the dormant spectral chariot's cold drone, as it was.
 * 2026-12-23: the wheels are real ones where they have been recorded (data/rideTuning.ts `RIDE_LOOPS`), the grit a share beneath them, each
 * ground's own name telling what it leaves of them (`WHEEL_FEEL`: snow swallows them, gravel is bright), and grass and dead leaves brush by.
 * Their files are asked for the first time a ride needs them; until they are there the grit is whole.
 * In the effects bus (the effects setting governs them, the sanity FX bend them), over a high-pass at 38 Hz (nothing an ear hears, only a
 * speaker's labour and the limiter's), starting at nothing and following `bedTargets` each frame. `bedTargets` is pure.
 */
import { MOUNT_MIX, type Ground } from '../../data/mountSounds';
import { MOUNT_TRAVERSAL, type MountId } from '../../data/mounts';
import { ENGINE_LOOPS, RIDE_AIR, RIDE_LOOPS, RIDE_WHEELS, WHEEL_FEEL } from '../../data/rideTuning';
import type { GroundKind } from '../../world/groundKind';
import type { AudioEngine } from './engine';
import { createCarEngine, type EngineTargets } from './carEngine';
import { soundOf } from './drawnSounds';
import { RIDE_TEXTURE } from './rideTextures';
import type { Sampler } from './sampler';
import { noiseSource } from './synth';

const GROUNDS: readonly Ground[] = ['dirt', 'road', 'stone', 'water'];

export interface BedTargets extends EngineTargets {
  /** The wheels' grit: its gain, the rate its loops are read at (the speed's), and its ceiling (a low-pass, Hz). */
  roll: number;
  rollRate: number;
  rollHz: number;
  /** Each ground's share of the wheels (water's is also a soaked ground's wash under the grit). */
  grounds: Readonly<Record<Ground, number>>;
  /** Whose wheels they are: a wagon's iron tyres on wood, or the car's rubber (each has its own recordings). */
  tyre: boolean;
  /** Grass and dead leaves going by. */
  brush: number;
  rumble: number;
  /** The air rushing by: its gain, and where its band sits (Hz). */
  wind: number;
  windHz: number;
  spectral: number;
  /** Where the spectral chariot's breath of wind sits, in Hz: it rises as it quickens. */
  spectralHz: number;
}

/** What else a bed follows beside the speed and the ground: the car's smoothed change of speed (m/s²) and the slope it climbs (rise a metre), the air's speed against the rider (m/s; the speed's own when not given) and the world's gust there (0..1), how soaked the ground is (0..1), the ground's own name (world/groundKind.ts), how far the engine has caught since its crank (0..1), and the share of its level the ear keeps for the beds and for the engine (render/audio/rideEar.ts). */
export interface BedInput {
  accel?: number;
  climb?: number;
  air?: number;
  gust?: number;
  wet?: number;
  kind?: GroundKind;
  caught?: number;
  settle?: number;
  engineSettle?: number;
}

const NONE: Readonly<Record<Ground, number>> = { dirt: 0, road: 0, stone: 0, water: 0 };
export const SILENT_BED: BedTargets = {
  roll: 0, rollRate: RIDE_WHEELS.rate[0], rollHz: 1300, grounds: NONE, tyre: false, brush: 0, rumble: 0, wind: 0, windHz: RIDE_AIR.hz[0],
  engine: 0, engineHz: 22, engineOpen: 360, engineLoad: 0, engineLope: 0, gearWhine: 0, gearHz: 180,
  spectral: 0, spectralHz: 450,
};

/** How much of the wheels each ground gives (stone the hardest). */
const GRIT_LEVEL: Record<Ground, number> = { dirt: 0.9, road: 1, stone: 1.05, water: 0.95 };
/** The motor car's gears: the speeds each begins at (m/s). The engine's note climbs through one and falls as the next is taken. */
export const GEARS = [0, 4.5, 9, 13.5, 18.5].map((v) => (v * MOUNT_TRAVERSAL.gallop) / 18) as readonly number[]; // (set for a gallop of 18; round 55 scaled them to the mounts')

/** Gear index (0..3) at `speed`. */
export function gearAt(speed: number): number {
  let gear = 0;
  while (gear < GEARS.length - 2 && speed >= GEARS[gear + 1]!) gear++;
  return gear;
}

/** The engine's note at `speed`: 22 Hz idling, a rising firing rate through each gear, the shift dropping it back. */
export function engineNote(speed: number): number {
  if (speed < 0.3) return 22;
  const gear = gearAt(speed);
  const f = Math.min(1, Math.max(0, (speed - GEARS[gear]!) / (GEARS[gear + 1]! - GEARS[gear]!)));
  return 22 + 58 * (0.25 + 0.75 * f);
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** What each layer's gain, rate and band should be for `id` riding at `speed` over `ground` (nothing for no mount). */
export function bedTargets(id: MountId | null, speed: number, ground: Ground, o: BedInput = {}): BedTargets {
  if (!id) return SILENT_BED;
  const load = clamp01(speed / MOUNT_TRAVERSAL.gallop);
  const moving = clamp01((speed - 0.2) / 1.2);
  const tyre = id === 'automobile';
  const settle = o.settle ?? 1;
  const wet = ground === 'water' ? 0 : clamp01(o.wet ?? 0);
  const air = clamp01(Math.max(0, o.air ?? speed) / RIDE_AIR.full);
  const gust = clamp01(o.gust ?? 0.5);
  const feel = (ground === 'dirt' || ground === 'stone') && o.kind ? WHEEL_FEEL[o.kind] : undefined; // (a road is a road, and the shallows water)
  const hz = engineNote(speed);
  const gear = gearAt(speed);
  const accel = o.accel ?? 0;
  const throttle = tyre ? clamp01(Math.max(0.08, 0.28 + load * 0.45 + Math.max(-0.25, Math.min(0.45, accel * 0.08)) + Math.max(-0.15, Math.min(0.3, (o.climb ?? 0) * 2.5)))) : 0;
  const gearFactor = gear === 0 ? 1 : gear === 1 ? 0.6 : gear === 2 ? 0.3 : 0.15; // (a straight-cut gearbox whines in the low gears)
  return {
    roll: MOUNT_MIX.bedRoll * GRIT_LEVEL[ground] * (feel?.gain ?? 1) * (tyre ? 0.85 : 1) * (0.3 + 0.7 * load ** 0.8) * moving * settle,
    rollRate: (RIDE_WHEELS.rate[0] + (RIDE_WHEELS.rate[1] - RIDE_WHEELS.rate[0]) * clamp01(speed / MOUNT_TRAVERSAL.gallop)) * (tyre ? RIDE_WHEELS.tyre : 1),
    rollHz: Math.min(2000, RIDE_WHEELS.ceiling[ground] * (feel?.ceiling ?? 1) * (0.8 + 0.2 * load)),
    grounds: { ...NONE, [ground]: 1, ...(wet > 0 && { water: wet * RIDE_WHEELS.wet }) },
    tyre,
    brush: MOUNT_MIX.bedBrush * (feel?.brush ?? 0) * load ** 0.9 * moving * settle,
    rumble: MOUNT_MIX.bedRumble * (tyre ? 0.8 : 1) * load ** 0.9 * moving * settle,
    wind: MOUNT_MIX.bedWind * air * air * (0.6 + 0.8 * gust) * settle,
    windHz: RIDE_AIR.hz[0] + (RIDE_AIR.hz[1] - RIDE_AIR.hz[0]) * air,
    engine: tyre ? MOUNT_MIX.bedEngine * (0.55 + 0.25 * load + 0.2 * throttle) * (o.engineSettle ?? 1) * (o.caught ?? 1) : 0, // (the firings come faster with the speed: their own level rises with it)
    engineHz: hz,
    engineOpen: 300 + 700 * load + 420 * throttle,
    engineLoad: throttle,
    engineLope: tyre ? Math.max(0, 1 - speed / 1.4) : 0,
    gearWhine: tyre ? 0.03 * moving * gearFactor * clamp01((throttle - 0.45) / 0.4) : 0,
    gearHz: 155 + (hz - 22) * 4.4,
    spectral: id === 'chariot' ? MOUNT_MIX.bedSpectral * (0.55 + 0.45 * load) : 0,
    spectralHz: 450 + 950 * load,
  };
}

export interface MountBed {
  set(targets: BedTargets): void;
}

const TAU = 0.1; // seconds a layer takes to follow its target

export function createMountBed(e: AudioEngine, sampler?: Pick<Sampler, 'load' | 'buffer'>): MountBed {
  let apply: ((t: BedTargets) => void) | null = null;
  e.onStart((ctx) => {
    const sfx = e.sfx;
    if (!sfx) return;
    const master = ctx.createGain();
    master.gain.value = MOUNT_MIX.level; // round 61: the ride as a whole, one notch down
    master.connect(sfx);
    const filter = (type: BiquadFilterType, hz: number, q: number, gain = 0): BiquadFilterNode => {
      const f = ctx.createBiquadFilter();
      [f.type, f.frequency.value, f.Q.value, f.gain.value] = [type, hz, q, gain];
      return f;
    };
    const out = filter('highpass', 38, 0.7);
    out.connect(master);
    const layer = (): GainNode => {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(out);
      return g;
    };
    const osc = (type: OscillatorType, hz: number, into: AudioNode, gain: number): OscillatorNode => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      [o.type, o.frequency.value, g.gain.value] = [type, hz, gain];
      o.connect(g).connect(into);
      o.start();
      return o;
    };
    const lfo = (hz: number, depth: number, into: AudioParam): void => {
      const o = ctx.createOscillator();
      const d = ctx.createGain();
      [o.frequency.value, d.gain.value] = [hz, depth];
      o.connect(d).connect(into);
      o.start();
    };

    const wheels = ctx.createGain(); // both wheels, every ground
    const ceiling = filter('lowpass', 1300, 0.5);
    const roll = layer();
    wheels.connect(ceiling).connect(roll);
    const rumble = layer();
    wheels.connect(filter('lowpass', 170, 0.6)).connect(filter('peaking', 88, 1, 6)).connect(rumble);
    const sides = [-0.35, 0.35].map((at) => {
      const p = ctx.createStereoPanner();
      p.pan.value = at;
      p.connect(wheels);
      return p;
    });
    type Head = { src: AudioBufferSourceNode; gain: GainNode; drift: number };
    const heads = new Map<Ground, Head[]>();
    const draw = (ground: Ground): void => { // (a few hundredths of a second each: drawn ahead, one a task, a while after sound starts; or, if a ride is quicker, when it asks)
      if (heads.has(ground)) return;
      const [x] = soundOf(`wheel:${ground}`);
      const buffer = ctx.createBuffer(1, x.length, RIDE_TEXTURE.rate);
      buffer.copyToChannel(x, 0);
      heads.set(ground, sides.map((side, k) => {
        const src = ctx.createBufferSource();
        const gain = ctx.createGain();
        [src.buffer, src.loop, gain.gain.value] = [buffer, true, 0];
        src.connect(gain).connect(side);
        src.start(0, (k * 0.5 + 0.25 * Math.random()) * buffer.duration); // (the two wheels half a loop apart)
        return { src, gain, drift: k ? 1.017 : 1 };
      }));
    };
    const ahead = (): void => {
      const next = GROUNDS.find((g) => !heads.has(g));
      if (!next) return;
      draw(next);
      setTimeout(ahead, 60);
    };
    setTimeout(ahead, 400);

    // the recorded wheels, two heads of each a little apart in rate, as the grit's are
    const loops = new Map<string, Head[]>();
    const brush = layer();
    const brushed = [-0.4, 0.4].map((at) => {
      const p = ctx.createStereoPanner();
      p.pan.value = at;
      p.connect(brush);
      return p;
    });
    const loopOf = (file: string): Head[] | null => {
      const there = loops.get(file);
      if (there) return there;
      const buffer = sampler?.buffer(`amb/${file}`);
      if (!buffer) return null;
      const heads = (file === RIDE_LOOPS.brush ? brushed : sides).map((side, k): Head => {
        const [src, gain] = [ctx.createBufferSource(), ctx.createGain()];
        [src.buffer, src.loop, gain.gain.value] = [buffer, true, 0];
        src.connect(gain).connect(side);
        src.start(0, (k * 0.5 + 0.25 * Math.random()) * buffer.duration);
        return { src, gain, drift: k ? 1.023 : 1 };
      });
      loops.set(file, heads);
      return heads;
    };
    const asked = new Set<boolean>();
    /** The recordings a wagon (or the car, `tyre`) wants, asked for as it is first ridden. */
    const want = (tyre: boolean): void => {
      if (asked.has(tyre)) return;
      asked.add(tyre);
      const files = new Set([...Object.values(tyre ? RIDE_LOOPS.tyre : RIDE_LOOPS.wood), RIDE_LOOPS.brush, ...(tyre ? ENGINE_LOOPS.files.map(([f]) => f) : [])]);
      void sampler?.load([...files].map((f) => `amb/${f}`));
    };

    const wind = layer();
    const windBand = filter('bandpass', RIDE_AIR.hz[0], 0.6);
    const windSrc = noiseSource(ctx);
    windSrc.connect(filter('lowpass', 1600, 0.5)).connect(windBand).connect(wind);
    windSrc.start(0, Math.random() * 1.9);

    const engine = createCarEngine(ctx, out, (file) => sampler?.buffer(file) ?? null);

    const spectral = layer();
    const swell = ctx.createGain();
    swell.gain.value = 0.75;
    swell.connect(spectral);
    for (const [type, hz, gain] of [['sine', 55, 0.5], ['sine', 57.3, 0.5], ['triangle', 110, 0.18], ['sine', 82.5, 0.22]] as const) osc(type, hz, swell, gain);
    const breath = ctx.createGain();
    breath.gain.value = 0.6;
    const breathSrc = noiseSource(ctx);
    breathSrc.connect(filter('bandpass', 380, 0.6)).connect(breath).connect(swell);
    breathSrc.start(0, Math.random() * 1.9);
    const whistleBand = filter('bandpass', 450, 4);
    const whistle = ctx.createGain();
    whistle.gain.value = 0.3;
    lfo(0.31, 0.12, whistle.gain);
    const whistleSrc = noiseSource(ctx);
    whistleSrc.connect(whistleBand).connect(whistle).connect(swell);
    whistleSrc.start(0, Math.random() * 1.9);
    lfo(0.13, 0.22, swell.gain);

    apply = (t) => {
      const at = ctx.currentTime;
      const to = (p: AudioParam, v: number, tau = TAU): void => void p.setTargetAtTime(v, at, tau);
      if (t.roll > 0 || t.rumble > 0) for (const g of GROUNDS) if (t.grounds[g] > 0) draw(g);
      to(roll.gain, t.roll);
      to(rumble.gain, t.rumble);
      to(ceiling.frequency, t.rollHz, 0.25);
      if (t !== SILENT_BED) want(t.tyre);
      const files: Partial<Record<Ground, string>> = t.tyre ? RIDE_LOOPS.tyre : RIDE_LOOPS.wood;
      const share = new Map<string, number>(); // (stone and road share a recording)
      for (const g of GROUNDS) {
        const file = files[g];
        if (file && t.grounds[g] > 0 && loopOf(file)) share.set(file, (share.get(file) ?? 0) + t.grounds[g]);
      }
      if (t.brush > 0) loopOf(RIDE_LOOPS.brush);
      for (const [ground, pair] of heads) for (const h of pair) {
        to(h.gain.gain, (t.grounds[ground] ?? 0) * (files[ground] && loops.has(files[ground]) ? RIDE_LOOPS.grit : 1), 0.25);
        to(h.src.playbackRate, t.rollRate * h.drift, 0.2);
      }
      const [slow, fast] = RIDE_WHEELS.rate;
      const rate = RIDE_LOOPS.rate[0] + (RIDE_LOOPS.rate[1] - RIDE_LOOPS.rate[0]) * clamp01((t.rollRate - slow) / (fast - slow));
      for (const [file, pair] of loops) for (const h of pair) {
        to(h.gain.gain, file === RIDE_LOOPS.brush ? 1 : RIDE_LOOPS.level * (share.get(file) ?? 0), 0.25);
        to(h.src.playbackRate, rate * h.drift, 0.2);
      }
      to(brush.gain, t.brush, 0.3);
      to(wind.gain, t.wind, 0.35);
      to(windBand.frequency, t.windHz, 0.4);
      engine(t);
      to(spectral.gain, t.spectral, 0.4);
      to(whistleBand.frequency, t.spectralHz, 0.5);
    };
  });
  return { set: (t) => apply?.(t) };
}
