/**
 * A heavy thing with no feet, walked round where it stands (2026-12-28: Erich Zann's window went round on the garret floor like a revolving
 * door, its sill sliding). It goes as a wardrobe is got across a room: rocked up on to one lower corner, the other end off the floor by a
 * few centimetres and swung round, set down with a knock, and then from that end; between two such steps it stands dead still, and the
 * faster it is to come round the longer they are. No corner that bears it ever slides, and its middle never stands further than a quarter of
 * a metre from its place, half the steps before it and half behind. It is never far behind the way it is to face (a step is aimed at where
 * that will be when it lands), and not at all when a blow strikes: the last step lands with it. Pure numbers: the simulation walks it a tick
 * at a time (placed.ts), and the picture, where no simulation has it, itself (render/models/life/place.ts). Yaw 0 faces +z, left is +x.
 */

import type { PlaceWalk } from '../data/motion/placeTypes';
import { WALKED } from '../data/motion/placeTuning';

export interface Walk {
  yaw: number; // the way it stands, as it was last set down, radians...
  x: number; z: number; // ...and how far its middle is off its place across the ground, metres
  faced: number; // the way it was to face a tick ago
  spin: number; // and how fast that comes round, radians a second
  rests: number; // seconds since it was set down
  down: number; // how many times it has been
  fell: number; // how high the end was that came down last, metres
  end: number; // the end it stands (or stood last) on: 1 its left, -1 its right
  side: number; // and the corner of that: 1 its front, -1 its back
  at: number; // how far through a step it is, 0 to 1; less than nought: it is about none
  rate: number; // of it a second
  turn: number; // how far round that step takes it, radians
  most: number; // and might, for its middle not to stand too far off...
  way: number; // ...that way: 1 to its left
  past: number; // how far past the way it is to face that step is meant to go, for the next to bring it back: so it is got sideways, or ahead
  lift: number; // how high it takes the end that swings, metres
}

/** How it stands at a moment, for a picture: turned, off its place, and tilted about one of its corners. */
export interface Stood {
  yaw: number;
  x: number; z: number;
  px: number; pz: number; // the corner it is on, by its own axes
  roll: number; // radians about its own axis ahead...
  pitch: number; // ...and about the one to its left
}

export const createWalk = (yaw: number): Walk => ({ yaw, x: 0, z: 0, faced: yaw, spin: 0, rests: 9, down: 0, fell: 0, end: 1, side: 1, at: -1, rate: 1, turn: 0, most: 0, way: 1, past: 0, lift: 0 });
export const createStood = (): Stood => ({ yaw: 0, x: 0, z: 0, px: 0, pz: 0, roll: 0, pitch: 0 });

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const mix = (range: readonly [number, number], k: number): number => range[0] + (range[1] - range[0]) * k;
const smooth = (u: number): number => {
  const v = clamp(u, 0, 1);
  return v * v * (3 - 2 * v);
};

/** How far round it is at `u` of a step, 0 to 1, and how far up: it is off the floor before it goes round, and has come round before it falls. */
const swung = (u: number): number => smooth((u - WALKED.swings[0]) / (WALKED.swings[1] - WALKED.swings[0]));
const raised = (u: number): number => {
  if (u <= 0 || u >= 1) return 0;
  if (u < WALKED.rises) return Math.sin((Math.PI / 2) * (u / WALKED.rises));
  if (u < WALKED.falls) return 1;
  return 1 - ((u - WALKED.falls) / (1 - WALKED.falls)) ** 2; // (it falls as a thing falls, and is at its fastest when it lands: that is the knock)
};

const MID = [0, 0];
/** Where its middle is, turned by `turn` more on the corner it is on, off its place, into `MID`. */
function middle(w: Walk, half: number, deep: number, end: number, side: number, turn: number): void {
  const [px, pz] = [end * half, side * deep];
  const [s, c] = [Math.sin(w.yaw), Math.cos(w.yaw)];
  const [t, k] = [Math.sin(w.yaw + turn), Math.cos(w.yaw + turn)];
  MID[0] = w.x + px * c + pz * s - (px * k + pz * t);
  MID[1] = w.z + pz * c - px * s - (pz * k - px * t);
}

