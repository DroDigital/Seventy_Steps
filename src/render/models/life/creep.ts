/**
 * How a mass goes that has no feet (docs/BOSS_MOTION.md; 2026-12-28, the author: "make sure the bosses feet/grounding never slides even
 * when it turns on the spot"). What of it lies on the ground stays where it came down and the body pours on over it: its foot is a ring of
 * lobes (skinSole.ts), and each stands in the world as a foot does while the body goes and turns above. When the body has left one far
 * enough behind it is let go, drawn up, brought on low over the floor and put down where it will be wanted in the middle of its next
 * stand. In front they are put out far ahead and are soon under the body; behind they trail; at the sides, and as it turns on the spot,
 * they go along the rim. No two that lie side by side are off the ground at once. All of it comes of need and none of it of a clock: how
 * it goes, turns, starts, stops, and is shoved or carried by a blow is all the one thing. What its clip lifts on purpose, a side of it
 * rearing up, goes with the clip, and is on the ground again when that has it down. Pure numbers, no Three.js.
 */

import type { MotionSole } from '../../../data/motion/motionTypes';
import { CREEP, HEAVES, LOBE, POURS, RISES, SWEPT } from '../../../data/motion/soleTuning';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import type { Sole } from '../skinSole';
import { near, smooth } from './drift';
import type { Went } from './pace';
import type { Rig } from './rig';
import { carryBone, product, turnOf, vectorOf, writeLocal, type Stand } from './stand';

/** What it is about, as its foot has to know it. */
export interface Creeping {
  went: Went; // how it has gone since the last picture
  dt: number;
  fresh: boolean; // it was put where it is
  moves: boolean; // it is about a move or an act of its own, whose clip may lift a side of it off the floor...
  dies: boolean; // ...and as it dies it may go down into the ground, or run out flat over it
  free: boolean; // it hangs in the air
  pours: { past: number; left: number; soon: number } | null; // it is carried aside from a blow: how far it has come and how far it has still to go, metres, and in how many seconds
}

export interface Creep {
  /** Its lobes laid on the pose about to be drawn, whose joints are in `stand`. */
  lay(pose: Pose, stand: Stand, now: Creeping): void;
  /** And where its clip alone, in `pose` till now, has them, by the bones their skin hung on: into `clip`, whose joints are the clip's, and how wide those are into `scl`. */
  clipped(pose: Pose, clip: Stand, scl: Float32Array): void;
  /** Whether lobe `i` is on the ground, and where it is, metres to the left and ahead. */
  readonly stands: Uint8Array;
  readonly at: Float32Array;
}

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, least: number, most: number): number => Math.min(most, Math.max(least, v));

/** The feet that such a body has besides, and is hauled along by: those of its rig's `legs`, and which of all its feet are on the ground. */
export interface Pulls {
  down: Uint8Array;
  legs: readonly number[];
}

/** Those of `rig`'s feet that haul it, as `spec` names them; `down`: which of them all are on the ground. */
export function pullsOf({ pulled }: MotionSole, rig: Rig, down?: Uint8Array): Pulls | null {
  const legs = pulled && down ? rig.legs.flatMap(({ foot }, leg) => (pulled.by.test(foot) ? [leg] : [])) : [];
  return legs.length ? { down: down!, legs } : null;
}

