/**
 * What of a body is in the air, and what of it is the ground's (docs/BOSS_MOTION.md; 2026-12-28): the wind that bears it up as it goes and
 * lets it down (borne.ts), the toes it stands on between whiles (toes.ts), its underside, that is never to drag (clear.ts), what runs out
 * of it over the ground (pours.ts), and the gusts about it, that stand on the ground and go along with it. All that modelLife.ts has to know of these, in two steps: what is asked of the posture, before
 * it is laid, and what is set right after it is. Pure numbers, no Three.js.
 */

import { BORNE } from '../../../data/motion/airTuning';
import type { MotionBorne, SkinToes } from '../../../data/motion/motionTypes';
import { clipBase } from '../../../data/modelStages';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import { createBorne, setDown, stepBorne, type Bearing, type Borne } from './borne';
import { bearGlobes, globesOver, INTO, lifted, lowestOf, undersideOf, type Point } from './clear';
import { drift, near } from './drift';
import type { Went } from './pace';
import { add, type Posture } from './posture';
import { pourDown, poursOf } from './pours';
import { underneath, type Rig } from './rig';
import { carryBone, putBone, type Stand } from './stand';
import type { Moment } from './strike';
import { createToes, type Toes } from './toes';

const DEG = Math.PI / 180;

/** What it is about, for its wind. */
export interface Airing {
  went: Went;
  time: number; // its own clock, seconds
  dt: number;
  move: string | null; // the clip of the move it is about...
  moments: readonly Moment[] | null; // ...and the frames that strikes at
  frame: number;
  strike: number; // how near that is, 0 to 1
  amount: number; // how much of its life there is: none in an act of its whole body...
  alive: number; // ...and how much of it is alive: it does not drag in that either, but as it falls dead
  fresh: boolean; // it was put somewhere else
}

export interface Air {
  /** How much of its wandering it has: less as it stands on its toes. */
  readonly loose: number;
  /** What the wind asks of its posture. */
  bear(p: Posture, on: Airing): void;
  /** Its toes, its underside and the dust, the rest of it being laid. */
  lay(pose: Pose, clip: Stand, stand: Stand, on: Airing): void;
}

const SWELL = 5.87; // seconds the slowest of a wanderer's waves takes to go round (drift.ts)
const LOWERS = 0.18; // seconds in which it sinks again after it had to be held clear of the ground
const EASES = 0.3; // of how far it is to be clear, how much before that it begins to be held up

/** Seconds from `frame` until it strikes: nought in the midst of it, Infinity if it does no more. */
function soonOf(moments: readonly Moment[] | null, frame: number): number {
  for (const [from, to] of moments ?? []) if (frame <= to) return Math.max(0, from - frame) / 60;
  return Infinity;
}