/** Takes it up on the corner from which `turn` leaves it nearest its place: on the end it was last set down with, if it goes on round the same way (back, it may go on the same). */
function takeUp(w: Walk, half: number, deep: number, turn: number): void {
  let best = Infinity;
  const [stood, on] = [w.end, w.rests < WALKED.settles && w.turn * turn > 0];
  for (const end of [1, -1]) {
    for (const side of [1, -1]) {
      middle(w, half, deep, end, side, turn);
      const far = Math.hypot(MID[0], MID[1]) + (on && end === stood ? half : 0);
      if (far >= best) continue;
      best = far;
      [w.end, w.side] = [end, side];
    }
  }
}

/** Swings it round by `turn` on the corner it was taken up on, in `over` seconds. `last`: a blow strikes as it lands, and it has to be true. */
function begin(w: Walk, half: number, deep: number, turn: number, over: number, last = false): void {
  w.most = Math.abs(turn) + WALKED.gives; // (what it is aimed at goes on moving, but a step is not drawn out in the air)
  if (!last) w.most = Math.min(WALKED.most, w.most);
  const far = Math.max(WALKED.off, Math.hypot(w.x, w.z)); // (no further than it stands now, if that is too far already)
  for (let k = 0; k < 30 && !last; k++) {
    middle(w, half, deep, w.end, w.side, Math.sign(turn) * w.most);
    if (Math.hypot(MID[0], MID[1]) <= far) break;
    w.most *= 0.96;
  }
  w.most = Math.max(w.most, Math.min(Math.abs(turn), WALKED.askew));
  w.turn = clamp(turn, -w.most, w.most);
  w.way = Math.sign(turn);
  w.lift = mix(WALKED.lifts, Math.min(1, Math.abs(w.turn) / WALKED.most));
  w.at = 0;
  w.rate = 1 / Math.max(WALKED.least, over);
}

/** Lets it down where it is. */
function land(w: Walk, half: number, deep: number): void {
  middle(w, half, deep, w.end, w.side, w.turn);
  [w.x, w.z] = MID;
  w.yaw = wrap(w.yaw + w.turn);
  w.at = -1;
  w.rests = 0;
  w.down++;
  w.fell = w.lift;
}

/** Left standing off its place, it is got back to it in two steps that undo each other's turning: takes it up on the corner to begin from, and says how far round by that first one. */
function homeward(w: Walk, half: number, deep: number): number {
  const [s, c] = [Math.sin(w.yaw), Math.cos(w.yaw)];
  const [left, ahead] = [w.x * c - w.z * s, w.x * s + w.z * c];
  let best = Infinity;
  let by = 0;
  for (const end of [1, -1]) {
    for (const side of [1, -1]) {
      for (const [e, f] of [[-end, side], [end, -side], [-end, -side]]) { // (the corner of the second)
        const [px, pz] = [-(side - f) * deep, (end - e) * half]; // what a radian there and back moves its middle by
        const turn = clamp(-(left * px + ahead * pz) / (px * px + pz * pz), -WALKED.homes, WALKED.homes);
        const rest = Math.hypot(left + turn * px, ahead + turn * pz) + 0.1 * half * Math.abs(turn);
        if (rest >= best) continue;
        [best, by] = [rest, turn];
        [w.end, w.side] = [end, side];
      }
    }
  }
  return by;
}

