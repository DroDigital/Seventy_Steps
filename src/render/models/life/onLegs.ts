/**
 * What goes on legs does not go into the ground (docs/BOSS_MOTION.md; 2027-01-01). The feet are kept over it (legs.ts), and what lies on it
 * (lying.ts); but a trunk pressed down for a leap, or thrown over on its side by a blow, went where that took it: the rat's breast, his
 * elbows and his face through the floor by up to a quarter of his height. So of the trunk, the neck and the head the skin that comes lowest
 * is looked for in every picture, and the whole body borne up by what it would be under the ground: it lies on that, as a thing thrown down
 * does, and rolls over its own flank. As deep as its own clip has any of that, it may be.
 * And an elbow or a knee that would go under it is turned up and out about the line from the shoulder to the hand, as that of any beast that
 * crouches is. Pure numbers, no Three.js; nothing is allocated a frame.
 */

import { DROP, ON_LEGS } from '../../../data/motion/motionTuning';
import type { Motion } from '../../../data/motion/motionTypes';
import type { CreatureModel, ModelClip } from '../modelFormat';
import { createPose, sampleClip, type Pose } from '../modelPose';
import { lifted, lowestOf, type Point } from './clear';
import type { Limb } from './limb';
import { underneath, type Rig } from './rig';
import { carryBone, createStand, solveStand, type Stand } from './stand';

/** One bone of the trunk, the furthest points of the skin that hangs on it more than on any other, and how far off its joint those are. */
interface Flesh { bone: number; ends: readonly Point[]; reach: number }

const WAYS = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => [x, y, z] as const))).filter((w) => w.some((v) => v));

/** The bone each point of the skin hangs on more than on any other. */
function mostOf(model: CreatureModel): Uint16Array {
  const { bones, weights, verts } = model.lods[0];
  return Uint16Array.from({ length: verts }, (_, v) => {
    let most = v * 4;
    for (let k = 1; k < 4; k++) if (weights[v * 4 + k] > weights[most]) most = v * 4 + k;
    return bones[most];
  });
}

function fleshOf(model: CreatureModel, most: Uint16Array, bone: number): Flesh | null {
  const { pos, bones, weights, verts } = model.lods[0];
  const joint = model.bones[bone].at;
  const far = WAYS.map(() => ({ out: -Infinity, v: -1 }));
  for (let v = 0; v < verts; v++) {
    if (most[v] !== bone) continue;
    WAYS.forEach(([x, y, z], i) => {
      const out = (x * pos[v * 3] + y * pos[v * 3 + 1] + z * pos[v * 3 + 2]) / Math.hypot(x, y, z);
      if (out > far[i].out) far[i] = { out, v };
    });
  }
  const ends = [...new Set(far.map(({ v }) => v))].filter((v) => v >= 0).map((v): Point => ({
    at: [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]],
    on: [0, 1, 2, 3].flatMap((k) => (weights[v * 4 + k] ? [[bones[v * 4 + k], weights[v * 4 + k] / 255] as const] : [])),
  }));
  return ends.length ? { bone, ends, reach: Math.max(...ends.map(({ at }) => Math.hypot(...at.map((v, c) => v - joint[c])))) } : null;
}

/** Bears the body up by what of its trunk would be under the ground: `pose`, laid but for its legs (`stand`), where its clips have it as `clip` says; `amount` of it. How much lower its legs may still bring it. */
export type OnLegs = (pose: Pose, clip: Stand, stand: Stand, amount: number) => number;

