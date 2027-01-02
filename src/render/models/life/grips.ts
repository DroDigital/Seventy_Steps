/**
 * Hands that hold on along the edge of a hole (docs/BOSS_MOTION.md; 2026-12-28): what was thrown down a well has nothing to turn on but its
 * arms, laid out over the brick, and as the game turned it they were swept round over the floor like the spokes of a wheel. Here each hand
 * stays on the stone where it was laid while the body goes round between them, till its arm has no more to give; then it is picked up,
 * carried round ahead of the body and slapped down again, one at a time and the other bearing, and the body is hauled after it. A hand that
 * its clip or a wound takes up off the floor is let go of, and is laid down again where it comes down. Pure numbers, no Three.js.
 */

import type { PlaceGrip } from '../../../data/motion/placeTypes';
import { GRIPS } from '../../../data/motion/placeTuning';
import type { CreatureModel } from '../modelFormat';
import { createPose, sampleClip, type Pose } from '../modelPose';
import { near, smooth } from './drift';
import { reach, straighten, type Limb } from './limb';
import { createStand, placeOn, product, solveBone, solveStand, turnedBy, type Lay, type Stand } from './stand';

const DEG = Math.PI / 180;
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** One of them. Where it is, is said round the hole: its yaw, how far out, how high, all as the body has them. */
interface Hand {
  limb: Limb;
  all: readonly number[]; // its limb's bones and what they bear
  side: number; // which way round its shoulder is from where it lies, 1 or -1
  behind: number;
  ahead: number;
  yaw: number; // how its clip lays it: which way round...
  out: number; // ...how far out...
  high: number; // ...and how high its wrist is, with its fingers on the floor
  turn: Float32Array; // how it is turned so (the wrist)...
  lies: Float32Array; // ...and each finger on it
  at: [yaw: number, out: number, high: number]; // where it is held now
  from: [yaw: number, out: number, high: number]; // where it was taken up
  aims: number; // how far toward its shoulder of its own place it is to be laid down...
  lays: number; // ...and is, as far as its arm goes
  through: number; // of its way there, 0 to 1: 1, and it is down
  over: number; // the seconds that takes
  wild: boolean; // it is brought down from where its clip had it
  free: boolean; // its clip, or a wound, has taken it off the floor...
  holds: number; // ...and has it: 0; 1: it is on the floor, or on its way along it
  heaves: number; // how much the body bows over the other arm for it, 0 to 1
  still: number; // seconds it has lain there with nothing to come round for
  lacks: number; // how much further off it lies than its arm goes, of the height
  goes: number; // how far toward its shoulder of its own place its clip has it
  hangs: number; // how far its shoulder is that way from its own place as it lies in its idle
  least: number; // from where its shoulder is now, the nearest to that, ahead of its own place or behind it, that its arm goes to...
  most: number; // ...and the furthest that way that it may lie
}

export interface Grips {
  /** The body has gone round by `turned` since the picture before: which hand is taken up, and how far each is; and how the body is hauled round between them, on `lay`. `busy`: it is about a move of its own. */
  step(lay: Lay, turned: number, dt: number, dying: boolean, busy: boolean): void;
  /** The arms of `pose`, everything else of it laid (its joints in `stand`; `thrown`: as they were before that, if a wound throws it), brought to where their hands lie. `reels`: a blow has just put it out, and what that flings up is off the stone at once. */
  hold(pose: Pose, stand: Stand, thrown: Stand | null, reels: boolean): void;
  /** Nothing is known of where they lay. */
  forget(): void;
  /** Whether a hand has just come down. */
  readonly landed: boolean;
}

const PRESSED = 1e-6; // metres
const FRAMES = 40; // of its idle that are looked through for how a hand lies at its flattest

