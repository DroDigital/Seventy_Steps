/**
 * What a body holds up off the ground by its own strength (docs/BOSS_MOTION.md; 2026-12-31): a trunk. Ghatanothoa carries his coiled
 * before his face, its mouth a man's height over his own arms; and when the hill of him was bowed over a blow it went down with that like
 * a hose, mouth first, three metres into the floor. Flesh that is held up is borne up as what bears it sinks: the further out from its
 * root, the more. So the height every link of it has to be raised by is found, off its own skin, and spread over all the links before it:
 * those that stand out from the body do the most of it, those that hang down swing out into a wider bow, and what lies beyond the lowest
 * of it is as it was. A clip that takes it down to the ground itself has it there. Pure numbers, no Three.js, and nothing is allocated a frame.
 */

import { UPHELD } from '../../../data/motion/motionTuning';
import type { MotionUpheld } from '../../../data/motion/motionTypes';
import { led, pointed, POINTS, type Turn } from '../lying';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import { lifted } from './clear';
import { solveBone, writeLocal, type Stand } from './stand';
import { underneath } from './rig';

/** One such limb, from what bears it to its end. */
interface Limb {
  bones: readonly number[];
  dir: Float32Array; // which way each link goes on from its joint at rest, a unit vector, by bone of the limb
  long: Float32Array; // how long it is, metres
  thick: Float32Array; // and how far its skin is from the line of it, at its further end
  hangs: readonly number[]; // whatever hangs from any of them, itself not of the limb, in the order it is solved in
}

export interface Upheld {
  /** Raises them, `amount` of the way (it dies: it lets go), in `pose` and `stand`; `clip`: the body as its clip has it. */
  lay(pose: Pose, clip: Stand, stand: Stand, amount: number): void;
}

const MOSTLY = 128; // of 255: how much of a point of the skin has to hang on a bone to be its flesh

/** How thick each of `bones` is about the line from its joint along `dir`, and, of the last of them, how far its skin goes on that way. */
function fleshOf({ lods, bones }: CreatureModel, of: readonly number[], dir: Float32Array): { thick: Float32Array; end: number } {
  const thick = new Float32Array(of.length);
  let end = 0;
  const lod = lods[0];
  if (!lod) return { thick, end };
  const index = new Map(of.map((b, i) => [b, i]));
  for (let v = 0; v < lod.verts; v++) for (let k = 0; k < 4; k++) {
    const i = index.get(lod.bones[v * 4 + k]);
    if (i === undefined || lod.weights[v * 4 + k] < MOSTLY) continue;
    const off = bones[of[i]].at.map((c, a) => lod.pos[v * 3 + a] - c);
    const along = off[0] * dir[i * 3] + off[1] * dir[i * 3 + 1] + off[2] * dir[i * 3 + 2];
    thick[i] = Math.max(thick[i], Math.sqrt(Math.max(0, off[0] ** 2 + off[1] ** 2 + off[2] ** 2 - along ** 2)));
    if (i === of.length - 1) end = Math.max(end, along);
  }
  return { thick, end };
}

function limbsOf(model: CreatureModel, which: RegExp): Limb[] {
  const { bones } = model;
  const on = bones.map((b) => which.test(b.name));
  return bones.flatMap((b, first): Limb[] => {
    if (!on[first] || (b.parent >= 0 && on[b.parent])) return [];
    const of = [first];
    for (let next = first; next >= 0;) {
      next = bones.findIndex((c, i) => on[i] && c.parent === next);
      if (next >= 0) of.push(next);
    }
    const dir = new Float32Array(of.length * 3);
    const long = new Float32Array(of.length);
    of.forEach((bone, i) => { // (the last goes on as the one before it does)
      const [from, to] = i + 1 < of.length ? [bone, of[i + 1]] : [of[Math.max(0, i - 1)], bone];
      const way = bones[to].at.map((v, c) => v - bones[from].at[c]);
      long[i] = Math.hypot(...way) || 1;
      way.forEach((v, c) => (dir[i * 3 + c] = v / long[i]));
    });
    const { thick, end } = fleshOf(model, of, dir);
    long[of.length - 1] = end;
    return [{ bones: of, dir, long, thick, hangs: underneath(model, first).filter((i) => !of.includes(i)) }];
  });
}

