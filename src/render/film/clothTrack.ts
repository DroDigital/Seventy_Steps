/**
 * How the films' cloth was laid ahead of time (2026-12-27; made by tools/film_lay.mjs, brought by laid.ts, worn by filmCloth.ts): for every stretch of a scene in which somebody is seen, how far each
 * point of a net was from its rest, a few times a second, in the frame of the joint it is told from. A cloth falls into few shapes: a stretch is their middle and some shapes to be added
 * to it, and each moment only says how much of each. Render only.
 */

import type { Laying } from './filmCloth';

/** Moments laid down in a second. */
export const KEYS = 15;

/** One stretch, of one net, on one of a scene's people. */
export interface Take {
  who: string; // as the scene's cast has them (filmCast.ts)
  net: string;
  from: number; // seconds into the scene
  count: number; // of moments
  middle: Float32Array;
  shapes: Int8Array | Float32Array; // one after the other, each as long as the middle
  size: Float32Array; // of each of them
  shares: Int16Array | Float32Array; // of each moment's: one for each shape
  /** How the arm lay in it now and then (tests/filmLaid.test.ts), or under a blanket the trunk and a thigh: what was laid for another pose must be laid anew. */
  pose?: readonly (readonly number[])[];
}

const scenes = new Map<string, readonly Take[]>();
export const giveTakes = (scene: string, takes: readonly Take[]): void => void scenes.set(scene, takes);
export const takesOf = (scene: string): readonly Take[] => scenes.get(scene) ?? [];

const BEGUN = 1e-3; // seconds
/** How a scene's cloth lies `t` seconds into it, on whom of its people. Of two stretches that are laid there it is as in the one that has begun last: the other runs on a little past its end, and so
 * past a cut, where it would be worn for a picture or two by somebody who stands quite otherwise by now. */
export function laidAt(scene: string, t: number): (who: string) => Laying | null {
  const takes = takesOf(scene);
  const begun = (k: Take): number => (k.from <= t + BEGUN ? k.from : -Infinity);
  return (who) => {
    const its = takes.filter((k) => k.who === who && t > k.from - 1 / KEYS && t < k.from + k.count / KEYS).sort((a, b) => (begun(b) === begun(a) ? 0 : begun(b) - begun(a)));
    if (!its.length) return null;
    return (name, out) => {
      const take = its.find((k) => k.net === name && k.middle.length === out.length);
      if (!take) return false;
      layTake(take, t, out);
      return true;
    };
  };
}

const LEAST = 1e-7; // metres to one step of a shape: less of it is not seen, and there are many
/** How far each point of a net was from its rest `t` seconds into the scene, into `out`. */
export function layTake({ from, count, middle, shapes, size, shares }: Take, t: number, out: Float32Array): void {
  const at = Math.min(count - 1, Math.max(0, (t - from) * KEYS));
  const n = Math.min(Math.max(0, count - 2), Math.floor(at));
  const k = count > 1 ? at - n : 0;
  const [k2, k3] = [k * k, k * k * k];
  const by = [-0.5 * k3 + k2 - 0.5 * k, 1.5 * k3 - 2.5 * k2 + 1, -1.5 * k3 + 2 * k2 + 0.5 * k, 0.5 * k3 - 0.5 * k2]; // (through the four moments about it, so its speed never breaks)
  const key = by.map((_, i) => Math.min(count - 1, Math.max(0, n - 1 + i)));
  out.set(middle);
  const [parts, long] = [size.length, middle.length];
  for (let p = 0; p < parts; p++) {
    let much = 0;
    for (let i = 0; i < 4; i++) much += by[i] * shares[key[i] * parts + p];
    much *= size[p];
    if (Math.abs(much) < LEAST) continue;
    const o = p * long;
    for (let i = 0; i < long; i++) out[i] += much * shapes[o + i];
  }
}