export function createCreep(model: CreatureModel, sole: Sole, spec: MotionSole, root: number, seed: number, pulls: Pulls | null): Creep {
  const { first, count: n, middle, hung, spreads, radius, riders, lowest } = sole;
  const height = model.height;
  const slow = root * (spec.slow ?? 1);
  const far = spec.far ?? 1;
  const quickest = CREEP.quickest * Math.sqrt(root);
  const lifts = CREEP.lift * height * (spec.lift ?? 1);
  const sunk = CREEP.sinks * height;
  const rest = hung.map((_, i) => model.bones[first + i].at); // (of the lobes, and last of the middle)
  const [cx, cz] = [0, 2].map((c) => rest.slice(0, n).reduce((sum, at) => sum + at[c], 0) / n);
  const own = Float32Array.from({ length: n }, (_, i) => 1 + CREEP.uneven * (2 * ((seed * 7.13 + (i + 1) * 0.6180339887) % 1) - 1));
  const apart = Float32Array.from({ length: n }, (_, i) => Math.hypot(rest[(i + 1) % n][0] - rest[i][0], rest[(i + 1) % n][2] - rest[i][2])); // to the next, at rest

  // where each has its place under the body, by the bones its skin hung on: now, and evened
  const [homeQ, homeP] = [new Float32Array(rest.length * 4), new Float32Array(rest.length * 3)];
  const wide = new Float32Array(rest.length * 3); // and how those bones are swollen
  const place = new Float32Array(n * 2);
  // where it is, on the ground: metres to the left and ahead, and how it is turned
  const at = new Float32Array(n * 2);
  const turn = new Float32Array(n);
  const stands = new Uint8Array(n).fill(1);
  // one off the ground: how far through that it is, how long it takes, and from where to where it goes
  const [through, takes, high] = [new Float32Array(n), new Float32Array(n).fill(1), new Float32Array(n)];
  const [from, to] = [new Float32Array(n * 3), new Float32Array(n * 3)];
  const holds = new Float32Array(n).fill(1); // how far it is laid flat on the ground, and is not as high and as tipped as its clip has it
  const off = new Float32Array(n * 3); // how far from its place it was a picture ago, to the left and ahead, and turned
  const lets = new Uint8Array(n); // its clip has it off the ground (1), or has made it too small to be seen (2)
  const tall = new Float32Array(n).fill(1);
  const rested = new Float32Array(n).fill(9); // seconds it has stood
  const need = new Float32Array(n);
  const asked = new Uint8Array(n); // which have been asked whether they can go, and (2) have to wait
  const pace = { left: 0, ahead: 0, yaw: 0 }; // a second, evened
  // of one that is hauled along by its feet: the seconds since each lobe was called on last, those between the last two calls, and those till it goes (never, when it is not called)
  const [since, every, waits] = [new Float32Array(n).fill(9), new Float32Array(n), new Float32Array(n).fill(Infinity)];
  const stood = pulls ? pulls.legs.map((leg) => pulls.down[leg]) : null;
  const whole = !!pulls && !spec.pulled!.round; // it is heaved along as one
  let drawn = 0; // how far the body has left them, the mean of them all: through how much of their stand they are
  let poured = false; // it was being carried aside a picture ago
  const draws = POURS.draws * radius; // and how far it is drawn out by that, metres
  const was = new Float32Array(n * 2); // where each had its place a picture ago
  let [rushes, swept, flies] = [0, false, 0]; // how fast the ground goes by under its foot, the mean of the lobes, metres a second, and faster by so much where it all goes one way; whether that is too fast for any to stand; and how far it is borne up for that
  const bears = spec.bears ? model.bones.map(() => 0) : null; // how far each bone goes after its foot: those that are named by so much, and what hangs on them as they do
  if (bears) model.bones.forEach((b, i) => (bears[i] = spec.bears!.find(({ bones }) => bones.test(b.name))?.by ?? (b.parent < 0 ? 0 : bears[b.parent])));
  const [rises, tips] = [new Float32Array(n), new Float32Array(n)]; // how far up each is in its way through the air, and how it is tipped
  const leads = pulls ? HEAVES.leads : CREEP.leads; // one before it, and one behind
  const [E, Q, V, D] = [new Float32Array(3), new Float32Array(4), new Float32Array(3), new Float32Array(4)];

  /** `v` (three numbers) turned by the turn at `o` of `q`, into V. */
  const turned = (q: Float32Array, o: number, x: number, y: number, z: number): void => {
    const [a, b, c] = [q[o + 1] * z - q[o + 2] * y, q[o + 2] * x - q[o] * z, q[o] * y - q[o + 1] * x];
    V[0] = x + 2 * (q[o + 3] * a + q[o + 1] * c - q[o + 2] * b);
    V[1] = y + 2 * (q[o + 3] * b + q[o + 2] * a - q[o] * c);
    V[2] = z + 2 * (q[o + 3] * c + q[o] * b - q[o + 1] * a);
  };

  /** Where the bones its skin hung on have lobe `i` now. */
  const homeOf = (i: number, pose: Pose, { q, p }: Stand): void => {
    const [r, t, spot] = [i * 4, i * 3, rest[i]];
    homeQ.fill(0, r, r + 4);
    homeP.fill(0, t, t + 3);
    wide.fill(0, t, t + 3);
    const lead = hung[i][0][0] * 4;
    for (const [b, share] of hung[i]) {
      const joint = model.bones[b].at;
      turned(q, b * 4, (spot[0] - joint[0]) * pose.scl[b * 3], (spot[1] - joint[1]) * pose.scl[b * 3 + 1], (spot[2] - joint[2]) * pose.scl[b * 3 + 2]);
      const same = q[b * 4] * q[lead] + q[b * 4 + 1] * q[lead + 1] + q[b * 4 + 2] * q[lead + 2] + q[b * 4 + 3] * q[lead + 3] < 0 ? -share : share;
      for (let c = 0; c < 4; c++) homeQ[r + c] += same * q[b * 4 + c];
      for (let c = 0; c < 3; c++) {
        homeP[t + c] += share * (p[b * 3 + c] + V[c]);
        wide[t + c] += share * pose.scl[b * 3 + c];
      }
    }
    const long = 1 / (Math.hypot(homeQ[r], homeQ[r + 1], homeQ[r + 2], homeQ[r + 3]) || 1);
    for (let c = 0; c < 4; c++) homeQ[r + c] *= long;
    for (let k = 0; i < n && k < spreads.length; k++) {
      const much = pose.morph[k];
      if (!much) continue;
      turned(homeQ, r, much * spreads[k][i * 2], 0, much * spreads[k][i * 2 + 1]);
      for (let c = 0; c < 3; c++) homeP[t + c] += V[c];
    }
  };
  /** How high what its clip has at `y` is when it is borne up, by so `much`, clear of the floor. */
  const borne = (y: number, much: number): number => y + Math.max(0, SWEPT.high * lifts - lowest - y) * much;
  const facing = (i: number): number => 2 * Math.atan2(homeQ[i * 4 + 1], homeQ[i * 4 + 3]);

  /** What was on the ground at (x, z) of `of` at `o` is there still: the body has gone and turned. */
  const leave = (of: Float32Array, o: number, went: Went, sin: number, cos: number): void => {
    const [x, z] = [of[o], of[o + 1]];
    of[o] = x * cos - z * sin - went.left;
    of[o + 1] = x * sin + z * cos - went.ahead;
  };

  // how lobe `i` goes: the way the ground goes by under it, how fast, how far out of the ring that is, and how far it is put out ahead and let trail
  const way = { x: 0, z: 0, speed: 0, out: 0, ahead: 0, behind: 0, reach: 0, stands: 0 };
  /** Whether lobe `i` goes when it is called on: it is hauled along, and not left waiting. */
  const beats = (i: number): boolean => every[i] > 0 && since[i] < HEAVES.waits * every[i];
  const wayOf = (i: number): void => {
    const [x, z] = [place[i * 2], place[i * 2 + 1]];
    const [u, v] = [pace.left + pace.yaw * z, pace.ahead - pace.yaw * x];
    way.speed = Math.hypot(u, v);
    const by = way.speed > 1e-4 ? 1 / way.speed : 0;
    [way.x, way.z] = [u * by, v * by];
    const off = Math.hypot(x - cx, z - cz) || 1;
    way.out = (way.x * (x - cx) + way.z * (z - cz)) / off;
    const [across, along] = [CREEP.most[0] * radius * far, CREEP.most[1] * 0.5 * (apart[i] + apart[(i + n - 1) % n]) * far];
    const least = pulls ? 0 : way.speed * quickest * (1 / CREEP.off - 1); // (no lobe can be let go sooner than this, with no more of them off the ground than may be: were one to ask for it, another would be left waiting)
    way.reach = Math.max(least, Math.sqrt((across * way.out) ** 2 + along ** 2 * (1 - way.out ** 2)) * own[i]);
    way.stands = beats(i) ? every[i] * (1 - HEAVES.share) : CREEP.stands * slow * own[i];
    const goes = clamp(way.speed * way.stands, CREEP.least * radius, way.reach);
    const lead = leads[way.out > 0 ? 0 : 1] * way.out;
    way.ahead = goes * (0.5 + lead);
    way.behind = goes * (0.5 - lead);
  };

  /** Seconds lobe `i`, whose `way` is known, is off the ground as it goes by need: no longer than most of the time it will stand. */
  const swingOf = (i: number): number => clamp(way.speed > 1e-3 ? (CREEP.share * (way.ahead + way.behind)) / way.speed : Infinity, quickest, CREEP.swings * slow * own[i]);

  /** Where lobe `i` is to come down, `soon` seconds from now, into `to`. */
  const aim = (i: number, soon: number, pours: Creeping['pours']): void => {
    const [x, z] = [place[i * 2], place[i * 2 + 1]];
    let [tx, tz, round] = [x, z, 0];
    if (pours) {
      const speed = Math.hypot(pace.left, pace.ahead) || 1;
      [tx, tz] = [x + (pace.left / speed) * pours.left, z + (pace.ahead / speed) * pours.left];
    } else if (way.speed > 1e-3) {
      const t = soon + Math.min(way.ahead / way.speed, way.stands);
      round = pace.yaw * t;
      const [s, c] = [Math.sin(round), Math.cos(round)];
      const half = round / 2;
      const [hs, hc, by] = [Math.sin(half), Math.cos(half), t * (Math.abs(half) > 1e-3 ? Math.sin(half) / half : 1)];
      tx = x * c + z * s + (pace.left * hc + pace.ahead * hs) * by;
      tz = -x * s + z * c + (pace.ahead * hc - pace.left * hs) * by;
      // and not on top of one that lies beside it: but no further back for that than where its place will be then
      const [s1, c1] = [Math.sin(pace.yaw * soon), Math.cos(pace.yaw * soon)];
      let back = 0;
      for (const side of [1, -1]) {
        const j = (i + side + n) % n;
        const gap = apart[side > 0 ? i : j];
        const [ox, oz] = [place[j * 2] - x, place[j * 2 + 1] - z];
        const [nx, nz] = [(ox * c1 + oz * s1) / gap, (-ox * s1 + oz * c1) / gap];
        const [jx, jz] = stands[j] ? [at[j * 2], at[j * 2 + 1]] : [to[j * 3], to[j * 3 + 1]];
        const near = CREEP.gap * gap - ((jx - tx) * nx + (jz - tz) * nz);
        const on = nx * way.x + nz * way.z; // how far the next lies the way it goes
        if (near > 0 && on > 0.3) back = Math.max(back, near / on);
      }
      back = Math.min(back, way.ahead);
      [tx, tz] = [tx - back * way.x, tz - back * way.z];
    }
    to[i * 3] = tx;
    to[i * 3 + 1] = tz;
    to[i * 3 + 2] = facing(i) + round;
  };

  /** The lobes are called on: those in front go first and the last of them after it, or one after the other round it. */
  const call = (): void => {
    for (let i = 0; i < n; i++) {
      if (since[i] < HEAVES.least * slow) continue;
      every[i] = since[i] < HEAVES.most * slow ? since[i] : 0;
      since[i] = 0;
      wayOf(i);
      waits[i] = every[i] ? every[i] * (whole ? HEAVES.late * (1 - way.out) : i / n) : Infinity;
    }
  };
  /** Its feet have come so far: each that has just come down takes hold, and calls on the lobes. */
  const haul = (dt: number, calls: boolean): void => {
    for (let i = 0; i < n; i++) since[i] += dt;
    let lands = false;
    pulls!.legs.forEach((leg, k) => {
      lands ||= !!pulls!.down[leg] && !stood![k];
      stood![k] = pulls!.down[leg];
    });
    if (lands && calls && !(whole && drawn < HEAVES.gone)) call(); // (a heap that has only just been heaved up stays)
  };

  /** Lobe `i`, on its way aside in the air, is drawn out from under the body so far and no further: that comes on with it. What its arms heave along after them goes ahead of it hardly at all. */
  const holdTo = (i: number): void => {
    let [x, z] = [at[i * 2] - place[i * 2], at[i * 2 + 1] - place[i * 2 + 1]];
    const before = whole ? Math.max(0, x * pace.left + z * pace.ahead) / (pace.left ** 2 + pace.ahead ** 2 || 1) : 0;
    [x, z] = [x - POURS.heaved * before * pace.left, z - POURS.heaved * before * pace.ahead];
    const far = Math.hypot(x, z) / draws;
    const held = 1 / (1 + far ** 4) ** 0.25;
    [at[i * 2], at[i * 2 + 1]] = [place[i * 2] + x * held, place[i * 2 + 1] + z * held];
  };

  const lift = (i: number, seconds: number, up: number): void => {
    stands[i] = 0;
    [through[i], takes[i], high[i]] = [0, seconds, up];
    [from[i * 3], from[i * 3 + 1], from[i * 3 + 2]] = [at[i * 2], at[i * 2 + 1], turn[i]];
  };

  /** Lobe `i` is where its clip has it. */
  const home = (i: number): void => {
    [at[i * 2], at[i * 2 + 1], turn[i]] = [homeP[i * 3], homeP[i * 3 + 2], facing(i)];
    stands[i] = 1;
  };

  /** Lobe `i` goes with its clip, by so much as it is `clear` of the floor: till then it stands, and what it lacks of its place then it makes up in the air. */
  const follow = (i: number, clear: number, dt: number): void => {
    const [p, t] = [i * 2, i * 3];
    const left = clear * (1 - near(RISES.lets * root, dt));
    at[p] += (homeP[t] + off[t] * left - at[p]) * clear;
    at[p + 1] += (homeP[t + 2] + off[t + 1] * left - at[p + 1]) * clear;
    turn[i] += wrap(facing(i) + off[t + 2] * left - turn[i]) * clear;
    stands[i] = 1;
  };

  return {
    stands,
    at,
    clipped(pose, clip, scl) {
      for (let i = 0; i < rest.length; i++) {
        homeOf(i, pose, clip);
        const b = first + i;
        for (let c = 0; c < 4; c++) clip.q[b * 4 + c] = homeQ[i * 4 + c];
        for (let c = 0; c < 3; c++) {
          clip.p[b * 3 + c] = homeP[i * 3 + c];
          scl[b * 3 + c] = wide[i * 3 + c];
        }
      }
    },
    lay(pose, stand, { went, dt, fresh, moves, dies, free, pours }) {
      for (let i = 0; i < rest.length; i++) homeOf(i, pose, stand);
      const gone = Math.hypot(went.left, went.ahead);
      const put = fresh || (gone > CREEP.leapt[0] * radius && gone > CREEP.leapt[1] * dt);
      if (put) {
        [pace.left, pace.ahead, pace.yaw] = [0, 0, 0];
        [rushes, swept, flies] = [0, false, 0];
        tall.fill(1);
        for (let i = 0; i < n; i++) {
          home(i);
          [place[i * 2], place[i * 2 + 1]] = [at[i * 2], at[i * 2 + 1]];
          [was[i * 2], was[i * 2 + 1]] = [at[i * 2], at[i * 2 + 1]];
          lets[i] = wide[i * 3] < RISES.none[0] ? 2 : free ? 1 : 0;
          holds[i] = lets[i] ? 0 : 1;
          [since[i], every[i], waits[i]] = [9, 0, Infinity];
        }
      } else {
        const [sin, cos] = [Math.sin(went.yaw), Math.cos(went.yaw)];
        for (let i = 0; i < n; i++) {
          leave(at, i * 2, went, sin, cos);
          leave(was, i * 2, went, sin, cos);
          turn[i] = wrap(turn[i] - went.yaw);
          if (stands[i]) continue;
          for (const of of [from, to]) {
            leave(of, i * 3, went, sin, cos);
            of[i * 3 + 2] = wrap(of[i * 3 + 2] - went.yaw);
          }
        }
      }
      if (dt > 0 && !put) {
        const even = pours || poured ? 1 : near(CREEP.evens * root, dt); // (that is over as it began, at once)
        poured = !!pours;
        pace.left += (went.left / dt - pace.left) * even;
        pace.ahead += (went.ahead / dt - pace.ahead) * even;
        pace.yaw += (went.yaw / dt - pace.yaw) * even;
        if (pulls) haul(dt, !moves && !free && !pours);
        let [whirled, left, ahead] = [0, 0, 0];
        for (let i = 0; i < n; i++) {
          const [u, v] = [(homeP[i * 3] - was[i * 2]) / dt / n, (homeP[i * 3 + 2] - was[i * 2 + 1]) / dt / n];
          [whirled, left, ahead] = [whirled + Math.hypot(u, v), left + u, ahead + v];
          [was[i * 2], was[i * 2 + 1]] = [homeP[i * 3], homeP[i * 3 + 2]];
        }
        rushes += (Math.max(whirled, SWEPT.thrown * Math.hypot(left, ahead)) - rushes) * near(CREEP.evens * root, dt);
        swept = !pours && moves && (rushes * quickest) / CREEP.off > SWEPT.goes[swept ? 1 : 0] * radius;
        flies += ((swept ? 1 : 0) - flies) * near(SWEPT.rises * root, dt);
        const by = near(CREEP.homes * root, dt);
        for (let i = 0; i < n; i++) {
          place[i * 2] += (homeP[i * 3] - place[i * 2]) * by;
          place[i * 2 + 1] += (homeP[i * 3 + 2] - place[i * 2 + 1]) * by;
          const up = homeP[i * 3 + 1] / height;
          const [had, none] = [lets[i], wide[i * 3] < RISES.none[lets[i] === 2 ? 1 : 0]];
          const runs = dies && wide[i * 3] > RISES.runs;
          lets[i] = none ? 2 : free || runs || swept || (moves && up > (had ? RISES.comes : RISES.goes)) || (dies && up < -RISES.sunk) ? 1 : 0;
          if (had === 2 && !lets[i]) { // (it is there all at once, and stands where it is)
            home(i);
            [place[i * 2], place[i * 2 + 1], holds[i]] = [at[i * 2], at[i * 2 + 1], 1];
          }
          holds[i] += ((lets[i] ? 0 : 1) - holds[i]) * near((lets[i] ? RISES.lets : RISES.back) * root, dt);
          const clear = Math.max(dies ? Math.abs(up) : up, flies * SWEPT.high * CREEP.lift) * (1 - holds[i]);
          if (lets[i]) follow(i, free || runs || none ? 1 : smooth((clear - RISES.clears[0]) / (RISES.clears[1] - RISES.clears[0])), dt);
        }
      }

      // which are let go: those that need it most, and never two side by side
      let up = 0;
      let going = false;
      drawn = 0;
      for (let i = 0; i < n; i++) {
        up += stands[i] ? 0 : 1;
        need[i] = 0;
        rested[i] = stands[i] ? rested[i] + dt : 0;
        if (!stands[i] || lets[i]) continue;
        wayOf(i);
        const [x, z] = [place[i * 2] - at[i * 2], place[i * 2 + 1] - at[i * 2 + 1]]; // how far its place has gone from it
        if (pours) {
          const u = (1 - way.out) / 2;
          need[i] = pours.past >= Math.min(POURS.trails * (pours.past + pours.left), 0.5 * draws) * u * u ? 2 + way.out : 0;
          continue;
        }
        const least = (CREEP.least * radius) / (CREEP.stands * slow);
        const goes = smooth(way.speed / least);
        going ||= goes > 0.5;
        const along = x * way.x + z * way.z;
        const across = Math.hypot(x - along * way.x, z - along * way.z);
        const long = way.ahead + way.behind;
        const seen = pulls ? 0 : CREEP.sees * CREEP.swings * slow * way.speed;
        const gone = Math.hypot(Math.max((along + way.ahead + seen) / long, -along / (1.4 * way.ahead)), across / (CREEP.aside * long)); // through how much of its stand it is
        const off = Math.hypot(x, z) / (CREEP.still * radius);
        need[i] = Math.max(off + (gone - off) * goes, Math.abs(wrap(facing(i) - turn[i])) / CREEP.turned);
        if (goes < 0.5) continue;
        drawn += need[i] / n;
        if (!beats(i)) continue;
        waits[i] -= dt;
        if (waits[i] <= 0 && waits[i] > -0.5 * every[i] && (whole || need[i] > HEAVES.gone)) need[i] = 2 + need[i]; // (called on)
        else need[i] /= whole ? HEAVES.holds[1] : HEAVES.holds[0]; // it stands, and the body is drawn out over it till it is
      }
      if (whole && drawn > 1) call(); // (left so far behind, it is heaved up by the back alone)
      const most = pours || pulls ? n : Math.max(1, Math.floor((going ? CREEP.off : CREEP.stills) * n));
      asked.fill(0);
      while (dt > 0 && up < most) {
        let next = -1;
        for (let i = 0; i < n; i++) if (!asked[i] && need[i] >= CREEP.soon && (pours || rested[i] >= CREEP.rests * slow) && (next < 0 || need[i] > need[next])) next = i;
        if (next < 0) break;
        asked[next] = 1;
        const [a, b] = [(next + 1) % n, (next + n - 1) % n];
        if (!pours && !(pulls && need[next] >= 1)) { // (never two side by side, however far behind; only a heap is heaved up as one)
          if (!stands[a] || !stands[b]) {
            if (need[next] >= 1) asked[next] = 2; // it waits for the one beside it to come down, and goes then...
            continue;
          }
          if (asked[a] === 2 || asked[b] === 2) continue; // ...and not the one on its other side before it
        }
        if (need[next] < 1 && (!going || Math.max(need[a], need[b]) < CREEP.soon)) continue; // (early only where the next one will have to go as well, and must not at the same time)
        wayOf(next);
        const seconds = pours ? pourFor(way.out, pours) : beats(next) ? Math.max(quickest, HEAVES.share * every[next]) : swingOf(next);
        const much = CREEP.low + (1 - CREEP.low) * smooth((way.ahead + way.behind) / (0.5 * way.reach));
        lift(next, seconds, lifts * (pours ? POURS.high : much));
        need[next] = 0;
        waits[next] = Infinity;
        up++;
      }

      const late = 1 + (clamp(Math.max(...need), 1, CREEP.hurries) - 1) * smooth(way.speed / (0.5 * radius)); // through how much of its stand the one furthest behind a body that goes is: it can only go when another has come down

      // where each is
      for (let i = 0; i < n; i++) {
        const t = i * 3;
        let [air, grows] = [0, 1];
        if (!stands[i]) {
          wayOf(i);
          if (!pours && !pulls) takes[i] = Math.min(takes[i], Math.max(quickest, swingOf(i) / late)); // (the body has set off, or turns on quicker, since it was let go; or others are left behind till it is down)
          through[i] = Math.min(1, through[i] + dt / takes[i]);
          const w = through[i];
          if (w < 0.72) aim(i, (1 - w) * takes[i], pours);
          const goes = smooth((w - CREEP.goes[0]) / (CREEP.goes[1] - CREEP.goes[0]));
          at[i * 2] = from[t] + (to[t] - from[t]) * goes;
          at[i * 2 + 1] = from[t + 1] + (to[t + 1] - from[t + 1]) * goes;
          if (pours) holdTo(i);
          turn[i] = from[t + 2] + wrap(to[t + 2] - from[t + 2]) * goes;
          air = Math.sin(Math.PI * w ** 0.85);
          tips[i] = CREEP.peels * Math.sin(2 * Math.PI * w) * (high[i] / lifts);
          grows = 1 + (LOBE.drawn[1] - 1) * air;
          if (w >= 1) stands[i] = 1;
        } else if (holds[i] > 0.5) {
          wayOf(i);
          const along = (place[i * 2] - at[i * 2]) * way.x + (place[i * 2 + 1] - at[i * 2 + 1]) * way.z;
          const u = clamp((along + way.ahead) / Math.max(1e-4, way.ahead + way.behind), 0, 1);
          grows = 1 + LOBE.fills * Math.sin(Math.PI * u) * smooth(way.speed / (0.5 * radius));
        }
        rises[i] = air;
        tall[i] += (grows - tall[i]) * near(0.05 * root, dt);
      }
      if (bears) carried(pose, stand);

      // and each laid there
      for (let i = 0; i < n; i++) {
        const [r, t] = [i * 4, i * 3];
        const y = high[i] * rises[i];
        const across = 1 + (LOBE.drawn[0] - 1) * rises[i];
        // level on the floor, but for what it is tipped as it is carried
        const [ex, ez] = [to[t] - from[t], to[t + 1] - from[t + 1]];
        const long = Math.hypot(ex, ez);
        const [a, b] = [Math.sin(turn[i] / 2), Math.cos(turn[i] / 2)];
        if (rises[i] && long > 1e-3) {
          const s = Math.sin(tips[i] / 2);
          product(Q, 0, (ez / long) * s, 0, (-ex / long) * s, Math.cos(tips[i] / 2), 0, a, 0, b);
        } else [Q[0], Q[1], Q[2], Q[3]] = [0, a, 0, b];
        // between that and as high and as tipped as its clip has it, over the place where it is
        const h = smooth(holds[i]);
        const face = wrap(turn[i] - facing(i)) / 2;
        const [fs, fc] = [Math.sin(face), Math.cos(face)];
        product(D, 0, 0, fs, 0, fc, homeQ[r], homeQ[r + 1], homeQ[r + 2], homeQ[r + 3]);
        const same = Q[0] * D[0] + Q[1] * D[1] + Q[2] * D[2] + Q[3] * D[3] < 0 ? -1 : 1;
        for (let c = 0; c < 4; c++) D[c] = D[c] * (1 - h) + same * Q[c] * h;
        const one = 1 / (Math.hypot(D[0], D[1], D[2], D[3]) || 1);
        const bone = first + i;
        for (let c = 0; c < 4; c++) stand.q[bone * 4 + c] = D[c] * one;
        const p = bone * 3;
        stand.p[p] = at[i * 2];
        const over = borne(homeP[t + 1], flies);
        stand.p[p + 1] = over + (y - lowest - sunk - over) * h;
        stand.p[p + 2] = at[i * 2 + 1];
        [off[t], off[t + 1], off[t + 2]] = [at[i * 2] - homeP[t], at[i * 2 + 1] - homeP[t + 2], wrap(turn[i] - facing(i))];
        write(pose, stand, bone);
        pose.scl[p] = wide[t] + (across - wide[t]) * h;
        pose.scl[p + 1] = wide[t + 1] * (1 + (tall[i] - 1) * h); // (in height it swells as its bones do: that moves nothing over the floor)
        pose.scl[p + 2] = wide[t + 2] + (across - wide[t + 2]) * h;
      }

      if (middle >= 0) inside(pose, stand);

      // what stands on that skin goes with it, and is turned with it
      for (const { bone, by } of riders) {
        const r = bone * 4;
        const [px, py, pz] = [stand.p[bone * 3], stand.p[bone * 3 + 1], stand.p[bone * 3 + 2]];
        let [x, y, z] = [0, 0, 0];
        E.fill(0);
        for (const [i, share] of by) {
          // from where its clip has the lobe to where the lobe is
          const [b, h] = [(first + i) * 4, i * 4];
          product(Q, 0, stand.q[b], stand.q[b + 1], stand.q[b + 2], stand.q[b + 3], -homeQ[h], -homeQ[h + 1], -homeQ[h + 2], homeQ[h + 3]);
          turned(Q, 0, px - homeP[i * 3], py - homeP[i * 3 + 1], pz - homeP[i * 3 + 2]);
          x += share * (stand.p[(first + i) * 3] + V[0] - px);
          y += share * (stand.p[(first + i) * 3 + 1] + V[1] - py);
          z += share * (stand.p[(first + i) * 3 + 2] + V[2] - pz);
          vectorOf(Q, 0, V, 0);
          for (let c = 0; c < 3; c++) E[c] += share * V[c];
        }
        carryBone(model, pose, stand, bone, x, y, z);
        turnOf(Q, 0, E[0], E[1], E[2]);
        product(stand.q, r, Q[0], Q[1], Q[2], Q[3], stand.q[r], stand.q[r + 1], stand.q[r + 2], stand.q[r + 3]);
        writeLocal(model, pose, stand, bone);
      }
    },
  };

  /** What of the body goes after its foot is carried by as much as that is off its place, all of it together, and is turned with it. */
  function carried(pose: Pose, stand: Stand): void {
    let [x, z, mx, mz, along, all] = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < n; i++) {
      x += homeP[i * 3] / n;
      z += homeP[i * 3 + 2] / n;
      mx += (at[i * 2] - homeP[i * 3]) / n;
      mz += (at[i * 2 + 1] - homeP[i * 3 + 2]) / n;
    }
    for (let i = 0; i < n; i++) {
      const [rx, rz] = [homeP[i * 3] - x, homeP[i * 3 + 2] - z];
      along += rz * (at[i * 2] - homeP[i * 3] - mx) - rx * (at[i * 2 + 1] - homeP[i * 3 + 2] - mz);
      all += rx * rx + rz * rz;
    }
    const round = along / all;
    const { q, p } = stand;
    for (let b = 0; b < bears!.length; b++) {
      const by = bears![b];
      if (!by) continue;
      const [t, r] = [b * 3, b * 4];
      const [sin, cos] = [Math.sin(round * by), Math.cos(round * by)];
      const [rx, rz] = [p[t] - x, p[t + 2] - z];
      p[t] = x + rx * cos + rz * sin + mx * by;
      p[t + 2] = z + rz * cos - rx * sin + mz * by;
      product(q, r, 0, Math.sin((round * by) / 2), 0, Math.cos((round * by) / 2), q[r], q[r + 1], q[r + 2], q[r + 3]);
    }
    for (let b = 1; b < first; b++) if (bears![b] || bears![model.bones[b].parent]) write(pose, stand, b);
  }

  /** What lies within the ring goes as its lobes do in the mean; and where its clip has them off the floor, or not there yet, with the bones it hung on. */
  function inside(pose: Pose, stand: Stand): void {
    const { q, p } = stand;
    const [t, r] = [middle * 3, middle * 4];
    p.fill(0, t, t + 3);
    Q.fill(0);
    pose.scl.fill(0, t, t + 3);
    let [most, mean] = [0, 0]; // (it is off the ground from when the first of them is let go until the last of them stands)
    for (let i = 0; i < n; i++) {
      const up = high[i] * rises[i];
      most = Math.max(most, up);
      mean += up / n;
    }
    p[t + 1] = most - mean;
    for (let i = first; i < first + n; i++) {
      const same = q[i * 4] * q[first * 4] + q[i * 4 + 1] * q[first * 4 + 1] + q[i * 4 + 2] * q[first * 4 + 2] + q[i * 4 + 3] * q[first * 4 + 3] < 0 ? -1 : 1;
      for (let c = 0; c < 4; c++) Q[c] += same * q[i * 4 + c];
      for (let c = 0; c < 3; c++) {
        p[t + c] += p[i * 3 + c] / n;
        pose.scl[t + c] += pose.scl[i * 3 + c] / n;
      }
    }
    let h = 0;
    for (let i = 0; i < n; i++) h += smooth(holds[i]) / n;
    const one = h / (Math.hypot(Q[0], Q[1], Q[2], Q[3]) || 1);
    const [hr, ht] = [n * 4, n * 3];
    const same = Q[0] * homeQ[hr] + Q[1] * homeQ[hr + 1] + Q[2] * homeQ[hr + 2] + Q[3] * homeQ[hr + 3] < 0 ? h - 1 : 1 - h;
    for (let c = 0; c < 4; c++) Q[c] = Q[c] * one + same * homeQ[hr + c];
    const long = 1 / (Math.hypot(Q[0], Q[1], Q[2], Q[3]) || 1);
    for (let c = 0; c < 4; c++) q[r + c] = Q[c] * long;
    for (let c = 0; c < 3; c++) {
      const clips = c === 1 ? borne(homeP[ht + 1], lets[0] === 2 ? 0 : SWEPT.within * (1 - h)) : homeP[ht + c];
      p[t + c] = clips + (p[t + c] - clips) * h;
      pose.scl[t + c] = wide[ht + c] + (pose.scl[t + c] - wide[ht + c]) * h;
    }
    write(pose, stand, middle);
  }

  /** Seconds a lobe is off the ground as it is carried aside, one that leads by `out`: it is down again where it is to stay when the body has yet so far to come. */
  function pourFor(out: number, { past, left, soon }: { past: number; left: number; soon: number }): number {
    const u = (1 + out) / 2;
    return Math.max(POURS.least, (soon * (left - Math.min(POURS.leads * (past + left), draws) * u * u)) / left + POURS.after * (1 - u));
  }

  /** Writes what the place of `bone` in `stand` asks of its pose. */
  function write(pose: Pose, stand: Stand, bone: number): void {
    writeLocal(model, pose, stand, bone);
    const parent = model.bones[bone].parent;
    const [u, t] = [parent * 4, bone * 3];
    const { q, p } = stand;
    D[0] = -q[u];
    D[1] = -q[u + 1];
    D[2] = -q[u + 2];
    D[3] = q[u + 3];
    turned(D, 0, p[t] - p[parent * 3], p[t + 1] - p[parent * 3 + 1], p[t + 2] - p[parent * 3 + 2]);
    for (let c = 0; c < 3; c++) pose.pos[t + c] = V[c] - (model.bones[bone].at[c] - model.bones[parent].at[c]);
  }
}
