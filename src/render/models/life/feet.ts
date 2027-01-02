/**
 * Where each foot is drawn (docs/BOSS_MOTION.md). Its course (course.ts) says where it would be; this keeps a foot that bears weight where
 * it came down: the ground does not slide under it, however the body starts, stops, wheels or is flung. What a standing foot is left off
 * its course by goes in its next swing; and where none is coming (it has stopped, or it strikes), or not in time, it takes a step of its
 * own. Pure numbers, no Three.js.
 */

import { FEET, LEANS, ROLL, SLIP } from '../../../data/motion/motionTuning';
import type { MotionSteps } from '../../../data/motion/motionTypes';
import type { CreatureModel } from '../modelFormat';
import type { Bound } from './bound';
import { createCourses, type Swung } from './course';
import { fade, near, smooth } from './drift';
import { carries, landsIn, rakes, swept, type Footwork } from './footwork';
import { BEATS, type Gait } from './gait';
import { wrap, type Pace, type Went } from './pace';
import { staffsOf, type Rig } from './rig';
import type { Skim } from './slip';
import { placeOn, type Stand } from './stand';
import { feltAt, lowestOf, lowestPoint, tipOver, treadsOf, type Tread } from './tread';

/** What its legs are about: a loop that walks it, neither (it stands, or strikes), or nothing that touches the ground. */
export interface Footing {
  loop: { gait: Gait; phase: number; rate: number; wheels: number; bound: Bound | null } | null; // (`rate`: turns of it a second, now; `wheels`: of one that turns it where it stands, the radians it comes round in each, + to its left; else nought; `bound`: it goes in bounds, and that is their phase)
  clip: { work: Footwork; frame: number } | null; // a blow, a reel, an evasion of its own, and how far into it: it steps only when it must
  yet: number; // how far it has still to come round where it stands, radians, + to its left (Infinity, or less than nought for that: nobody knows)
  skim: Skim | null; // it steps aside from a blow (slip.ts)
  springs: boolean; // or springs from it, and none of its feet is on the ground
  free: boolean; // no foot is held (it flies, it rises out of the ground, it is dying)
  whole: boolean; // an act has the whole body: none of its feet is held where it stood, but each is where that act has it, whatever else is laid on its hips
  falls: boolean; // it is dying, and comes down on the ground: deathFall.ts keeps what has
  begun: boolean; // what it does with its legs has just changed
  swung: Swung; // how far it is carried aside, a beast that goes sidelong
}

interface Step {
  at: number; // how far through it
  over: number; // the seconds it takes
  high: number; // how high it goes
  was: number; // how far through a swing it was as this began: of one that was in the air already
  starts?: number; // how soon it is off the ground, where it is not as a foot is that is set right of its own will (1: in the middle of it; the less, the sooner)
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
  high: number | null; // held by nothing, how high over the ground it was drawn; else null
  bears: number; // the seconds it is to stay where it has just come down out of the air
  on: number; // which point of its sole touched the ground last...
  px: number; pz: number; // ...and where that was drawn, in the body's facing then
  does: number; // of a hand: whether it was in the air (0), lay on the ground (1) or was at a step of its own (2)...
  y: number; // ...how high its point was drawn...
  off: number; // ...how far it yet is, since that changed, from where it is to be, metres up (or a foot, since its own step was cut short)...
  rose: number; tip: number; // ...how fast it rose, metres a second, and how far its heel was up of itself...
  puts: number; // ...how far a hand that was up is set down to throw it aside (`MotionSteps.plants`)...
  sinks: number; falls: number; heel: number; // ...of a foot whose own step was cut short: how fast `off` changes, the seconds till there is nothing left of it, and how far its heel is yet up besides what it does now...
  over: number; // ...how high over the ground the lowest of it is kept as it goes along...
  sx: number; sz: number; // ...and where its clip had it, in the body's own space
  led: boolean; // its loop had it on the ground
}

