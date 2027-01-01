/**
 * How a great adversary stands, goes and strikes, as it is drawn (2026-12-31, the author: "Every part of the boss should have collision, so the investigator can't
 * clip through"; docs/BOSS_SOLID.md). Its hurt shape (data/hurt/shape.ts) has its clips as they were made, and of its standing and its walk one pose
 * each: a blade needs no more. What stands in the investigator's way has to be where he sees it: each foot where it is in its stride, a hem trailing behind, a
 * coat swung out, a hand held as its life has it (docs/BOSS_MOTION.md). So its standing loop, the loops of its going, one for each way it goes, and every
 * blow and stagger are taken from the body as the picture plays it, and lie here: the same capsules as its hurt shape's, in the same order and the same frame. Written by
 * tools/creatures/solid_bake.mjs, read by systems/solidPose.ts. Pure: no Three.js.
 */

import { unpackValues } from '../hurt/pack';
import type { HurtClip, HurtShape } from '../hurt/shape';

/** The bake's version: raised when what it writes changes. */
export const LOOPS_BAKE = 4;

/** The ways a body goes, by how far its way is off the way it faces. */
export const WAYS = ['ahead', 'left', 'back', 'right'] as const;
export type Way = (typeof WAYS)[number];

export interface LoopData {
  id: string;
  v: number; // the bake's own version
  hash: string; // of the `.s7m` it was made from
  from: string; // and of all else it was made from: its life (data/motion), its blows, how fast it goes each way
  q: number; // metres a step
  beats: number; // the points a loop is read at, its own frames
  mids: readonly number[]; // the middle of each foot's line over the ground, to its left and ahead: metres, two numbers a foot
  stoop: Readonly<Record<string, readonly [down: number, up: number]>>; // seconds it takes into its stoop and out of it, by its fight's phase
  goes: Readonly<Record<string, readonly [per: number, first: number, speed: number]>>; // of each loop: metres of ground to a turn of it (less than nothing: it goes round backwards), where in it it sets off from standing, and the speed it was taken at (the model's own size). Of `stand`: the frames it takes, by the clock. Of `roundL` and `roundR`: radians a second
  clips: Readonly<Record<string, readonly [beats: number, at: number]>>; // (a capsule with no keys in a later phase's clip stands there as in that clip of the phase before) `stand`, the ways it goes (`ahead`...), and its moves by their names, these in the move's own frames; `roundL` and `roundR`, how far its ends are from where they stand as it comes round to its left and to its right; from a later phase on, `@1`
  size: number;
  data: string;
}

export interface Loop extends HurtClip { per: number; first: number; speed: number }

/** A body's loops, as its hurt shape is read: the same parts, other clips. */
export interface Loops {
  shape: HurtShape; // what data/hurt/shape.ts `capsulesAt` poses by
  beats: number;
  mids: readonly number[];
  stoop: LoopData['stoop'];
  loops: ReadonlyMap<string, Loop>;
}

/** The clip of the phase before `name`'s that it stood by till then. */
function phaseBefore(loops: ReadonlyMap<string, Loop>, name: string): Loop | undefined {
  const [clip, phase] = name.split('@');
  for (let p = Number(phase ?? 0) - 1; p >= 0; p--) {
    const l = loops.get(p ? `${clip}@${p}` : clip);
    if (l) return l;
  }
  return undefined;
}

/** Reads a body's loops for the hurt shape `s` of the same model. */
export function readLoops(d: LoopData, s: HurtShape): Loops {
  const values = unpackValues(d.data, d.size);
  const loops = new Map<string, Loop>();
  for (const [name, [frames, start]] of Object.entries(d.clips)) {
    const at = new Int32Array(s.radius.length);
    const before = phaseBefore(loops, name);
    let o = start;
    for (let c = 0; c < at.length; c++) {
      at[c] = values[o] || !before ? o : before.at[c];
      o += 1 + values[o] * 7;
    }
    const [per, first, speed] = d.goes[name] ?? [0, 0, 0];
    loops.set(name, { frames, hit0: -1, hit1: -1, at, per, first, speed });
  }
  return { shape: { ...s, q: d.q, sub: 1, values, clips: loops }, beats: d.beats, mids: d.mids, stoop: d.stoop, loops };
}
