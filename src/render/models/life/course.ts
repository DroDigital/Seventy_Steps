/**
 * The course each foot would take over the ground if nothing held it (docs/BOSS_MOTION.md): the path its clip gives it, turned to the way
 * the body truly goes about the middle of its line (which the hips, or the shoulders, carry round with them), drawn out to the stride the
 * speed asks, and kept within what its leg can reach. A longer stride than a leg can stand through is not a longer stance: the foot comes
 * down later and is taken up sooner, and is that much longer in the air, as a walk becomes a run. Pure numbers, no Three.js.
 */

import { BOUNDS, FEET, WHEEL } from '../../../data/motion/motionTuning';
import type { CreatureModel } from '../modelFormat';
import { brought, drawnUp, type Bound } from './bound';
import { smooth } from './drift';
import { BEATS, beatAt, type FootLine } from './gait';
import { wrap, type Pace } from './pace';
import type { Rig } from './rig';

export interface Course {
  x: number; // where the foot would be, metres to the body's left and ahead
  z: number;
  down: boolean; // it is on the ground there
  through: number; // how far through its swing it is, 0 to 1, as it goes
  air: number; // the turns of its loop its swing takes, and its stance...
  stance: number;
  left: number; // ...and what is left of that
  turn: number; // how far round it is set down ahead of where it is to be, or left behind it: of a body that turns where it stands
  high: number; // how high it is drawn up, of its leg's length: of one that bounds
}

/** How far a body's hips, and its chest, are carried aside as they come round to the way it goes, metres to its left and ahead. */
export type Swung = readonly [hipsX: number, hipsZ: number, chestX: number, chestZ: number];

/** What is left of a turn past the last whole one. */
const part = (a: number): number => ((a % 1) + 1) % 1;

/** What the line `v`, by beat, is at the phase `p`, between its beats too. */
function lineAt(v: Float32Array, p: number): number {
  const at = part(p) * BEATS;
  const k = Math.floor(at) % BEATS;
  return v[k] + (v[(k + 1) % BEATS] - v[k]) * (at - Math.floor(at));
}

/** How far through its swing a foot is by its clip's own beats at phase `p` (between them too); 0 where it stands. */
function throughAt(line: FootLine, p: number): number {
  const at = part(p) * BEATS;
  const k = Math.floor(at) % BEATS;
  if (line.down[k]) return 0;
  const next = (k + 1) % BEATS;
  return line.through[k] + ((line.down[next] ? 1 : line.through[next]) - line.through[k]) * (at - Math.floor(at));
}

export interface Courses {
  readonly now: Course;
  /** Leg `i`'s foot, its clip having it at (`x`, `z`), into `now`. `phase`: where in its loop it is (null: it stands); `swung`: how far it is carried aside; `points`: how its foot is turned; `bound`: it goes in bounds, and `phase` is where in one. */
  set(i: number, line: FootLine, x: number, z: number, phase: number | null, pace: Pace, swung: Swung, points: number, bound?: Bound | null): void;
  /** The same of one that comes round where it stands by the turning loop `line` is of, `wheels` radians in each turn of that (less than nought: to its right, the loop going backward); `yet`: how far it has still to come round, the same way: no foot is set down further on than that. */
  wheel(line: FootLine, phase: number, wheels: number, yet: number): void;
}

