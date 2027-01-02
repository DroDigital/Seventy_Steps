/**
 * A body's legs brought to where its feet stand (docs/BOSS_MOTION.md). As it goes on past a foot the leg behind runs out of length, and
 * what a living leg does then it does here: the heel comes up over the toes, early and little by little; the hips come down by what the
 * furthest leg still lacks; and only then is a leg stretched. And the other way about: a body that comes down over a leg folded right up
 * comes to rest on it, and does not press the foot into the ground. A foot taken up lets its heel fall through its swing, and one that comes
 * down behind the body comes down on its toes. However it is turned, nothing of its sole goes into the ground, and in the air none of it
 * brushes over it. Pure numbers, no Three.js.
 */

import { DROP, FEET, ON_LEGS, ROLL } from '../../../data/motion/motionTuning';
import type { CreatureModel, ModelClip } from '../modelFormat';
import { createPose, sampleClip, type Pose } from '../modelPose';
import { fade, near, smooth } from './drift';
import type { Feet } from './feet';
import { eased, hingesOf, reach, shortest, twist } from './limb';
import { wrap } from './pace';
import { thickAt, turnedUp } from './onLegs';
import { underneath, type Rig } from './rig';
import { keepToes, rolled, rollFor, wayOf, type Roll } from './roll';
import { carryBone, createStand, placeOn, solveBone, solveStand, turnedBy, type Stand } from './stand';
import { edgeOf, feltAt, lowestOf, lowestPoint, type Tread } from './tread';

export interface Legs {
  /** Every leg of `pose` (its joints in `stand`; in `clip`, as its clip alone has them) brought to where its foot stands; `much`: how far the hips come down for that (less as it dies), and `room`: metres, no further than that; `knees`: how far each knee is knocked aside, radians, `knocked` of it. */
  lay(pose: Pose, clip: Stand, stand: Stand, dt: number, much: number, room: number, knees: Float32Array | null, knocked: number): void;
  /** Nothing is known of how it stood. */
  forget(): void;
}

/** How high the lowest of each sole is over the ground as the body stands. */
function lowsOf(model: CreatureModel, legs: Rig['legs'], treads: readonly Tread[], clips: readonly ModelClip[]): number[] {
  const [pose, stand] = [createPose(model.bones.length), createStand(model.bones.length)];
  if (clips.length) sampleClip(clips[0], 0, pose);
  solveStand(model, pose, stand);
  return legs.map((_, i) => lowestOf(model, stand, treads[i]));
}

