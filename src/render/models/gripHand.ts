/**
 * A creature's hand laid on whoever it holds (2027-01-02, docs/AFFLICTIONS.md §5): its palm turned to what it has hold of, as far as a wrist goes and no further, and its fingers closed
 * by the girth of it: right round a throat or a sleeve, flat along his ribs, and never still. Which way a palm looks is read off the model: its `palm` point lies on it, and where there is none
 * the thumb says it. A paw, a pincer or a coil has no palm and is left as its clip has it. modelGrip.ts brings the hand there. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import { along, bend, toward, turn, type Quat } from './boneTurn';
import type { CreatureModel } from './modelFormat';
import type { PoseScratch } from './modelPose';

const HAND = {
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
  const point = model.anchors.find((a) => a.name === name)!;
  const out = sub(point.at, at);
  const aside = sub(out, [ahead[0] * dot(out, ahead), ahead[1] * dot(out, ahead), ahead[2] * dot(out, ahead)]);
  if (point.bone === hand && Math.hypot(...aside) > HAND.off) return { hand, fore, arm, fingers, faces: unit(aside) };
  // no point lies on it: with the fingers ahead and the thumb up, a left hand's palm looks to its right
  const thumb = bones.findIndex((b) => b.parent === hand && /^th[LR]$/.test(b.name));
  if (thumb < 0 || !long.length) return null;
  const up = sub(bones[thumb].at, at);
  return { hand, fore, arm, fingers, faces: unit(bones[hand].name.endsWith('L') ? cross(ahead, up) : cross(up, ahead)) };
}

const [face, lie]: V3[] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];

const times = (a: ArrayLike<number>, i: number, b: ArrayLike<number>, j: number): Quat => [
  a[i + 3] * b[j] + a[i] * b[j + 3] + a[i + 1] * b[j + 2] - a[i + 2] * b[j + 1],
  a[i + 3] * b[j + 1] - a[i] * b[j + 2] + a[i + 1] * b[j + 3] + a[i + 2] * b[j],
  a[i + 3] * b[j + 2] + a[i] * b[j + 1] - a[i + 1] * b[j] + a[i + 2] * b[j + 3],
  a[i + 3] * b[j + 3] - a[i] * b[j] - a[i + 1] * b[j + 1] - a[i + 2] * b[j + 2],
];
const back = (q: ArrayLike<number>, i: number): Quat => [-q[i], -q[i + 1], -q[i + 2], q[i + 3]];

/** `turn` set to a share of the turn `q`, which is never more than half round. */
function part(q: Quat, share: number, most = Infinity): void {
  const k = q[3] < 0 ? -1 : 1;
  const sin = Math.hypot(q[0], q[1], q[2]);
  const angle = Math.min(2 * Math.atan2(sin, k * q[3]) * share, most);
  const n = sin < 1e-9 ? 0 : (k * Math.sin(angle / 2)) / sin;
  [turn[0], turn[1], turn[2], turn[3]] = [q[0] * n, q[1] * n, q[2] * n, Math.cos(angle / 2)];
}

/**
 * The hand turned so that its palm looks against `out`, the way out of what it lies on, by the least turn from how its clip has it (`was`), within what a wrist does; `k` is how much of
 * it. The forearm turns about itself for a part of it, which moves no joint.
 */
export function layPalm(model: CreatureModel, s: PoseScratch, palm: Palm, was: Quat, out: V3, k: number): void {
  const { wq } = s;
  along(was, 0, palm.faces, face);
  if (!toward(face.x, face.y, face.z, -out.x, -out.y, -out.z, 1)) part([0, 0, 0, 1], 1);
  const [f, h] = [palm.fore * 4, palm.hand * 4];
  const onFore = times(back(wq, f), 0, times(turn, 0, was, 0), 0);
  // about the forearm first, and what is left is the bend
  const spin = 2 * Math.atan2(dot(onFore, palm.arm), onFore[3]);
  const about = Math.max(-HAND.turns, Math.min(HAND.turns, spin > Math.PI ? spin - 2 * Math.PI : spin < -Math.PI ? spin + 2 * Math.PI : spin));
  const [half, whole] = [Math.sin(spin / 2), Math.sin(about / 2)];
  const spun: Quat = [palm.arm[0] * half, palm.arm[1] * half, palm.arm[2] * half, Math.cos(spin / 2)];
  part(times(onFore, 0, back(spun, 0), 0), 1, HAND.bends);
  const wanted = times(turn, 0, [palm.arm[0] * whole, palm.arm[1] * whole, palm.arm[2] * whole, Math.cos(about / 2)], 0);
  const goal = times(wq, f, wanted, 0);
  along(wq, f, palm.arm, lie);
  const own = (about * HAND.fore * k) / 2;
  [turn[0], turn[1], turn[2], turn[3]] = [lie.x * Math.sin(own), lie.y * Math.sin(own), lie.z * Math.sin(own), Math.cos(own)];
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
