/**
 * A body that burns (2026-12-23): the Alchemist's, who took the torch, went in a stream of bright specks; it is alight now in the flames every fire of the game is
 * drawn with (render/looseFires.ts). They take at his feet and run up him; the tall ones stand behind him, so that he is dark within the fire, and only licks of it
 * before him, at his edges and his feet; and they come down with him as he goes (`left`: how much of the body there still is), or they would stand in the air where
 * nobody is. Where they stand on a body and how tall each is, laid once for each by its own number: pure. `burnBody` stands them on one as it lies in the picture.
 * What is left burns on where it fell as a small pool of fire (render/poolFire.ts `heap`). Render only.
 */

import { BODY_FIRE } from '../data/fxTuning';
import type { V3 } from '../core/geom';
import type { FlameHue } from './flameRamp';
import type { FlameForm } from './flames';
import { kindle, standFire } from './looseFires';

export interface BodyFlame {
  up: number; // how far up the body it stands, a share of its height
  side: number; // and how far to its side: 1, half its breadth to the right as it is seen
  front: number; // before the body as it is seen (over 0), or behind it
  height: number; // how tall it burns, a share of the body's height
  form: FlameForm;
  own: number; // a number of its own, 0..1
}

const share = (n: number): number => n - Math.floor(n);
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function bodyFlames(seed: number): BodyFlame[] {
  const { great, licks: n, tall } = BODY_FIRE;
  const own = (k: number): number => share(seed * 7.31 + k * 0.618034);
  const behind = great.map(([side, height], k): BodyFlame => ({ up: 0.02 * k, side, front: -1, height: height * (0.94 + 0.12 * own(k)), form: k ? 'torch' : 'hearth', own: own(k) }));
  const about = Array.from({ length: n }, (_, k): BodyFlame => {
    const o = own(k + great.length);
    const up = ((k + 0.5 * o) / n) * 0.72;
    const edge = (k % 2 ? 1 : -1) * (0.55 + 0.4 * share(o * 5.3)) * (1 - 0.25 * up); // (his edges, one side and the other: never over his face)
    return { up, side: up < 0.16 ? edge * 0.6 : edge, front: up < 0.16 || k % 4 < 2 ? 1 : -1, height: (tall[1] + (tall[0] - tall[1]) * up) * (0.86 + 0.28 * share(o * 13.7)), form: 'torch', own: o };
  });
  return [...behind, ...about];
}

/** A flame of it `t` (0..1) of the way through the burning, `left` (1..0) of the body still there: how far up it stands, and how tall, both shares of the body's height. */
export function bodyFlameNow(f: BodyFlame, t: number, left: number): { up: number; height: number } {
  const { climbs, takes, low, sinks } = BODY_FIRE;
  const lit = f.up * climbs;
  const grown = t <= lit ? 0 : smooth(lit, lit + takes, t) * (1 - smooth(1 - sinks, 1, t));
  return { up: f.up * left, height: f.height * grown * (low + (1 - low) * left) };
}

/**
 * The fire on a body at `at` (its feet), `height` by `breadth` metres as it is painted, `t` of the way through its burning with `left` of it still there, in the
 * next picture; `right` the view's, level. `key` is whose it is: its light goes by that until `quench`.
 */
export function burnBody(key: string, flames: readonly BodyFlame[], at: V3, height: number, breadth: number, right: { x: number; z: number }, t: number, left: number, hue: FlameHue = 'warm'): void {
  let alight = 0;
  for (const f of flames) {
    const now = bodyFlameNow(f, t, left);
    if (now.height < 0.04) continue;
    alight += now.height / f.height / flames.length;
    const [side, front] = [f.side * breadth * 0.5, f.front * (0.08 + 0.06 * f.own) * breadth];
    standFire(at.x + right.x * side - right.z * front, at.y + now.up * height - 0.03, at.z + right.z * side + right.x * front, now.height * height, { own: f.own, gain: 1.1, hue, form: f.form, full: f.height * height });
  }
  const { power, halo } = BODY_FIRE.light;
  kindle(key, { x: at.x, y: at.y + height * (0.2 + 0.4 * left), z: at.z, kind: 'fire', flame: 0, halo: halo * Math.sqrt(height), haloGain: 0.4 * alight, power: power * Math.min(1, alight * 1.2), hue });
}

/** Its light out. */
export const quench = (key: string): void => kindle(key, null);
