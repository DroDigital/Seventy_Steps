/**
 * What drags over the ground is held by it (docs/BOSS_MOTION.md; asked for on 2026-12-28: no boss slides over it). A tail, a rope, a train of
 * rags that lay on it went with the body as if painted on a plate, and was swept round with it like a stick. Now the far end of each link
 * that lies there stays where it lies until it is pulled further than it gives; then it comes along, and by then it points the way it is
 * drawn, so that it goes along its own line and not across it. Link by link that makes a tail that is drawn after its beast, a rope that is
 * paid out, and a train that lags, sweeps round in a long curve and lies as it was left. What is lifted is let go; so is what its body moves
 * of itself, a tail that lashes. Only which way a link lies, seen from above, is changed, never how high it is; and at no joint is it bent
 * further than such a thing bends. Pure numbers, no Three.js.
 */

import { DRAGS } from '../../data/motion/motionTuning';
import type { MotionTrail } from '../../data/motion/motionTypes';
import { lyingOf, pointed, POINTS, type Turn } from './lying';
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
  most: Float32Array; // ...and how far from there its end might be left, metres
}

export function draggedOf(model: CreatureModel, { bones, lifts }: MotionTrail, limp: boolean): Dragged {
  const { on, up, dir, long, over } = lyingOf(model, bones);
  const n = on.length;
  const [x, z, bent, goes, by, own, free, most] = [0, 1, 2, 3, 4, 5, 6, 7].map(() => new Float32Array(n));
  return { on, up, dir, long, over, tall: model.height, lifts: (lifts ?? DRAGS.lifts) * model.height, limp, x, z, bent, goes, by, own, free, most };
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
 * How far round about the upright bone `i` is to be turned from how it would be drawn (`now`, in the world) for the ground to have held it.
 * `asked`: how its clip and what bears it turn it, before it swung; (x, y, z): its joint; `floor`: how high the ground is; `yaw`: the way the
 * body faces; `scale`: its size; `dt`: the seconds since it was last drawn (less than nought: it was not); `strikes`: it is in the midst of a blow.
 */
export function dragged(d: Dragged, i: number, asked: Turn, now: Turn, x: number, y: number, z: number, floor: number, yaw: number, scale: number, dt: number, strikes: boolean): number {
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
    d.most[i] = 0;
    return 0;
  }
  const turns = dt > 0 && strikes && !d.limp ? Math.abs(wrap(own - d.own[i])) / dt : 0; // (its body moves it, and not the ground)
  const lashes = smooth((turns - DRAGS.lashes[0]) / (DRAGS.lashes[1] - DRAGS.lashes[0]));
  d.free[i] = Math.max(lashes, d.free[i] * Math.exp(-dt / DRAGS.again));
  d.own[i] = own;
  const holds = lies * (1 - d.free[i]);
  const gives = DRAGS.gives * reach * holds;
  d.most[i] += (gives - d.most[i]) * (1 - Math.exp(-dt / (gives > d.most[i] ? DRAGS.takes : DRAGS.lets)));
  const most = d.most[i];
  // it creeps the faster the further it is pulled: hardly at all at first, and as fast as it is drawn once it is at its end
  const pulled = most > 1e-5 ? far / most : 0;
  const creeps = (4 * DRAGS.creeps * d.tall * scale * dt) / Math.max(1e-5, most);
  const left = most > 1e-5 ? Math.min(1 / Math.sqrt(Math.sqrt(1 + creeps * pulled ** 4)), (0.9 * reach) / Math.max(1e-6, far)) : 0; // (never so far that it would turn over)
  [offX, offZ] = [offX * left, offZ * left];
  const by = bends(wrap(Math.atan2(toX + offX - x, toZ + offZ - z) - to));
  d.x[i] = x + Math.sin(to + by) * reach;
  d.z[i] = z + Math.cos(to + by) * reach;
  // it is drawn after that spot as a thing of some weight is: it neither starts nor stops at once
  const astray = d.bent[i] - by;
  const run = (d.goes[i] + DRAGS.follows * astray) * dt;
  const fades = Math.exp(-DRAGS.follows * dt);
  d.bent[i] = by + (astray + run) * fades;
  d.goes[i] = (d.goes[i] - DRAGS.follows * run) * fades;
  const heading = to + d.bent[i] + wrap(drawn - to) * (1 - Math.min(1, most / (DRAGS.gives * reach))); // (and in the air it swings)
  d.by[i] = wrap(heading - to + borne);
  return wrap(heading - drawn);
}
