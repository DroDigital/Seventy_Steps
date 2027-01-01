/**
 * What drags over the ground is held by it (docs/BOSS_MOTION.md; asked for on 2026-12-28: no boss slides over it). A tail, a rope, a train of
 * rags that lay on it went with the body as if painted on a plate, and was swept round with it like a stick. Now the far end of each link
 * that lies there stays where it lies until it is pulled further than it gives; then it comes along, and by then it points the way it is
 * drawn, so that it goes along its own line and not across it. Link by link that makes a tail that is drawn after its beast, a rope that is
 * paid out, and a train that lags, sweeps round in a long curve and lies as it was left. What is lifted is let go; so is what its body moves
 * of itself, a tail that lashes. Only which way a link lies, seen from above, is changed, never how high it is; and at no joint is it bent
 * further than such a thing bends. Pure numbers, no Three.js.
 */

import { DRAGS, LIES } from '../../data/motion/motionTuning';
import type { MotionTrail } from '../../data/motion/motionTypes';
import { led, lyingOf, pointed, POINTS, type Turn } from './lying';
import type { CreatureModel } from './modelFormat';

/** The ways the bones of one body that drag lie, by bone. */
export interface Dragged {
  on: Uint8Array; // which they are
  up: Int16Array; // what bears each
  dir: Float32Array; // which way its link goes on from its joint at rest, a unit vector
  long: Float32Array; // how long that is, metres
  over: Float32Array; // how high over the ground its far end lies on it
  tall: number; // the body's height
  lifts: number; // how high over the ground, metres, it is let go
  limp: boolean; // rags, that never lash of themselves
  x: Float32Array; // where the ground has that end, in the world
  z: Float32Array;
  bent: Float32Array; // how far round it is drawn for that from what bears it, radians...
  goes: Float32Array; // ...how fast that grows, radians a second...
  by: Float32Array; // ...and with all that bears it
  own: Float32Array; // which way it was asked to lie, from the way its body faces...
  free: Float32Array; // ...how far it was let go for that, 0 to 1...
  held: Float32Array; // ...and how much the ground had hold of it, 0 to 1
  out: Float32Array; // how far round it is let out of a fold too tight for it, radians
  lay: Float32Array; // which way it lay when it was last drawn, seen from above...
  came: Float32Array; // ...and which way it would have, if the ground had held none of it
}

export function draggedOf(model: CreatureModel, { bones, lifts }: MotionTrail, limp: boolean): Dragged {
  const { on, up, dir, long, over } = lyingOf(model, bones);
  const n = on.length;
  const [x, z, bent, goes, by, own, free, held, out, lay, came] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(() => new Float32Array(n));
  return { on, up, dir, long, over, tall: model.height, lifts: (lifts ?? DRAGS.lifts) * model.height, limp, x, z, bent, goes, by, own, free, held, out, lay, came };
}

const TURN = Math.PI * 2;
const wrap = (a: number): number => a - TURN * Math.round(a / TURN);
const smooth = (u: number): number => {
  const k = Math.min(1, Math.max(0, u));
  return k * k * (3 - 2 * k);
};

/** A joint pulled round by `a` radians: it gives freely at first, and ever less as it comes to its end. */
function bends(a: number): number {
  const freely = 0.7 * DRAGS.bends;
  const past = Math.abs(a) - freely;
  if (past <= 0) return a;
  const stiff = DRAGS.bends - freely;
  return Math.sign(a) * (freely + stiff * Math.tanh(past / stiff));
}

/**
 * How far to either side of the way (rx, ry, rz) that a link rests on what bears it may lie one that goes `up` and is `flat` long over the
 * ground, for the two to be bent on each other no further than `DRAGS.folds`: radians, seen from above.
 */
function apart(rx: number, ry: number, rz: number, up: number, flat: number): number {
  const cos = (Math.cos(DRAGS.folds) - ry * up) / Math.max(1e-6, Math.hypot(rx, rz) * flat);
  return Math.acos(Math.min(1, Math.max(-1, cos)));
}