export function createCourses(model: CreatureModel, rig: Rig): Courses {
  const pivot = rig.hips >= 0 ? model.bones[rig.hips].at : ([0, 0, 0] as const);
  const breast = rig.chest >= 0 ? model.bones[rig.chest].at : pivot;
  const now: Course = { x: 0, z: 0, down: true, through: 0, air: 1, stance: 1, left: 1, turn: 0, high: 0 };

  /** How far along (`dx`, `dz`) from (`x`, `z`) the foot may be set down ahead of the middle of its line, or behind it, for its ankle to be in its hip's reach. */
  const reach = (hx: number, hy: number, hz: number, x: number, y: number, z: number, dx: number, dz: number, long: number, least: number): number => {
    const [wx, wy, wz] = [hx - x, hy - y, hz - z];
    const along = wx * dx + wz * dz;
    const room = along * along - (wx * wx + wy * wy + wz * wz) + long * long;
    return Math.max(least, along + Math.sqrt(Math.max(0, room))); // (where it cannot come to the ground at all, no further than right under itself)
  };

  return {
    now,
    wheel(line, phase, wheels, yet) { // (as a man does it: the foot is set down as far round ahead of the middle of its stance as it is left behind by the end of it, and swings from the one to the other; and the last step of a turn is set down where he is to stand, and not past that, to be put right after)
      const k = beatAt(phase);
      const back = wheels < 0;
      now.high = 0;
      const half = Math.min(FEET.twist * WHEEL.turned, (Math.abs(wheels) * line.stay[k]) / 2);
      const on = back ? 1 - line.on[k] : line.on[k];
      const through = throughAt(line, phase);
      now.down = !!line.down[k];
      now.through = now.down ? 0 : back ? 1 - through : through;
      [now.air, now.stance, now.left] = [line.air, line.stay[k], (1 - on) * line.stay[k]];
      const far = Math.min(half, Math.max(0, back ? -yet : yet));
      now.turn = (back ? -1 : 1) * (now.down ? half * (1 - 2 * on) : (half + far) * smooth(now.through) - half);
      const [c, s] = [Math.cos(now.turn), Math.sin(now.turn)];
      const [mx, mz] = line.mid;
      now.x = mx * c + mz * s;
      now.z = mz * c - mx * s;
    },
    set(i, line, x, z, phase, pace, swung, points, bound = null) {
      now.turn = now.high = 0;
      const leg = rig.legs[i];
      if (leg.hand && phase === null) { // (an arm that no loop has is its clip's, however the body goes under it)
        [now.x, now.z, now.down, now.through] = [x, z, true, 0];
        [now.air, now.stance, now.left] = [line.air, line.duty, line.duty];
        return;
      }
      if (leg.hand && phase !== null) [x, z] = [lineAt(line.x, phase), lineAt(line.z, phase)]; // (and one that a loop has goes by that alone: what its arms did before is a long way off, and is still in them)
      const [mx, mz] = line.mid;
      const [about, round, sx, sz] = leg.fore || leg.hand ? [breast, pace.chest, swung[2], swung[3]] : [pivot, pace.hips, swung[0], swung[1]];
      const [c, s] = [Math.cos(round), Math.sin(round)];
      const [ox, oz] = [mx - about[0], mz - about[2]];
      let [cx, cz] = [about[0] + ox * c + oz * s + sx, about[2] - ox * s + oz * c + sz];
      let [path, stride] = [pace.path, pace.stride];
      if (phase !== null && Math.abs(pace.yaw) > 0.02 && pace.under > 0.02) { // (as it wheels, each foot goes by the ground under it: the outer ones further, and one near the middle of the wheel hardly at all, that may even go the other way)
        const [vx, vz] = [(pace.left + pace.yaw * cz) / pace.under, (pace.ahead - pace.yaw * cx) / pace.under];
        const fast = Math.hypot(vx, vz);
        const speed = Math.max(1e-4, pace.speed);
        const same = Math.max(0, FEET.wheels[0] - fast); // (the less its own ground goes by, the more it goes as the body does)
        const [wx, wz] = [vx + (same * pace.left) / speed, vz + (same * pace.ahead) / speed];
        path += wrap(Math.atan2(wx, wz) - Math.atan2(pace.left, pace.ahead));
        stride *= Math.min(FEET.wheels[1], Math.max(fast, Math.min(FEET.wheels[0], Math.hypot(wx, wz))));
      }
      const [pc, ps] = [Math.cos(path), Math.sin(path)];
      const half = Math.max(1e-3, bound ? (bound.stays[i] * bound.long) / 2 : line.half * stride);
      if (leg.mate >= 0) { // going sidelong, one foot would come down in the other's track, and the legs through each other: they are kept apart, unless they stand too wide for that
        const lacks = FEET.apart - Math.abs(Math.cos(path - round));
        const meets = Math.min(1, Math.max(0, 2 - (2 * Math.abs(mx) * Math.abs(Math.sin(path - round))) / half));
        const wide = lacks > 0 ? Math.abs(mx) * lacks * meets * leg.side : 0; // half of their distance, to this one's side of the way it goes
        cx += wide * pc;
        cz -= wide * ps;
      }
      let ahead = (z - mz) * stride; // along the way it goes, and across it
      const across = (x - mx) * (bound ? 1 : stride);
      now.down = phase === null || (!line.once && !!line.down[beatAt(phase)]);
      [now.through, now.air, now.stance, now.left] = [phase === null || line.once ? 0 : throughAt(line, phase), line.air, line.duty, line.duty];
      if (phase !== null && line.once) {
        // where its hip is, and its ankle over the foot, as they are carried round
        const [px, pz] = [line.hip[0] - about[0], line.hip[2] - about[2]];
        const [hx, hy, hz] = [about[0] + px * c + pz * s + sx, line.hip[1] - FEET.sinks * leg.length, about[2] - px * s + pz * c + sz];
        const [tc, ts] = [Math.cos(points), Math.sin(points)];
        const [ax, ay, az] = [line.ankle[0] * tc + line.ankle[2] * ts, line.ankle[1], line.ankle[2] * tc - line.ankle[0] * ts];
        const least = FEET.shortest * leg.length;
        const [lands, leaves] = pace.back ? [FEET.reach[1], FEET.reach[0]] : FEET.reach; // (backward it comes down behind, and is taken up ahead)
        const front = reach(hx, hy, hz, cx + ax, line.floor + ay, cz + az, ps, pc, lands * line.span, least);
        const rolls = Math.max(0, Math.cos(path - points)); // (behind, the heel comes up over the toes: so much nearer and higher the ankle)
        const behind = reach(hx, hy, hz, cx + ax + ps * line.rolls[0] * rolls, line.floor + ay + line.rolls[1] * rolls, cz + az + pc * line.rolls[0] * rolls, -ps, -pc, leaves * line.span, least);
        if (bound) { // (each foot stands for no longer than the body takes to go over it)
          const trails = leg.fore ? behind : behind * (1 - bound.sits);
          const stays = (bound.stays[i] = Math.min(BOUNDS.longest, (front + trails) / bound.long));
          const on = part(phase - bound.lands[i]);
          [now.stance, now.air, now.down] = [stays, 1 - stays, on < stays];
          now.left = pace.back ? on : stays - on;
          const through = Math.max(0, (on - stays) / (1 - stays));
          now.through = now.down ? 0 : pace.back ? 1 - through : through;
          if (!now.down) now.high = BOUNDS.high * drawnUp(through);
          ahead = now.down ? front - on * bound.long : (front + trails) * brought(through) - trails;
          now.x = cx + across * pc + ahead * ps;
          now.z = cz - across * ps + ahead * pc;
          return;
        }
        const from = line.duty * Math.min(0.45, Math.max(0, (1 - front / half) / 2));
        const to = line.duty * Math.max(0.55, Math.min(1, (1 + behind / half) / 2));
        now.stance = to - from;
        now.air = 1 - now.stance;
        const on = part(phase - line.lands - from);
        now.down = on < now.stance;
        now.left = pace.back ? on : now.stance - on;
        const through = (on - now.stance) / now.air;
        now.through = now.down ? 0 : pace.back ? 1 - through : through;
        if (!now.down) ahead = Math.min(front, Math.max(-behind, ahead));
      } else if (pace.back && !now.down) now.through = 1 - now.through;
      now.x = cx + across * pc + ahead * ps;
      now.z = cz - across * ps + ahead * pc;
    },
  };
}
