/**
 * A creature's hand laid on whoever it holds (2027-01-02, docs/AFFLICTIONS.md §5): its palm turned to what it has hold of, as far as a wrist goes and no further, and its fingers closed
 * by the girth of it: right round a throat or a sleeve, flat along his ribs, and never still. Which way a palm looks is read off the model: its `palm` point lies on it, and where there is none,
 * or it lies on the knuckles, the thumb says it. A paw, a pincer or a coil has no palm and is left as its clip has it. modelGrip.ts brings the hand there. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import { along, back, bend, part, times, toward, turn, type Quat } from './boneTurn';
import type { CreatureModel } from './modelFormat';
import type { PoseScratch } from './modelPose';

export const HAND = {
  bends: 1.15, // radians a hand is bent from its forearm at the most
  turns: 1.7, // and turned about it...
  fore: 0.5, // ...of which the forearm itself takes this much, as the bones in one do
  off: 0.012, // metres a point lies out from the middle of a hand, if it lies on the palm
  flat: 0.1, // radians the fingers press in on what is flat...
  most: 1.25, // ...and the most they close on what is thin
  thumb: 0.5, // of that, for a thumb
  takes: 0.85, // of their clip's own bend that closing takes away
  works: [0.08, 5.2], // radians they knead by, and how fast (radians a second)
} as const;

type Way = readonly [number, number, number];

interface Finger {
  bone: number;
  way: Way; // it points, at rest
  long: number; // metres
  thumb: boolean;
}

export interface Palm {
  hand: number;
  fore: number; // what the hand hangs from
  faces: Way; // the palm looks, at rest
  arm: Way; // the forearm runs, at rest
  fingers: readonly Finger[];
  at?: Way; // where the palm lies on him, where the model's point is on the hand's back: as far through it on its other side
}

const sub = (a: readonly number[], b: readonly number[]): Way => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: readonly number[], b: readonly number[]): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: readonly number[]): Way => {
  const d = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / d, a[1] / d, a[2] / d];
};
const cross = (a: readonly number[], b: readonly number[]): Way => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The middle of the skin that goes with `bone`, at rest, or null where it has none to itself. */
function fleshOf(model: CreatureModel, bone: number): Way | null {
  const { pos, bones, weights, verts } = model.lods[0];
  let [x, y, z, n] = [0, 0, 0, 0];
  for (let v = 0; v < verts; v++) {
    for (let k = 0; k < 4; k++) {
      const w = weights[v * 4 + k];
      if (bones[v * 4 + k] !== bone || w < 128) continue;
      [x, y, z, n] = [x + w * pos[v * 3], y + w * pos[v * 3 + 1], z + w * pos[v * 3 + 2], n + w];
    }
  }
  return n ? [x / n, y / n, z / n] : null;
}

const palms = new WeakMap<CreatureModel, Map<string, Palm | null>>();
/** The palm of the hand `hand`, on which, or on a finger of which, the model's point `name` lies; null where that is not a hand with fingers. */
export function palmOf(model: CreatureModel, hand: number, name: string): Palm | null {
  let known = palms.get(model);
  if (!known) palms.set(model, (known = new Map()));
  let palm = known.get(name);
  if (palm === undefined) known.set(name, (palm = readPalm(model, hand, name)));
  return palm;
}

function readPalm(model: CreatureModel, hand: number, name: string): Palm | null {
  const { bones } = model;
  const fore = bones[hand]?.parent ?? -1;
  if (fore < 0 || !/^hand/.test(bones[hand].name)) return null;
  const at = bones[hand].at;
  const arm = unit(sub(at, bones[fore].at));
  const fingers: Finger[] = [];
  bones.forEach((b, i) => {
    const thumb = /^th/.test(b.name);
    if (b.parent !== hand || !(thumb || /^(f\d|index|middle|outer|claws?[LR]|(in|mi|ri|pi)1)/.test(b.name))) return;
    const flesh = fleshOf(model, i);
    const way = sub(flesh ?? b.at, flesh ? b.at : at);
    fingers.push({ bone: i, way: unit(way), long: 2 * Math.hypot(...way), thumb });
  });
  const long = fingers.filter((f) => !f.thumb);
  const ahead = long.length ? unit(long.map((f) => sub(bones[f.bone].at, at)).reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]])) : arm;
  // with the fingers ahead and the thumb up, a left hand's palm looks to its right
  const thumb = bones.findIndex((b) => b.parent === hand && /^th[LR]$/.test(b.name));
  const up = thumb < 0 || !long.length ? null : sub(bones[thumb].at, at);
  const told = up && unit(bones[hand].name.endsWith('L') ? cross(ahead, up) : cross(up, ahead));
  const point = model.anchors.find((a) => a.name === name)!;
  const out = sub(point.at, at);
  const aside = sub(out, [ahead[0] * dot(out, ahead), ahead[1] * dot(out, ahead), ahead[2] * dot(out, ahead)]);
  if (point.bone !== hand || Math.hypot(...aside) <= HAND.off) return told && { hand, fore, arm, fingers, faces: told };
  if (!told || dot(aside, told) >= 0) return { hand, fore, arm, fingers, faces: unit(aside) };
  return { hand, fore, arm, fingers, faces: unit(sub([0, 0, 0], aside)), at: sub(point.at, [2 * aside[0], 2 * aside[1], 2 * aside[2]]) }; // (knuckles)
}