/**
 * How far round about the upright bone `i` is to be turned from how it would be drawn (`now`, in the world) for the ground to have held it.
 * `asked`: how its clip and what bears it turn it, before it swung; `on`: how what bears it is turned; (x, y, z): its joint; `floor`: how high the ground is; `yaw`: the way the
 * body faces; `scale`: its size; `dt`: the seconds since it was last drawn (less than nought: it was not); `strikes`: it is in the midst of a blow.
 */
export function dragged(d: Dragged, i: number, asked: Turn, now: Turn, on: Turn, x: number, y: number, z: number, floor: number, yaw: number, scale: number, dt: number, strikes: boolean): number {
  const long = d.long[i] * scale;
  pointed(now, d.dir, i * 3);
  const [vx, vy, vz] = [POINTS.x, POINTS.y, POINTS.z];
  const flat = Math.hypot(vx, vz);
  const drawn = Math.atan2(vx, vz);
  pointed(asked, d.dir, i * 3);
  const level = Math.hypot(POINTS.x, POINTS.z);
  const to = level > 0.05 ? Math.atan2(POINTS.x, POINTS.z) : drawn;
  const borne = d.on[d.up[i]] ? d.by[d.up[i]] : 0;
  const own = wrap(to - yaw - borne);
  const reach = flat * long;
  const [toX, toZ] = [x + Math.sin(to) * reach, z + Math.cos(to) * reach];
  // how much of it the ground has
  const high = y + vy * long - floor - d.over[i] * scale;
  const lies = (1 - smooth(high / (d.lifts * scale))) * smooth((flat - DRAGS.steep[0]) / (DRAGS.steep[1] - DRAGS.steep[0]));
  let [offX, offZ] = [d.x[i] - toX, d.z[i] - toZ];
  const far = Math.hypot(offX, offZ);
  if (dt < 0 || reach < 1e-6 || far > DRAGS.lost * long) { // (drawn for the first time, or put elsewhere)
    d.x[i] = x + Math.sin(drawn) * reach;
    d.z[i] = z + Math.cos(drawn) * reach;
    d.bent[i] = 0;
    d.goes[i] = 0;
    d.by[i] = borne;
    d.own[i] = own;
    d.free[i] = 0;
    d.held[i] = 0;
    d.out[i] = 0;
    d.lay[i] = drawn;
    d.came[i] = drawn;
    return 0;
  }
  const turns = dt > 0 && strikes && !d.limp ? Math.abs(wrap(own - d.own[i])) / dt : 0; // (its body moves it, and not the ground)
  const lashes = smooth((turns - DRAGS.lashes[0]) / (DRAGS.lashes[1] - DRAGS.lashes[0]));
  d.free[i] = Math.max(lashes, d.free[i] * Math.exp(-dt / DRAGS.again));
  d.own[i] = own;
  const holds = lies * (1 - d.free[i]);
  d.held[i] += (holds - d.held[i]) * (1 - Math.exp(-dt / (holds > d.held[i] ? DRAGS.takes : DRAGS.lets)));
  const gives = DRAGS.gives * reach * d.held[i]; // (how far its end may be left behind, metres)
  // it creeps the faster the further it is pulled: hardly at all at first, and as fast as it is drawn once it is at its end
  const pulled = gives > 1e-5 ? far / gives : 0;
  const creeps = (4 * DRAGS.creeps * d.tall * scale * dt) / Math.max(1e-5, gives);
  const left = gives > 1e-5 ? Math.min(1 / Math.sqrt(Math.sqrt(1 + creeps * pulled ** 4)), (0.9 * reach) / Math.max(1e-6, far)) : 0; // (never so far that it would turn over)
  [offX, offZ] = [offX * left, offZ * left];
  pointed(on, d.dir, i * 3);
  const rests = Math.atan2(POINTS.x, POINTS.z);
  const bent = wrap(to - rests); // (how far round it lies as it is from how it rests on what bears it: it is drawn so much less further that way)
  const folds = d.limp ? Math.PI : apart(POINTS.x, POINTS.y, POINTS.z, vy, flat);
  const by = Math.min(Math.max(0, folds - bent), Math.max(Math.min(0, -folds - bent), bends(wrap(Math.atan2(toX + offX - x, toZ + offZ - z) - to))));
  d.x[i] = x + Math.sin(to + by) * reach;
  d.z[i] = z + Math.cos(to + by) * reach;
  // it is drawn after that spot as a thing of some weight is: it neither starts nor stops at once
  const astray = d.bent[i] - by;
  const run = (d.goes[i] + DRAGS.follows * astray) * dt;
  const fades = Math.exp(-DRAGS.follows * dt);
  d.bent[i] = by + (astray + run) * fades;
  d.goes[i] = (d.goes[i] - DRAGS.follows * run) * fades;
  let heading = to + d.bent[i] + wrap(drawn - to) * (1 - d.held[i]); // (and in the air it swings)
  // what bears it may have been drawn round and it not: what lies there folded back too far for that is let out (the less, the nearer it is to straight back: it is not thrown over)
  const back = wrap(heading - rests);
  const past = Math.abs(back) - folds;
  const out = past > 0 && asked === now ? -Math.sign(back) * past * lies * smooth(Math.PI - Math.abs(back)) : 0; // (what hangs loose has its own end to that: modelPose.ts)
  d.out[i] += (out - d.out[i]) * (1 - Math.exp(-dt / DRAGS.opens));
  heading += d.out[i];
  heading = drawn + wrap(heading - drawn) * smooth(flat / DRAGS.steep[0]); // (what is flung up on its end lies no way, and would only be spun about itself)
  // it is thrown over by nothing: past what it moves of itself it is swept round no faster than this
  const most = Math.abs(wrap(drawn - d.came[i])) + (LIES.sweeps * dt) / Math.max(0.05, flat);
  heading = d.lay[i] + Math.min(most, Math.max(-most, wrap(heading - d.lay[i])));
  d.lay[i] = heading;
  d.came[i] = drawn;
  d.by[i] = wrap(heading - to + borne);
  return wrap(heading - drawn);
}