export function createAir(model: CreatureModel, rig: Rig, spec: MotionBorne, skin: SkinToes | undefined, drags: RegExp | undefined, root: number): Air {
  const { hips } = rig;
  const { height, bones } = model;
  const under = hips < 0 ? [] : [hips, ...underneath(model, hips)];
  const borne: Borne = createBorne();
  const toes: Toes | null = spec.toes ? createToes(model, spec.toes, hips, (skin?.round ?? 0) * DEG) : null;
  const all = new Set(under);
  const globes = spec.clear === undefined ? [] : globesOver(model, (b) => all.has(b));
  const points: readonly Point[] = spec.clear === undefined || globes.length ? [] : undersideOf(model, (b) => all.has(b) && !rig.limbs?.test(bones[b].name) && !drags?.test(bones[b].name)); // (a limb that lashes down to the ground does not throw it up, nor does what it lets run out over it)
  const least = Math.min(...points.map(({ at }) => at[1])); // how high the lowest of those is at rest
  const pours = drags && poursOf(model, drags);
  const stays = spec.stays ? bones.flatMap((b, i) => (spec.stays!.test(b.name) ? [i] : [])) : [];
  const bearing: Bearing = { goes: 0, turns: 0, drawn: false, blow: false, soon: Infinity, strike: 0, lands: false };
  const treads = { borne, went: { left: 0, ahead: 0, yaw: 0 } as Went, time: 0, dt: 0, root, strike: 0, idle: true, amount: 1, fresh: false };
  /** How far up it is in the air, 0 to 1. */
  const aloft = (): number => Math.min(1, Math.max(0, borne.high / (spec.high * height)));
  let held = 0; // how far it is held up for its underside to be clear of the ground, metres
  return {
    get loose() {
      if (!toes) return 1;
      return BORNE.low + (1 - BORNE.low) * aloft();
    },
    bear(p, { went, time, dt, move, moments, frame, strike, amount, fresh }) {
      if (fresh) setDown(borne, spec, height);
      bearing.goes = Math.hypot(went.left, went.ahead) / Math.max(dt, 1e-4);
      bearing.turns = went.yaw / Math.max(dt, 1e-4);
      bearing.drawn = !!toes?.drawn;
      bearing.blow = !!moments;
      bearing.soon = soonOf(moments, frame);
      bearing.strike = strike;
      bearing.lands = !!moments?.length && !!move && !!spec.lands?.test(clipBase(move)) && (bearing.soon < BORNE.drops * root || bearing.soon === Infinity);
      stepBorne(borne, spec, bearing, fresh ? 0 : dt, height, root);
      p.move[1] += borne.high * amount;
      const heaves = (spec.heaves ?? 0) * aloft() * amount * (1 - strike); // (no two of these go together: it is up while it is still on its way over)
      if (heaves <= 0) return;
      const { every, up, far, rolls } = BORNE.heaves;
      const at = (time * SWELL) / (every * root);
      p.move[1] += up * height * drift(at, 41) * heaves;
      p.move[0] += far * height * drift(at * 0.83, 42) * heaves;
      const [ahead, aside] = [rolls * DEG * drift(at * 0.91, 43) * heaves, rolls * DEG * drift(at * 1.13, 44) * heaves];
      add(p.hips, 0.6 * ahead, 0, 0.6 * aside);
      add(p.chest, ahead, 0, aside);
    },
    lay(pose, clip, stand, { went, time, dt, moments, strike, amount, alive, fresh }) {
      if (toes) {
        [treads.went, treads.time, treads.dt, treads.strike, treads.idle, treads.amount, treads.fresh] = [went, time, dt, strike, !moments, amount, fresh];
        toes.lay(pose, clip, stand, treads);
      }
      if (globes.length) bearGlobes(model, globes, pose, clip, stand, spec.clear! * height, EASES * spec.clear! * height, alive);
      if (points.length) {
        const clear = spec.clear! * height;
        const sunk = clip.p[hips * 3 + 1] < bones[hips].at[1] - clear ? Math.min(0, lowestOf(model, points, clip, pose.scl) - least + clear) : 0; // (how far its own clip has it down in the ground)
        const up = lifted(clear + INTO * sunk - lowestOf(model, points, stand, pose.scl), EASES * clear);
        held = fresh || up > held ? up : held + (up - held) * near(LOWERS * root * (1 - strike), dt); // (and it strikes from where its clip has it)
        const by = held * alive;
        if (by > 1e-5) {
          carryBone(model, pose, stand, hips, 0, by, 0);
          for (const b of under) stand.p[b * 3 + 1] += by;
        }
      }
      if (pours) pourDown(pours, model, pose, clip, stand, alive);
      for (const b of stays) { // (they stand on the ground about it, upright, and go along with it over that; and as it dies they go down with it)
        const [o, h, r] = [b * 3, hips * 3, b * 4];
        stand.p[o] += (clip.p[o] + stand.p[h] - clip.p[h] - stand.p[o]) * alive;
        stand.p[o + 1] += (clip.p[o + 1] - stand.p[o + 1]) * alive;
        stand.p[o + 2] += (clip.p[o + 2] + stand.p[h + 2] - clip.p[h + 2] - stand.p[o + 2]) * alive;
        const [q, to] = [stand.q, clip.q];
        const sign = q[r] * to[r] + q[r + 1] * to[r + 1] + q[r + 2] * to[r + 2] + q[r + 3] * to[r + 3] < 0 ? -1 : 1;
        for (let c = 0; c < 4; c++) q[r + c] += (to[r + c] * sign - q[r + c]) * alive;
        const n = 1 / (Math.hypot(q[r], q[r + 1], q[r + 2], q[r + 3]) || 1);
        for (let c = 0; c < 4; c++) q[r + c] *= n;
        putBone(model, pose, stand, b);
      }
    },
  };
}