/** What of `model` is held up over the ground: of one that goes on legs its trunk and its head, and no limb, no tail, nothing that hangs loose and nothing that is in the ground as it stands (`idle`). Null: it has none. */
export function createOnLegs(model: CreatureModel, rig: Rig, motion: Motion, idle: ModelClip | undefined): OnLegs | null {
  if (rig.hips < 0 || !rig.legs.some((l) => l.bones.length > 2) || !model.lods.length) return null;
  const { bones, height } = model;
  const borne = underneath(model, rig.hips);
  const loose = new Set([
    ...model.chains.flatMap((c) => [...c.bones]), ...model.drapes.flatMap((d) => d.columns.flat()),
    ...rig.legs.flatMap((l) => [l.bones[0], ...underneath(model, l.bones[0])]), ...rig.arms.flatMap((a) => [a.upper, ...underneath(model, a.upper)]),
  ]);
  // the line from its hips to its head, and what stands out from that no further than a jaw does: a feeler or a wing is no thing to be borne up by
  const line = new Set([rig.hips, ...rig.trunk]);
  for (let b = rig.head; b >= 0 && b !== rig.hips; b = bones[b].parent) line.add(b);
  const own = (b: number): boolean => line.has(b) || (line.has(bones[b].parent) && underneath(model, b).every((c) => bones[c].parent === b));
  const held = (b: number): boolean => own(b) && !loose.has(b) && ![motion.lies, motion.trails?.bones, motion.belly?.of, motion.plunges, rig.limbs].some((names) => names?.test(bones[b].name));
  const most = mostOf(model);
  const [rest, stood] = [createPose(bones.length), createStand(bones.length)];
  if (idle) sampleClip(idle, 0, rest);
  solveStand(model, rest, stood);
  const flesh = [rig.hips, ...rig.trunk, ...borne].filter((b, i, all) => all.indexOf(b) === i && held(b)).flatMap((b) => fleshOf(model, most, b) ?? []).filter((f) => lowestOf(model, f.ends, stood, rest.scl) > -ON_LEGS.stands * height);
  if (!flesh.length) return null;
  const eases = ON_LEGS.eases * height;
  const drops = Math.max(eases, DROP.most * Math.max(...rig.legs.map((l) => l.length))); // (from higher than this its legs bring it down to nothing)
  return (pose, clip, stand, amount) => {
    let [low, own] = [Infinity, 0];
    for (const f of flesh) {
      if (stand.p[f.bone * 3 + 1] <= f.reach + drops) low = Math.min(low, lowestOf(model, f.ends, stand, pose.scl));
      if (clip.p[f.bone * 3 + 1] <= f.reach) own = Math.min(own, lowestOf(model, f.ends, clip, pose.scl)); // (where the ground gives way to one part of it, it does to the rest)
    }
    const short = own - low;
    const up = lifted(short, eases) * amount;
    if (!(up > 1e-5)) return -short;
    carryBone(model, pose, stand, rig.hips, 0, up, 0);
    stand.p[rig.hips * 3 + 1] += up;
    for (const b of borne) stand.p[b * 3 + 1] += up;
    return Math.max(0, up - short);
  };
}

/** How thick `limb` is about its knee (or its elbow): how far its skin is from the bones there. */
export function thickAt(model: CreatureModel, { bones, knee }: Limb): number {
  const lod = model.lods[0];
  if (!lod) return 0;
  const most = mostOf(model);
  const [top, mid, low] = [knee - 1, knee, Math.min(knee + 1, bones.length - 1)].map((k) => model.bones[bones[k]].at);
  const off: number[] = [];
  for (const [bone, to] of [[bones[knee - 1], top], [bones[knee], low]] as const) {
    const along = to.map((v, c) => v - mid[c]);
    const long = Math.hypot(...along);
    for (let v = 0; v < lod.verts; v++) {
      if (most[v] !== bone) continue;
      const d = along.map((_, c) => lod.pos[v * 3 + c] - mid[c]);
      const on = d.reduce((sum, u, c) => sum + u * along[c], 0) / long;
      if (on < ON_LEGS.about * long) off.push(Math.sqrt(Math.max(0, Math.hypot(...d) ** 2 - Math.max(0, on) ** 2)));
    }
  }
  off.sort((a, b) => a - b);
  return off.length ? off[Math.floor(0.9 * (off.length - 1))] : 0;
}

/**
 * How far a limb is to be turned about the line from its shoulder (`h`, where its joints begin in `p`) to its wrist (`a`) for its elbow (`k`) to be no lower than `least`:
 * radians, by the shorter way round, or, `was` that already, on by the same.
 */
export function turnedUp(p: ArrayLike<number>, h: number, k: number, a: number, least: number, was: number): number {
  if (p[k + 1] >= least) return 0;
  const [nx, ny, nz] = [p[a] - p[h], p[a + 1] - p[h + 1], p[a + 2] - p[h + 2]];
  const long = Math.hypot(nx, ny, nz);
  if (long < 1e-6) return 0;
  const [dx, dy, dz] = [p[k] - p[h], p[k + 1] - p[h + 1], p[k + 2] - p[h + 2]];
  const on = (dx * nx + dy * ny + dz * nz) / (long * long);
  const [ux, uy, uz] = [dx - nx * on, dy - ny * on, dz - nz * on]; // (from that line to the elbow...)
  const vy = (nz * ux - nx * uz) / long; // (...and, square to both, which way it goes as it is turned: how far up that is)
  const most = Math.hypot(uy, vy);
  if (most < 1e-6) return 0;
  const middle = p[h + 1] + ny * on;
  const top = Math.atan2(vy, uy); // (turned by so much it is highest)
  const near = Math.acos(Math.min(1, Math.max(-1, (least - middle) / most)));
  const TURN = 2 * Math.PI;
  const left = (((top - near) % TURN) + TURN) % TURN;
  const right = ((((top + near) % TURN) + TURN) % TURN) - TURN;
  if (near === 0) return Math.abs(top) > Math.PI - 0.5 && was ? Math.abs(top) * Math.sign(was) : top;
  return (was ? was > 0 : left <= -right) ? left : right;
}
