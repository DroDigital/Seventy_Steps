/**
 * A model's parts as a body that can be struck and cut (docs/CREATURE_MODELS.md §11): each part hangs from its parent by the joint
 * at its first bone's head, and that joint is where it is severed, with all that hangs from it. Which part a blow's path meets is
 * found here, on the picture's side, against the parts' capsules as the bones have them now. Pure: no Three.js.
 */

import { shapesOf, swollen } from './bodyCapsules';
import type { CreatureModel } from './modelFormat';
import { pointOn, swells } from './modelPose';

export interface PartJoint {
  name: string;
  bone: number; // the part's first bone: its head is the joint
  at: readonly [number, number, number]; // the joint in the rest pose
  parent: number; // the part it hangs from, -1 for the body's root
  sever: 'kill' | 'any' | null; // whether a blade may take it: on the killing cut, or at any time (a part no blow of its own uses)
  below: readonly number[]; // itself and every part that hangs from it
}

const cache = new WeakMap<CreatureModel, readonly PartJoint[]>();

/** Each part's joint, its parent and what hangs from it. */
export function partJoints(model: CreatureModel): readonly PartJoint[] {
  const known = cache.get(model);
  if (known) return known;
  const owner = new Int16Array(model.bones.length).fill(-1);
  model.parts.forEach((p, i) => p.bones.forEach((b) => (owner[b] = i)));
  const joints = model.parts.map((p, i): PartJoint & { below: number[] } => {
    const bone = p.bones.find((b) => model.bones[b].parent < 0 || owner[model.bones[b].parent] !== i) ?? p.bones[0];
    const up = model.bones[bone].parent;
    return { name: p.name, bone, at: model.bones[bone].at, parent: up < 0 ? -1 : owner[up], sever: model.sever[p.name] ?? null, below: [i] };
  });
  joints.forEach((j, i) => { for (let up = j.parent; up >= 0; up = joints[up].parent) joints[up].below.push(i); });
  cache.set(model, joints);
  return joints;
}

const [A, B] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];

/** `gap`: how far outside the part's capsule the point is (negative: within); x, y, z: the capsule's skin nearest it; n: the nearest point of its axis, u the axis, r its radius. */
export interface PartHit { part: number; bone: number; gap: number; x: number; y: number; z: number; nx: number; ny: number; nz: number; ux: number; uy: number; uz: number; r: number }

/**
 * The part nearest a point in the world, by its capsules as the bones' matrices (`mats`, twelve floats a bone) have them, for a
 * body drawn at `scale`. `only`, if given, says which parts may answer; `shapes`, what is left of them (modelSever.ts), by part.
 */
export function partNear(model: CreatureModel, mats: Float32Array, scale: number, x: number, y: number, z: number, only?: (part: number) => boolean, shapes?: readonly (readonly (readonly number[])[])[]): PartHit | null {
  let best: PartHit | null = null;
  const grows = swells(model);
  (shapes ?? shapesOf(model)).forEach((of, i) => {
    if (only && !only(i)) return;
    for (const c of of) {
      pointOn(mats, 0, c[0], [c[1], c[2], c[3]], A);
      pointOn(mats, 0, c[0], [c[4], c[5], c[6]], B);
      const [dx, dy, dz] = [B.x - A.x, B.y - A.y, B.z - A.z];
      const span = dx * dx + dy * dy + dz * dz;
      const t = span > 1e-9 ? Math.min(1, Math.max(0, ((x - A.x) * dx + (y - A.y) * dy + (z - A.z) * dz) / span)) : 0;
      const [nx, ny, nz] = [A.x + dx * t, A.y + dy * t, A.z + dz * t]; // the nearest point of its axis
      const far = Math.hypot(x - nx, y - ny, z - nz);
      const r = c[7] * (grows ? swollen(mats, c[0]) : scale);
      const k = far > 1e-6 ? r / far : 0;
      const l = Math.sqrt(span) || 1;
      if (!best || far - r < best.gap) best = { part: i, bone: c[0], gap: far - r, x: nx + (x - nx) * k, y: ny + (y - ny) * k, z: nz + (z - nz) * k, nx, ny, nz, ux: dx / l, uy: dy / l, uz: dz / l, r };
    }
  });
  return best;
}

/** A point of the world as the rest pose has it, by the bone that carries it: where a wound made there stays. */
export function restOf(mats: Float32Array, bone: number, x: number, y: number, z: number, out: { x: number; y: number; z: number }): void {
  const o = bone * 12; // the matrix is a turn times a size along each of the bone's axes (a swelling belly's is uneven), and a place:
  // undone by its transpose, each axis over its own column's length squared
  const [dx, dy, dz] = [x - mats[o + 3], y - mats[o + 7], z - mats[o + 11]];
  const sx = mats[o] * mats[o] + mats[o + 4] * mats[o + 4] + mats[o + 8] * mats[o + 8] || 1;
  const sy = mats[o + 1] * mats[o + 1] + mats[o + 5] * mats[o + 5] + mats[o + 9] * mats[o + 9] || 1;
  const sz = mats[o + 2] * mats[o + 2] + mats[o + 6] * mats[o + 6] + mats[o + 10] * mats[o + 10] || 1;
  out.x = (mats[o] * dx + mats[o + 4] * dy + mats[o + 8] * dz) / sx;
  out.y = (mats[o + 1] * dx + mats[o + 5] * dy + mats[o + 9] * dz) / sy;
  out.z = (mats[o + 2] * dx + mats[o + 6] * dy + mats[o + 10] * dz) / sz;
}

/** A direction of the world as the rest pose has it, by that bone (a unit vector for a unit one). */
export function restWay(mats: Float32Array, bone: number, x: number, y: number, z: number, out: { x: number; y: number; z: number }): void {
  const o = bone * 12;
  const s = Math.hypot(mats[o], mats[o + 4], mats[o + 8]) || 1;
  out.x = (mats[o] * x + mats[o + 4] * y + mats[o + 8] * z) / s;
  out.y = (mats[o + 1] * x + mats[o + 5] * y + mats[o + 9] * z) / s;
  out.z = (mats[o + 2] * x + mats[o + 6] * y + mats[o + 10] * z) / s;
}

/** The other way about: where a way told in the rest pose points now (`restWay` undone), a unit vector if it was one. */
export function wayNow(mats: Float32Array, bone: number, way: readonly [number, number, number], out: { x: number; y: number; z: number }): void {
  const o = bone * 12;
  const s = Math.hypot(mats[o], mats[o + 4], mats[o + 8]) || 1;
  out.x = (mats[o] * way[0] + mats[o + 1] * way[1] + mats[o + 2] * way[2]) / s;
  out.y = (mats[o + 4] * way[0] + mats[o + 5] * way[1] + mats[o + 6] * way[2]) / s;
  out.z = (mats[o + 8] * way[0] + mats[o + 9] * way[1] + mats[o + 10] * way[2]) / s;
}

/** Every part's capsules as the bones have them now: two ends and a radius each, in the world (the lab's overlay, ui/fxVolumes.ts). */
export function capsulesNow(model: CreatureModel, mats: Float32Array, scale: number): Float32Array {
  const all = model.parts.flatMap((p) => p.capsules);
  const out = new Float32Array(all.length * 7);
  all.forEach((c, i) => {
    pointOn(mats, 0, c[0], [c[1], c[2], c[3]], A);
    pointOn(mats, 0, c[0], [c[4], c[5], c[6]], B);
    out.set([A.x, A.y, A.z, B.x, B.y, B.z, c[7] * scale], i * 7);
  });
  return out;
}
