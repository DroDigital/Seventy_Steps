/**
 * A serpent on the ground (docs/BOSS_MOTION.md; asked for on 2026-12-28: no boss slides over it, not when it turns on the spot either).
 * Below the waist he is one long body that lies there, and the simulation carries him any way it likes, turns him where he stands and
 * throws him ahead in his blows. His clips draw that body in two shapes, stretched out in waves behind him and laid in a coil about his
 * trunk, and know nothing of the ground. So where each of its joints lies is kept here, in the world, and is one of three things:
 *   the coil he stands in, that stays where it lies, runs round along its own curve as he turns, and is picked up joint by joint to
 *   come after him (serpentRing.ts);
 *   the track he has gone, along which the whole of it is drawn as he goes, whichever way that is, out of the coil along the coil's own
 *   line (serpentLine.ts);
 *   and the coil being laid again as he stops, a bend that goes round him with the end of him last (serpentWind.ts).
 * How high each part is, how it is turned about its own length, and all that a clip raises off the ground is the clip's: the trunk, a
 * reared bend, the rattle, the tail as a whip. Only which way each link lies is this. Where a part of him comes to lie across another
 * it goes over it. Pure numbers: no Three.js, and nothing is allocated a frame but a few small tuples.
 */

import { SERPENT } from '../../../data/motion/motionTuning';
import type { MotionSerpent } from '../../../data/motion/motionTypes';
import type { CreatureModel, ModelClip } from '../modelFormat';
import { createPose, type Pose } from '../modelPose';
import { sampleCurve } from './curve';
import { near, smooth } from './drift';
import { wrap, type Went } from './pace';
import { astray, createRing, settleRing, stepRing, type Coiling } from './serpentRing';
import { addTo, beginTrack, carried, carryTrack, createTrack, createWay, layTrack, throwOpen, walkWay, wayBack } from './serpentLine';
import { beginWinding, carryWinding, createWinding, wind, type Coil } from './serpentWind';
import { createStand, faceOf, product, solveStand, writeLocal, type Stand } from './stand';

/** What he is about, as his player has it. */
export interface Crawling {
  fresh: boolean; // he was put somewhere else, or was not drawn
  goes: boolean; // his walk carries him
  clip: ModelClip | null; // a move's clip
  strike: number; // how near that is to what it strikes at, 0 to 1
  soon: number; // seconds until it strikes (Infinity: it strikes no more)
  slips: boolean; // he steps aside from a blow
  whole: boolean; // an act has all of him
  dying: boolean;
}

export interface Serpent {
  /** Metres his trunk is raised by what of him it goes over, when he was last drawn. */
  readonly rise: number;
  /** His body laid on the ground, `stand` being where everything else has it. */
  lay(pose: Pose, stand: Stand, went: Went, dt: number, now: Crawling): void;
}

const V = new Float32Array(3);