export interface Feet {
  /** The sole of each. */
  readonly treads: readonly Tread[];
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
  /** And how high the lowest of it is to be over the ground at the least, metres: nought of one that stands. */
  readonly clear: Float32Array;
  /** Which are on their way over the ground because a blow has them go there (1). */
  readonly drawn: Uint8Array;
  /** And how far (0 to 1) it may lie in the ground as its clip has it: that of a body that comes up out of it, or goes down into it. */
  readonly deep: Float32Array;
  /** Which are held by nothing at all (1): those of a body in a leap, thrown off its feet, or about an act of the whole of it. */
  readonly loose: Uint8Array;
  /** Which stand, and the ground is only just taking hold of them (1): they are held where they have come to be drawn, not drawn to where they were to be. */
  readonly comes: Uint8Array;
  /** And which something else has taken from the ground (1): a hand that has gone to a wound. */
  readonly taken: Uint8Array;
  /** How far up on its toes each may stand, radians, before it is out of its leg's reach. */
  readonly tips: Float32Array;
  /** The legs whose feet have just come down of themselves: from a step of their own, not one of their loop's. */
  readonly landed: number[];
  /** How far each was out of its leg's reach when it was last drawn, of the leg's length: what draws it says (legs.ts). */
  readonly strain: Float32Array;
  place(stand: Stand, footing: Footing, pace: Pace, went: Went, dt: number): void;
  /** Foot `i`, held by nothing or not yet quite, has come to be drawn at `x`, `z` (to the body's left, and ahead), pointing the way `yaw`, or as it did (null), and `high` metres over the ground: it is there that it is set down. */
  lies(i: number, x: number, z: number, yaw: number | null, high: number): void;
  /** The phase of `gait` it best sets off at from where its feet stand: one of them ready to swing, the one on the side it goes to if it may. */
  sets(gait: Gait, pace: Pace): number;
  /** Foot `i` is snatched up from where it stands, `high` metres, and set down there again `over` seconds later; struck, it `starts` from the ground at once, knocked off (x, z), metres to the body's left and ahead. */
  snatch(i: number, over: number, high: number, starts?: number, x?: number, z?: number): void;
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
const FURTHEST = 27 / 4; // how fast a thing has to be started to come one unit off before it is back where it was (`fade`), in the time it has for that
const NOT = [0, 0, 0, 0] as const;

const E: [number, number] = [0, 0];

/** How far off the ground a foot is, `u` through its way over it: off it at once, and down on it as quickly, so that neither its toes nor its heel are seen to brush along it. */
const rise = (u: number): number => 1 - Math.abs(2 * Math.min(1, Math.max(0, u)) - 1) ** FEET.rise;

export function createFeet(model: CreatureModel, rig: Rig, spec: MotionSteps | null, stood: Gait, root: number): Feet {
  const n = rig.legs.length;
  const staffs = staffsOf(rig);
  const own = root > 1 ? root ** FEET.sooner : root; // the time a foot that is only set right takes: it goes a hand's breadth and not a stride, and a giant that has stopped does not stand with a paw in the air
  const feet: Foot[] = rig.legs.map(() => ({ x: 0, z: 0, yaw: 0, ex: 0, ez: 0, turn: 0, vx: 0, vz: 0, spin: 0, gx: 0, gz: 0, faces: 0, down: true, out: null, from: null, step: null, high: null, bears: 0, on: 0, px: 0, pz: 0, does: 1, y: 0, off: 0, rose: 0, heel: 0, tip: 0, sinks: 0, falls: 0, puts: 0, over: 0, sx: 0, sz: 0, led: false }));
  const [at, q, down] = [new Float32Array(n * 3), new Float32Array(n * 4), new Uint8Array(n)];
  const [through, left, passed, strain] = [new Float32Array(n), new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  const held = new Float32Array(n).fill(1);
  const clear = new Float32Array(n);
  const drawn = new Uint8Array(n);
  const deep = new Float32Array(n);
  const loose = new Uint8Array(n);
  const comes = new Uint8Array(n);
  const away = new Uint8Array(n);
  const tips = new Float32Array(n).fill(ROLL.toes);
  const landed: number[] = [];
  /** How long leg `i` is from joint to joint, its joints at `p`. */
  const spanOf = (i: number, at: (bone: number, c: number) => number): number => {
    const { bones } = rig.legs[i];
    let span = 0;
    for (let k = 1; k < bones.length; k++) span += Math.hypot(at(bones[k], 0) - at(bones[k - 1], 0), at(bones[k], 1) - at(bones[k - 1], 1), at(bones[k], 2) - at(bones[k - 1], 2));
    return span;
  };
  const spans = rig.legs.map((_, i) => spanOf(i, (b, c) => model.bones[b].at[c]));
  const treads = treadsOf(model, rig.legs);
  /** The seconds foot `i`, lifted by its clip outside a gait, has to be where that takes it: no more than till it is set down there. */
  const airOf = (clip: Footing['clip'], i: number): number => {
    const lands = clip ? landsIn(clip.work, n, clip.frame, i) / 60 : Infinity;
    return Math.max(1 / 60, Math.min(FEET.air * root, lands));
  };
  const v = new Float32Array(3);
  const tipped = new Float32Array(3); // how far its ankle is carried as a foot is tipped
  const abreast = n <= 2 ? 1 : n <= 4 ? 2 : Math.ceil(n / 4); // how many may be off the ground at once in steps of their own
  const courses = createCourses(model, rig);
  const course = courses.now;
  let begun = true;
  let skims = false; // it is about a step aside from a blow
  let thrown = -Infinity; // the seconds it is yet to be off its feet (below nought: since it was)
  let [wentLeft, wentAhead] = [0, 0]; // how the body went when they were last placed, metres a second

  /** How far what foot `i` touched the ground with last is from its point (that `stand` has at `x`, `z`), the foot turned by `round`: as its heel comes down, and as it goes over its toes, it is not its middle that stays where it is. */
  const touching = (i: number, stand: Stand, x: number, z: number, round: number): readonly [number, number] => {
    feltAt(model, stand, treads[i], feet[i].on, v);
    const [dx, dz] = [v[0] - x, v[2] - z];
    const [c, s] = [Math.cos(round), Math.sin(round)];
    return [dx * c + dz * s, dz * c - dx * s];
  };

  const goesOut = (i: number, x: number, z: number, over: number, high: number, stays: number, blow: boolean): void => {
    const foot = feet[i];
    if (!foot.down || foot.step || foot.out) return;
    foot.out = { x, z, left: stays, blow };
    [foot.ex, foot.ez] = [foot.ex - x, foot.ez - z];
    foot.step = { at: 0, over, high, was: 0, on: null };
  };

  return {
    treads, at, q, down, through, left, stood: passed, held, clear, drawn, deep, loose, comes, taken: away, tips, landed, strain,
    forget() {
      begun = true;
      thrown = -Infinity;
      strain.fill(0);
    },
    snatch(i, over, high, starts, x = 0, z = 0) {
      const foot = feet[i];
      if (starts && (x || z)) [foot.vx, foot.vz] = [(FURTHEST * x) / over, (FURTHEST * z) / over]; // (one that is in the air already as well; and one that is on its way aside from a blow comes down where and when that has it)
      if ((foot.down || (starts && !skims)) && !foot.step) foot.step = { at: 0, over, high, was: 0, on: null, starts };
    },
    flung(over) {
      thrown = Math.max(thrown, over);
    },
    brace: (i, x, z, over, high, stays) => goesOut(i, x, z, over, high, stays, false),
    puts: (i, x, z, over, high, stays) => goesOut(i, x, z, over, high, stays, true),
    lies(i, x, z, yaw, high) {
      const foot = feet[i];
      foot.high = high;
      [foot.ex, foot.ez] = [foot.ex + x - foot.x, foot.ez + z - foot.z];
      const [ox, oz] = [foot.px - foot.x, foot.pz - foot.z];
      [foot.x, foot.z, foot.px, foot.pz] = [x, z, x + ox, z + oz];
      if (yaw === null || rig.legs[i].hand || !stood.feet[i].aims) return; // (a hand is turned as it is given: hands.ts)
      const [c, s] = [Math.cos(yaw - foot.yaw), Math.sin(yaw - foot.yaw)];
      [foot.px, foot.pz] = [x + ox * c + oz * s, z + oz * c - ox * s];
      foot.turn = wrap(foot.turn + yaw - foot.yaw);
      foot.yaw = yaw;
    },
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
          courses.set(i, line, line.x[k], line.z[k], k / BEATS, pace, NOT, feet[i].faces + pace.feet);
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
        if (!leg.hand && stood.feet[i].aims && Math.hypot(turnY, turnW) > 0.4) foot.faces = wrap(2 * Math.atan2(turnY, turnW));
        const line = (footing.loop?.gait ?? stood).feet[i];
        const wheels = footing.loop?.wheels ?? 0;
        const loop = line.bears && (!wheels || line.duty < 1) ? footing.loop : null;
        const [from, whole] = [Math.max(FEET.under[0] * long, FEET.deep[0]), Math.max(FEET.under[1] * long, FEET.deep[1])];
        const sunk = !leg.hand && stood.feet[i].floor - (loop ? line.floor : sy) >= whole; // (it goes on the sea's floor, his breast in the water: nothing of it is set down here, or heard)
        loose[i] = footing.springs || thrown > 0 || away[i] || sunk || (footing.free && !loop && !footing.whole) ? 1 : 0;
        const bound = loop?.bound ?? null;
        if (loop && wheels) courses.wheel(line, loop.phase, wheels, footing.yet);
        else courses.set(i, line, sx, sz, loop ? loop.phase : null, pace, footing.swung, foot.faces + pace.feet, bound);
        const goes = !!loop && !bound && !footing.begun && foot.led && !course.down; // its course takes it up in this picture
        foot.led = !!loop && course.down;
        const points = leg.hand ? 0 : (loop && wheels && line.aims ? line.faces : foot.faces) + pace.feet + course.turn; // the way it is to point (a hand is turned as it is given: hands.ts)
        const { skim } = footing;
        const flat = leg.hand ? sy - lowestOf(model, stand, treads[i]) : null; // how high its point is where it lies on the ground: a hand's, as it is turned now
        const floor = flat ?? line.floor;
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
        const wasYaw = leg.hand ? 0 : foot.yaw - went.yaw;
        const most = FEET.most * long;
        const was = foot.down;
        const stepped = foot.step;
        let swung = course.through; // how far through its swing it is
        let early = false;
        if (loop) {
          foot.down = course.down || (!!leg.hand && !!foot.step); // (a hand's own step is not cut short: below)
          if ((wheels || bound) && foot.down && !was && !sunk) landed.push(i); // (its walk's steps are told of by the loop's own marks)
          const lifted = !was && foot.from !== null && foot.from < 0; // (picked up before its time, and not down since)
          if (foot.down && course.left < FEET.soon * course.stance && (lifted || (was && !foot.step && strain[i] > FEET.strain))) {
            [foot.down, early, swung] = [false, true, -course.left / Math.max(0.02, course.air)];
          }
        } else if (skim) {
          foot.down = !!skim.down[i];
          if (!foot.down) swung = skim.through[i];
          else if (!was && !sunk) landed.push(i);
        } else {
          if (foot.high !== null && foot.high < FEET.touches * long && !loose[i]) [foot.step, foot.bears] = [null, FEET.bears]; // (a body in a leap comes down on it here)
          foot.bears -= dt;
          foot.down = (!footing.loop || !!wheels) && grown > 0.5 && (foot.bears > 0 || sy < (flat ?? stood.feet[i].floor) + FEET.low * long * (was ? 1.6 : 1));
          if (foot.down && !skim && Math.hypot(went.left, went.ahead) * FEET.swift[was ? 0 : 1] * (1 / 60 / Math.max(dt, 1e-4)) > most) foot.down = false;
          if (!was && !footing.clip && !stood.feet[i].bears && (leg.hand || foot.bears <= 0)) foot.down = false; // (one it had in the air as it stopped goes home to its side: it only passes over the ground)
          const [left, ahead] = [went.left / dt, went.ahead / dt];
          if (foot.down && !was && !begun && !footing.clip && !leg.hand && rakes((sx - foot.sx) / dt, (sz - foot.sz) / dt, FEET.carried * long, left, ahead)) foot.down = false; // (a blow that left it in the air is over, and its pose brings it home low over the ground: it comes down there, and not on the way)
          if (foot.down && leg.hand) { // (what a blow does with a hand is measured as it is played: a giant stoops into the same blow, to what stands at his feet)
            if (!begun && rakes((sx - foot.sx) / dt, (sz - foot.sz) / dt, LEANS.rakes * long, left, ahead)) foot.down = false;
            else if (footing.clip && swept(footing.clip.work, n, footing.clip.frame, i, left, ahead)) foot.down = false; // (nor is one that wades held where it turns about)
          } else if (foot.down && footing.clip && carries(footing.clip.work, n, footing.clip.frame, i, FEET.carried * long, left, ahead)) foot.down = false;
        }
        let [ex, ez, turn] = [foot.ex * cos - foot.ez * sin, foot.ex * sin + foot.ez * cos, foot.turn];
        if (leg.hand && loop && was && !foot.down && !begun) { // (a loop that takes a hand up with too little of its swing left for the way it has to go leaves it to a step of its own)
          const needs = (Math.hypot(ex, ez) * root) / (LEANS.hurries * long);
          if (needs > ((1 - swung) * course.air) / Math.max(1e-3, loop.rate)) {
            foot.step = { at: 0, over: needs, high: (spec?.lift ?? FEET.lift) * long, was: 0, on: null };
            [foot.down, foot.vx, foot.vz, foot.spin] = [true, -went.left / dt, -went.ahead / dt, 0];
          }
        }
        if (begun || footing.free) { // (nothing is held: it goes to where its clip has it, if it was not there)
          const kept = begun ? 0 : Math.exp(-dt / FEET.loosen);
          [foot.ex, foot.ez, foot.turn, foot.vx, foot.vz, foot.spin, foot.step, foot.from] = [ex * kept, ez * kept, turn * kept, 0, 0, 0, null, null];
        } else {
          const cut = !!foot.step && !foot.down && (!!loop || !!skim || !(foot.step.on || foot.step.starts)); // its loop, or a step aside, takes up a foot that was at a step of its own
          if (cut) foot.step = null;
          const leaves = !!skim && was && !foot.down; // a step aside takes it off the ground: its course is somewhere else at once, and it goes there from where it stood
          const taken = (footing.begun && !foot.down) || cut || leaves; // its clip has changed under it, and it goes on from where it was
          if ((taken && !leaves) || (early && was)) foot.from = swung;
          else if (foot.down) foot.from = null;
          if (taken) { // ...as it went: over the ground, or, where the body has stopped, against the body
            const stops = !loop && !skim && footing.begun && !leg.hand && stood.feet[i].bears; // (a hand in the air is not due on the ground: it goes to where its arm has it)
            [foot.vx, foot.vz, foot.spin] = stops ? [foot.gx - wentLeft, foot.gz - wentAhead, 0] : [foot.gx - went.left / dt, foot.gz - went.ahead / dt, 0]; // (its course, new, is measured from the next picture on: until then that goes with the body)
            [foot.ex, foot.ez, foot.turn] = [wx + went.left + foot.vx * dt - tx, wz + went.ahead + foot.vz * dt - tz, wrap(wasYaw - points)];
            if (stops) { // it is set down a little further on than where it is to stand, and put right after
              const fast = Math.hypot(foot.vx, foot.vz);
              const on = Math.min(FEET.on[0], (FEET.on[1] * long) / Math.max(1e-3, fast));
              foot.step = { at: 0, over: (footing.clip ? FEET.quick * root : FEET.lands * own) * (spec?.quick ?? 1), high: Math.max(0.5, Math.min(1.5, Math.hypot(foot.ex, foot.ez) / (0.5 * long))) * (spec?.lift ?? FEET.lift) * long, was: through[i], on: footing.clip ? [0, 0] : [foot.vx * on, foot.vz * on] };
            }
          } else if (foot.down && !foot.step) { // it stands where it stood
            const [heldX, heldZ] = touching(i, stand, sx, sz, wasYaw - foot.faces);
            [foot.ex, foot.ez, foot.turn] = [foot.px * cos - foot.pz * sin - went.left - heldX - tx, foot.px * sin + foot.pz * cos - went.ahead - heldZ - tz, wrap(wasYaw - points)];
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
              if (!sunk) landed.push(i);
            }
          } else { // in the air: what it is off by is gone when it comes down
            if (goes) [ex, ez] = [wx + foot.gx * dt - tx, wz + foot.gz * dt - tz]; // (in the air its course has it no further behind than its leg can reach, and is there at once: it goes there from where it stood)
            const over = loop ? Math.min(FEET.longest * root, ((1 - swung) * course.air) / Math.max(1e-3, loop.rate)) : skim ? Math.max(dt, skim.left[i] * SLIP.soon) : airOf(footing.clip, i);
            fade(E, ex, foot.vx, over, dt);
            [foot.ex, foot.vx] = E;
            fade(E, ez, foot.vz, over, dt);
            [foot.ez, foot.vz] = E;
            fade(E, turn, foot.spin, over, dt);
            [foot.turn, foot.spin] = E;
          }
          const rests = foot.down && !foot.step;
          const [ox, oz, turns] = rests && loop && wheels ? [tx - line.mid[0], tz - line.mid[1], course.turn] : rests && skim ? [-skim.lag[0], -skim.lag[1], 0] : [0, 0, 0]; // (a foot the body comes round over is as far off as it is from the middle of its stance, wherever its course has it by now; and one that is pushed off from as it is from the body as that is drawn)
          const far = Math.hypot(foot.ex + ox, foot.ez + oz);
          if (rests && (far > most || Math.abs(foot.turn + turns) > FEET.twist)) { // at the end of its reach it is never dragged after the body: it is taken up, whatever the others do
            foot.step = { at: 0, over: FEET.quick * (spec?.quick ?? 1) * root, on: null, was: 0, high: (spec?.lift ?? FEET.lift) * long };
          }
          const furthest = most * FEET.sweeps;
          if (far > furthest) [foot.ex, foot.ez, foot.vx, foot.vz] = [((foot.ex + ox) * furthest) / far - ox, ((foot.ez + oz) * furthest) / far - oz, 0, 0];
          const about = FEET.twist * FEET.sweeps;
          if (Math.abs(foot.turn + turns) > about) [foot.turn, foot.spin] = [Math.sign(foot.turn + turns) * about - turns, 0];
          // a step of its own, where no loop will take it, or not in time: the one furthest off first
          if (foot.down && !foot.step && !sunk && (skim ? skim.rests : loop || footing.clip || -pace.going > FEET.rest * root)) {
            const [near, round] = footing.clip ? FEET.strikes : FEET.stands;
            const wants = loop ? (Math.hypot(foot.ex, foot.ez) > FEET.shortest * long ? Math.max(strain[i] / FEET.strain, far / (0.9 * most)) : 0) : Math.max(far / (near * long), Math.abs(foot.turn) / round);
            if (wants > need) [need, needy] = [wants, i];
          }
        }
        let lift = 0;
        let tip = 0;
        let u = swung;
        if (foot.step) {
          lift = foot.step.high * Math.sin(Math.PI * foot.step.at ** (foot.step.starts ?? 0.8));
          tip = treads[i].stick || leg.hand ? 0 : FEET.tip * Math.sin(2 * Math.PI * foot.step.at) * (1 - foot.step.at); // (a stick has no heel to come up first)
        } else if (foot.from !== null) { // (taken up part way through its swing, or before it, it is lifted as for a whole one)
          u = Math.max(0, swung - foot.from) / Math.max(1e-3, 1 - foot.from);
          lift = Math.max(0, (spec?.lift ?? FEET.lift) * long * 0.8 * Math.sin(Math.PI * u ** 0.8) - (sy - floor));
        }
        if (skim && !foot.down) [lift, tip] = [0, skim.tip[i]];
        if (spec?.plants) { // (one of its hands was up as it stood: it goes off both)
          const puts = skim && !skim.rests ? 1 : 0;
          foot.puts += (puts - foot.puts) * near(SLIP.plants[puts ? 0 : 1] * root, dt);
          lift += Math.min(0, floor - sy) * foot.puts;
        }
        if (leg.hand) { // (it lies on the ground, neither in it nor a little over it, however its arm has it; and comes down on it, and leaves it, without a start)
          const does = foot.step ? 2 : foot.down ? 1 : 0;
          if (does) lift += floor - sy;
          if (begun) foot.off = 0;
          else if (does !== foot.does) foot.off = foot.y - (sy + lift);
          foot.does = does;
          foot.off -= foot.off * near(LEANS.lands * root, dt);
          if (does && foot.off > 0 && footing.clip) foot.off = Math.min(foot.off, Math.max(0, sy - floor)); // (a blow brings it down no later than it was made to)
          lift += foot.off;
        }
        else { // (a step of its own that its clip cuts short, the foot high in the air, leaves it as high as it was, going as it went: it comes down from there to where its clip has it)
          if (begun) foot.falls = 0;
          else if (stepped && !foot.step && foot.y > sy + lift) [foot.off, foot.sinks, foot.falls, foot.heel] = [foot.y - (sy + lift), foot.rose, FEET.cut * root, foot.tip - tip];
          if (foot.falls > 0) {
            fade(E, foot.heel, 0, foot.falls, dt);
            foot.heel = E[0];
            tip += foot.heel;
            fade(E, foot.off, foot.sinks, foot.falls, dt);
            [foot.off, foot.sinks] = E;
            foot.falls -= dt;
            lift += Math.max(0, foot.off);
          }
          foot.tip = tip;
        }
        if (loop) lift = Math.max(lift, floor - sy); // (no foot stands in the ground, nor is dragged through it)
        const [X, Z] = [tx + foot.ex, tz + foot.ez];
        const fast = begun || dt <= 0 ? 0 : Math.hypot(X - wx, Z - wz) / dt; // (over the ground, metres a second)
        const clears = (spec?.clear ?? FEET.clear) * long;
        drawn[i] = 0;
        if (foot.step) clear[i] = clears * rise(foot.step.at);
        else if (foot.down || (footing.whole && !loop)) clear[i] = 0; // (an act sets its feet down and takes them up itself)
        else if (skim) clear[i] = skim.high[i];
        else if (loop) clear[i] = Math.max(clears * rise(u), course.high * long, (strain[i] - FEET.strain) * long); // (one taken up because its leg would not reach it is off the ground at once, and not pulled along it)
        else { // (a blow that has a foot go along the ground picks it up for that, the higher the faster it goes; a hand little by little, and it is down again when it is to bear)
          const [most, by] = leg.hand ? LEANS.drawn : FEET.drawn;
          clear[i] = Math.min(most * long, by * fast * (leg.hand ? 1 : root)); // (what is slow in a giant is quick for its size)
          if (!leg.hand) drawn[i] = 1;
          else {
            const soon = footing.clip ? landsIn(footing.clip.work, n, footing.clip.frame, i) / 60 : Infinity;
            clear[i] = foot.over + (clear[i] * smooth(soon / (LEANS.comes * root)) - foot.over) * near(LEANS.lands * root, dt);
          }
        }
        const high = Math.max(sy + lift, floor + clear[i]);
        [foot.over, foot.y, foot.rose] = [clear[i], high, begun || dt <= 0 ? 0 : (high - foot.y) / dt];
        tipped.fill(0);
        if (tip) tipOver(model, stand, leg, treads[i], foot.faces, tip, tipped);
        const turned = points - foot.faces + foot.turn;
        [foot.gx, foot.gz] = begun || dt <= 0 ? [0, 0] : [(X - wx) / dt, (Z - wz) / dt];
        [foot.x, foot.z, foot.yaw] = [X, Z, points + foot.turn];
        [foot.sx, foot.sz] = [sx, sz];
        foot.on = lowestPoint(model, stand, treads[i], foot.on);
        const [onX, onZ] = touching(i, stand, sx, sz, turned);
        [foot.px, foot.pz] = [X + onX, Z + onZ];
        // the ankle, carried round its point with the foot
        const [ax, ay, az] = [stand.p[ankle * 3] - sx + tipped[0], stand.p[ankle * 3 + 1] - sy + tipped[1], stand.p[ankle * 3 + 2] - sz + tipped[2]];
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
        if (!loose[i]) foot.high = null;
        down[i] = foot.down && !foot.step ? 1 : 0;
        passed[i] = down[i] && loop ? 1 - course.left / course.stance : 0;
        tips[i] = leg.hand ? 0 : loop && wheels ? ROLL.wheels : ROLL.toes; // (a hand lies as it came down, and does not go over its fingers)
        through[i] = down[i] ? 0 : foot.step ? foot.step.was + (1 - foot.step.was) * foot.step.at : u;
        left[i] = down[i] ? 0 : foot.step ? (1 - foot.step.at) * foot.step.over : loop ? ((1 - swung) * course.air) / Math.max(1e-3, loop.rate) : skim ? skim.left[i] : FEET.air * root;
        const lifts = leg.hand ? LEANS.raised : FEET.raised;
        const rears = leg.fore && !loop && !skim ? 1 - smooth((strain[i] - FEET.rears[0]) / (FEET.rears[1] - FEET.rears[0])) : 1; // (a forepaw is let go of the ground by a trunk that has risen away from it)
        const low = leg.hand || footing.whole ? 1 - smooth((stand.p[leg.bones[0] * 3 + 1] / long - LEANS.high[0]) / (LEANS.high[1] - LEANS.high[0])) : 0;
        const sinks = leg.hand ? low : Math.max(low, smooth((floor - sy - from) / (whole - from)));
        const under = sunk ? 1 : loop || skim ? 0 : sinks; // (one that comes up out of the ground, or goes down into it, stands on nothing; nor does the hand of a shoulder that lies there itself)
        const steps = !!foot.step && (foot.down || !foot.step.starts); // (one that was struck where its clip has it up is held no more than it was: the High Priest's, with the flute in it, was kept there till its step was over, and dropped in one picture)
        const holds = loose[i] || grown < 0.5 ? 0 : rears * (1 - under) * (loop || skim || foot.down || steps ? 1 : 1 - smooth(((sy - floor) / long - lifts[0]) / (lifts[1] - lifts[0])));
        deep[i] = footing.falls && !staffs.includes(leg) ? Math.max(smooth(((floor - sy) / long - FEET.drowns[0]) / (FEET.drowns[1] - FEET.drowns[0])), 1 - smooth(stand.p[leg.bones[0] * 3 + 1] / (FEET.falls * long))) : footing.free && !loop ? 1 : under; // (one that falls dead has its feet in the ground only as it goes down into it itself; its staff goes up through its hands: leant.ts)
        held[i] = begun || thrown > 0 || foot.bears > 0 ? holds : held[i] + (holds - held[i]) * near((thrown > -FEET.picks * root ? 0.1 : 0.04) * root, dt);
        comes[i] = foot.down && !foot.step && holds > held[i] + 1e-3 ? 1 : 0;
      }
      thrown -= dt;
      skims = !!footing.skim;
      if (needy >= 0 && stepping < abreast && spec) {
        const foot = feet[needy];
        const long = rig.legs[needy].length;
        const far = Math.hypot(foot.ex, foot.ez);
        const over = (footing.clip || footing.loop ? FEET.quick * root : FEET.settle * own) * (spec.quick ?? 1);
        foot.step = { at: 0, over, on: null, was: 0, high: (spec.lift ?? FEET.lift) * long * Math.min(1, 0.4 + far / (0.25 * long)) };
      }
      begun = false;
      if (dt > 0) [wentLeft, wentAhead] = [went.left / dt, went.ahead / dt];
    },
  };
}
