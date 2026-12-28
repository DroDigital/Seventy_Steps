/**
 * Where each foot is drawn (docs/BOSS_MOTION.md). Its course (course.ts) says where it would be; this keeps a foot that bears weight where
 * it came down: the ground does not slide under it, however the body starts, stops, wheels or is flung. What a standing foot is left off
 * its course by goes in its next swing; and where none is coming (it has stopped, or it strikes), or not in time, it takes a step of its
 * own. Pure numbers, no Three.js.
 */

import { FEET, SLIP } from '../../../data/motion/motionTuning';
import type { MotionSteps } from '../../../data/motion/motionTypes';
import type { CreatureModel } from '../modelFormat';
import { createCourses } from './course';
import { fade, near, smooth } from './drift';
import { carries, landsIn, type Footwork } from './footwork';
import { BEATS, type Gait } from './gait';
import { wrap, type Pace, type Went } from './pace';
import type { Rig } from './rig';
import type { Skim } from './slip';
import { placeOn, type Stand } from './stand';

/** What its legs are about: a loop that walks it, neither (it stands, or strikes), or nothing that touches the ground. */
export interface Footing {
  loop: { gait: Gait; phase: number; rate: number; wheels: number } | null; // (`rate`: turns of it a second, now; `wheels`: of one that turns it where it stands, the radians it comes round in each, + to its left; else nought)
  clip: { work: Footwork; frame: number } | null; // a blow, a reel, an evasion of its own, and how far into it: it steps only when it must
  skim: Skim | null; // it steps aside from a blow (slip.ts)
  springs: boolean; // or springs from it, and none of its feet is on the ground
  free: boolean; // no foot is held (it flies, it rises out of the ground, it is dying)
  begun: boolean; // what it does with its legs has just changed
  swung: readonly [x: number, z: number]; // how far its hips are carried round to the side, a beast's that goes sidelong
}

interface Step {
  at: number; // how far through it
  over: number; // the seconds it takes
  high: number; // how high it goes
  was: number; // how far through a swing it was as this began: of one that was in the air already
  on: readonly [x: number, z: number] | null; // of a foot that was in the air as the body stopped: how much further on it comes down than where it is to stand
}

interface Foot {
  x: number; z: number; yaw: number; // where its point was drawn, and how it was turned, in the body's facing then
  ex: number; ez: number; turn: number; // how far that is off its course
  vx: number; vz: number; spin: number; // and how fast that changes, a second: a foot let go goes on from there, and is never flung
  gx: number; gz: number; // how fast it goes over the ground, metres a second to the body's left and ahead
  faces: number; // the way it points, by its clip
  down: boolean;
  out: { x: number; z: number; left: number; blow: boolean } | null; // it is set down so far from where it is to stand, to catch the body's weight or (`blow`) into a blow of its own, for so many seconds yet
  from: number | null; // how far through its swing it was taken up, when that was not as its loop has it (below nought: before it): it is lifted for what is left of it
  step: Step | null; // a step of its own
}

export interface Feet {
  /** Where each foot's ankle is to be (x, y, z) and how turned (a quaternion), for `reach`. */
  readonly at: Float32Array;
  readonly q: Float32Array;
  readonly down: Uint8Array;
  /** Of a foot in the air, how far through its swing it is (0 to 1), and the seconds left of that. */
  readonly through: Float32Array;
  readonly left: Float32Array;
  /** Of one a gait has set down, how far through its stance it is (0 to 1). */
  readonly stood: Float32Array;
  /** How far each belongs to the ground: 1, it is where `at` says; 0, its clip has it up off the ground, and it goes with the body. */
  readonly held: Float32Array;
  /** The legs whose feet have just come down of themselves: from a step of their own, not one of their loop's. */
  readonly landed: number[];
  /** How far each was out of its leg's reach when it was last drawn, of the leg's length: what draws it says (legs.ts). */
  readonly strain: Float32Array;
  place(stand: Stand, footing: Footing, pace: Pace, went: Went, dt: number): void;
  /** The phase of `gait` it best sets off at from where its feet stand: one of them ready to swing, the one on the side it goes to if it may. */
  sets(gait: Gait, pace: Pace): number;
  /** Foot `i` is snatched up from where it stands, `high` metres, and set down there again `over` seconds later (it was struck). */
  snatch(i: number, over: number, high: number): void;
  /** All of it is thrown off its feet: for so many seconds none of them is on the ground, and they go with the body. */
  flung(over: number): void;
  /** Foot `i` goes out, `x` and `z` metres from where it is to stand, to catch a body that is knocked off its balance; and back once it has stood there: `stays` seconds from now. */
  brace(i: number, x: number, z: number, over: number, high: number, stays: number): void;
  /** The same of a foot put out into a blow of its own: it stands there through that blow, and is brought back in a step before the end of it. */
  puts(i: number, x: number, z: number, over: number, high: number, stays: number): void;
  /** That blow is over before its time: what is out for it may come home. */
  recall(): void;
  /** Nothing is known of where its feet were. */
  forget(): void;
}