export function createSerpent(model: CreatureModel, spec: MotionSerpent, idle: ModelClip, root: number): Serpent {
  const { bones, height } = model;
  const line = bones.flatMap((b, i) => (spec.line.test(b.name) ? [i] : []));
  const count = line.length;
  const [ring, track, way, winding] = [createRing(count), createTrack(), createWay(), createWinding()];
  const level = new Float32Array(count); // each link's way to the next, over the ground, metres
  const link = new Float32Array(count); // and its length
  const aim = new Float32Array(count * 3); // which way it goes at rest, a unit vector
  const thick = new Float32Array(count); // how thick he is there
  for (const part of model.parts) for (const [bone, , , , , , , r] of part.capsules) if (line.includes(bone)) thick[line.indexOf(bone)] = r;
  line.forEach((b, i) => {
    if (i + 1 === count) return;
    const [from, to] = [bones[b].at, bones[line[i + 1]].at];
    link[i] = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    for (const c of [0, 1, 2]) aim[i * 3 + c] = (to[c] - from[c]) / (link[i] || 1);
  });
  const long = link.reduce((sum, l) => sum + l, 0);
  // the coil he stands in
  const still = createStand(bones.length);
  const at = createPose(bones.length);
  sampleCurve(idle, 0, at);
  solveStand(model, at, still);
  const lies = Float32Array.from(line, (b) => still.p[b * 3 + 1]); // how high its middle is where it lies
  const [first, last] = [2, line.findIndex((b) => spec.coil.test(bones[b].name) && !line.some((o) => o > b && spec.coil.test(bones[o].name)))];
  for (let i = last + 1; i < count; i++) lies[i] = Math.min(lies[i], lies[last]);
  const least = Float32Array.from(lies, (h, i) => (i > last ? (h * thick[i]) / (thick[last] || 1) : h) - SERPENT.sinks * height); // and no lower than this does it go...
  const stands = still.p[line[0] * 3 + 1]; // ...as long as the trunk's foot is as high as he stands
  const coil: Coil = { x: Float32Array.from(line, (b) => still.p[b * 3]), z: Float32Array.from(line, (b) => still.p[b * 3 + 2]), first, last, heart: [0, 0], round: 0, begins: 0, ends: 0 };
  {
    let [x, z] = [0, 0];
    for (let i = first; i <= last; i++) [x, z] = [x + coil.x[i] / (last - first + 1), z + coil.z[i] / (last - first + 1)];
    coil.heart = [x, z];
    for (let i = first; i <= last; i++) coil.round += Math.hypot(coil.x[i] - x, coil.z[i] - z) / (last - first + 1);
    coil.begins = Math.atan2(coil.x[first] - x, coil.z[first] - z);
    coil.ends = Math.atan2(coil.x[last] - x, coil.z[last] - z);
    while (coil.ends > coil.begins) coil.ends -= 2 * Math.PI;
  }
  const folds = new Float32Array(count); // how far his links are bent on each other at the most, level, radians: no further than flesh as thick goes, or than he lies
  for (let i = 1; i + 1 < count; i++) {
    const [ax, az, bx, bz] = [coil.x[i] - coil.x[i - 1], coil.z[i] - coil.z[i - 1], coil.x[i + 1] - coil.x[i], coil.z[i + 1] - coil.z[i]];
    folds[i] = Math.max(SERPENT.folds[0], Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)) + SERPENT.folds[1]);
  }
  let does: 'coil' | 'goes' | 'winds' = 'coil';
  const want: Coiling = { x: new Float32Array(count), z: new Float32Array(count), links: Float32Array.from(link, (_, i) => link[Math.max(0, i - 1)]), raised: new Float32Array(count), hurry: 0, whips: 0, slow: root };
  const [x, z, up] = [new Float32Array(count), new Float32Array(count), new Float32Array(count)]; // where each joint is drawn, and how high it is held
  const [wasX, wasZ] = [new Float32Array(count), new Float32Array(count)]; // where it was the picture before
  const [awayX, awayZ] = [new Float32Array(count), new Float32Array(count)]; // what it was off that when he went over from one of the three to another
  const [heads, rounds, aims] = [new Float32Array(count), new Float32Array(count), new Float32Array(count)]; // which way each link lies, level, radians; how fast that comes round; and which way it was to lie
  let drawn = false; // he was drawn the picture before
  const tall = new Float32Array(count); // how high his clips have each, evened
  const late = new Float32Array(count); // and how far that is off them yet
  const over = new Float32Array(count); // how far one is to be raised by what it lies across...
  const [high, climbs] = [new Float32Array(count), new Float32Array(count)]; // ...and how high it is over where its clip has it, all in all, and how fast that grows
  let taken = 1; // how much of that has been taken up
  let [speed, stood] = [0, 1]; // metres a second he goes, evened; seconds since his walk last carried him
  let hurry = 0;
  let fled = 0;
  let whips = 0;
  let rise = 0;

  /** Goes over to another of the three: to the track or the bend, and what he was off that is taken up; to the coil, that lies as he does. */
  const go = (to: typeof does): void => {
    does = to;
    taken = to === 'coil' ? 1 : 0;
    if (to !== 'coil') return;
    ring.x.set(x);
    ring.z.set(z);
    settleRing(ring);
  };

  return {
    get rise() {
      return rise;
    },
    lay(pose, stand, went, dt, now) {
      const { p } = stand;
      const foot = line[0] * 3;
      const [fx, fz] = [p[foot], p[foot + 2]];
      // where his clip has it all
      const move = now.clip !== null || now.whole;
      const sunk = Math.min(0, p[foot + 1] - stands); // (he comes up out of the ground)
      const own = move ? 1 : smooth(4 * whips); // (what he does of himself he does as his clip has it, and only what he was off that before is taken up)
      const [evens, takesUp] = [near(SERPENT.drops[0], dt), near(SERPENT.drops[1], dt)];
      for (let i = 1; i < count; i++) { // (from the coil to the track his clips go over into each other through the ground, in a moment)
        const y = Math.max(p[line[i] * 3 + 1] - sunk, least[i]);
        late[i] = now.fresh ? 0 : late[i] * (1 - takesUp) * own + (tall[i] - y) * (1 - evens) * (1 - own);
        tall[i] = y + late[i];
        p[line[i] * 3 + 1] = tall[i] + sunk;
      }
      stood = now.goes ? 0 : stood + dt;
      const clip = smooth((stood - SERPENT.leftOver[0]) / SERPENT.leftOver[1]); // (his walk's clip has him stretched out behind, and goes over into the next)
      for (let i = 0; i < count; i++) {
        const [b, y] = [line[i] * 3, p[line[i] * 3 + 1]];
        const raised = smooth((y - lies[i] - SERPENT.lifted[0] * height) / (SERPENT.lifted[1] * height));
        want.raised[i] = raised;
        const [cx, cz] = [coil.x[i] + fx - coil.x[0], coil.z[i] + fz - coil.z[0]]; // (the coil he is to come to again)
        want.x[i] = cx + (p[b] - cx) * clip;
        want.z[i] = cz + (p[b + 2] - cz) * clip;
        if (i) level[i - 1] = Math.sqrt(Math.max(0.02 * link[i - 1] ** 2, link[i - 1] ** 2 - (y - p[line[i - 1] * 3 + 1]) ** 2));
      }
      const shot = !!now.clip && !!spec.shoots?.test(now.clip.name);
      const whipped = (move || whips > 0.5) && !shot && !now.dying && want.raised.some((r, i) => r > 0.5 && i <= last);
      hurry += ((move && now.soon < SERPENT.soon ? 1 : 0) - hurry) * near(0.1 * root, dt);
      const { takes } = SERPENT.whips;
      whips += ((whipped ? 1 : 0) - whips) * near(whipped ? takes[0] + (takes[1] - takes[0]) * smooth((now.soon - takes[2]) / takes[3]) : takes[1] * root, dt);
      if (now.slips) fled = 1; // (out of its way he draws himself together at once: one who lies strung out is struck again)
      else if (does === 'coil') fled = 0;
      [want.hurry, want.whips] = [Math.max(hurry, now.strike, does === 'winds' ? fled : 0), Math.max(whips, whipped ? now.strike : 0)];
      const along = dt > 0 ? Math.hypot(went.left, went.ahead) / dt : 0;
      speed += (along - speed) * near(0.05, dt);
      if (now.fresh) { // as his clip has it
        for (let i = 0; i < count; i++) [x[i], z[i]] = [p[line[i] * 3], p[line[i] * 3 + 2]];
        ring.x.set(x);
        ring.z.set(z);
        settleRing(ring);
        for (const a of [over, high, climbs]) a.fill(0);
        [does, taken, rise, drawn] = [now.goes ? 'goes' : 'coil', 1, 0, false];
        if (now.goes) beginTrack(track, x, z, count);
        return;
      }
      const { left, ahead, yaw } = went;
      carried(x, z, count, left, ahead, yaw);
      carried(awayX, awayZ, count, 0, 0, yaw);
      wasX.set(x);
      wasZ.set(z);
      if (does === 'coil') {
        carried(ring.x, ring.z, count, left, ahead, yaw);
        carried(ring.fromX, ring.fromZ, count, left, ahead, yaw);
        const far = Math.hypot(ring.x[first] - want.x[first], ring.z[first] - want.z[first]);
        if (!now.dying && (((shot || !move) && speed > SERPENT.shoots * height) || (now.goes && far > SERPENT.leaves * height))) {
          x[0] = fx;
          z[0] = fz;
          beginTrack(track, x, z, count);
          go('goes');
        }
      } else {
        carryTrack(track, left, ahead, yaw);
        carryWinding(winding, left, ahead, yaw);
      }
      const goesOn = now.goes || speed > SERPENT.stops * height;
      if (does === 'goes' && !goesOn && stood > 0.05 && !now.dying) {
        go('coil');
        if (astray(ring, want, first, last + 1) > SERPENT.near * height) {
          beginWinding(winding, coil, track);
          go('winds');
        }
      } else if (does === 'winds' && (now.goes && Math.hypot(winding.left, winding.ahead) > SERPENT.leaves * height)) {
        x[0] = fx;
        z[0] = fz;
        beginTrack(track, x, z, count);
        go('goes');
      }
      if (does === 'winds' && !wind(winding, coil, track, fx, fz, way, dt, want.hurry, root)) go('coil');
      if (does === 'coil') {
        stepRing(ring, want, first, last, count, dt, height);
        span(fx, fz);
        up.set(ring.up);
        const turns = SERPENT.bears * smooth(Math.max(Math.abs(ring.spin), Math.abs(yaw) / Math.max(1e-3, dt)) / SERPENT.spins.lifts); // (the span down to it is borne as the one or the other goes round: it would sweep the ground)
        up[1] = turns;
        up[first] = Math.max(up[first], turns * 0.85);
      } else {
        if (does === 'goes') {
          const leaps = Math.hypot(left, ahead);
          if (now.slips && leaps > 1e-4) throwOpen(track, fx, fz, left / leaps, ahead / leaps, near(SERPENT.flung.takes * root, dt));
          layTrack(track, fx, fz, long, dt);
          way.n = 0;
          addTo(way, fx, fz, 0);
          wayBack(track, fx, fz, way);
        }
        walkWay(way, level, count, ring.x, ring.z, up);
      }
      // gone over to from what he was about before
      if (taken === 0) {
        for (let i = 0; i < count; i++) [awayX[i], awayZ[i]] = [wasX[i] - ring.x[i], wasZ[i] - ring.z[i]];
      }
      if (taken < 1) {
        const rest = 1 - smooth(taken);
        for (let i = 0; i < count; i++) {
          ring.x[i] += awayX[i] * rest;
          ring.z[i] += awayZ[i] * rest;
          up[i] += Math.min(SERPENT.steps.high[1] * height, 0.4 * Math.hypot(awayX[i], awayZ[i])) * 4 * rest * (1 - rest);
        }
        taken = Math.min(1, taken + dt / (SERPENT.takes * root * (1 - 0.6 * want.hurry)));
      }
      draw(pose, stand, fx, fz, yaw, dt);
      rise = high[0];
    },
  };

  /** The one joint between the trunk's foot and the coil: where the two links meet, on the side it is on. */
  function span(fx: number, fz: number): void {
    const [tx, tz] = [ring.x[first], ring.z[first]];
    const [dx, dz] = [tx - fx, tz - fz];
    const far = Math.max(1e-3, Math.hypot(dx, dz));
    const [a, b] = [level[0], level[1]];
    const on = Math.min(a, Math.max(-a, (a * a - b * b + far * far) / (2 * far)));
    const side = Math.sqrt(Math.max(0, a * a - on * on));
    const which = (want.x[1] - fx) * dz - (want.z[1] - fz) * dx >= 0 ? 1 : -1;
    ring.x[0] = fx;
    ring.z[0] = fz;
    ring.x[1] = fx + (dx * on + dz * side * which) / far;
    ring.z[1] = fz + (dz * on - dx * side * which) / far;
  }

  /** Turns each link to where the next joint is to be, and keeps where that has come. */
  function draw(pose: Pose, stand: Stand, fx: number, fz: number, yaw: number, dt: number): void {
    const { p, q } = stand;
    // the joints kept as far apart as his links are long, those that lie moved the least
    ring.x[0] = fx;
    ring.z[0] = fz;
    for (let again = 0; again < SERPENT.fits; again++) {
      for (let i = 1; i < count; i++) {
        const [dx, dz] = [ring.x[i] - ring.x[i - 1], ring.z[i] - ring.z[i - 1]];
        const far = Math.hypot(dx, dz) || 1e-3;
        const [wa, wb] = [i === 1 ? 0 : weight(i - 1), weight(i)];
        const by = (far - level[i - 1]) / far / Math.max(1e-3, wa + wb);
        ring.x[i - 1] += dx * by * wa;
        ring.z[i - 1] += dz * by * wa;
        ring.x[i] -= dx * by * wb;
        ring.z[i] -= dz * by * wb;
      }
      for (let i = 1; i + 1 < count; i++) unfold(i);
    }
    crossings(p, dt);
    let before: number | null = null; // which way the link before lies
    let turn = 0; // how far round the link before is from where its clip has it
    [x[0], z[0]] = [fx, fz];
    p[line[0] * 3 + 1] += high[0];
    let [jx, jy, jz] = [fx, p[line[0] * 3 + 1], fz];
    pose.pos[line[0] * 3 + 1] += high[0];
    for (let i = 0; i < count; i++) {
      const [b, r] = [line[i], line[i] * 4];
      const [s, c] = [Math.sin(turn / 2), Math.cos(turn / 2)];
      [p[b * 3], p[b * 3 + 1], p[b * 3 + 2]] = [jx, jy, jz];
      product(q, r, 0, s, 0, c, q[r], q[r + 1], q[r + 2], q[r + 3]);
      if (i + 1 < count) {
        const next = line[i + 1] * 3;
        faceOf(stand, b, aim[i * 3], aim[i * 3 + 1], aim[i * 3 + 2], V);
        const [ux, uy, uz] = [V[0], V[1], V[2]];
        const mends = does === 'goes' && i < last ? SERPENT.mends : 0;
        const [offX, offZ] = [(ring.x[i] - jx) * mends, (ring.z[i] - jz) * mends]; // (what those before it have left it off the line)
        let [vx, vy, vz] = [ring.x[i + 1] - ring.x[i] + offX, p[next + 1] + high[i + 1] - jy, ring.z[i + 1] - ring.z[i] + offZ];
        const whips = want.raised[i + 1] * want.whips;
        const far = Math.hypot(vx, vz) || 1;
        vy = Math.min(0.99, Math.max(-0.99, vy / (link[i] || 1))); // (as high as it is to be, however far along it has come: else what hurries after would rear up)
        if (i > last) vy = Math.min(0.99, Math.max(uy, (least[i + 1] + high[i + 1] - jy) / (link[i] || 1))); // (the end of him is held as his clip holds it, whatever bears it, but not into the ground)
        const flat0 = Math.sqrt(1 - vy * vy) / far;
        [vx, vy, vz] = [vx * flat0 * link[i], vy * link[i], vz * flat0 * link[i]];
        if (whips > 0.01) { // (what a blow raises goes the way that has it, and link by link to where that has it)
          const [ex, ey, ez] = [want.x[i] - jx, tall[i] - jy, want.z[i] - jz];
          const mends = Math.min(SERPENT.joins[0], (SERPENT.joins[1] * link[i]) / Math.max(1e-3, Math.hypot(ex, ey, ez)));
          vx += (want.x[i + 1] - want.x[i] + ex * mends - vx) * whips;
          vy += (tall[i + 1] - tall[i] + ey * mends - vy) * whips;
          vz += (want.z[i + 1] - want.z[i] + ez * mends - vz) * whips;
        }
        const whole = Math.hypot(vx, vy, vz) || 1;
        [vx, vy, vz] = [vx / whole, vy / whole, vz / whole];
        const borne = i > last ? want.raised[i + 1] * (1 - want.whips) : 0; // (the end of him that he holds up goes with what bears it)
        if (borne) {
          [vx, vy, vz] = [vx + (ux - vx) * borne, vy + (uy - vy) * borne, vz + (uz - vz) * borne];
          const n = 1 / (Math.hypot(vx, vy, vz) || 1);
          [vx, vy, vz] = [vx * n, vy * n, vz * n];
        }
        const flat = Math.hypot(vx, vz);
        if (flat > 0.1) { // (and nothing of him comes round at a jerk)
          const to = Math.atan2(vx, vz);
          if (!drawn || dt <= 0) [heads[i], rounds[i]] = [to, 0];
          else {
            const [held, borneBy] = SERPENT.follows;
            const lies = held + (borneBy - held) * Math.min(1, up[i + 1] / (SERPENT.steps.high[1] * height));
            const quick = lies + (SERPENT.lashes - lies) * whips;
            const goes = Math.min(SERPENT.bends, Math.max(-SERPENT.bends, wrap(to - aims[i] + yaw) / dt)); // (it goes along with a way that comes round, and does not lag behind it)
            const lay = heads[i] - yaw + goes * dt;
            const from = whips < 0.02 && i < last ? before : null; // (the end of him is limp enough to double back)
            const off = from === null ? wrap(lay - to) : wrap(lay - from) - wrap(to - from); // (round by where he is straight there, and never by where he would be folded shut)
            const gains = rounds[i] - goes;
            const by = (gains + quick * off) * dt;
            const e = Math.exp(-quick * dt);
            heads[i] = to + (off + by) * e;
            rounds[i] = goes + (gains - quick * by) * e;
            if (from !== null) { // (bent further than that already he is let out of it, and not all at once)
              const most = Math.max(SERPENT.folded, Math.abs(wrap(lay - from)));
              heads[i] = from + Math.min(most, Math.max(-most, wrap(heads[i] - from)));
            }
          }
          before = heads[i];
          aims[i] = to;
          [vx, vz] = [Math.sin(heads[i]) * flat, Math.cos(heads[i]) * flat];
        } else before = null;
        // round about the upright first, and then up or down by the least: his belly stays under him, however far round it is
        const level = Math.hypot(ux, uz);
        const round = flat * level > 0.02 ? Math.atan2(ux * -vz + uz * vx, ux * vx + uz * vz) : 0;
        const by = round * smooth((flat * level - 0.05) / 0.25); // (what stands up straight has no way it lies)
        turn += by;
        const [sb, cb] = [Math.sin(by), Math.cos(by)];
        const [rx, ry, rz] = [ux * cb + uz * sb, uy, uz * cb - ux * sb];
        const [ax, ay, az, aw] = [ry * vz - rz * vy, rz * vx - rx * vz, rx * vy - ry * vx, 1 + rx * vx + ry * vy + rz * vz];
        const n = Math.hypot(ax, ay, az, aw);
        product(q, r, 0, Math.sin(by / 2), 0, Math.cos(by / 2), q[r], q[r + 1], q[r + 2], q[r + 3]);
        if (n > 1e-3) product(q, r, ax / n, ay / n, az / n, aw / n, q[r], q[r + 1], q[r + 2], q[r + 3]);
        faceOf(stand, b, aim[i * 3], aim[i * 3 + 1], aim[i * 3 + 2], V);
        [jx, jy, jz] = [jx + V[0] * link[i], jy + V[1] * link[i], jz + V[2] * link[i]];
        [x[i + 1], z[i + 1]] = [jx, jz];
      }
      writeLocal(model, pose, stand, b);
    }
    drawn = true;
  }

  /** Bent further at joint `i` than his flesh goes, he is opened there: to the side he was bent to when he was last drawn. */
  function unfold(i: number): void {
    const [a, b] = [level[i - 1], level[i]];
    const least = Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(folds[i]));
    const [dx, dz] = [ring.x[i + 1] - ring.x[i - 1], ring.z[i + 1] - ring.z[i - 1]];
    const far = Math.hypot(dx, dz);
    const [wa, wb] = [i === 1 ? 0 : 1 - want.raised[i - 1] * want.whips, 1 - want.raised[i + 1] * want.whips]; // (what a blow whips is opened by what lies, and not itself)
    if (far >= least || wa + wb < 0.1) return;
    const [ux, uz, vx, vz] = [ring.x[i] - ring.x[i - 1], ring.z[i] - ring.z[i - 1], ring.x[i + 1] - ring.x[i], ring.z[i + 1] - ring.z[i]];
    const [px, pz] = [ux - vx, uz - vz];
    const deep = Math.hypot(px, pz) || 1;
    const to = (wasX[i] - wasX[i - 1]) * (wasZ[i + 1] - wasZ[i]) - (wasZ[i] - wasZ[i - 1]) * (wasX[i + 1] - wasX[i]) >= 0 ? 1 : -1;
    // from the one end straight to where the other is to be: as far off as it has to be, and on that side
    const on = Math.max(0, ((dx * -pz + dz * px) / deep) * to);
    const out = Math.sqrt(Math.max(0, least * least - Math.max(0, far * far - on * on))) - on;
    const by = (out * to * 0.5) / Math.max(1, wa + wb);
    const [mx, mz] = [(-pz / deep) * by, (px / deep) * by];
    ring.x[i - 1] -= mx * wa;
    ring.z[i - 1] -= mz * wa;
    ring.x[i + 1] += mx * wb;
    ring.z[i + 1] += mz * wb;
  }

  /** How readily a joint is moved for the links to be as long as they are: what a blow whips goes where that has it. */
  function weight(i: number): number {
    return i < first ? 1 : (1 - 0.95 * want.raised[i] * want.whips) * (ring.at[i] >= 0 || up[i] > 0.02 ? 1 : 0.5);
  }

  /** What comes to lie across a part of him further back goes over that: how high each joint is held, by that and as it is carried. */
  function crossings(p: Float32Array, dt: number): void {
    const e = Math.exp(-SERPENT.climbs * dt);
    for (let i = 0; i < count; i++) {
      let most = 0;
      const y = p[line[i] * 3 + 1] + up[i];
      for (let j = i + 3; j + 1 < count; j++) {
        const both = (thick[i] + thick[j]) * SERPENT.over;
        const [dx, dz, ex, ez] = [ring.x[j + 1] - ring.x[j], ring.z[j + 1] - ring.z[j], ring.x[i] - ring.x[j], ring.z[i] - ring.z[j]];
        const u = Math.min(1, Math.max(0, (dx * ex + dz * ez) / Math.max(1e-6, dx * dx + dz * dz)));
        const off = Math.hypot(ex - dx * u, ez - dz * u);
        if (off >= both) continue;
        const under = p[line[j] * 3 + 1] * (1 - u) + p[line[j + 1] * 3 + 1] * u + over[j];
        const lying = 1 - Math.max(want.raised[j], want.raised[j + 1]); // (what is reared up over him is not gone over)
        most = Math.max(most, (Math.sqrt(both * both - off * off) - (y - under)) * lying);
      }
      if (!i) most = Math.min(most, SERPENT.rears * height);
      over[i] = most;
      const off = high[i] - most - up[i];
      const by = (climbs[i] + SERPENT.climbs * off) * dt;
      high[i] = most + up[i] + (off + by) * e;
      climbs[i] = (climbs[i] - SERPENT.climbs * by) * e;
    }
  }
}
