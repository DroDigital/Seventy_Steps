/**
 * How a body carries itself under what ails it (2027-01-02, docs/AFFLICTION_LOOKS.md §3; the numbers: data/ailLook.ts `AIL_CARRY`): one that freezes is drawn in upon itself and shivers by fits, its teeth chatter; one that is poisoned
 * stoops and heaves as the poison bites; one that bleeds lists to one side and sinks a little with each beat; one that burns writhes and beats at itself; one out of its mind hangs its head aside, and is jerked about. It is as much as there is of each to be seen, and is laid over whatever it
 * does: on a creature as a blow is, through its skeleton, its feet where they stand (models/modelStruck.ts `layStruck`); on the investigator with what his body's springs do (struckBody.ts). Pure: no Three.js, and nothing of the simulation is changed by it.
 */

import { AIL_CARRY } from '../../data/ailLook';
import type { AilShares } from '../ailShown';
import type { CreatureModel } from '../models/modelFormat';
import type { Frame_, Struck } from '../models/modelStruck';

/** How each part is turned from where its pose has it, radians about the axes of the body's own frame (+x bows it forward and swings an arm back, +y turns it to its left, +z lays it over to its right); `hips` is carried, in a man's metres. */
export interface Carriage {
  hips: [number, number, number];
  waist: [number, number, number];
  ribs: [number, number, number];
  head: [number, number, number];
  arms: [right: [number, number, number], left: [number, number, number]];
  jaw: number; // how far it hangs open
  clutch: number; // how hard the left hand is held to the belly or the side
}
export const newCarriage = (): Carriage => ({ hips: [0, 0, 0], waist: [0, 0, 0], ribs: [0, 0, 0], head: [0, 0, 0], arms: [[0, 0, 0], [0, 0, 0]], jaw: 0, clutch: 0 });

const TURN = Math.PI * 2;
const wave = (t: number, hz: number, at: number): number => Math.sin(TURN * (t * hz + at));
/** A tremor: two beats that never quite fall together. `at`: which part of the body it is, for no two shake alike. */
const shakes = (t: number, hz: number, at: number): number => 0.65 * wave(t, hz, at) + 0.35 * wave(t, hz * 1.47, at * 2.3);
/** 0..1: how far a fit of it has the body now. */
const fit = (t: number, seed: number): number => Math.min(1, Math.max(0, 0.55 + 0.45 * wave(t, 0.31, seed) + 0.3 * wave(t, 0.83, seed * 3.1)));