/** `dt` seconds on: it is to face `yaw`, and strikes in `due` seconds (Infinity: it is about nothing that will). `size`: how large it is against its model. */
export function stepWalk(w: Walk, spec: PlaceWalk, size: number, yaw: number, dt: number, due: number): void {
  const [half, deep] = [spec.half * size, spec.deep * size];
  if (Math.abs(wrap(yaw - w.faced)) > WALKED.leaps) Object.assign(w, createWalk(yaw), { down: w.down }); // (it was put there: a fight begun again)
  if (dt > 0) w.spin += (wrap(yaw - w.faced) / dt - w.spin) * (1 - Math.exp(-dt / WALKED.feels));
  w.faced = yaw;
  const quick = Math.min(1, Math.abs(w.spin) / WALKED.full);
  const off = wrap(yaw - w.yaw);
  const turned = Math.max(0, due - WALKED.aimed); // seconds it will go on being turned, at the most
  const soon = due > 0 && due <= WALKED.last;
  if (w.at >= 0) {
    if (soon || quick > WALKED.idle) w.past = 0;
    const again = soon && due > WALKED.again && Math.abs(off) > w.most + WALKED.askew;
    const rate = Math.max(w.rate, soon ? (1 - w.at) / Math.max(due - (again ? WALKED.again : 0), dt) : 0);
    if (soon && !again) w.most = Math.max(w.most, Math.abs(off));
    w.at += dt * rate;
    const left = Math.max(0, 1 - w.at) / rate;
    const to = off + w.past + w.spin * Math.min(left, turned);
    const back = soon ? w.most : WALKED.askew; // (gone back the other way, it is set down where it was, and taken up again from the corner that serves for that)
    w.turn = clamp(to, w.way > 0 ? -back : -w.most, w.way > 0 ? w.most : back);
    if (w.at >= 1 - 1e-6) land(w, half, deep);
    return;
  }
  w.rests += dt;
  if (due < WALKED.least) return;
  if (soon) {
    const all = off + w.spin * turned;
    const again = due > 2 * WALKED.again && Math.abs(all) > WALKED.most;
    w.past = 0;
    if (Math.abs(off) <= WALKED.true) return;
    takeUp(w, half, deep, all);
    begin(w, half, deep, all, again ? due - WALKED.again : due, !again);
    return;
  }
  const over = Math.min(mix(WALKED.over, quick) * clamp(WALKED.late / Math.abs(off), WALKED.hastes, 1), due);
  if ((Math.abs(off) > mix(WALKED.lets, quick) || w.past) && w.rests >= mix(WALKED.waits, quick)) {
    const by = off + w.spin * Math.min(over, turned);
    w.past = 0;
    takeUp(w, half, deep, by);
    begin(w, half, deep, by, over);
    return;
  }
  // left standing askew, or off its place, it is set to rights
  if (quick > WALKED.idle || w.rests < WALKED.settles) return;
  if (Math.hypot(w.x, w.z) >= WALKED.aside) {
    w.past = homeward(w, half, deep) - off / 2;
    begin(w, half, deep, off + w.past, over);
  } else if (Math.abs(off) >= WALKED.askew) {
    takeUp(w, half, deep, off);
    begin(w, half, deep, off, over);
  }
}

/** How it stood `back` seconds before the tick it is at (a picture is drawn between two), into `out`. */
export function stoodAs(w: Walk, spec: PlaceWalk, size: number, back: number, out: Stood): void {
  const [half, deep] = [spec.half * size, spec.deep * size];
  [out.px, out.pz] = [w.end * half, w.side * deep];
  let up = 0; // how high the end that is off the floor is
  let end = w.end;
  if (w.at >= 0) {
    const u = clamp(w.at - back * w.rate, 0, 1);
    middle(w, half, deep, w.end, w.side, w.turn * swung(u));
    [out.x, out.z] = MID;
    out.yaw = w.yaw + w.turn * swung(u);
    up = w.lift * raised(u);
  } else {
    [out.x, out.z, out.yaw] = [w.x, w.z, w.yaw];
    let [t, high, long] = [Math.max(0, w.rests - back), w.fell * WALKED.bounds, WALKED.bound as number];
    if (t >= long) [t, high, long] = [t - long, high * WALKED.bounds * 2, long * 0.6];
    if (t < long) up = high * 4 * (t / long) * (1 - t / long); // (it jumps, as wood does on boards, and again, less)
    end = w.end;
  }
  const tilt = up / (2 * half);
  out.roll = -end * tilt;
  out.pitch = w.side * tilt * WALKED.corner;
}
