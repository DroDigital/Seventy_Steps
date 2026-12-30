/**
 * The lantern's combustion, worked (2026-12-28; data/lanternFire.ts, docs/LANTERN.md "The flame"). Till now the flame was a drawn teardrop swayed by sines, its light three other
 * sines and its halo a fourth, and none of them knew of the lantern's swing, of wind or rain, or of one another. Here one fire is worked, step by step:
 *  - its body is a column of hot gas climbing from the wick, known at ten heights. What a jolt or a gust does to it at its foot is carried up it at the speed it climbs,
 *    so it whips and trails; hot gas is light, so in a lantern hurried ahead it leans ahead, as a candle in a carriage does;
 *  - it burns by a balance of oil and air that a jolt upsets: robbed, it ducks, and flares up after, past where it stood, before it settles;
 *  - it puffs, ten times a second, a bulge that starts at the foot and grows as it climbs; softly when it is quiet, raggedly when it is stirred;
 *  - when it is put out the wick glows on a while and gives off a thread of smoke.
 * How strong its light is and where the light comes from are read off that body. All in the lantern's own frame, from the top of the wick up. Pure: no Three.js, no clock but the
 * seconds it is told, so that the same steps make the same fire (the tests).
 */
import { LANTERN_FIRE as F, OIL_FIRES, type OilFire } from '../data/lanternFire';

const N = F.nodes;

/** What happens to the lantern in a step. */
export interface FireWeather {
  ax: number; // m/s² the lantern is hurried at, in its own frame (x its left, z ahead), its weight told apart: what a thing hung in it would feel the other way
  az: number;
  jolt: number; // ...and how hard in all, m/s²
  air: number; // m/s of the air streaming past it: how fast it is carried, and the wind
  wx?: number; // ...and where to, in its own frame
  wz?: number;
  rain: number; // 0..1 on its hood
  gain: number; // 0..1, how much it is let burn: the mind that holds it, the hood over it
  oil?: OilFire;
}

export interface LanternFire {
  /** How far the flame has gone from the line over its wick at each height, and how fast it goes: x, z, x, z... */
  readonly lean: Float32Array;
  readonly slip: Float32Array;
  /** How broad it is there, of its own breadth. */
  readonly swell: Float32Array;
  /** How hotly it burns: 1 quietly, 0 out, more as it flares. And how that is changing. */
  heat: number;
  rush: number;
  stir: number; // 0..1
  /** Metres it stands now; its breadth, of its own; the strength of its light (1 burning quietly). */
  tall: number;
  wide: number;
  light: number;
  /** ...and as it falls on what is round about: the same, its quickest flicker lost. */
  cast: number;
  /** 0..1: how much it smokes, and how the wick glows, when the flame has gone from it or is low. */
  smoke: number;
  ember: number;
  /** Metres over the wick, and aside: the middle of its light, and its tip. */
  readonly middle: [number, number, number];
  readonly tip: [number, number, number];
  puffs: number; // where in its puffing it is, radians
  time: number;
  out: number; // seconds since it was last seen to burn
}

export function newLanternFire(seed = 0): LanternFire {
  return {
    lean: new Float32Array(N * 2), slip: new Float32Array(N * 2), swell: new Float32Array(N).fill(1),
    heat: 1, rush: 0, stir: 0, tall: F.tall, wide: 1, light: 1, cast: 1, smoke: 0, ember: 1,
    middle: [0, F.tall * 0.42, 0], tip: [0, F.tall, 0], puffs: 0, time: seed, out: 0,
  };
}

const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (n: number): number => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** A wander without a beat, -1..1, that changes `t` once in a unit. */
export function wander(t: number, row: number): number {
  const i = Math.floor(t), u = t - i, k = u * u * (3 - 2 * u);
  return (hash(i + row * 57.31) * (1 - k) + hash(i + 1 + row * 57.31) * k) * 2 - 1;
}

/** Half the room the globe leaves the flame at `y` metres over the wick. (The glass is widest a little over the wick, and drawn in to the chimney's mouth.) */
export const roomAt = (y: number): number => (y < 0.012 ? 0.04 : Math.max(0.021, 0.04 - 0.5 * (y - 0.012)));

/** The sea has hold of it: it gives no more light than that leaves it, and from this moment, where a gust or a mind that fails would let it sink in its own time. */
export function quench(f: LanternFire, most: number): void {
  f.heat = Math.min(f.heat, most);
  f.light = Math.min(f.light, most);
  f.cast = Math.min(f.cast, most);
}

