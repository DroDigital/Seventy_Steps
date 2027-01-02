/**
 * How near the ground a floating body comes (docs/BOSS_MOTION.md; 2026-12-28). One that is as wide as it is tall has its rim a long way off
 * its middle: as it leans into its way, or is struck over, that comes down by more than any height it hangs at. So the lowest of its
 * underside is looked for in every picture, and the whole of it is borne up by what it would come too near the ground: nothing of it drags,
 * and it rolls over on its own edge, as a thing on a cushion of wind does. Its underside is a few points of its own skin, the furthest out
 * and the lowest each way. A body that is many (Yog-Sothoth's globes, each on a round of its own) has each of them go over the ground by
 * itself, and the rest are where they were. And one that its own clip takes down into the ground (the Colour, that goes under and comes up
 * somewhere else) goes there. Pure numbers, no Three.js; nothing is allocated a frame.
 */

import { formOf } from '../formRibbons';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import { carryBone, turnedBy, type Stand } from './stand';

const WAYS = 16; // it is looked at in so many directions...
const RINGS = [0.12, 0.45, 1] as const; // ...for what is lowest on the slant: straight down, and further and further out
export const INTO = 3; // of how far its clip has a swelling globe, or a whole body, under the floor, how much lower than else that may be...
const SWELLS = 0.15; // ...swollen by so much of its size at rest
const HIGH = 0.4; // of the height: skin higher than this is not of its underside

export interface Point { at: readonly [number, number, number]; on: readonly (readonly [bone: number, share: number])[] }

/** The underside of `model`, as far as it hangs on the bones that `which` holds of. */
export function undersideOf(model: CreatureModel, which: (bone: number) => boolean): readonly Point[] {
  const skin = model.lods[0] ?? (model.meta.form ? formOf(model).lod : null); // (one that is no more than strips of light has them for a skin)
  if (!skin) return [];
  const { pos, bones, weights, verts } = skin;
  const theirs = model.bones.map((_, b) => which(b));
  const low: number[] = []; // (looked for once: the ways are many, and the skin of a great one is long)
  for (let v = 0; v < verts; v++) if (theirs[bones[v * 4]] && pos[v * 3 + 1] <= HIGH * model.height) low.push(v);
  const found = new Map<number, Point>();
  for (const ring of RINGS) for (let w = 0; w < WAYS; w++) {
    const a = (2 * Math.PI * w) / WAYS;
    const [sin, cos] = [Math.sin(a), Math.cos(a)];
    let [best, most] = [-1, -Infinity];
    for (const v of low) {
      const out = ring * (pos[v * 3] * sin + pos[v * 3 + 2] * cos) - pos[v * 3 + 1];
      if (out > most) [best, most] = [v, out];
    }
    if (best < 0 || found.has(best)) continue;
    const on = [0, 1, 2, 3].flatMap((k) => (weights[best * 4 + k] ? [[bones[best * 4 + k], weights[best * 4 + k] / 255] as const] : []));
    found.set(best, { at: [pos[best * 3], pos[best * 3 + 1], pos[best * 3 + 2]], on });
  }
  return [...found.values()];
}

const V = new Float32Array(3);

/** The globes of one that is made of them: each one's bone, how high its middle is over that, and how far it is from there to its skin, at rest. */
export function globesOver(model: CreatureModel, which: (bone: number) => boolean): readonly (readonly [bone: number, up: number, r: number])[] {
  const balls = (model.meta.globes as { balls: readonly (readonly number[])[] } | undefined)?.balls ?? [];
  return balls.filter(([bone]) => which(bone)).map(([bone, , y, , r]) => [bone, y - model.bones[bone].at[1], r] as const);
}

/** Bears each of `globes` up over the ground by what it would come nearer to it than `clear`, by itself. One that its clip (`clip`) has swell down into the floor is let: it bursts there. */
export function bearGlobes(model: CreatureModel, globes: readonly (readonly [bone: number, up: number, r: number])[], pose: Pose, clip: Stand, stand: Stand, clear: number, eases: number, amount: number): void {
  for (const [bone, up, r] of globes) {
    const y = bone * 3 + 1;
    const size = pose.scl[bone * 3];
    const under = (up - r) * size;
    const swells = Math.min(1, Math.max(0, (size - 1) / SWELLS));
    const least = clear + INTO * swells * Math.min(0, clip.p[y] + under + eases);
    const by = lifted(least - stand.p[y] - under, eases) * amount;
    if (by < 1e-5) continue;
    carryBone(model, pose, stand, bone, 0, by, 0);
    stand.p[y] += by;
  }
}

/** How high over the ground the lowest of `points` is, as `stand` has the body and `scl` (modelPose.ts) swells it. */
export function lowestOf(model: CreatureModel, points: readonly Point[], { p, q }: Stand, scl: ArrayLike<number>): number {
  let low = Infinity;
  for (const { at, on } of points) {
    let y = 0;
    for (const [bone, share] of on) {
      const rest = model.bones[bone].at;
      const s = bone * 3;
      const off: [number, number, number] = [(at[0] - rest[0]) * scl[s], (at[1] - rest[1]) * scl[s + 1], (at[2] - rest[2]) * scl[s + 2]];
      turnedBy(q, bone * 4, off, V);
      y += share * (p[s + 1] + V[1]);
    }
    low = Math.min(low, y);
  }
  return low;
}

/** How far up a thing is to go that is `short` of where it may be at the lowest: none well clear of that, all of it well under, and no jolt between (`eases`, metres to each side). */
export const lifted = (short: number, eases: number): number => (short >= eases ? short : short <= -eases ? 0 : ((short + eases) * (short + eases)) / (4 * eases));