const NOWHERE = [0, 0] as const;

const E: [number, number] = [0, 0];

export function createFeet(model: CreatureModel, rig: Rig, spec: MotionSteps | null, stood: Gait, root: number): Feet {
  const n = rig.legs.length;
  const feet: Foot[] = rig.legs.map(() => ({ x: 0, z: 0, yaw: 0, ex: 0, ez: 0, turn: 0, vx: 0, vz: 0, spin: 0, gx: 0, gz: 0, faces: 0, down: true, out: null, from: null, step: null }));
  const [at, q, down] = [new Float32Array(n * 3), new Float32Array(n * 4), new Uint8Array(n)];
  const [through, left, passed, strain] = [new Float32Array(n), new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  const held = new Float32Array(n).fill(1);
  const landed: number[] = [];
  /** How long leg `i` is from joint to joint, its joints at `p`. */
  const spanOf = (i: number, at: (bone: number, c: number) => number): number => {
    const { bones } = rig.legs[i];
    let span = 0;
    for (let k = 1; k < bones.length; k++) span += Math.hypot(at(bones[k], 0) - at(bones[k - 1], 0), at(bones[k], 1) - at(bones[k - 1], 1), at(bones[k], 2) - at(bones[k - 1], 2));
    return span;
  };
  const spans = rig.legs.map((_, i) => spanOf(i, (b, c) => model.bones[b].at[c]));
  /** The seconds foot `i`, lifted by its clip outside a gait, has to be where that takes it: no more than till it is set down there. */
  const airOf = (clip: Footing['clip'], i: number): number => {
    const lands = clip ? landsIn(clip.work, n, clip.frame, i) / 60 : Infinity;
    return Math.max(1 / 60, Math.min(FEET.air * root, lands));
  };
  const v = new Float32Array(3);
  const abreast = n <= 2 ? 1 : n <= 4 ? 2 : Math.ceil(n / 4); // how many may be off the ground at once in steps of their own
  const courses = createCourses(model, rig);
  const course = courses.now;
  let begun = true;
  let thrown = -Infinity; // the seconds it is yet to be off its feet (below nought: since it was)
  let [wentLeft, wentAhead] = [0, 0]; // how the body went when they were last placed, metres a second

  const goesOut = (i: number, x: number, z: number, over: number, high: number, stays: number, blow: boolean): void => {
    const foot = feet[i];
    if (!foot.down || foot.step || foot.out) return;
    foot.out = { x, z, left: stays, blow };
    [foot.ex, foot.ez] = [foot.ex - x, foot.ez - z];
    foot.step = { at: 0, over, high, was: 0, on: null };
  };

  return {
    at, q, down, through, left, stood: passed, held, landed, strain,
    forget() {
      begun = true;
      thrown = -Infinity;
      strain.fill(0);
    },
    snatch(i, over, high) {
      const foot = feet[i];
      if (foot.down && !foot.step) foot.step = { at: 0, over, high, was: 0, on: null };
    },
    flung(over) {
      thrown = Math.max(thrown, over);
    },
    brace: (i, x, z, over, high, stays) => goesOut(i, x, z, over, high, stays, false),
    puts: (i, x, z, over, high, stays) => goesOut(i, x, z, over, high, stays, true),
    recall() {
      for (const { out } of feet) if (out?.blow) out.left = 0;
    },
    sets(gait, pace) {
      let [best, least] = [0, Infinity];
      for (let k = 0; k < BEATS; k++) {
        let cost = 0;
        for (let i = 0; i < n; i++) {
          const line = gait.feet[i];
          if (!line.bears) continue;
          courses.set(i, line, line.x[k], line.z[k], k / BEATS, pace, NOWHERE, feet[i].faces + pace.feet);
          const far = Math.hypot(course.x - feet[i].x, course.z - feet[i].z) / rig.legs[i].length;
          if (course.down) cost += far * far; // (it stands where it is, and is left that much further behind before it may be lifted)
          else cost += FEET.sets.late * (course.through - FEET.sets.at) ** 2 + (rig.legs[i].side * pace.left < 0 ? FEET.sets.crossed : 0);
        }
        if (cost < least) [best, least] = [k, cost];
      }
      return best / BEATS;
    },
    place(stand, footing, pace, went, dt) {
      const [cos, sin] = [Math.cos(went.yaw), Math.sin(went.yaw)];
      landed.length = 0;
      let stepping = 0;
      let needy = -1;
      let need = 1;
      for (let i = 0; i < n; i++) if (feet[i].step && feet[i].step!.at < FEET.next) stepping++;
      for (let i = 0; i < n; i++) {
        const [leg, foot] = [rig.legs[i], feet[i]];
        const long = leg.length;
        placeOn(model, stand, leg.point.bone, leg.point.at, v, 0);
        const [sx, sy, sz] = [v[0], v[1], v[2]];
        const ankle = leg.bones[leg.bones.length - 1];
        const [turnY, turnW] = [stand.q[ankle * 4 + 1], stand.q[ankle * 4 + 3]]; // (how far it is turned about the upright, whatever else it does)
        if (stood.feet[i].aims && Math.hypot(turnY, turnW) > 0.4) foot.faces = wrap(2 * Math.atan2(turnY, turnW));
        const line = (footing.loop?.gait ?? stood).feet[i];
        const wheels = footing.loop?.wheels ?? 0;
        const loop = (wheels ? line.duty < 1 : line.bears) ? footing.loop : null;
        if (loop && wheels) courses.wheel(line, loop.phase, wheels);
        else courses.set(i, line, sx, sz, loop ? loop.phase : null, pace, footing.swung, foot.faces + pace.feet);
        const points = (loop && wheels && line.aims ? line.faces : foot.faces) + pace.feet + course.turn; // the way it is to point
        const { skim } = footing;
        const grown = spans[i] > 0 ? smooth((spanOf(i, (b, c) => stand.p[b * 3 + c]) / spans[i] - FEET.grown[0]) / (FEET.grown[1] - FEET.grown[0])) : 1; // (a leg drawn in to nothing, as a body gathers itself up into its robe, stands on nothing)
        if (foot.out && (loop || skim || (footing.clip && !foot.out.blow) || footing.free || (foot.out.left -= dt) <= 0)) {
          [foot.ex, foot.ez] = [foot.ex + foot.out.x, foot.ez + foot.out.z];
          if (foot.out.blow && footing.clip && foot.down && !foot.step) foot.step = { at: 0, over: FEET.settle * root, high: 0.8 * (spec?.lift ?? FEET.lift) * long, was: 0, on: null };
          foot.out = null;
        }
        const [outX, outZ] = skim && !skim.down[i] ? [skim.at[i * 2], skim.at[i * 2 + 1]] : foot.out ? [foot.out.x, foot.out.z] : NOWHERE;
        const [tx, tz] = [course.x + outX, course.z + outZ];
        // where it was drawn, as the body has it now that it has moved and turned
        const [wx, wz] = [foot.x * cos - foot.z * sin - went.left, foot.x * sin + foot.z * cos - went.ahead];
        const wasYaw = foot.yaw - went.yaw;
        const most = FEET.most * long;
        const was = foot.down;
        let swung = course.through; // how far through its swing it is
        let early = false;
        if (loop) {
          foot.down = course.down;
          if (wheels && foot.down && !was) landed.push(i); // (its walk's steps are told of by the loop's own marks)
          const lifted = !was && foot.from !== null && foot.from < 0; // (picked up before its time, and not down since)
          if (foot.down && course.left < FEET.soon * course.stance && (lifted || (was && !foot.step && strain[i] > FEET.strain))) {
            [foot.down, early, swung] = [false, true, -course.left / Math.max(0.02, course.air)];
          }
        } else if (skim) {
          foot.down = !!skim.down[i];
          if (!foot.down) swung = skim.through[i];
          else if (!was) landed.push(i);
        } else {
          foot.down = (!footing.loop || !!wheels) && grown > 0.5 && sy < stood.feet[i].floor + FEET.low * long * (was ? 1.6 : 1);
          if (foot.down && Math.hypot(went.left, went.ahead) * FEET.swift[was ? 0 : 1] * (1 / 60 / Math.max(dt, 1e-4)) > most) foot.down = false;
          if (foot.down && footing.clip && carries(footing.clip.work, n, footing.clip.frame, i, FEET.carried * long, went.left / dt, went.ahead / dt)) foot.down = false;
        }
        let [ex, ez, turn] = [foot.ex * cos - foot.ez * sin, foot.ex * sin + foot.ez * cos, foot.turn];
        if (begun || footing.free) { // (nothing is held: it goes to where its clip has it, if it was not there)
          const kept = begun ? 0 : Math.exp(-dt / FEET.loosen);
          [foot.ex, foot.ez, foot.turn, foot.vx, foot.vz, foot.spin, foot.step, foot.from] = [ex * kept, ez * kept, turn * kept, 0, 0, 0, null, null];
        } else {
          const cut = !!foot.step && !foot.down && !(foot.step.on && !loop); // its loop takes up a foot that was at a step of its own
          if (cut) foot.step = null;
          const leaves = !!skim && was && !foot.down; // a step aside takes it off the ground: its course is somewhere else at once, and it goes there from where it stood
          const taken = (footing.begun && !foot.down) || cut || leaves; // its clip has changed under it, and it goes on from where it was
          if ((taken && !leaves) || (early && was)) foot.from = swung;
          else if (foot.down) foot.from = null;
          if (taken) { // ...as it went: over the ground, or, where the body has stopped, against the body
            const stops = !loop && !skim && footing.begun;
            [foot.vx, foot.vz, foot.spin] = stops ? [foot.gx - wentLeft, foot.gz - wentAhead, 0] : [foot.gx - went.left / dt, foot.gz - went.ahead / dt, 0]; // (its course, new, is measured from the next picture on: until then that goes with the body)
            [foot.ex, foot.ez, foot.turn] = [wx + went.left + foot.vx * dt - tx, wz + went.ahead + foot.vz * dt - tz, wrap(wasYaw - points)];
            if (stops) { // it is set down a little further on than where it is to stand, and put right after
              const fast = Math.hypot(foot.vx, foot.vz);
              const on = Math.min(FEET.on[0], (FEET.on[1] * long) / Math.max(1e-3, fast));
              foot.step = { at: 0, over: (footing.clip ? FEET.quick : FEET.lands) * (spec?.quick ?? 1) * root, high: 0.5 * (spec?.lift ?? FEET.lift) * long, was: through[i], on: footing.clip ? [0, 0] : [foot.vx * on, foot.vz * on] };
            }
          } else if (foot.down && !foot.step) { // it stands where it stood
            [foot.ex, foot.ez, foot.turn] = [wx - tx, wz - tz, wrap(wasYaw - points)];
            if (!footing.begun) [foot.vx, foot.vz, foot.spin] = [(foot.ex - ex) / dt, (foot.ez - ez) / dt, wrap(foot.turn - turn) / dt];
            else [foot.vx, foot.vz, foot.spin] = [-went.left / dt, -went.ahead / dt, 0];
          } else if (foot.step) { // to where it is bound, that much ahead of a body that goes on
            const s = foot.step;
            if (footing.begun) { // (that is somewhere else now: it goes there from where it is, as it went)
              [ex, ez, turn] = [wx - tx, wz - tz, wrap(wasYaw - points)];
              [foot.vx, foot.vz, foot.spin] = [foot.gx - went.left / dt, foot.gz - went.ahead / dt, 0];
            }
            const time = Math.min(FEET.lead * s.over, (0.4 * most) / Math.max(1e-3, pace.speed));
            const [lx, lz, lt] = loop ? [0, 0, 0] : [pace.left * time + (s.on?.[0] ?? 0), pace.ahead * time + (s.on?.[1] ?? 0), Math.min(0.5, Math.max(-0.5, pace.yaw * FEET.lead * s.over))];
            const over = (1 - s.at) * s.over;
            fade(E, ex - lx, foot.vx, over, dt);
            [foot.ex, foot.vx] = [E[0] + lx, E[1]];
            fade(E, ez - lz, foot.vz, over, dt);
            [foot.ez, foot.vz] = [E[0] + lz, E[1]];
            fade(E, turn - lt, foot.spin, over, dt);
            [foot.turn, foot.spin] = [E[0] + lt, E[1]];
            s.at = Math.min(1, s.at + dt / s.over);
            if (s.at >= 1) {
              foot.step = null;
              landed.push(i);
            }
          } else { // in the air: what it is off by is gone when it comes down
            const over = loop ? Math.min(FEET.longest * root, ((1 - swung) * course.air) / Math.max(1e-3, loop.rate)) : skim ? Math.max(dt, skim.left[i] * SLIP.soon) : airOf(footing.clip, i);
            fade(E, ex, foot.vx, over, dt);
            [foot.ex, foot.vx] = E;
            fade(E, ez, foot.vz, over, dt);
            [foot.ez, foot.vz] = E;
            fade(E, turn, foot.spin, over, dt);
            [foot.turn, foot.spin] = E;
          }
          const rests = foot.down && !foot.step;
          const [ox, oz, turns] = rests && loop && wheels ? [tx - line.mid[0], tz - line.mid[1], course.turn] : [0, 0, 0]; // (a foot the body comes round over is as far off as it is from the middle of its stance, wherever its course has it by now)
          const far = Math.hypot(foot.ex + ox, foot.ez + oz);
          const furthest = rests ? most : most * FEET.sweeps; // dragged at the end of its reach (one in the air is on its way there)
          if (far > furthest) [foot.ex, foot.ez, foot.vx, foot.vz] = [((foot.ex + ox) * furthest) / far - ox, ((foot.ez + oz) * furthest) / far - oz, 0, 0];
          const about = FEET.twist * (rests ? 1 : FEET.sweeps);
          if (Math.abs(foot.turn + turns) > about) [foot.turn, foot.spin] = [Math.sign(foot.turn + turns) * about - turns, 0];
          // a step of its own, where no loop will take it, or not in time: the one furthest off first
          if (foot.down && !foot.step && (skim ? skim.rests : loop || footing.clip || -pace.going > FEET.rest * root)) {
            const [near, round] = footing.clip ? FEET.strikes : FEET.stands;
            const wants = loop ? (Math.hypot(foot.ex, foot.ez) > FEET.shortest * long ? Math.max(strain[i] / FEET.strain, far / (0.9 * most)) : 0) : Math.max(far / (near * long), Math.abs(foot.turn) / round);
            if (wants > need) [need, needy] = [wants, i];
          }
        }
        let lift = 0;
        let tip = 0;
        let u = swung;
        if (foot.step) {
          lift = foot.step.high * Math.sin(Math.PI * foot.step.at ** 0.8);
          tip = FEET.tip * Math.sin(2 * Math.PI * foot.step.at) * (1 - foot.step.at);
        } else if (foot.from !== null) { // (taken up part way through its swing, or before it, it is lifted as for a whole one)
          u = Math.max(0, swung - foot.from) / Math.max(1e-3, 1 - foot.from);
          lift = Math.max(0, (spec?.lift ?? FEET.lift) * long * 0.8 * Math.sin(Math.PI * u ** 0.8) - (sy - line.floor));
        }
        if (skim && !foot.down) [lift, tip] = [Math.max(0, skim.high[i] - (sy - line.floor)), skim.tip[i]];
        if (loop) lift = Math.max(lift, line.floor + (foot.down ? 0 : (spec?.clear ?? FEET.clear) * long * Math.sin(Math.PI * u)) - sy); // (no foot stands in the ground, nor is dragged through it)
        const [X, Z] = [tx + foot.ex, tz + foot.ez];
        const turned = points - foot.faces + foot.turn;
        [foot.gx, foot.gz] = begun || dt <= 0 ? [0, 0] : [(X - wx) / dt, (Z - wz) / dt];
        [foot.x, foot.z, foot.yaw] = [X, Z, points + foot.turn];
        // the ankle, carried round its point with the foot
        const [ax, ay, az] = [stand.p[ankle * 3] - sx, stand.p[ankle * 3 + 1] - sy, stand.p[ankle * 3 + 2] - sz];
        const [tc, ts] = [Math.cos(turned), Math.sin(turned)];
        at[i * 3] = X + ax * tc + az * ts;
        at[i * 3 + 1] = sy + lift + ay;
        at[i * 3 + 2] = Z - ax * ts + az * tc;
        const [hc, hs] = [Math.cos(turned / 2), Math.sin(turned / 2)];
        let o = ankle * 4;
        let [x, y, z, w] = [stand.q[o], stand.q[o + 1], stand.q[o + 2], stand.q[o + 3]];
        if (tip) { // (its heel comes up first)
          const [c, s] = [Math.cos(tip / 2), Math.sin(tip / 2)];
          const [lx, lz] = [Math.cos(foot.faces) * s, -Math.sin(foot.faces) * s];
          [x, y, z, w] = [c * x + lx * w - lz * y, c * y + lz * x - lx * z, c * z + lz * w + lx * y, c * w - lx * x - lz * z];
        }
        o = i * 4;
        q[o] = hc * x + hs * z;
        q[o + 1] = hc * y + hs * w;
        q[o + 2] = hc * z - hs * x;
        q[o + 3] = hc * w - hs * y;
        down[i] = foot.down && !foot.step ? 1 : 0;
        passed[i] = down[i] && loop ? 1 - course.left / course.stance : 0;
        through[i] = down[i] ? 0 : foot.step ? foot.step.was + (1 - foot.step.was) * foot.step.at : u;
        left[i] = down[i] ? 0 : foot.step ? (1 - foot.step.at) * foot.step.over : loop ? ((1 - swung) * course.air) / Math.max(1e-3, loop.rate) : skim ? skim.left[i] : FEET.air * root;
        const rears = leg.fore && !loop && !skim ? 1 - smooth((strain[i] - FEET.rears[0]) / (FEET.rears[1] - FEET.rears[0])) : 1; // (a forepaw is let go of the ground by a trunk that has risen away from it)
        const holds = footing.springs || thrown > 0 || (footing.free && !loop) || grown < 0.5 ? 0 : rears * (loop || skim || foot.down || foot.step ? 1 : 1 - smooth(((sy - line.floor) / long - FEET.raised[0]) / (FEET.raised[1] - FEET.raised[0])));
        held[i] = begun || thrown > 0 ? holds : held[i] + (holds - held[i]) * near((thrown > -FEET.picks * root ? 0.1 : 0.04) * root, dt);
      }
      thrown -= dt;
      if (needy >= 0 && stepping < abreast && spec) {
        const foot = feet[needy];
        const long = rig.legs[needy].length;
        const far = Math.hypot(foot.ex, foot.ez);
        const over = (footing.clip || footing.loop ? FEET.quick : FEET.settle) * (spec.quick ?? 1) * root;
        foot.step = { at: 0, over, on: null, was: 0, high: (spec.lift ?? FEET.lift) * long * Math.min(1, 0.4 + far / (0.25 * long)) };
      }
      begun = false;
      if (dt > 0) [wentLeft, wentAhead] = [went.left / dt, went.ahead / dt];
    },
  };
}