/** The fire `dt` seconds on, in what `w` does to it. */
export function stepFire(f: LanternFire, w: FireWeather, dt: number): void {
  if (!(dt > 0)) return;
  const span = Math.min(dt, F.settle);
  const n = Math.max(1, Math.ceil(span / F.step));
  const h = span / n;
  const oil = w.oil ?? OIL_FIRES.plain;
  const feels = oil.stirs;
  const [airFrom, airMost, airStirs] = F.air, [joltFrom, joltMost, joltStirs] = F.jolt;
  const stirred = clamp((smooth(airFrom, airMost, w.air) * airStirs + smooth(joltFrom, joltMost, w.jolt) * joltStirs + w.rain * F.rain + (w.gain > 0.02 ? 0.25 * (1 - w.gain) : 0)) * feels);
  const jolted = smooth(joltFrom, joltMost, w.jolt);
  const [wx, wz] = [(w.wx ?? 0) * F.blown * feels, (w.wz ?? 0) * F.blown * feels];
  for (let i = 0; i < n; i++) {
    f.time += h;
    const t = f.time;
    f.stir += (stirred - f.stir) * Math.min(1, h * (stirred > f.stir ? F.stirs[0] : F.stirs[1]));
    const gusty = 0.6 * wander(t * 3.1, 1) + 0.4 * wander(t * 7.7, 2);
    const slow = 0.7 * wander(t * 0.62, 3) + 0.3 * wander(t * 1.9, 4);
    const blows = 0.55 + 0.45 * wander(t * 2.7, 12); // (the draught comes in puffs)
    const ducks = smooth(0.62, 0.95, wander(t * F.duck[1], 5)) * F.duck[0] * (1 - f.stir) * feels; // (a breath of air, at rest)
    const wants = w.gain <= 0 ? 0 : w.gain * (1 + F.calm * slow - ducks + f.stir * F.gust * gusty) * (1 - F.robbed * jolted * feels);
    // What it burns swings about what it is given. It is never relit from nothing at once, nor burns less than not at all.
    f.rush += (F.beat * F.beat * (wants - f.heat) - 2 * F.zeta * F.beat * f.rush) * h;
    f.heat += f.rush * h;
    if (f.heat < 0) (f.heat = 0, f.rush = Math.max(0, f.rush));
    if (f.heat > 1.5) (f.heat = 1.5, f.rush = Math.min(0, f.rush));
    const tall = F.tall * oil.tall * (F.least + (1 - F.least) * f.heat);
    f.tall = tall;
    f.puffs += 2 * Math.PI * F.puffs * oil.puffs * (1 + 0.25 * wander(t * 2.3, 6)) * h;
    const puff = (F.puff[0] + (F.puff[1] - F.puff[0]) * f.stir) * Math.sin(f.puffs) + 0.5 * f.stir * wander(t * 17, 7) * F.puff[1];
    f.swell[0] = 1 + puff;
    // Up the column, from its tip down, so that each height takes what was under it a step ago.
    for (let k = N - 1; k > 0; k--) {
      const up = k / (N - 1);
      const climbs = Math.min(1, ((F.rise[0] + (F.rise[1] - F.rise[0]) * Math.sqrt(up)) / Math.max(tall, 0.008)) * (N - 1) * h);
      const [x, z, bx, bz] = [k * 2, k * 2 + 1, k * 2 - 2, k * 2 - 1];
      const [calm, rough] = [F.drifts * (1 - f.stir) * up, f.stir * 6.5 * up];
      f.slip[x] += (f.slip[bx] - f.slip[x]) * climbs + (F.pull * w.ax + wx * blows * up + calm * wander(t * 1.3 - up * 0.7, 8) + rough * wander(t * 9.1 - up * 1.6, 9) - F.drag * f.slip[x]) * h;
      f.slip[z] += (f.slip[bz] - f.slip[z]) * climbs + (F.pull * w.az + wz * blows * up + calm * wander(t * 1.1 - up * 0.7, 10) + rough * wander(t * 8.3 - up * 1.6, 11) - F.drag * f.slip[z]) * h;
      f.lean[x] += (f.lean[bx] - f.lean[x]) * climbs + f.slip[x] * h;
      f.lean[z] += (f.lean[bz] - f.lean[z]) * climbs + f.slip[z] * h;
      f.swell[k] += (f.swell[k - 1] - f.swell[k]) * climbs;
      // The glass holds it: softly, the nearer the harder.
      const room = roomAt(up * tall) * F.glass, gone = Math.hypot(f.lean[x], f.lean[z]);
      if (gone > room * 0.5) {
        const held = (room * 0.5 + room * 0.5 * Math.tanh((gone - room * 0.5) / (room * 0.5))) / gone;
        f.lean[x] *= held;
        f.lean[z] *= held;
        f.slip[x] *= 0.9;
        f.slip[z] *= 0.9;
      }
    }
    const lit = f.heat > 0.06;
    f.out = lit ? 0 : f.out + h;
    f.ember += ((lit ? 1 : 0) - f.ember) * Math.min(1, h * (lit ? 8 : 1 / F.ember));
    const over = smooth(F.smokes[0], F.smokes[1], f.heat + 0.25 * f.stir * gusty);
    const wisp = lit ? 0 : Math.max(0, 1 - f.out / F.wisp);
    f.smoke += (Math.max(over, wisp, lit ? oil.smoke * clamp(f.heat) : 0) - f.smoke) * Math.min(1, h * 6);
  }
  let broad = 0;
  for (let k = 0; k < N; k++) broad += f.swell[k];
  f.wide = oil.wide * (0.55 + 0.45 * Math.min(1, f.heat / 0.8));
  f.light = f.heat <= 0.03 ? f.heat * 0.4 : Math.pow(f.heat, 1.15) * (0.55 + 0.45 * (broad / N)) * oil.light;
  const level = Math.min(1, w.gain) * oil.light;
  f.cast += (Math.max(0, level + (f.light - level) * F.throws[0]) - f.cast) * (1 - Math.exp(-span * F.throws[1]));
  const mid = (N - 1) * 0.42, a = Math.floor(mid), k = mid - a;
  f.middle[0] = f.lean[a * 2] + (f.lean[a * 2 + 2] - f.lean[a * 2]) * k;
  f.middle[1] = f.tall * 0.42;
  f.middle[2] = f.lean[a * 2 + 1] + (f.lean[a * 2 + 3] - f.lean[a * 2 + 1]) * k;
  f.tip[0] = f.lean[N * 2 - 2];
  f.tip[1] = f.tall;
  f.tip[2] = f.lean[N * 2 - 1];
}
