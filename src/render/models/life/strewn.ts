/**
 * The arms a mass has strewn about itself (docs/BOSS_MOTION.md; the author, 2026-12-28: "make sure the bosses feet/grounding never slides even
 * when it turns on the spot"). Ghatanothoa lies in a ring of sixteen, each as long as a man is tall four times over, and as it crept or came
 * round they were carried over the floor with it like the spokes of a wheel. An octopus goes otherwise: what of an arm lies on the ground
 * has hold of it and stays; between that and the body it is drawn out or thrown up in an arch; pulled further, it is peeled off the ground
 * from the body outward, swung over, its end last, and laid down again ahead. Which of it lies is its clip's to say, and all that its clip
 * does with it off the ground, the curls, the wave of them that runs round the ring as it goes, the whole ring reared up and flung down, is
 * as it was made. And nothing of it is put anywhere from one picture to the next: what lets go of the ground, or is to be somewhere else than
 * it was, is drawn there against its own weight. Pure numbers, no Three.js; nothing is allocated a frame.
 */

import { STREWN } from '../../../data/motion/strewnTuning';
import type { CreatureModel, ModelClip } from '../modelFormat';
import type { Pose } from '../modelPose';
import { near, smooth } from './drift';
import { wrap, type Went } from './pace';
import { product, putBone, turnedBy, type Stand } from './stand';
import { apart, arch, armsOf, bridge, follows, type Arm } from './strewnArm';
import { beatLong, beatOf, clockOf, comesDown, type Clock } from './strewnClock';

/** What the arms have to know of the body. */
export interface Strewing {
  went: Went;
  dt: number;
  loop: { clip: ModelClip; phase: number; rate: number } | null; // the loop that has its arms as it goes or comes round, and how often that goes round in a second (less than nought: backward)
  act: { clip: ModelClip; frame: number } | null; // or what else it is about with them
  soon: number; // seconds until it strikes: by then one that is up is where its clip has it
  rests: boolean; // it does nothing but stand
  amount: number; // how much of this there is: none of what is up in the air
  fresh: boolean; // it was put somewhere else
}

export interface Strewn { lay(pose: Pose, clip: Stand, stand: Stand, on: Strewing): void }

/** A step of an arm's own. */
interface Step {
  at: number; // how far through it it is
  over: number; // seconds
  up: number; // metres
  from: number; // the last joint that stays where it is (nought: all of it is taken up)
  aside: number; // how far to its side its end is laid, metres
}

/** How one of them lies, and goes: each place by the way the body faces, each pace over the ground, metres a second. */
interface Lying {
  arm: Arm;
  down: Uint8Array; // which joints lie on the ground
  at: Float32Array; // where each joint was drawn...
  vel: Float32Array; // ...and how fast it went
  to: Float32Array; // where it was to be...
  pace: Float32Array; // ...and how fast that went
  was: Float32Array; // where its clip had it...
  goes: Float32Array; // ...and how fast that went
  turn: Float32Array; // how each link was turned
  heads: Float32Array; // which way each link of it goes over the ground, as its clip has it: radians, from the way the body faces to its left
  lain: boolean; // some of it lay on the ground when it was last drawn
  drawn: number; // how far it is drawn out, against its length: flesh does not spring back at once
  sharp: boolean; // it went down onto the ground in too sharp a bend
  step: Step | null;
  alone: number; // the one joint of it that is down at the ground, which may not lie there alone; nought: there is none
  clear: Float32Array; // ...and how high over it each is carried for that, metres
  free: Float32Array; // how long each joint has been off the ground: nought as it leaves that, one a little later
  home: number; // how far to its side of where its clip has it it was last laid on purpose, metres
}

const V = new Float32Array(3);
const R = new Float32Array(4);

/** The least turn that brings the direction (ax, ay, az) round to (bx, by, bz), both of any length, into `R`. */
function least(ax: number, ay: number, az: number, bx: number, by: number, bz: number): void {
  const n = Math.hypot(ax, ay, az) * Math.hypot(bx, by, bz) || 1;
  const w = 1 + (ax * bx + ay * by + az * bz) / n;
  if (w < 1e-4) {
    [R[0], R[1], R[2], R[3]] = [0, 1, 0, 0]; // (straight about: round about the upright)
    return;
  }
  const [x, y, z] = [(ay * bz - az * by) / n, (az * bx - ax * bz) / n, (ax * by - ay * bx) / n];
  const k = 1 / Math.hypot(x, y, z, w);
  [R[0], R[1], R[2], R[3]] = [x * k, y * k, z * k, w * k];
}