export function createUpheld(model: CreatureModel, { bones, clear }: MotionUpheld): Upheld {
  const limbs = limbsOf(model, bones);
  const most = Math.max(...limbs.map((l) => l.bones.length)) + 1;
  const eases = UPHELD.eases * model.height;
  const [ways, share, short, turns] = [new Float32Array(most * 3), new Float32Array(most), new Float32Array(most), new Float32Array(most * 4)];
  const Q: [number, number, number, number] = [0, 0, 0, 1];
  const turnAt = ({ q }: Stand, b: number): Turn => {
    for (let c = 0; c < 4; c++) Q[c] = q[b * 4 + c];
    return Q;
  };

  /** How high the skin at the further end of link `i` is over the ground, as `stand` has it. */
  const under = ({ bones: of, dir, long, thick }: Limb, stand: Stand, i: number): number => {
    pointed(turnAt(stand, of[i]), dir, i * 3);
    const end = i + 1 < of.length ? stand.p[of[i + 1] * 3 + 1] : stand.p[of[i] * 3 + 1] + POINTS.y * long[i];
    return end - thick[i] * Math.sqrt(Math.max(0, 1 - POINTS.y * POINTS.y));
  };

  return {
    lay(pose, clip, stand, amount) {
      if (amount < 1e-3) return;
      for (const limb of limbs) {
        const { bones: of, dir, long } = limb;
        const n = of.length;
        // what each link's end is short of where it may be, and how much each is to do about it
        let any = false;
        let [outX, outZ] = [0, 0]; // the way it stands out from the body
        for (let i = 0; i < n; i++) {
          const has = under(limb, clip, i);
          short[i] = lifted(Math.min(clear * model.height, has) - under(limb, stand, i), eases) * amount;
          if (short[i] > 1e-4) any = true;
          pointed(turnAt(stand, of[i]), dir, i * 3);
          ways.set([POINTS.x, POINTS.y, POINTS.z], i * 3);
          const level = Math.hypot(POINTS.x, POINTS.z);
          share[i] = long[i] * (UPHELD.hangs + (1 - UPHELD.hangs) * level * level) * Math.min(1, (i + 1) / UPHELD.root);
          const far = Math.max(0, 1 - i / (UPHELD.out * n));
          outX += POINTS.x * long[i] * far;
          outZ += POINTS.z * long[i] * far;
        }
        if (!any) continue;
        const out = Math.hypot(outX, outZ);
        if (out > 1e-4) [outX, outZ] = [outX / out, outZ / out];
        // spread so that no link has more to do than it must, and none beyond the lowest has any of it (the tightest line over them all)
        let from = 0;
        let had = 0; // how much of it is done before link `from`
        while (from < n) {
          let [best, at, sum] = [0, -1, 0];
          for (let i = from; i < n; i++) {
            sum += share[i];
            const steep = (short[i] - had) / sum;
            if (steep > best) [best, at] = [steep, i];
          }
          for (let i = from; i <= (at < 0 ? n - 1 : at); i++) {
            const o = i * 3;
            const up = at < 0 ? 0 : best * share[i];
            had += up;
            turns[i] = up;
            if (up < 1e-6) continue;
            const y = Math.min(UPHELD.steepest, ways[o + 1] + up / long[i]);
            const wide = UPHELD.bows[0] * (1 - Math.hypot(ways[o], ways[o + 2])) * Math.min(1, up / long[i] / UPHELD.bows[1]); // (what hangs straight down has no way to go but out)
            const [x, z] = [ways[o] + wide * outX, ways[o + 2] + wide * outZ];
            const flat = Math.sqrt(1 - y * y) / (Math.hypot(x, z) || 1);
            ways.set([x * flat, y, z * flat], o);
          }
          from = at < 0 ? n : at + 1;
        }
        // and turned so, each from how it was by the least there is, the rest of the limb carried with it as it lies
        of.forEach((b, i) => {
          const o = i * 3;
          const now = turnAt(stand, b);
          const to = turns[i] < 1e-6 ? null : led(now, dir, o, ways[o], ways[o + 1], ways[o + 2]);
          solvePlace(model, pose, stand, b);
          for (let c = 0; c < 4; c++) stand.q[b * 4 + c] = to ? to[c] : now[c];
          writeLocal(model, pose, stand, b);
        });
        for (const b of limb.hangs) solveBone(model, pose, stand, b);
      }
    },
  };
}

/** Where the joint of bone `i` is on what bears it, as `stand` has that; its turn is let be. */
function solvePlace(model: CreatureModel, pose: Pose, stand: Stand, i: number): void {
  const { q } = stand;
  const r = i * 4;
  const [x, y, z, w] = [q[r], q[r + 1], q[r + 2], q[r + 3]];
  solveBone(model, pose, stand, i);
  q[r] = x;
  q[r + 1] = y;
  q[r + 2] = z;
  q[r + 3] = w;
}