export function createGrips(model: CreatureModel, given: readonly PlaceGrip[], hauled: number): Grips {
  const height = model.height;
  const by = (name: string): number => model.bones.findIndex((b) => b.name === name);
  const hands = given.map((g) => handOf(model, g, by));
  const clips = new Float32Array(Math.max(...hands.map((h) => h.all.length)) * 4);
  const hinge = new Float32Array([1, 0, 0, 1]);
  const [Q, V, P] = [new Float32Array(4), new Float32Array(3), new Float32Array(3)];
  let [speed, apart, since, last, fresh, landed, needed] = [0, 0, 0, -1, true, false, false];
  let dead = 0; // seconds it has been dying

  /** How far the wrist of `h` is from its shoulder. */
  const long = ({ p }: Stand, { limb: { bones } }: Hand): number => {
    const [s, e] = [bones[0] * 3, bones[bones.length - 1] * 3];
    return Math.hypot(p[e] - p[s], p[e + 1] - p[s + 1], p[e + 2] - p[s + 2]);
  };
  /** How far hand `h` is toward its shoulder from its own place. */
  const off = (h: Hand): number => h.side * wrap(h.at[0] - h.yaw);

  /** Where round the hole `h` may lie, its shoulder being where it is in `p` and its arm `arm` long. */
  const goesTo = (h: Hand, p: Float32Array, arm: number): void => {
    const s = h.limb.bones[0] * 3;
    const [from, up] = [Math.hypot(p[s], p[s + 2]), p[s + 1] - h.high];
    /** How far round from its shoulder a hand is that is `far` from it. */
    const round = (far: number): number => Math.acos(Math.min(1, Math.max(-1, (from * from + h.out * h.out + up * up - far * far) / (2 * from * h.out))));
    const hangs = h.side * wrap(Math.atan2(p[s], p[s + 2]) - h.yaw);
    h.most = Math.min(h.behind + hangs - h.hangs, hangs - round(GRIPS.folds * arm)); // (the body hangs back as it is hauled round, and its arms with it)
    h.least = Math.min(h.most - 0.3 * h.behind, Math.max(-h.ahead + Math.min(0, hangs - h.hangs), hangs - round(GRIPS.within * arm))); // (and its shoulder brought nearer its place, it reaches on past it)
  };

  const takeUp = (h: Hand, aims: number, over: number): void => {
    for (let c = 0; c < 3; c++) h.from[c] = h.at[c];
    [h.aims, h.over, h.through, h.still] = [aims, over, 0, 0];
  };

  /** Which hand goes, if one is to. */
  const choose = (dt: number): void => {
    const fast = Math.min(1, Math.abs(speed) / GRIPS.full);
    const over = GRIPS.over[0] + (GRIPS.over[1] - GRIPS.over[0]) * fast;
    const idle = Math.abs(speed) < GRIPS.idle;
    let [next, soonest, due, then] = [-1, Infinity, Infinity, Infinity];
    hands.forEach((h, i) => {
      if (h.through < 1 || h.holds < 1) return;
      const x = off(h);
      h.still = idle ? h.still + dt : 0;
      if (idle) {
        const askew = h.lacks > GRIPS.lacks || Math.max(x - h.most, h.least - x, 0) > 0 || (Math.abs(x) > GRIPS.askew * DEG && h.still > GRIPS.settles);
        if (askew && -Math.abs(x) < soonest) [next, soonest] = [i, -Math.abs(x)];
        return;
      }
      const goes = -h.side * speed; // (it stays, and the body goes)
      const left = h.lacks > GRIPS.lacks ? 0 : (goes > 0 ? h.most - x : x - h.least) / Math.abs(goes);
      const turn = left + (i === last ? over + GRIPS.bears : 0); // (one after the other, if both are wanted soon)
      [due, then] = left < due ? [left, due] : [due, Math.min(then, left)];
      if (turn < soonest) [next, soonest] = [i, turn];
    });
    if (next < 0 || (!idle && due > over + GRIPS.bears && then > 2 * (over + GRIPS.bears))) return; // (in time for the other to go after it)
    const aloft = hands.reduce((far, h) => (h.through < 1 && h.holds > 0 ? Math.min(far, h.through) : far), 1);
    if (aloft < 1 ? due > (aloft < GRIPS.hurries ? -GRIPS.strains : 0) : apart < GRIPS.bears * (1 - 0.6 * fast)) return;
    const h = hands[next];
    last = next;
    if (idle) {
      takeUp(h, h.lacks > GRIPS.lacks ? Math.min(h.most, Math.max(0, h.goes)) : 0, h.lacks > GRIPS.lacks ? GRIPS.over[1] : GRIPS.over[0]); // (drawn off by its own shoulder, it goes where its clip would have it)
      return;
    }
    const goes = -h.side * speed;
    const room = h.most - h.least;
    const wants = Math.min(room, Math.max(0.3 * room, Math.abs(speed) * (hands.length * (over + GRIPS.bears)) * 1.15)); // (a slow turn takes small steps)
    takeUp(h, goes > 0 ? -h.ahead : h.least + wants, over);
  };

  /** Hand `h` on its way: up at once, round, and slapped down. */
  const carry = (h: Hand, dt: number): void => {
    const [leaves, comes] = GRIPS.round;
    if (h.through < comes) h.lays = Math.max(h.aims, h.least);
    const gone = h.through + dt / h.over;
    const u = (h.through = Math.min(1, gone));
    const to = h.yaw + h.side * h.lays + speed * (1 - gone) * h.over; // (the body goes on under it: it is laid where that will want it, and comes straight down there)
    const s = smooth((u - leaves) / (comes - leaves));
    h.at[0] = h.from[0] + wrap(to - h.from[0]) * s;
    h.at[1] = h.from[1] + (h.out - h.from[1]) * s;
    const lifts = GRIPS.lifts * height * Math.min(1, 0.55 + Math.abs(wrap(to - h.from[0])) / (50 * DEG));
    if (h.wild) h.at[2] = h.high + Math.max(0, h.from[2] - h.high) * (1 - u ** 1.3) + 0.4 * lifts * Math.sin(Math.PI * u); // (it was coming down)
    else h.at[2] = h.from[2] + (h.high - h.from[2]) * smooth(u) + lifts * Math.sin(Math.PI * u ** 0.8);
    if (u >= 1) [landed, apart, h.wild] = [true, 0, false];
  };

  /** How hand `h` is turned where it is, into `Q`: as it lies, brought round with it; its fingers trail as it is picked up, and are spread to the stone as it comes down. */
  const turnOf = (h: Hand): void => {
    const yaw = wrap(h.at[0] - h.yaw) / 2;
    const u = h.through;
    const tip = u < 1 && !h.wild ? (GRIPS.trails * DEG * (Math.sin(Math.PI * Math.min(1, u * 1.6)) - GRIPS.spreads * Math.sin(Math.PI * Math.max(0, u * 2 - 1)))) / 2 : 0;
    const [sy, cy] = [Math.sin(yaw), Math.cos(yaw)];
    // about the line out from the middle of the hole
    const [x, z] = [Math.sin(h.at[0]), Math.cos(h.at[0])];
    const [s, c] = [h.side * Math.sin(tip), Math.cos(tip)];
    product(Q, 0, x * s, 0, z * s, c, 0, sy, 0, cy);
    product(Q, 0, Q[0], Q[1], Q[2], Q[3], h.turn[0], h.turn[1], h.turn[2], h.turn[3]);
  };

  return {
    get landed() {
      return landed;
    },
    forget() {
      [speed, apart, last, fresh, landed, dead] = [0, 0, -1, true, false, 0];
    },
    step(lay, turned, dt, dying, busy) {
      landed = false;
      since = dt;
      if (dt <= 0) return;
      speed += (turned / dt - speed) * near(GRIPS.feels, dt);
      needed = !busy && !dying && Math.abs(speed) > GRIPS.needs;
      apart += dt;
      dead = dying ? dead + dt : 0;
      let [hauls, leans] = [0, 0];
      for (const h of hands) {
        h.at[0] = wrap(h.at[0] - turned);
        h.from[0] = wrap(h.from[0] - turned);
        if (h.through < 1) carry(h, dt);
        h.heaves = Math.max(Math.sin(Math.PI * h.through) * h.holds * (h.wild ? 0 : 1), h.heaves - (Math.PI * dt) / h.over); // (let go of halfway, the body comes up from it no quicker than it would have)
        hauls += h.heaves;
        leans += h.heaves * h.side;
      }
      if (!dying) choose(dt); // (one that dies lies as it lay)
      // the other arm takes the weight, the body sinks over it and is dragged round by it
      const o = hauled * 3;
      const quick = Math.max(-1, Math.min(1, speed / GRIPS.full));
      lay.turn[o] += GRIPS.heaves[0] * DEG * hauls;
      lay.turn[o + 1] -= GRIPS.heaves[1] * DEG * hauls * quick;
      lay.turn[o + 2] += GRIPS.heaves[2] * DEG * leans;
    },
    hold(pose, stand, thrown, reels) {
      const { p, q } = stand;
      const gives = smooth((dead - GRIPS.dies[0]) / (GRIPS.dies[1] - GRIPS.dies[0]));
      for (const h of hands) {
        const { bones } = h.limb;
        const [hip, end] = [bones[0], bones[bones.length - 1]];
        const e = end * 3;
        // how high its clip, or a wound, has it over where it lies
        const lift = (p[e + 1] - h.high) / height;
        const far = thrown ? 1 - long(stand, h) / long(thrown, h) : 0;
        const taken = (lift > GRIPS.lets[1] && !needed) || far > GRIPS.snatched[1]; // (it claws at the wall while it lies there; coming round, it wants both of them to go on)
        const down = (lift < GRIPS.lets[0] || needed) && far < GRIPS.snatched[0];
        const own: [number, number, number] = [Math.atan2(p[e], p[e + 2]), Math.hypot(p[e], p[e + 2]), p[e + 1]];
        if (fresh) {
          for (let c = 0; c < 2; c++) h.at[c] = own[c];
          h.at[2] = h.high;
          [h.holds, h.free, h.through, h.wild, h.still] = [taken ? 0 : 1, taken, 1, false, 0];
        } else if (taken && !h.free) [h.free, h.wild, h.through] = [true, false, 1];
        else if (down && h.free) { // it comes down again, and is laid where it does
          h.free = false;
          h.at[0] += wrap(own[0] - h.at[0]) * (1 - h.holds);
          for (let c = 1; c < 3; c++) h.at[c] += (own[c] - h.at[c]) * (1 - h.holds);
          takeUp(h, Math.min(h.most, Math.max(-h.ahead, off(h))), GRIPS.lands);
          h.wild = true;
        }
        h.holds = h.free ? Math.max(0, h.holds - since / (reels ? GRIPS.flung : GRIPS.frees)) : Math.min(1, h.holds + since / GRIPS.lands);
        const m = bones[h.limb.knee] * 3;
        const s = hip * 3;
        goesTo(h, p, Math.hypot(p[m] - p[s], p[m + 1] - p[s + 1], p[m + 2] - p[s + 2]) + Math.hypot(p[e] - p[m], p[e + 1] - p[m + 1], p[e + 2] - p[m + 2]));
        if (h.holds <= 0) continue;
        P[0] = Math.sin(h.at[0]) * h.at[1];
        P[1] = h.at[2] + (h.free ? GRIPS.lifts * height * smooth(2 * (1 - h.holds)) : 0); // (let go of, it is off the floor before it goes anywhere)
        P[2] = Math.cos(h.at[0]) * h.at[1];
        // its elbow stands up over the brick, and out; and falls out to the side as it dies
        const [tx, ty, tz] = [P[0] - p[s], P[1] - p[s + 1], P[2] - p[s + 2]];
        const falls = h.side * GRIPS.falls[1] * gives;
        const [dx, dz] = [Math.sin(h.at[0]) * GRIPS.elbow[1] + Math.cos(h.at[0]) * falls, Math.cos(h.at[0]) * GRIPS.elbow[1] - Math.sin(h.at[0]) * falls];
        const dy = GRIPS.elbow[0] + (GRIPS.falls[0] - GRIPS.elbow[0]) * gives;
        h.all.forEach((b, k) => clips.set(pose.rot.subarray(b * 4, b * 4 + 4), k * 4));
        straighten(model, pose, stand, h.limb); // (its clip may have it bent the other way, and half of each would be neither)
        turnOf(h);
        const r = hip * 4;
        turnedBy([-q[r], -q[r + 1], -q[r + 2], q[r + 3]], 0, [dy * tz - dz * ty, dz * tx - dx * tz, dx * ty - dy * tx], V);
        const by1 = 1 / (Math.hypot(V[0], V[1], V[2]) || 1);
        for (let c = 0; c < 3; c++) hinge[c] = V[c] * by1;
        reach(model, pose, stand, h.limb, hinge, P[0], P[1], P[2], Q, 0, GRIPS.long, 0);
        h.lacks = Math.hypot(P[0] - p[e], P[1] - p[e + 1], P[2] - p[e + 2]) / height;
        h.goes = h.side * wrap(own[0] - h.yaw);
        // its fingers as they lie, and as its clip has them a little
        h.limb.below.forEach((b, k) => ease(pose.rot, b * 4, h.lies, k * 4, 1 - GRIPS.fingers));
        if (h.holds < 1) h.all.forEach((b, k) => ease(pose.rot, b * 4, clips, k * 4, 1 - smooth(h.holds))); // (up first, and then away)
        // pressed to the stone they swing no more: what is carried by a move of its own does not (modelPose.ts), and this one is no move
        if (h.through >= GRIPS.round[1] && h.holds > 0.5) for (const b of h.limb.below) pose.pos[b * 3 + 1] += PRESSED;
        for (const b of h.all) solveBone(model, pose, stand, b);
      }
      fresh = false;
    },
  };

  /** The turn at `o` of `rot` brought `much` of the way to that at `a` of `to`. */
  function ease(rot: Float32Array, o: number, to: Float32Array, a: number, much: number): void {
    const same = to[a] * rot[o] + to[a + 1] * rot[o + 1] + to[a + 2] * rot[o + 2] + to[a + 3] * rot[o + 3] < 0 ? -1 : 1;
    let sum = 0;
    for (let c = 0; c < 4; c++) {
      rot[o + c] += (to[a + c] * same - rot[o + c]) * much;
      sum += rot[o + c] ** 2;
    }
    sum = 1 / Math.sqrt(sum);
    for (let c = 0; c < 4; c++) rot[o + c] *= sum;
  }
}