/** The turn at `o` of `a` brought `k` of the way to the one at `u` of `b`, into `a`. */
function toward(a: Float32Array, o: number, b: ArrayLike<number>, u: number, k: number): void {
  const same = a[o] * b[u] + a[o + 1] * b[u + 1] + a[o + 2] * b[u + 2] + a[o + 3] * b[u + 3] < 0 ? -1 : 1;
  let m = 0;
  for (let c = 0; c < 4; c++) {
    a[o + c] += (b[u + c] * same - a[o + c]) * k;
    m += a[o + c] ** 2;
  }
  m = 1 / (Math.sqrt(m) || 1);
  for (let c = 0; c < 4; c++) a[o + c] *= m;
}

/** The arms of `model` that `which` names, bone by bone; null: it has none. `root`: the time its size takes, against a man's; `seed`: what makes this one unlike the next. */
export function createStrewn(model: CreatureModel, which: RegExp, root: number, seed: number): Strewn | null {
  const { bones, height } = model;
  const arms = armsOf(model, which);
  if (!arms.length) return null;
  const joints = arms.reduce((n, a) => n + a.bones.length + 1, 0);
  const most = Math.max(...arms.map((a) => a.bones.length)) + 1;
  const three = (): Float32Array => new Float32Array(most * 3);
  const all = arms.map((arm): Lying => ({
    arm, down: new Uint8Array(most), at: three(), vel: three(), to: three(), pace: three(), was: three(), goes: three(), turn: new Float32Array(most * 4), heads: new Float32Array(most), lain: false, alone: 0, clear: new Float32Array(most), drawn: 1, sharp: false, step: null, free: new Float32Array(most), home: 0,
  }));
  const ring = arms.map((_, i) => i).sort((a, b) => Math.atan2(...arms[a].way) - Math.atan2(...arms[b].way)); // as they lie round it
  const place = arms.map((_, i) => ring.indexOf(i));
  const beside = arms.map((_, i) => [ring[(place[i] + 1) % arms.length], ring[(place[i] + arms.length - 1) % arms.length]] as const);
  const [T, X] = [three(), three()]; // where its clip has the joints of one, and where they are to be and are drawn
  const Q = new Float32Array(most * 4);
  const bent = new Float32Array(most); // how far each joint of it may be bent
  const high = new Float32Array(most); // how high its clip has each over its place on the ground
  const over = new Float32Array(most); // how high over the ground each is where it lies
  const floor = new Float32Array(most); // ...and how high over it each may not be under as it is drawn there
  const lands = new Float32Array(most); // in how many seconds it is due there...
  const due = new Uint8Array(most); // ...and whether it is there now
  const clocks = new Map<string, Clock>();
  const comes: [number, number] = [Infinity, 0];
  let live = false;
  let stepped = 0; // seconds since one last took a step of its own
  let felt = 0; // how many times one has felt about it
  let waits = 1; // seconds until one does
  let stiff = 0; // how stiff they are: as he goes, and not as he sits

  /** How high `stand` has each joint of `arm` over its place on the ground, into `out`. */
  const heights = (arm: Arm, stand: Stand, out: Float32Array): void => {
    const n = arm.bones.length;
    for (let j = 0; j < n; j++) out[j] = stand.p[arm.bones[j] * 3 + 1] - arm.over[j];
    turnedBy(stand.q, arm.bones[n - 1] * 4, arm.end, V);
    out[n] = stand.p[arm.bones[n - 1] * 3 + 1] + V[1] - arm.over[n];
  };
  const grounded = (high: number): boolean => high < STREWN.low * height;
  const clockFor = (clip: ModelClip): Clock => {
    let clock = clocks.get(clip.name);
    if (!clock) clocks.set(clip.name, (clock = clockOf(model, clip, joints, (stand, into) => {
      for (const arm of arms) {
        heights(arm, stand, high);
        for (let j = 1; j <= arm.bones.length; j++) into[arm.from + j] = grounded(high[j]) ? 1 : 0;
      }
    })));
    return clock;
  };

  /** Where its clip, and its life, have the joints of `arm` with the body as its clip has that (`T`, `Q`), how long its links are, and how far each may be bent. */
  const asked = ({ arm, heads }: Lying, pose: Pose, clip: Stand, turns: number): void => {
    const list = arm.bones;
    const n = list.length;
    for (let j = 0; j < n; j++) {
      const [b, r] = [list[j], list[j] * 4];
      if (!j) {
        for (let c = 0; c < 3; c++) T[c] = clip.p[b * 3 + c];
        const up = bones[b].parent * 4;
        product(Q, 0, clip.q[up], clip.q[up + 1], clip.q[up + 2], clip.q[up + 3], pose.rot[r], pose.rot[r + 1], pose.rot[r + 2], pose.rot[r + 3]);
        continue;
      }
      const [at, from] = [bones[b].at, bones[list[j - 1]].at];
      turnedBy(Q, (j - 1) * 4, [at[0] - from[0] + pose.pos[b * 3], at[1] - from[1] + pose.pos[b * 3 + 1], at[2] - from[2] + pose.pos[b * 3 + 2]], V); // (its clip may draw it out)
      for (let c = 0; c < 3; c++) T[j * 3 + c] = T[(j - 1) * 3 + c] + V[c];
      const u = (j - 1) * 4;
      product(Q, j * 4, Q[u], Q[u + 1], Q[u + 2], Q[u + 3], pose.rot[r], pose.rot[r + 1], pose.rot[r + 2], pose.rot[r + 3]);
    }
    turnedBy(Q, (n - 1) * 4, arm.end, V);
    for (let c = 0; c < 3; c++) T[n * 3 + c] = T[(n - 1) * 3 + c] + V[c];
    let [px, py, pz] = T; // (where its clip has the joint before)
    for (let j = 1, o = 3; j <= n; j++, o += 3) {
      const [x, y, z] = [T[o] - px, T[o + 1] - py, T[o + 2] - pz];
      [px, py, pz] = [T[o], T[o + 1], T[o + 2]];
      const link = Math.hypot(x, y, z);
      arm.long[j - 1] = link; // (it may draw it out as it is flung)
      arm.reach[j] = arm.reach[j - 1] + link;
      const under = T[o - 2] + y < over[j];
      const off = Math.hypot(x, z) > 0.05 * link ? wrap(Math.atan2(x, z) - heads[j]) : 0;
      heads[j] += under ? Math.max(-turns, Math.min(turns, off)) : off;
      if (!under) {
        for (let c = 0; c < 3; c++) T[o + c] = T[o + c - 3] + [x, y, z][c];
        continue;
      }
      // the body came down, and would take it down under the ground: it goes along that instead, the way it went as it came to it, and from there on turned no quicker than an arm can be
      const sinks = Math.max(-link, Math.min(link, over[j] - T[o - 2]));
      const far = Math.sqrt(link * link - sinks * sinks);
      [T[o], T[o + 1], T[o + 2]] = [T[o - 3] + Math.sin(heads[j]) * far, T[o - 2] + sinks, T[o - 1] + Math.cos(heads[j]) * far];
    }
    for (let j = 1; j < n; j++) {
      const [a, b, c] = [(j - 1) * 3, j * 3, (j + 1) * 3];
      const dot = (T[b] - T[a]) * (T[c] - T[b]) + (T[b + 1] - T[a + 1]) * (T[c + 1] - T[b + 1]) + (T[b + 2] - T[a + 2]) * (T[c + 2] - T[b + 2]);
      bent[j] = Math.max(STREWN.bends, Math.acos(Math.min(1, Math.max(-1, dot / (arm.long[j - 1] * arm.long[j])))) + STREWN.eases);
    }
  };

  /**
   * How far from where its clip has it joint `j` is to be laid for a body that goes on (`left`, `ahead` metres a second, `spin` radians),
   * `due` seconds from now, to lie there for `stays`, into `V`: that place stands on the ground already. To the side the body goes to by half
   * of what it will go on; as far in as it is about to be drawn out; but no further out, for it lies at its length.
   */
  const leads = ({ arm, home }: Lying, j: number, left: number, ahead: number, spin: number, due: number, stays: number): void => {
    const o = j * 3;
    const soon = Math.min(due, STREWN.early * root);
    const by = Math.max(-STREWN.round, Math.min(STREWN.round, spin * (0.5 * stays + soon)));
    const [c, s] = [Math.cos(by) - 1, Math.sin(by)];
    let [x, z] = [T[o] - T[0], T[o + 2] - T[2]]; // (the way it is drawn out or pushed together: from where it leaves the body)
    const n = Math.hypot(x, z);
    if (n > 1e-3) [x, z] = [x / n, z / n];
    else [x, z] = arm.way;
    const out = left * x + ahead * z;
    const inward = Math.min(0, out) * (stays + soon);
    let [lx, lz] = [(left - out * x) * (0.5 * stays + soon) + inward * x, (ahead - out * z) * (0.5 * stays + soon) + inward * z];
    const far = Math.hypot(lx, lz);
    const full = STREWN.lead * arm.reach[arm.bones.length];
    if (far > full) [lx, lz] = [(lx * full) / far, (lz * full) / far];
    V[0] = T[o] * c + T[o + 2] * s + lx + home * arm.way[1];
    V[1] = 0;
    V[2] = T[o + 2] * c - T[o] * s + lz - home * arm.way[0];
  };

  /** Whether the link that ends in joint `j` is drawn much shorter than it is. */
  const shrunk = ({ long }: Arm, j: number): boolean => apart(X, j - 1, X, j) < 0.88 * long[j - 1];

  /**
   * What is left to go in `V` along the axes `a` and `b`, for the joint at `o` of `X` that was at `at` and goes at `vel`, after what goes at
   * `pace`: that, and how fast it goes already, are both nought after `takes` seconds of the least pull that does it, so long that this is no
   * more than it has (`by`), but no later than it is due, or has to be there (`soon`).
   */
  const pulled = (at: Float32Array, vel: Float32Array, pace: Float32Array, o: number, a: number, b: number, by: number, due: number, soon: number, dt: number): void => {
    const far = Math.hypot(V[a], a === b ? 0 : V[b]);
    const fast = Math.hypot(vel[o + a] - pace[o + a], a === b ? 0 : vel[o + b] - pace[o + b]);
    const takes = (4 * fast + Math.sqrt(16 * fast * fast + 24 * by * far)) / (2 * by);
    const until = Math.min(takes, Math.max(due, takes * STREWN.pull.hurries), soon);
    const step = STREWN.pull.most * dt * dt;
    for (let c = a; c <= b; c += 2) {
      if (until > 1.5 * dt) V[c] = (6 * V[c] - 4 * until * (vel[o + c] - pace[o + c])) / until ** 2;
      else if (far > step) X[o + c] = at[o + c] + pace[o + c] * dt + (V[c] * step) / far; // (it is late)
    }
    if (until <= 1.5 * dt) return;
    const k = Math.min(1, Math.max(by, STREWN.pull.most) / (Math.hypot(V[a], a === b ? 0 : V[b]) || 1));
    for (let c = a; c <= b; c += 2) X[o + c] = at[o + c] + (vel[o + c] + V[c] * k * dt) * dt;
  };

  const begins = (one: Lying, over: number, up: number, from = 0, aside = 0): void => {
    one.step = { at: 0, over: over * root, up: up * one.arm.reach[one.arm.bones.length], from, aside };
    stepped = 0;
  };

  /** How far along what of `one` its step takes up joint `j` is, 0 to 1. */
  const share = ({ arm: { reach, bones: list }, step }: Lying, j: number): number => Math.max(0, (reach[j] - reach[step!.from]) / (reach[list.length] - reach[step!.from]));
  /** How far joint `j` is through its own way over in that: nought before it is taken up, one once it is due on the ground. All of an arm is peeled off from the body outward; its end alone goes up at once. */
  const swings = (one: Lying, j: number): number => {
    const { step } = one;
    if (!step || j <= step.from) return 1;
    if (step.from) return step.at;
    const { lag } = STREWN.step;
    return Math.min(1, Math.max(0, (step.at - lag * share(one, j)) / (1 - lag)));
  };

  return {
    lay(pose, clip, stand, { went, dt, loop, act, soon, rests, amount, fresh }) {
      if (fresh || dt <= 0) live = live && !fresh;
      const [cos, sin] = [Math.cos(went.yaw), Math.sin(went.yaw)];
      const [hs, hc] = [Math.sin(-went.yaw / 2), Math.cos(went.yaw / 2)];
      const per = dt > 0 ? 1 / dt : 0;
      const [left, ahead, spin] = [went.left * per, went.ahead * per, went.yaw * per];
      const clock = act ? clockFor(act.clip) : loop && clockFor(loop.clip);
      const beat = clock ? beatOf(clock, act ? act.frame : loop!.phase) : 0;
      const measure = clock ? beatLong(clock, loop?.rate ?? 1) : 0;
      const back = !act && !!loop && loop.rate < 0;
      const calm = smooth(soon / (STREWN.early * root)); // (nought as it strikes: there it is where its clip has it)
      let up = 0; // how many of them are off the ground
      let [needy, need] = [-1, 1];
      stepped += dt;
      const brisk = (Math.hypot(left, ahead) + Math.abs(spin) * 0.5 * height) / height; // heights a second, as its arms go over the ground
      stiff += ((act ? 0 : smooth(brisk / STREWN.stiff.from)) - stiff) * near(STREWN.stiff.takes * root, dt);
      all.forEach((one, i) => {
        const { arm, down, at, vel, to, pace, was, goes, turn } = one;
        const { bones: list, long, reach } = arm;
        const n = list.length;
        for (let c = 0; c < 3; c++) X[c] = stand.p[list[0] * 3 + c];
        const sunk = Math.min(0, X[1] - STREWN.deep * height); // (a body that goes down into the ground takes them down with it)
        heights(arm, clip, high);
        for (let j = 0; j <= n; j++) {
          const sweeps = !down[j] && Math.hypot(vel[j * 3], vel[j * 3 + 2]) > STREWN.sweeps * height;
          one.clear[j] += ((one.alone === j || sweeps ? STREWN.alone * height : 0) - one.clear[j]) * near(STREWN.settles * root, dt);
          over[j] = arm.over[j] + sunk;
          high[j] = Math.max(0, high[j] - sunk);
        }
        asked(one, pose, clip, live ? (STREWN.sways * Math.max(dt, 1e-3)) / root : Infinity);
        const whole = reach[n];
        // where all of it was, now that the body has gone on and come round
        if (live) for (let j = 0; j <= n; j++) {
          const o = j * 3;
          for (const p of [at, to, was]) {
            const [x, z] = [p[o], p[o + 2]];
            p[o] = x * cos - z * sin - went.left;
            p[o + 2] = x * sin + z * cos - went.ahead;
          }
          for (const v of [vel, pace, goes]) {
            const [x, z] = [v[o], v[o + 2]];
            v[o] = x * cos - z * sin;
            v[o + 2] = x * sin + z * cos;
          }
          if (j < n) product(turn, j * 4, 0, hs, 0, hc, turn[j * 4], turn[j * 4 + 1], turn[j * 4 + 2], turn[j * 4 + 3]);
        }
        const step = one.step && (one.step.at += dt / one.step.over) < 1 ? one.step : null;
        one.step = step;
        // which of it lies on the ground
        let count = 0;
        for (let j = 1; j <= n; j++) {
          const o = j * 3;
          const u = swings(one, j);
          const own = T[o + 1] - over[j] - high[j]; // what its life lifts it by
          let lies = live && high[j] < STREWN.leaves * height && own < STREWN.leaves * height && !(u > 0 && u < 1);
          if (lies && act) { // (a blow that has it go along the ground means to)
            const [vx, vz] = [(T[o] - was[o]) * per, (T[o + 2] - was[o + 2]) * per];
            if (Math.hypot(vx, vz) > STREWN.rakes * whole && Math.hypot(vx - left - spin * T[o + 2], vz - ahead + spin * T[o]) > 0.5 * Math.hypot(vx, vz)) lies = false;
          }
          if (!lies) down[j] = 0;
          count += down[j];
        }
        // what is pulled further than it gives, or pushed together, is peeled off the ground, from the body outward
        let first = 1;
        for (; first <= n; first++) {
          if (!down[first]) continue;
          const far = apart(at, first, X, 0) / reach[first];
          if (far <= STREWN.stretch && far >= STREWN.folds && !one.sharp) break;
          one.sharp = false;
          down[first] = 0;
          count--;
        }
        if (count && count < STREWN.least) {
          down.fill(0);
          count = 0;
        }
        if (!count && one.lain && !one.step && grounded(high[n - 1]) && live) begins(one, STREWN.step.quick, STREWN.step.up); // (it was torn off where its clip has it lie)
        let last = n;
        while (last > 0 && !down[last]) last--;
        // where all of it is to be: what lies, where it lies; between two that lie, and out from the last, as its clip has it off those; and one that nothing holds, where it will be laid
        const [hx, hy, hz] = [X[0] - T[0], X[1] - T[1], X[2] - T[2]];
        for (let j = 1; j <= n; j++) {
          const o = j * 3;
          lands[j] = Infinity;
          if (down[j]) {
            for (let c = 0; c < 3; c++) X[o + c] = at[o + c];
            X[o + 1] += (over[j] - X[o + 1]) * near(STREWN.settles * root, dt);
            continue;
          }
          const u = swings(one, j);
          if (one.step && u < 1) lands[j] = one.step.from ? (1 - one.step.at) * one.step.over : (1 - u) * (1 - STREWN.step.lag) * one.step.over;
          let stays = STREWN.stands * root;
          if (clock && !(one.step && u < 1)) {
            comesDown(clock, arm.from + j, beat, back, comes);
            lands[j] = comes[0] * measure;
            if (Number.isFinite(comes[1]) && loop && !act) stays = comes[1] * measure;
          }
          if (!count) {
            leads(one, j, left, ahead, spin, lands[j], stays);
            const w = smooth(reach[j] / (STREWN.middle * whole));
            const low = (1 - smooth(Math.max(0, high[j]) / (STREWN.high * whole))) * calm * w; // (what its clip has high up is not on its way to the ground yet)
            X[o] = T[o] + hx * (1 - w) + V[0] * low;
            X[o + 1] = T[o + 1] + hy * (1 - w);
            X[o + 2] = T[o + 2] + hz * (1 - w) + V[2] * low;
          } else {
            let [a, b] = [j - 1, j + 1]; // the nearest that are held, to each side
            while (a > 0 && !down[a]) a--;
            while (b <= n && !down[b]) b++;
            const w = b > n ? 0 : (reach[j] - reach[a]) / (reach[b] - reach[a]);
            for (let c = 0; c < 3; c++) {
              const from = a ? at[a * 3 + c] - T[a * 3 + c] : X[c] - T[c];
              const next = b > n ? from : at[b * 3 + c] - T[b * 3 + c];
              X[o + c] = T[o + c] + from * (1 - w) + next * w;
            }
          }
          if (!one.step) continue;
          const s = share(one, j);
          if (one.step.from) { // its end alone: up it goes, feels about, and is laid a little to the side
            const t = one.step.at;
            const rises = smooth(t / 0.4) * (1 - smooth((t - 0.6) / 0.4));
            const side = one.step.aside * (smooth(t) + 0.8 * rises * Math.sin(3 * Math.PI * t)) * s;
            X[o] += side * arm.way[1];
            X[o + 1] += one.step.up * rises * s * Math.sqrt(s);
            X[o + 2] -= side * arm.way[0];
          } else X[o + 1] += one.step.up * Math.sin(Math.PI * u) * smooth(3 * s) * (0.35 + 0.65 * s);
        }
        // all of that to its own length, what is too long by for the way to it thrown up in an arch
        for (let a = 0, b = 1; b <= last; b++) if (down[b]) {
          arch(arm, X, a, b, apart(T, a, T, b));
          bridge(arm, X, a, b, over, bent, height);
          a = b;
        }
        let hangs = last;
        if (!count) { // (as far as it is to be over somewhere else, that is where the middle of it is, and what is before that bridges the way)
          hangs = 1;
          while (hangs < n - 1 && reach[hangs] < STREWN.middle * whole) hangs++;
          const h = hangs * 3;
          const [dx, dy, dz] = [X[h] - X[0], X[h + 1] - X[1], X[h + 2] - X[2]];
          const far = Math.hypot(dx, dy, dz) || 1;
          const k = (Math.min(0.999, Math.max(STREWN.folds, far / reach[hangs])) * reach[hangs]) / far;
          [X[h], X[h + 1], X[h + 2]] = [X[0] + dx * k, Math.max(over[hangs], X[1] + dy * k), X[2] + dz * k];
          arch(arm, X, 0, hangs, apart(T, 0, T, hangs));
          bridge(arm, X, 0, hangs, over, bent, height);
        }
        for (let j = hangs + 1; j <= n; j++) follows(X, j - 2, j - 1, j, long[j - 1], over[j], bent[j - 1]);
        // and there it is drawn against its own weight: nothing of it is anywhere at once
        for (let j = 1; j <= n && live && dt > 0; j++) {
          const o = j * 3;
          let quick = 0; // how much quicker or slower its clip has it go than a frame before
          for (let c = 0; c < 3; c++) {
            const v = (T[o + c] - was[o + c]) * per;
            quick += (v - goes[o + c]) ** 2;
            goes[o + c] = v;
          }
          if (down[j]) {
            to.set(X.subarray(o, o + 3), o);
            pace[o] = pace[o + 1] = pace[o + 2] = 0;
            for (let c = 0; c < 3; c += 2) {
              X[o + c] += vel[o + c] * dt;
              vel[o + c] *= STREWN.skids;
            }
            vel[o + 1] = 0;
            continue;
          }
          const along = Math.max(Math.hypot(X[o] - at[o], X[o + 2] - at[o + 2]), calm * STREWN.skims * root * Math.hypot(vel[o], vel[o + 2]));
          X[o + 1] = Math.max(X[o + 1], over[j] + STREWN.clears * Math.min(along, 0.4 * whole)); // (over the ground, not along it, by what it still has to go and by how fast it goes)
          const by = Number.isFinite(soon) ? Math.max(STREWN.pull.by, 1.3 * Math.sqrt(quick) * per) : STREWN.pull.by; // (as hard as a blow flings it; a drop onto the ground within a frame, in a gait or on its way back, is its clip's own fault)
          let k = 0;
          for (let c = 0; c < 3; c++) {
            V[c] = (X[o + c] - to[o + c]) * per - pace[o + c];
            to[o + c] = X[o + c];
            k += V[c] ** 2;
          }
          k = Math.min(1, (STREWN.pull.told * by * dt) / (Math.sqrt(k) || 1));
          for (let c = 0; c < 3; c++) {
            pace[o + c] += V[c] * k;
            V[c] = X[o + c] - at[o + c] - pace[o + c] * dt;
          }
          pulled(at, vel, pace, o, 0, 2, by, lands[j], soon, dt);
          pulled(at, vel, pace, o, 1, 1, by, lands[j], soon, dt); // (it is picked up, and is let down, whatever way it goes over the ground)
          X[o + 1] = Math.max(X[o + 1], over[j] + one.clear[j]);
        }
        for (let j = 1; j <= n; j++) one.free[j] = down[j] ? 0 : one.free[j] + (1 - one.free[j]) * near(STREWN.stiff.takes * root, dt);
        // flesh is stiff: where one joint of it is off its clip's place, those next to it are as well. Each is laid ahead, and pulled there, by itself; without this an arm goes in zigzags (2027-01-02)
        const much = STREWN.stiff.much * stiff * calm;
        for (let pass = 0; much > 1e-3 && live && pass < STREWN.stiff.passes; pass++) for (let j = 1; j <= n; j++) {
          if (down[j]) continue;
          const o = j * 3;
          const beyond = j < n ? o + 3 : o - 3; // (its end goes as the joint before it)
          for (let c = 0; c < 3; c += 2) {
            const off = 0.5 * (X[o - 3 + c] - T[o - 3 + c] + X[beyond + c] - T[beyond + c]);
            X[o + c] += (T[o + c] + off - X[o + c]) * much * one.free[j];
          }
        }
        for (let j = 0; j <= n; j++) floor[j] = over[j] + (down[j] ? 0 : one.clear[j]);
        const slack = 1 + (one.drawn - 1) * (1 - near(STREWN.slackens * root, dt));
        one.drawn = slack;
        for (let a = 0, b = 1; b <= last; b++) if (down[b]) {
          one.drawn = Math.max(one.drawn, bridge(arm, X, a, b, floor, null, height, a ? 1 : slack));
          a = b;
        }
        for (let j = last + 1; j <= n; j++) follows(X, -1, j - 1, j, long[j - 1] * (count ? 1 : slack), over[j] + one.clear[j], 0);
        if (count && first < n) {
          const [a, b, c] = [(first - 1) * 3, first * 3, (first + 1) * 3];
          const dot = (X[b] - X[a]) * (X[c] - X[b]) + (X[b + 1] - X[a + 1]) * (X[c + 1] - X[b + 1]) + (X[b + 2] - X[a + 2]) * (X[c + 2] - X[b + 2]);
          one.sharp = dot < STREWN.square * long[first - 1] * long[first];
        }
        // what of it is laid down now, and stays there: never one joint of it alone, and as it is flung at someone only where it comes to rest
        const flung = soon < STREWN.early * root ? STREWN.flung * whole : Infinity;
        let more = 0;
        for (let j = 1; j <= n; j++) {
          const o = j * 3;
          due[j] = 0;
          if (!down[j]) {
            for (let c = 0; c < 3; c++) vel[o + c] = live ? (X[o + c] - at[o + c]) * per : 0;
            const u = swings(one, j);
            if (grounded(high[j]) && T[o + 1] - over[j] - high[j] < STREWN.leaves * height && !(u > 0 && u < 1) && j >= first % (n + 1)
              && X[o + 1] - over[j] < STREWN.low * height && Math.hypot(goes[o], goes[o + 2]) < flung && (!live || Math.hypot(X[o] - to[o], X[o + 2] - to[o + 2]) < STREWN.near * height)
              && !(down[j - 1] && shrunk(arm, j)) && !(j < n && down[j + 1] && shrunk(arm, j + 1))) due[j] = 1;
            more += due[j];
          }
          for (let c = 0; c < 3; c++) at[o + c] = X[o + c];
        }
        if (count + more >= STREWN.least) for (let j = 1; j <= n; j++) down[j] |= due[j];
        one.alone = count + more < STREWN.least ? Math.max(0, due.subarray(0, n + 1).indexOf(1)) : 0; // (it is carried over the ground, and not drawn along it)
        one.lain = count > 0 || more >= STREWN.least;
        if (!live) {
          to.set(X);
          pace.fill(0);
          goes.fill(0);
        }
        at.set(X.subarray(0, 3));
        was.set(T);
        if (!count) up++;
        // each link turned the way it goes, and about its own length as its clip has it: but not while it lies there
        for (let j = 0; j < n; j++) {
          const [o, r] = [j * 3, j * 4];
          const [dx, dy, dz] = [X[o + 3] - X[o], X[o + 4] - X[o + 1], X[o + 5] - X[o + 2]];
          least(T[o + 3] - T[o], T[o + 4] - T[o + 1], T[o + 5] - T[o + 2], dx, dy, dz);
          product(Q, r, R[0], R[1], R[2], R[3], Q[r], Q[r + 1], Q[r + 2], Q[r + 3]);
          if (live) {
            const next = j < n - 1 ? bones[list[j + 1]].at : null;
            const rest = bones[list[j]].at;
            turnedBy(turn, r, next ? [next[0] - rest[0], next[1] - rest[1], next[2] - rest[2]] : arm.end, V);
            least(V[0], V[1], V[2], dx, dy, dz);
            product(turn, r, R[0], R[1], R[2], R[3], turn[r], turn[r + 1], turn[r + 2], turn[r + 3]);
            if (!(down[j] && down[j + 1])) toward(turn, r, Q, r, near(STREWN.wrings * root, dt));
          } else for (let c = 0; c < 4; c++) turn[r + c] = Q[r + c];
          if (amount <= 0) continue;
          const b = list[j];
          for (let c = 0; c < 3; c++) stand.p[b * 3 + c] += (X[o + c] - stand.p[b * 3 + c]) * amount;
          toward(stand.q, b * 4, turn, r, amount);
          putBone(model, pose, stand, b);
        }
        // whether it is to be laid anew: at the end of its reach as the body goes on, or far off its place as it rests
        if (one.step || !count) return;
        let wants = apart(X, first, X, 0) / reach[first] / (STREWN.stretch * STREWN.pulled);
        if (first < n - 2) wants *= 0.98; // (there is more of it to peel off yet)
        if (rests) {
          const mid = Math.max(first, Math.min(last, n - 2)) * 3;
          wants = Math.max(wants, Math.hypot(X[mid] - T[mid] - one.home * arm.way[1], X[mid + 2] - T[mid + 2] + one.home * arm.way[0]) / (STREWN.strays * height));
        }
        if (wants > need && !beside[i].some((k) => all[k].step)) [needy, need] = [i, wants];
      });
      if (live && !act && dt > 0) {
        if (needy >= 0 && up < STREWN.step.most && stepped > STREWN.step.apart * root) {
          all[needy].home = 0;
          begins(all[needy], rests ? STREWN.step.over : STREWN.step.quick, STREWN.step.up);
        } else if (rests && needy < 0 && (waits -= dt) <= 0) feels();
      }
      live = true;
    },
  };

  /** It does not lie there like a rug: now and then one of them is taken up, or its end alone, feels about, and is laid down a little to the side. */
  function feels(): void {
    felt++;
    const chance = (k: number): number => { // (the same for the same body at the same time)
      const s = Math.sin((felt * 12.9898 + seed * 78.233 + k) * 4.1414) * 43758.5453;
      return s - Math.floor(s);
    };
    const { every: [soonest, latest], far, ends, up, over } = STREWN.feels;
    waits = (soonest + (latest - soonest) * chance(1)) * root;
    const one = all[Math.min(all.length - 1, Math.floor(chance(2) * all.length))];
    const n = one.arm.bones.length;
    const aside = (2 * chance(3) - 1) * far * height;
    if (one.step || !one.down.some((d) => d > 0)) return;
    if (chance(4) < ends) {
      let first = 1;
      while (first < n && !one.down[first]) first++;
      if (first < n - 2) begins(one, over, up * (0.6 + 0.8 * chance(5)), Math.max(first + 1, n - 4), aside);
      return;
    }
    one.home = aside;
    begins(one, STREWN.step.over, STREWN.step.up);
  }
}