/** The turn (x, y, z, w) and then by `a` round about the world's upright. */
export function aroundUp(a: number, x: number, y: number, z: number, w: number): [number, number, number, number] {
  const [s, c] = [Math.sin(a / 2), Math.cos(a / 2)];
  return [c * x + s * z, c * y + s * w, c * z - s * x, c * w - s * y];
}

/**
 * Bone `i`, turned as `now` in the world and then drawn round by `round`, on what is turned as `on`: about its own length it is turned on that
 * as it was, and not wrung. (Folded far back there is no telling how it is wrung, and it is only turned round: which is gone over to by and by.)
 */
export function drawnRound(d: Dragged, i: number, on: Turn, now: Turn, round: number): [number, number, number, number] {
  const o = i * 3;
  const turned = aroundUp(round, now[0], now[1], now[2], now[3]);
  const [dx, dy, dz] = [d.dir[o], d.dir[o + 1], d.dir[o + 2]];
  const [px, py, pz, pw] = on;
  const [x, y, z, w] = now;
  const about = (pw * x - px * w - py * z + pz * y) * dx + (pw * y + px * z - py * w - pz * x) * dy + (pw * z - px * y + py * x - pz * w) * dz;
  const own = pw * w + px * x + py * y + pz * z;
  const n = Math.hypot(about, own) || 1;
  const [tx, ty, tz, tw] = [(about / n) * dx, (about / n) * dy, (about / n) * dz, own / n];
  pointed(on, d.dir, o);
  const [rx, ry, rz] = [POINTS.x, POINTS.y, POINTS.z];
  pointed(turned, d.dir, o);
  const kept = smooth((rx * POINTS.x + ry * POINTS.y + rz * POINTS.z + DRAGS.wrings) / DRAGS.wrings);
  const held = kept && led([
    pw * tx + px * tw + py * tz - pz * ty, pw * ty - px * tz + py * tw + pz * tx, pw * tz + px * ty - py * tx + pz * tw, pw * tw - px * tx - py * ty - pz * tz,
  ], d.dir, o, POINTS.x, POINTS.y, POINTS.z);
  if (!held) return turned;
  const same = held[0] * turned[0] + held[1] * turned[1] + held[2] * turned[2] + held[3] * turned[3] < 0 ? -kept : kept;
  for (const c of [0, 1, 2, 3]) turned[c] = turned[c] * (1 - kept) + held[c] * same;
  const long = Math.hypot(turned[0], turned[1], turned[2], turned[3]) || 1;
  for (const c of [0, 1, 2, 3]) turned[c] /= long;
  return turned;
}