/** How `g` lies on the floor in its idle, where it lies flattest there. */
function handOf(model: CreatureModel, g: PlaceGrip, by: (name: string) => number): Hand {
  const bones = g.limb.map(by);
  const end = bones[bones.length - 1];
  const below = model.bones.flatMap((_, i) => {
    let up = model.bones[i].parent;
    while (up >= 0 && up !== end) up = model.bones[up].parent;
    return up === end ? [i] : [];
  });
  const [pose, stand] = [createPose(model.bones.length), createStand(model.bones.length)];
  const { pos, bones: on, weights, verts } = model.lods[0];
  const flesh: number[] = [];
  for (let v = 0; v < verts; v++) if ((on[v * 4] === end || below.includes(on[v * 4])) && weights[v * 4] > 110) flesh.push(v);
  const spot = new Float32Array(3);
  /** How low the lowest of it is, frame `f` of its idle. */
  const lowest = (f: number): number => {
    const idle = model.clips.get('idle')!;
    sampleClip(idle, f, pose);
    solveStand(model, pose, stand);
    let low = Infinity;
    for (const v of flesh) {
      placeOn(model, stand, on[v * 4], [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], spot, 0);
      low = Math.min(low, spot[1]);
    }
    return low;
  };
  const frames = model.clips.get('idle')!.frames;
  let [best, least] = [0, Infinity];
  for (let k = 0; k < FRAMES; k++) {
    const low = Math.abs(lowest((k / FRAMES) * frames));
    if (low < least) [best, least] = [(k / FRAMES) * frames, low];
  }
  const low = lowest(best);
  const { p, q } = stand;
  const [yaw, out] = [Math.atan2(p[end * 3], p[end * 3 + 2]), Math.hypot(p[end * 3], p[end * 3 + 2]) - GRIPS.slack * model.height];
  const hangs = wrap(Math.atan2(p[bones[0] * 3], p[bones[0] * 3 + 2]) - yaw);
  const lies = new Float32Array(below.length * 4);
  below.forEach((b, k) => lies.set(pose.rot.subarray(b * 4, b * 4 + 4), k * 4));
  return {
    limb: { bones, knee: 1, below, point: { bone: end, at: model.bones[end].at } }, all: [...bones, ...below],
    side: Math.sign(hangs), hangs: Math.abs(hangs), behind: g.gives[0] * DEG, ahead: g.gives[1] * DEG,
    yaw, out, high: p[end * 3 + 1] - low, turn: q.slice(end * 4, end * 4 + 4), lies,
    at: [yaw, out, 0], from: [yaw, out, 0], aims: 0, lays: 0, through: 1, over: 1, wild: false, free: false, holds: 1, heaves: 0, still: 0, lacks: 0, goes: 0, least: -g.gives[1] * DEG, most: g.gives[0] * DEG,
  };
}