export function createLegs(model: CreatureModel, rig: Rig, feet: Feet, clips: readonly ModelClip[], root: number): Legs {
  const { legs, hips } = rig;
  const borne = hips >= 0 ? underneath(model, hips) : [];
  const hinges = hingesOf(model, legs, clips);
  const { treads } = feet;
  const rolls: Roll[] = legs.map(() => ({ by: 0, way: 0 })); // how far each foot is up on its toes, and which way...
  const mays = new Float32Array(legs.length); // ...how far it may be...
  const spins = new Float32Array(legs.length); // ...how fast that changes, radians a second...
  const falls = new Float32Array(legs.length); // ...and, of one in the air, the seconds in which it is to be flat again
  const [over, ankle, turn, v, on] = [new Float32Array(3), new Float32Array(3), new Float32Array(4), new Float32Array(3), new Float32Array(3)];
  const W: [way: number, most: number] = [0, 0];
  const F: [number, number] = [0, 0];
  const clips4 = new Float32Array(Math.max(1, ...legs.map((l) => l.bones.length + l.below.length)) * 4); // a leg's joints as its clip has them
  const back = new Float32Array(4);
  const lows = lowsOf(model, legs, treads, clips);
  const floors = lows.map((low) => Math.min(0, Math.max(-FEET.sunk * model.height, low))); // what each sole stands on: the ground, or a little in it, where its maker has it so
  const hovers = lows.map((low, i) => (!legs[i].hand && low > 0 && low < FEET.hovers * model.height ? low : 0)); // (and one its maker left a little over the ground is let down on it)
  const toed = legs.map(({ bones }, i) => { // how far ahead of its ankle the toes of each are
    const { felt, ahead: [x, z] } = treads[i];
    const [ax, , az] = model.bones[bones[bones.length - 1]].at;
    return Math.max(1e-3, ...felt.map(({ at }) => (at[0] - ax) * x + (at[2] - az) * z));
  });
  let drop = 0; // how far the hips are brought down...
  let props = 0; // ...and how far the body is held up over a leg that can fold no further
  const straights = new Float32Array(legs.length); // how near straight each leg was let be...
  const hangs = new Float32Array(legs.length); // ...how far each foot was lifted as it was last laid, for what of it hung lower than it was to be: its toes, its heel...
  const rooms = new Float32Array(legs.length); // ...how much lower than its course has it each could be carried before that would come too near to the ground...
  const lowered = new Float32Array(legs.length); // ...how much lower it was...
  const least = new Float32Array(legs.length); // ...how near is too near...
  const sits = new Float32Array(legs.length); // ...and how far each is let down, where its clip has it hang a little over the ground it bears on
  const thick = legs.map((l) => (l.bones.length < 3 ? 0 : thickAt(model, l)));
  const ups = new Float32Array(legs.length); // how far each elbow or knee was turned up off the ground...
  const lifts = new Float32Array(legs.length); // ...and how fast that changes, radians a second

  /** How long leg `i` is with its knee straight, how long its pose has it, and how far its foot is where its pose has it (0 to 1): into `L`. */
  const L: [number, number, number] = [0, 0, 0];
  const lengths = (stand: Stand, i: number): void => {
    const { p } = stand;
    const { bones, knee } = legs[i];
    const [h, k, a] = [bones[0] * 3, bones[knee] * 3, bones[bones.length - 1] * 3];
    L[0] = Math.hypot(p[k] - p[h], p[k + 1] - p[h + 1], p[k + 2] - p[h + 2]) + Math.hypot(p[a] - p[k], p[a + 1] - p[k + 1], p[a + 2] - p[k + 2]);
    L[1] = Math.hypot(p[a] - p[h], p[a + 1] - p[h + 1], p[a + 2] - p[h + 2]);
    const { at } = feet;
    L[2] = Math.max(0, 1 - Math.hypot(at[i * 3] - p[a], at[i * 3 + 1] - p[a + 1], at[i * 3 + 2] - p[a + 2]) / (FEET.near * L[0]));
  };

  /** How long the leg of the lengths `L` may be, that is to be no longer than `most` of its whole, but for as long as its clip has it. */
  const may = (most: number): number => Math.max(L[0] * most, L[0] * most + (Math.min(L[0], L[1]) - L[0] * most) * L[2]);

  /** How near straight leg `i` may be: nearly quite so as its foot comes down and the body goes over it, less and less as it is about to be taken up, and least as it is. */
  const straight = (i: number, dt: number): number => {
    const [stands, goes] = FEET.straight;
    const to = stands + (goes - stands) * (feet.down[i] ? smooth((feet.stood[i] - FEET.folds) / (1 - FEET.folds)) : 1 - smooth(feet.through[i]));
    straights[i] += (to - straights[i]) * (straights[i] > 0 ? near(FEET.bends * root, dt) : 1); // (one taken up out of its turn has its knee drawn in, not snapped)
    return straights[i];
  };

  /** The way foot `i` rolls, brought round toward where its hip is now: kept as the foot lies, for the body may come round over it. */
  const comes = (stand: Stand, i: number, dt: number): void => {
    const h = legs[i].bones[0] * 3;
    const { q } = feet;
    const o = i * 4;
    back[0] = -q[o];
    back[1] = -q[o + 1];
    back[2] = -q[o + 2];
    back[3] = q[o + 3];
    turnedBy(back, 0, [stand.p[h] - feet.at[i * 3], 0, stand.p[h + 2] - feet.at[i * 3 + 2]], v);
    const { ahead: [fx, fz], stick } = treads[i];
    wayOf(Math.atan2(v[0] * fz - v[2] * fx, v[0] * fx + v[2] * fz + (stick ? 0 : ROLL.under * legs[i].length)), stick, W);
    const r = rolls[i];
    const round = wrap(W[0] - r.way);
    mays[i] = Math.min(W[1], feet.tips[i]);
    if (r.by < ROLL.loose) r.way = W[0];
    else if (!stick && Math.cos(W[0]) * Math.cos(r.way) < 0) mays[i] = 0; // (from its toes to its heel it goes by way of standing flat)
    else r.way += Math.max(-ROLL.comes * dt, Math.min(ROLL.comes * dt, round));
  };

  /** What foot `i` goes over as it rolls, into `over`, and the way it rolls, level, into `on`. (Rolled about its middle it went through the ground with the other half of it: till 2026-12-28.) */
  const pivot = (i: number): void => {
    const [aside, straight] = [Math.sin(rolls[i].way), Math.cos(rolls[i].way)];
    const { ahead: [fx, fz] } = treads[i];
    turnedBy(feet.q, i * 4, [aside * fz + straight * fx, 0, straight * fz - aside * fx], on);
    const level = Math.hypot(on[0], on[2]) || 1;
    on[0] /= level;
    on[2] /= level;
    edgeOf(legs[i], treads[i], aside, straight, over);
    turnedBy(feet.q, i * 4, [over[0], over[1], over[2]], v);
    for (let c = 0; c < 3; c++) over[c] = feet.at[i * 3 + c] + v[c];
  };

  /** How far foot `i` has to roll for its leg, now of the lengths `L`, to be at its ease. */
  const wanted = (stand: Stand, i: number): number => {
    const h = legs[i].bones[0] * 3;
    pivot(i);
    const [hx, hy, hz] = [stand.p[h] - over[0], stand.p[h + 1] - over[1], stand.p[h + 2] - over[2]];
    const far = Math.hypot(hx + v[0], hy + v[1], hz + v[2]);
    const { q } = feet;
    const r = i * 4;
    const tipped = -Math.asin(Math.max(-1, Math.min(1, 2 * (q[r + 1] * q[r + 2] - q[r + 3] * q[r])))); // (its clip may have it on its toes already, or its heel)
    const [gives, straight, folded] = FEET.eases;
    const most = straight + (folded - straight) * smooth((feet.stood[i] - FEET.folds) / (1 - FEET.folds)); // (a knee is folding again before the toes let go)
    return rollFor(hx, hy, hz, -v[0], -v[1], -v[2], on[0], on[2], eased(far, L[0], L[1], L[2], gives, most), Math.max(0, mays[i] - Math.max(0, Math.cos(rolls[i].way) > 0 ? tipped : -tipped)));
  };

  /** The ankle of foot `i` rolled by `by`, into `ankle`, and how the foot is turned, into `turn`; how far that is from its hip. */
  const roll = (stand: Stand, i: number, by: number): number => {
    pivot(i);
    for (let c = 0; c < 3; c++) ankle[c] = -v[c];
    for (let c = 0; c < 4; c++) turn[c] = feet.q[i * 4 + c];
    if (by > 1e-4) rolled(by, on[0], on[2], ankle, 0, turn, 0);
    for (let c = 0; c < 3; c++) ankle[c] += over[c];
    const h = legs[i].bones[0] * 3;
    return Math.hypot(ankle[0] - stand.p[h], ankle[1] - stand.p[h + 1], ankle[2] - stand.p[h + 2]);
  };

  /** How far foot `i`, that would be rolled by `need`, is up on its toes this picture. */
  const step = (i: number, need: number, dt: number): void => {
    const r = rolls[i];
    if (feet.down[i]) {
      const was = r.by;
      if (need > r.by) r.by = Math.min(need, r.by + (FEET.rises / root) * dt);
      else r.by += (need - r.by) * near(FEET.unroll * root, dt);
      spins[i] = dt > 0 ? Math.min(FEET.rolls, (r.by - was) / dt) : 0;
      falls[i] = 0;
      return;
    }
    if (falls[i] === 0) falls[i] = Math.max(FEET.unroll * root, FEET.flat * feet.left[i]); // (just taken up)
    fade(F, r.by, spins[i], falls[i], dt);
    [r.by, spins[i]] = F;
    falls[i] = Math.max(1e-4, falls[i] - dt);
    const lands = Math.min(need * smooth((feet.through[i] - 0.45) / 0.55), r.by + (FEET.rises / root) * dt); // (it comes down behind the body: toes first)
    if (lands > r.by) [r.by, spins[i]] = [lands, 0];
    if (r.by < 0) [r.by, spins[i]] = [0, 0];
  };

  /** Foot `i`, on its way over the ground and `lacks` metres too low for its toes, picks them up as far as an ankle does it, before the whole leg is lifted for them: into `turn`. */
  const picks = (stand: Stand, i: number, lacks: number): boolean => {
    if (feet.down[i] || legs[i].hand || treads[i].stick) return false;
    const { ahead: [fx, fz] } = treads[i];
    feltAt(model, stand, treads[i], lowestPoint(model, stand, treads[i], 0), v);
    turnedBy(turn, 0, [fx, 0, fz], on);
    const level = Math.hypot(on[0], on[2]);
    if (level < 0.2) return false; // (it points straight down: it is lifted out)
    const [ux, uz] = [on[0] / level, on[2] / level];
    const a = legs[i].bones[legs[i].bones.length - 1] * 3;
    const along = (v[0] - stand.p[a]) * ux + (v[2] - stand.p[a + 2]) * uz;
    const { most, over, toes } = ROLL.picks;
    const u = feet.through[i];
    const goes = feet.drawn[i] ? feet.clear[i] / (FEET.skims * model.height) : Math.min(u, 1 - u) / over; // (how well it is on its way)
    const by = along > 0 ? Math.min(most, Math.atan2(lacks, along)) * smooth(along / (toes * toed[i])) * smooth(goes) : 0; // (one up on its heel hangs by what is right under its ankle: no turn of it lifts that)
    if (by < 1e-3) return false;
    rolled(-by, ux, uz, v, 0, turn, 0);
    return true;
  };

  /** How low foot `i` may be, held to the ground as far as it is: on it, or clear of it as its course has it; and one let go of on it, or, where its body comes up out of the ground, no deeper than its clip has it. */
  const lowestMay = (clip: Stand, i: number): number => {
    const holds = feet.held[i];
    const stands = floors[i] + feet.clear[i];
    if (holds > 0.999 || (feet.deep[i] === 0 && !feet.loose[i])) return stands; // (one that goes along with the body goes clear of the ground, however little it is held to it: up on its very toes it scraped along)
    const own = feet.deep[i] > 0 ? floors[i] + Math.min(0, lowestOf(model, clip, treads[i]) - floors[i]) * feet.deep[i] : floors[i];
    return own + (stands - own) * holds;
  };

  /** Where foot `i`, that nothing holds yet, has come to be. */
  const lies = (stand: Stand, i: number): void => {
    const { point, bones } = legs[i];
    placeOn(model, stand, point.bone, point.at, v, 0);
    const a = bones[bones.length - 1] * 4;
    const [y, w] = [stand.q[a + 1], stand.q[a + 3]];
    feet.lies(i, v[0], v[2], Math.hypot(y, w) > 0.4 ? 2 * Math.atan2(y, w) : null, lowestOf(model, stand, treads[i]) - floors[i]);
  };

  /** The ankle and the turn of a foot that belongs to the ground only `holds` far: the rest of the way it goes with the body, that has it where `stand` says. */
  const goesWith = (stand: Stand, b: number, holds: number): void => {
    const { p, q } = stand;
    for (let c = 0; c < 3; c++) ankle[c] = p[b * 3 + c] + (ankle[c] - p[b * 3 + c]) * holds;
    const same = turn[0] * q[b * 4] + turn[1] * q[b * 4 + 1] + turn[2] * q[b * 4 + 2] + turn[3] * q[b * 4 + 3] < 0 ? -1 : 1;
    for (let c = 0; c < 4; c++) turn[c] = q[b * 4 + c] + (turn[c] * same - q[b * 4 + c]) * holds;
    const by = 1 / Math.hypot(turn[0], turn[1], turn[2], turn[3]);
    for (let c = 0; c < 4; c++) turn[c] *= by;
  };

  /** Every joint of a leg nearly let go of brought `lets` of the way from how its clip has it (`clips4`) to how it was just laid: a knee that is all but straight, or bent the wrong way, would else leap over as the last of it is let go. */
  const goesOver = (pose: Pose, stand: Stand, leg: Rig['legs'][number], lets: number): void => {
    let o = 0;
    const bring = (b: number): void => {
      const r = b * 4;
      const same = clips4[o] * pose.rot[r] + clips4[o + 1] * pose.rot[r + 1] + clips4[o + 2] * pose.rot[r + 2] + clips4[o + 3] * pose.rot[r + 3] < 0 ? -1 : 1;
      let n = 0;
      for (let c = 0; c < 4; c++) {
        pose.rot[r + c] = clips4[o + c] + (pose.rot[r + c] * same - clips4[o + c]) * lets;
        n += pose.rot[r + c] ** 2;
      }
      n = 1 / Math.sqrt(n);
      for (let c = 0; c < 4; c++) pose.rot[r + c] *= n;
      o += 4;
      solveBone(model, pose, stand, b);
    };
    leg.bones.forEach(bring);
    leg.below.forEach(bring);
  };

  /** The elbow (or the knee) of leg `i` turned up and out, where it would go into the ground and its clip has it over that: brought round as a limb is, and never over in one picture. */
  const keepsUp = (pose: Pose, clip: Stand, stand: Stand, i: number, dt: number): void => {
    const { bones, knee } = legs[i];
    const [h, k, a] = [bones[0], bones[knee], bones[bones.length - 1]];
    const up = turnedUp(stand.p, h * 3, k * 3, a * 3, Math.min(thick[i], clip.p[k * 3 + 1]), ups[i]);
    const to = Math.max(-ON_LEGS.most, Math.min(ON_LEGS.most, up));
    const w = ON_LEGS.turns / root;
    const by = (lifts[i] + w * (ups[i] - to)) * dt;
    const e = Math.exp(-w * dt);
    [ups[i], lifts[i]] = [to + (ups[i] - to + by) * e, (lifts[i] - w * by) * e];
    if (Math.abs(ups[i]) < 1e-4) return;
    for (let c = 0; c < 4; c++) turn[c] = stand.q[a * 4 + c];
    twist(model, pose, stand, legs[i], ups[i], turn, 0);
  };

  return {
    forget() {
      ups.fill(0);
      lifts.fill(0);
      drop = 0;
      props = 0;
      hangs.fill(0);
      rooms.fill(0);
      straights.fill(0);
      sits.fill(0);
      for (const r of rolls) r.by = 0;
      spins.fill(0);
      falls.fill(0);
    },
    lay(pose, clip, stand, dt, much, room, knees, knocked) {
      const { p } = stand;
      let lacks = 0;
      let crowds = 0;
      legs.forEach((leg, i) => {
        if (leg.bones.length < 3) return;
        feet.at[i * 3 + 1] -= hovers[i] + sits[i];
        comes(stand, i, dt);
        const held = feet.held[i] >= 0.5;
        const stands = held && !!feet.down[i];
        lengths(stand, i);
        const [h, a] = [leg.bones[0] * 3, leg.bones[leg.bones.length - 1] * 3];
        let far = 0;
        if (held) far = roll(stand, i, stands ? Math.max(wanted(stand, i), rolls[i].by) : rolls[i].by); // (one on its way over the ground needs the room as well)
        else { // (one that is not held bears it all the same as it is pressed against the ground)
          const sinks = lowestMay(clip, i) - lowestOf(model, stand, treads[i]);
          if (sinks <= 1e-4) return;
          for (let c = 0; c < 3; c++) ankle[c] = p[a + c] + (c === 1 ? sinks : 0);
          far = Math.hypot(ankle[0] - p[h], ankle[1] - p[h + 1], ankle[2] - p[h + 2]);
        }
        const flat = (ankle[0] - p[h]) ** 2 + (ankle[2] - p[h + 2]) ** 2;
        const rests = ankle[1] + (held ? hangs[i] : 0); // (it is to be lifted that much further, for its toes)
        const folded = shortest(L[0], L[1], leg.bones.length) ** 2 - flat;
        const lifts = folded > (rests - p[h + 1]) ** 2 ? rests + Math.sqrt(folded) - p[h + 1] : 0;
        // (one on its way through the air under its own hip is carried lower instead, as far as there is room for its toes: nobody hoists himself up
        // to lift a foot. 2026-12-29: Rhan-Tegoth hopped by a seventh of his height as he stopped)
        least[i] = Math.min(feet.clear[i], Math.max(FEET.scuffs * feet.clear[i], FEET.skims * model.height));
        lowered[i] = hips >= 0 && held && !stands ? Math.min(lifts, Math.max(0, rooms[i])) : 0;
        if (lowered[i] > 0) {
          feet.at[i * 3 + 1] -= lowered[i];
          feet.clear[i] = Math.max(least[i], feet.clear[i] - lowered[i]);
        }
        crowds = Math.max(crowds, lifts - lowered[i]);
        const long = may(FEET.straight[0]);
        if (!stands || far <= long || feet.stood[i] > FEET.folds) return; // (for one about to go they are not brought down)
        lacks = Math.max(lacks, Math.min(DROP.most * leg.length, p[h + 1] - ankle[1] - Math.sqrt(Math.max(0, long * long - flat))));
      });
      lacks *= much;
      drop += (lacks - drop) * near((lacks > drop ? DROP.down : DROP.up) * root, dt);
      props += (crowds * much - props) * near((crowds * much > props ? DROP.holds : DROP.frees) * root, dt);
      const up = props - Math.min(drop, Math.max(0, room + props));
      if (Math.abs(up) > 1e-4 && hips >= 0) {
        carryBone(model, pose, stand, hips, 0, up, 0);
        p[hips * 3 + 1] += up;
        for (const b of borne) p[b * 3 + 1] += up;
      }
      legs.forEach((leg, i) => {
        if (leg.bones.length < 3) { // a foot under a hem, with no leg to it
          const b = leg.bones[0];
          carryBone(model, pose, stand, b, feet.at[i * 3] - p[b * 3], feet.at[i * 3 + 1] - p[b * 3 + 1], feet.at[i * 3 + 2] - p[b * 3 + 2]);
          solveBone(model, pose, stand, b);
          for (const c of leg.below) solveBone(model, pose, stand, c);
          return;
        }
        lengths(stand, i);
        step(i, wanted(stand, i), dt);
        const far = roll(stand, i, rolls[i].by);
        const most = straight(i, dt);
        feet.strain[i] = Math.max(0, far - may(most)) / leg.length;
        const holds = feet.held[i];
        const a = leg.bones[leg.bones.length - 1];
        const lets = Math.min(1, holds / FEET.lets);
        if (holds < 0.999) goesWith(stand, a, holds); // (one that is let go of goes with the body, as its clip has it)
        const lays = (): void => reach(model, pose, stand, leg, hinges[i], ankle[0], ankle[1], ankle[2], turn, 0, most, 1 - (1 - L[2]) * holds); // (and the less it is held the straighter it may be, as its clip has it)
        if (holds > 0.001) {
          if (lets < 1) [...leg.bones, ...leg.below].forEach((b, k) => clips4.set(pose.rot.subarray(b * 4, b * 4 + 4), k * 4));
          lays();
          keepToes(model, pose, stand, leg, rolls[i], treads[i].ahead);
          if (lets < 1) {
            goesOver(pose, stand, leg, lets);
            for (let c = 0; c < 3; c++) ankle[c] = p[a * 3 + c];
            for (let c = 0; c < 4; c++) turn[c] = stand.q[a * 4 + c];
          }
        }
        let sinks = lowestMay(clip, i) - lowestOf(model, stand, treads[i]); // (it stands on the ground, or goes clear of it, with whatever of it is lowest)
        if (sinks > 1e-4 && picks(stand, i, sinks)) {
          lays();
          sinks = lowestMay(clip, i) - lowestOf(model, stand, treads[i]);
        }
        hangs[i] = Math.max(0, sinks);
        rooms[i] = Math.max(0, lowered[i] + feet.clear[i] - least[i] - (treads[i].stick ? sinks : Math.min(0, sinks))); // (a stick has no toes to pick up: what of it would be in the ground is no room at all. An arm folded up over one was carried lower by that, and all of him was up by a tenth of his height in one picture as it came down)
        const stands = !!feet.down[i] && !leg.hand && !feet.loose[i] && feet.deep[i] === 0;
        const to = stands ? Math.min(FEET.sits.most * leg.length, Math.max(0, sits[i] - sinks)) : 0;
        sits[i] += (to - sits[i]) * near((to > sits[i] ? FEET.sits.over : FEET.sits.lets) * root, dt);
        if (sinks > 1e-4) {
          ankle[1] += sinks;
          lays(); // (its toes are already turned as they are to be)
        }
        if (knees && Math.abs(knees[i] * knocked * lets) > 1e-4) twist(model, pose, stand, leg, knees[i] * knocked * lets, turn, 0);
        keepsUp(pose, clip, stand, i, dt);
        if (feet.loose[i] || feet.comes[i]) lies(stand, i);
      });
    },
  };
}