const [face, lie]: V3[] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];

/** How a hand that its clip has as `was` stands once its palm looks against `out`, by the least turn. */
export function palmTo(palm: Palm, was: Quat, out: V3): Quat {
  along(was, 0, palm.faces, face);
  return toward(face.x, face.y, face.z, -out.x, -out.y, -out.z, 1) ? times(turn, 0, was, 0) : was;
}

/**
 * The hand turned to stand as it `lies` on him (wristEase.ts), as far as a wrist goes; `k` is how much of it. The forearm turns about itself for a part of it, which moves no joint.
 */
export function layPalm(model: CreatureModel, s: PoseScratch, palm: Palm, lies: Quat, k: number): void {
  const { wq } = s;
  const [f, h] = [palm.fore * 4, palm.hand * 4];
  const onFore = times(back(wq, f), 0, lies, 0);
  // about the forearm first, and what is left is the bend
  const spin = 2 * Math.atan2(dot(onFore, palm.arm), onFore[3]);
  const own = Math.max(-HAND.turns, Math.min(HAND.turns, spin > Math.PI ? spin - 2 * Math.PI : spin < -Math.PI ? spin + 2 * Math.PI : spin));
  const [half, whole] = [Math.sin(spin / 2), Math.sin(own / 2)];
  const spun: Quat = [palm.arm[0] * half, palm.arm[1] * half, palm.arm[2] * half, Math.cos(spin / 2)];
  part(times(onFore, 0, back(spun, 0), 0), 1, HAND.bends);
  const wanted = times(turn, 0, [palm.arm[0] * whole, palm.arm[1] * whole, palm.arm[2] * whole, Math.cos(own / 2)], 0);
  const goal = times(wq, f, wanted, 0);
  along(wq, f, palm.arm, lie);
  const half_ = (own * HAND.fore * k) / 2;
  [turn[0], turn[1], turn[2], turn[3]] = [lie.x * Math.sin(half_), lie.y * Math.sin(half_), lie.z * Math.sin(half_), Math.cos(half_)];
  bend(model, s, palm.fore);
  part(times(goal, 0, back(wq, h), 0), k);
  bend(model, s, palm.hand);
}

/** The fingers closed on what is `girth` metres from its middle to its skin, `t` seconds into it. */
export function closeFingers(model: CreatureModel, s: PoseScratch, palm: Palm, girth: number, k: number, t: number): void {
  const { wq } = s;
  along(wq, palm.hand * 4, palm.faces, face);
  palm.fingers.forEach((f, i) => {
    const kneads = HAND.works[0] * Math.sin(t * HAND.works[1] - i * 0.9);
    const a = (Math.min(HAND.most, HAND.flat + f.long / (2 * girth)) + kneads) * (f.thumb ? HAND.thumb : 1);
    along(wq, palm.hand * 4, f.way, lie);
    const deep = lie.x * face.x + lie.y * face.y + lie.z * face.z;
    const [x, y, z] = unit([lie.x - face.x * deep, lie.y - face.y * deep, lie.z - face.z * deep]);
    const [c, d] = [Math.cos(a), Math.sin(a)];
    along(wq, f.bone * 4, f.way, lie);
    if (toward(lie.x, lie.y, lie.z, x * c + face.x * d, y * c + face.y * d, z * c + face.z * d, k * HAND.takes)) bend(model, s, f.bone);
  });
}