/** What `s` makes of it at `t` seconds, for the body of `seed` (0..1): `slow` times slower and by less, the greater it is. */
export function carriageOf(s: Readonly<AilShares>, t: number, seed: number, out: Carriage, slow = 1): Carriage {
  const { frost, poison, bleed, burn, delirium } = AIL_CARRY;
  for (const v of [out.hips, out.waist, out.ribs, out.head, ...out.arms]) v.fill(0);
  out.jaw = out.clutch = 0;
  const at = t / slow;
  const k = slow ** -0.5;
  const put = (v: [number, number, number], x: number, y = 0, z = 0): void => {
    v[0] += x * k;
    v[1] += y * k;
    v[2] += z * k;
  };
  if (s.frost > 0) {
    const f = s.frost ** frost.late;
    const shake = f * fit(at, seed) * frost.shake;
    put(out.waist, frost.bow * 0.4 * f + shake * shakes(at, frost.hz, 0), shake * 0.7 * shakes(at, frost.hz, 0.37));
    put(out.ribs, frost.bow * 0.6 * f + shake * shakes(at, frost.hz, 0.21), shake * shakes(at, frost.hz, 0.58), shake * 0.6 * shakes(at, frost.hz, 0.8));
    put(out.head, frost.bow * 0.5 * f + shake * 1.2 * shakes(at, frost.hz, 0.45), shake * 1.4 * shakes(at, frost.hz, 0.11));
    for (const i of [0, 1] as const) put(out.arms[i], -frost.arms * 0.5 * f + shake * 1.5 * shakes(at, frost.hz, 0.3 + i * 0.41), 0, (i ? 1 : -1) * -frost.arms * f + shake * shakes(at, frost.hz, 0.7 + i * 0.23));
    out.jaw += shake * frost.teeth * (0.5 + 0.5 * wave(at, frost.hz * 0.8, 0));
  }
  if (s.poison > 0) {
    const p = s.poison;
    const since = s.body.swell / poison.heaves; // (the boils fill from one hurt to the next, and it heaves as they burst)
    const heave = s.body.swell > 0 && since < 1 ? p * Math.sin(Math.PI * since ** 0.7) ** 2 : 0;
    put(out.waist, poison.bow * 0.45 * p + poison.heave * 0.45 * heave, 0, poison.sway * p * wave(at, 0.37, seed));
    put(out.ribs, poison.bow * 0.55 * p + poison.heave * 0.55 * heave, 0, poison.sway * p * wave(at, 0.37, seed - 0.12));
    put(out.head, poison.bow * 0.4 * p + poison.heave * 0.9 * heave, 0, poison.sway * 1.3 * p * wave(at, 0.37, seed - 0.24));
    put(out.hips, poison.sway * 0.25 * p * wave(at, 0.37, seed + 0.1), -poison.drop * heave);
    for (const i of [0, 1] as const) put(out.arms[i], -poison.heave * 0.5 * heave);
    out.jaw += poison.gapes * (0.35 * p + heave);
    out.clutch = Math.max(out.clutch, p * (0.55 + 0.45 * heave));
  }
  if (s.bleed > 0) {
    const b = s.bleed;
    const beat = b * s.body.beat;
    put(out.waist, bleed.bow * 0.5 * b + bleed.beat * beat, 0, -bleed.list * b);
    put(out.ribs, bleed.bow * 0.5 * b + bleed.beat * beat, bleed.sway * b * wave(at, 0.23, seed), -bleed.list * b + bleed.sway * b * wave(at, 0.29, seed + 0.3));
    put(out.head, bleed.bow * b - bleed.beat * beat, 0, bleed.list * 0.8 * b + bleed.sway * b * wave(at, 0.29, seed + 0.15));
    put(out.hips, 0, -bleed.drop * beat);
    out.clutch = Math.max(out.clutch, b);
  }
  if (s.burn > 0) {
    const u = s.burn ** 0.8;
    const writhes = (hz: number, a: number): number => u * (0.7 * wave(at, hz, seed + a) + 0.3 * wave(at, hz * 1.9, seed * 2 + a));
    put(out.waist, burn.writhe * 0.6 * writhes(1.3, 0), burn.writhe * writhes(1.05, 0.2), burn.writhe * 0.5 * writhes(0.9, 0.4));
    put(out.ribs, -burn.back * u + burn.writhe * 0.6 * writhes(1.3, -0.1), burn.writhe * writhes(1.05, 0.08), burn.writhe * 0.6 * writhes(0.9, 0.28));
    put(out.head, -burn.back * 1.4 * u + burn.writhe * 0.8 * writhes(1.3, -0.22), burn.writhe * 1.5 * writhes(1.05, -0.06), burn.writhe * writhes(0.9, 0.16));
    for (const i of [0, 1] as const) put(out.arms[i], burn.arms * writhes(2.1, i * 0.5), burn.arms * 0.4 * writhes(1.4, i * 0.5 + 0.2), (i ? 1 : -1) * burn.arms * (0.35 * u + 0.5 * writhes(1.7, i * 0.4)));
    out.jaw += burn.screams * u * (0.6 + 0.4 * wave(at, 1.3, seed));
  }
  if (s.delirium > 0) {
    const d = s.delirium;
    const jerk = s.body.twitch;
    put(out.waist, 0, delirium.jerk * 0.3 * jerk, delirium.sway * d * wave(at, 0.19, seed));
    put(out.ribs, delirium.jerk * 0.25 * Math.abs(jerk), delirium.jerk * 0.45 * jerk, delirium.sway * d * wave(at, 0.19, seed - 0.1));
    put(out.head, delirium.hangs * 0.3 * d - delirium.jerk * 0.3 * Math.abs(jerk), delirium.jerk * 0.5 * jerk, delirium.hangs * d * (wave(at, 0.11, seed * 5) > 0 ? 1 : -1) * Math.min(1, Math.abs(wave(at, 0.11, seed * 5)) * 3) + delirium.jerk * jerk);
    for (const i of [0, 1] as const) put(out.arms[i], -delirium.jerk * 0.7 * (i === (jerk > 0 ? 1 : 0) ? Math.abs(jerk) : 0));
    out.jaw += delirium.gapes * d * (0.6 + 0.4 * wave(at, 0.27, seed));
  }
  return out;
}

const NONE: readonly never[] = [];
const held = new WeakMap<Frame_, { struck: Struck; jaws: number[] }>();

/** The same on a creature, as a blow would lie in its skeleton: for models/modelStruck.ts `layStruck`. `much` (0..1): how far what it does leaves it to this. */
export function carriedBy(c: Carriage, f: Frame_, model: CreatureModel, much: number): Struck {
  let own = held.get(f);
  if (!own) {
    const jaws = model.bones.flatMap((b, i) => (/jaw/i.test(b.name) && f.joints.has(i) ? [i] : []));
    held.set(f, (own = { struck: { joints: new Map(), rock: { x: [0, 0, 0], v: [0, 0, 0] }, live: true }, jaws }));
  }
  const { struck, jaws } = own;
  struck.joints.clear();
  const turn = (bone: number, x: number, y: number, z: number): void => void (f.stiff.has(bone) || struck.joints.set(bone, { x: [x * much, y * much, z * much], v: [0, 0, 0], gives: 'part', due: NONE as unknown as [] }));
  const back = f.column.length - 1; // (the last of them carries the head)
  f.column.forEach((bone, i) => {
    if (i === back) return turn(bone, ...c.head);
    const u = back > 1 ? i / (back - 1) : 1; // from the hips up: what bends the waist, and then the ribs
    const share = back > 1 ? 2 / back : 1;
    turn(bone, (c.waist[0] * (1 - u) + c.ribs[0] * u) * share, (c.waist[1] * (1 - u) + c.ribs[1] * u) * share, (c.waist[2] * (1 - u) + c.ribs[2] * u) * share);
  });
  for (const limb of f.limbs) {
    const x = model.bones[limb[0]!.bone]!.at[0];
    if (Math.abs(x) < 0.04 * model.height) continue; // (a tail or a tongue swings of itself after the rest)
    const arm = c.arms[x < 0 ? 0 : 1];
    limb.forEach((h, k) => turn(h.bone, arm[0] * 0.6 ** k, arm[1] * 0.6 ** k, arm[2] * 0.6 ** k));
  }
  for (const jaw of jaws) turn(jaw, c.jaw, 0, 0);
  const tall = (model.height / 1.8) * much;
  struck.rock.x = f.legs.length ? [c.hips[0] * tall, c.hips[1] * tall, c.hips[2] * tall] : [0, 0, 0];
  return struck;
}
