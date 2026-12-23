/**
 * How a pool of fire burns (2026-12-22), a spilt flask's oil or what a horror's flame leaves where it stood: where its flames stand, and how tall each is at an
 * age. It runs out from its middle, burns over the whole of what it hurts, and dies from its edge inward as it is spent. Laid once for each pool by its own
 * number. Pure (render/poolFire.ts draws it).
 */

import { FLASK } from '../data/fxTuning';
import type { FlameForm } from './flames';

export interface PoolFlame {
  x: number; // metres from the pool's middle
  z: number;
  out: number; // 0 in the middle, 1 at the rim
  height: number; // metres, burning whole
  own: number; // a number of its own, 0..1
  form: FlameForm;
  lit: number; // seconds after the landing at which the oil reaches it
  spent: number; // seconds before the pool's end at which it begins to go out
}

const TURN = 2.39996; // the angle seeds lie by in a sunflower: no two of them in a row, and no spot left bare
const share = (n: number): number => n - Math.floor(n);
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** A noise along a line, 0..1, without a step. */
const along = (x: number): number => {
  const i = Math.floor(x);
  const at = (n: number): number => share(Math.sin(n * 127.1 + 311.7) * 43758.5453);
  return at(i) + (at(i + 1) - at(i)) * smooth(0, 1, x - i);
};

export function poolFlames(radius: number, seed: number): PoolFlame[] {
  const p = FLASK.pool;
  const n = Math.max(5, Math.round(Math.PI * Math.min(radius, p.whole) ** 2 * p.perM2));
  const grown = Math.max(1, radius / p.whole) ** 0.85;
  return Array.from({ length: n }, (_, k) => {
    const own = share(seed * 7.31 + k * 0.618034);
    const out = Math.min(1, Math.sqrt((k + 0.5) / n) * (0.97 + 0.06 * (own - 0.5)));
    const a = k * TURN + seed * Math.PI * 2;
    const d = out * radius * 0.95; // (a flame is as wide as a hand: its foot stays within the oil)
    const [low, tall] = p.tall;
    return {
      x: Math.sin(a) * d, z: Math.cos(a) * d, out, own,
      height: (tall + (low - tall) * out) * grown * (0.78 + 0.44 * share(own * 13.7)),
      form: out < 0.45 ? 'hearth' : 'torch',
      lit: out * p.runs,
      spent: p.dies * (0.3 + 0.7 * out),
    };
  });
}

/** A flame of the pool `age` seconds after the landing with `left` to its end: how tall, and how hot. */
export function flameNow(f: PoolFlame, age: number, left: number): { height: number; gain: number } {
  const up = smooth(0, FLASK.pool.grows, age - f.lit);
  const down = smooth(0, 1, left / f.spent);
  const sway = 0.86 + 0.28 * along(age * 2.3 + f.own * 97);
  return { height: up > 0 && left > 0 ? f.height * (0.3 + 0.7 * up) * down * sway : 0, gain: (0.55 + 0.45 * down) * (0.6 + 0.4 * up) };
}
