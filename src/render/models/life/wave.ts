/**
 * What is never still of itself (docs/BOSS_MOTION.md): a tentacle, a tail, a frill, the lobes of a mass, stirred by a slow wave that runs
 * down it from its root, each joint a little after the one above, never the same twice. Pure numbers, no Three.js.
 */

import type { MotionWave } from '../../../data/motion/motionTypes';
import type { CreatureModel } from '../modelFormat';
import { drift } from './drift';
import type { Lay } from './stand';

const DEG = Math.PI / 180;

interface Joint {
  bone: number;
  depth: number; // how far down its chain
  chain: number; // which of them, for a beat of its own
  main: readonly [number, number, number]; // the axes it bends about: across its length, both ways
  other: readonly [number, number, number];
}

export interface Wave { spec: MotionWave; joints: readonly Joint[] }

const unit = (v: readonly [number, number, number]): [number, number, number] => {
  const n = 1 / (Math.hypot(...v) || 1);
  return [v[0] * n, v[1] * n, v[2] * n];
};
const cross = (a: readonly [number, number, number], b: readonly [number, number, number]): [number, number, number] =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function wavesOf(model: CreatureModel, specs: readonly MotionWave[], except: ReadonlySet<number>): Wave[] {
  return specs.map((spec) => {
    const [depth, chain] = [new Int16Array(model.bones.length).fill(-1), new Int16Array(model.bones.length)];
    const joints: Joint[] = [];
    let chains = 0;
    model.bones.forEach((b, i) => {
      if (except.has(i) || !spec.bones.test(b.name)) return;
      const on = b.parent >= 0 && depth[b.parent] >= 0;
      depth[i] = on ? depth[b.parent] + 1 : 0;
      chain[i] = on ? chain[b.parent] : chains++;
      const child = model.bones.find((c) => c.parent === i);
      const up = b.parent >= 0 ? model.bones[b.parent].at : ([0, 0, 0] as const);
      const along = unit(child ? [child.at[0] - b.at[0], child.at[1] - b.at[1], child.at[2] - b.at[2]] : [b.at[0] - up[0], b.at[1] - up[1], b.at[2] - up[2]]);
      const main = unit(cross(along, Math.abs(along[1]) > 0.6 ? [0, 0, 1] : [0, 1, 0]));
      const other = unit(cross(along, main));
      // what lies level sweeps from side to side first, and what stands or hangs, to and fro
      joints.push({ bone: i, depth: depth[i], chain: chain[i], main: Math.abs(along[1]) > 0.6 ? main : other, other: Math.abs(along[1]) > 0.6 ? other : main });
    });
    return { spec, joints };
  });
}

/** `t`: its own clock, seconds; `strike`: how near it is to a blow's own frames (1 in them). */
export function layWaves(lay: Lay, waves: readonly Wave[], t: number, amount: number, strike: number, root: number): void {
  for (const { spec, joints } of waves) {
    const much = amount * (1 - strike * (1 - (spec.still ?? 0))) * spec.deg * DEG;
    if (much <= 1e-5) continue;
    const every = spec.every * root;
    const [first, second] = spec.axes ?? [1, 0.55];
    for (const j of joints) {
      const beat = j.chain * 2.399;
      const a = 2 * Math.PI * (t / every - spec.late * j.depth) + beat;
      const b = 2 * Math.PI * (t / (every * 1.37) - spec.late * 1.15 * j.depth) + beat * 1.7;
      const swell = much * (spec.deeper ?? 1) ** j.depth * (0.78 + 0.22 * drift((t * 2.1) / every, j.chain));
      const [u, v] = [first * Math.sin(a) * swell, second * Math.sin(b) * swell];
      for (let c = 0; c < 3; c++) lay.bend[j.bone * 3 + c] += u * j.main[c] + v * j.other[c];
    }
  }
}
