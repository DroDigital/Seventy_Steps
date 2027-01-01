/**
 * How the city remembers (2026-12-31; data/wondersFar.ts CITY_MEMORY). Before whoever walks there, where the ruins leave room for it, an old street comes back: some go along it, each at its own
 * pace and its own hour, two stand and talk with their claws, and what stood in their gardens stands beside them. Towards the end one of them stops, and turns to whoever is looking. They see nobody
 * otherwise and are in nobody's way: one that is come near to is gone. Pure: no Three.js.
 */

import type { Rng } from '../../core/rng';
import { CITY_MEMORY } from '../../data/wondersFar';
import { surface } from '../../world/terrain';
import { bears, gapAt, type Solids } from './footing';
import type { Seen } from './medusaLife';

export interface Walker {
  x: number;
  y: number;
  z: number;
  yaw: number;
  size: number;
  seed: number;
  pace: number; // m/s, 0 for one that stands
  speed: number; // as it goes now
  lane: number; // metres beside the middle of the street
  t: number; // metres along it
  until: number; // ...to here
  faces: number; // the way it stands when it has come there
  late: number; // seconds after the others that it comes
  near: number; // 0..1: how far it has gone for having been come near to
  shown: number;
  looks: boolean; // it has turned to him
}

export interface Plant {
  x: number;
  y: number;
  z: number;
  yaw: number;
  size: number;
  form: number; // 0..1: which
  seed: number;
  shown: number;
}

export interface Vision {
  x: number; // the middle of the street
  z: number;
  dx: number; // and the way it goes
  dz: number;
  age: number;
  stays: number;
  over: number; // seconds since it began to go (below 0: it has not)
  walkers: Walker[];
  garden: Plant[];
  turned: boolean;
}

const between = (rng: Rng, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * rng();
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
const STEP = 0.75; // metres between two places at which a lane is looked at
const WIDTH = 2.3; // metres two of them keep from one another
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** The longest part of the lane that is clear, metres along the street from its middle, or null where there is none of `least` metres. */
function clearOf(w: Solids, x: number, z: number, dx: number, dz: number, lane: number, me: { x: number; z: number }, least: number): [number, number] | null {
  const C = CITY_MEMORY;
  let best: [number, number] | null = null;
  let from: number | null = null;
  for (let t = -C.long; t <= C.long + STEP; t += STEP) {
    const [px, pz] = [x + dx * t + dz * lane, z + dz * t - dx * lane];
    const clear = t <= C.long && Math.hypot(px - me.x, pz - me.z) > C.shy[1] + 1 && bears(C.region, px, pz, 3, 0.4) && gapAt(w, px, pz, C.room + 0.1).room > C.room;
    if (clear) from ??= t;
    else if (from !== null) {
      const to = t - STEP;
      if (to - from >= least && (!best || to - from > best[1] - best[0])) best = [from, to];
      from = null;
    }
  }
  return best;
}

/** An old street somewhere before him, `ahead` the way the picture looks (radians), or null where this try finds no room for one. */
export function visionAt(rng: Rng, w: Solids, me: { x: number; z: number }, ahead: number): Vision | null {
  const C = CITY_MEMORY;
  const a = ahead + (rng() + rng() - 1) * 0.6;
  const r = between(rng, [C.from, C.to]);
  const [x, z] = [me.x + Math.sin(a) * r, me.z + Math.cos(a) * r];
  if (!bears(C.region, x, z, 8)) return null;
  const along = a + Math.PI / 2 + (rng() - 0.5) * 1.3; // (across the picture, more or less, so that they go by)
  const [dx, dz] = [Math.sin(along), Math.cos(along)];
  const walkers: Walker[] = [];
  const at = (lane: number, t: number): { x: number; z: number } => ({ x: x + dx * t + dz * lane, z: z + dz * t - dx * lane });
  const free = (px: number, pz: number): boolean => walkers.every((o) => {
    const k = Math.min(Math.max((px - x) * dx + (pz - z) * dz, Math.min(o.t, o.until)), Math.max(o.t, o.until));
    const q = at(o.lane, k);
    return Math.hypot(q.x - px, q.z - pz) > WIDTH;
  });
  const put = (lane: number, t: number, until: number, pace: number, yaw: number, faces: number): void => {
    const p = at(lane, t);
    walkers.push({ x: p.x, y: surface(p.x, p.z), z: p.z, yaw, size: between(rng, C.size), seed: rng(), pace, speed: 0, lane, t, until, faces, late: 3.5 * rng(), near: 0, shown: 0, looks: false });
  };
  for (const lane of [-C.lanes[1], -C.lanes[0], C.lanes[0], C.lanes[1]]) {
    if (walkers.length >= C.most - 2) break;
    const own = lane + (rng() - 0.5) * 0.5;
    const run = clearOf(w, x, z, dx, dz, own, me, 6);
    if (!run) continue;
    const way = rng() < 0.5 ? 1 : -1;
    const pace = between(rng, C.pace);
    const [from, to] = way > 0 ? run : [run[1], run[0]];
    const long = Math.abs(to - from);
    const yaw = Math.atan2(dx * way, dz * way);
    const begin = from + way * rng() * Math.max(0, long - 6) * 0.5; // (some are on their way already)
    put(own, begin, to, pace, yaw, yaw + (lane > 0 ? 1 : -1) * way * (0.6 + 0.9 * rng()));
    if (long > 15 && walkers.length < C.most - 2 && rng() < 0.5) put(own, begin + way * (4 + 2 * rng()), to, pace, yaw, yaw);
  }
  // one that follows another stops short of where that one stands
  for (const o of walkers) for (const p of walkers) if (o !== p && o.lane === p.lane && Math.abs(o.t - o.until) > Math.abs(p.t - p.until)) o.until -= Math.sign(o.until - o.t) * (WIDTH + 0.9);
  for (let k = 0; k < 14 && walkers.length <= C.most - 2; k++) { // two who talk
    const [t, lane, turn] = [(rng() * 2 - 1) * 9, (rng() * 2 - 1) * 7, rng() * TAU];
    const p = at(lane, t);
    const [ox, oz] = [Math.sin(turn) * 1.45, Math.cos(turn) * 1.45];
    const both = [{ x: p.x + ox, z: p.z + oz }, { x: p.x - ox, z: p.z - oz }];
    if (!both.every((q) => free(q.x, q.z) && Math.hypot(q.x - me.x, q.z - me.z) > C.shy[1] + 1 && bears(C.region, q.x, q.z, 3, 0.4) && gapAt(w, q.x, q.z, C.room + 0.1).room > C.room)) continue;
    both.forEach((q, i) => {
      const [dt, dl] = [(q.x - x) * dx + (q.z - z) * dz, (q.x - x) * dz - (q.z - z) * dx];
      const yaw = turn + (i ? 0 : Math.PI) + (rng() - 0.5) * 0.4;
      put(dl, dt, dt, 0, yaw, yaw);
    });
    break;
  }
  if (walkers.length < C.least) return null;
  const garden: Plant[] = [];
  for (const side of [-1, 1]) for (let t = -C.long; t <= C.long; t += C.garden.step) {
    if (garden.length >= C.garden.most || rng() < 0.22) continue;
    const p = at(side * between(rng, C.garden.off), t + (rng() - 0.5) * 2);
    if (!bears(C.region, p.x, p.z, 2, 0.6) || gapAt(w, p.x, p.z, 0.7).room < 0.6 || !free(p.x, p.z) || Math.hypot(p.x - me.x, p.z - me.z) < C.garden.clear) continue;
    garden.push({ x: p.x, y: surface(p.x, p.z), z: p.z, yaw: rng() * TAU, size: between(rng, C.garden.size), form: rng(), seed: rng(), shown: 0 });
  }
  return { x, z, dx, dz, age: 0, stays: between(rng, C.stays), over: -1, walkers, garden, turned: false };
}

/** One moment of it. False once there is nothing left. */
export function remember(v: Vision, dt: number, seen: Seen): boolean {
  const C = CITY_MEMORY;
  v.age += dt;
  const calm = seen.peace > 0.95;
  if (v.over < 0 && (v.age > v.stays || !calm || Math.hypot(v.x - seen.me.x, v.z - seen.me.z) > 60)) v.over = 0;
  if (v.over >= 0) v.over += dt * (calm ? 1 : 2.5);
  if (v.over > C.goes) return false;
  const going = v.over < 0 ? 1 : 1 - v.over / C.goes;
  const off = (p: { x: number; z: number }): number => Math.hypot(p.x - seen.me.x, p.z - seen.me.z);
  if (!v.turned && v.age > v.stays * C.turns) {
    v.turned = true;
    const it = v.walkers.filter((o) => o.near < 0.05 && off(o) > C.shy[1] + 0.5).sort((p, q) => off(p) - off(q))[0];
    if (it) it.looks = true;
  }
  for (const o of v.walkers) {
    // it goes down its lane, gathering way and losing it again: so great a thing neither starts nor stops at once
    const left = Math.abs(o.until - o.t);
    const way = Math.sign(o.until - o.t);
    let want = o.looks ? 0 : o.pace * smooth(0, 1.4, left) * smooth(o.late, o.late + 2, v.age);
    for (const p of v.walkers) { // (nor does one walk into the one before it)
      const gap = p !== o && p.pace && p.lane === o.lane ? (p.t - o.t) * way : -1;
      if (gap > 0) want *= smooth(WIDTH, WIDTH + 1.4, gap);
    }
    o.speed += (want - o.speed) * (1 - Math.exp(-dt * 1.6));
    const go = Math.min(left, o.speed * dt);
    o.t += way * go;
    const lane = o.lane + 0.28 * Math.sin(o.t * 0.45 + o.seed * 30);
    const [x, z] = [v.x + v.dx * o.t + v.dz * (o.pace ? lane : o.lane), v.z + v.dz * o.t - v.dx * (o.pace ? lane : o.lane)];
    const [mx, mz] = [x - o.x, z - o.z];
    [o.x, o.z] = [x, z];
    o.y += (surface(x, z) - o.y) * (1 - Math.exp(-dt * 8));
    const yaw = o.looks ? Math.atan2(seen.me.x - x, seen.me.z - z) : o.pace && left > 0.7 ? (go > 1e-4 ? Math.atan2(mx, mz) : o.yaw) : o.faces;
    const turn = wrap(yaw - o.yaw);
    o.yaw = wrap(o.yaw + Math.sign(turn) * Math.min(Math.abs(turn), dt * 0.55 * smooth(0, 0.5, Math.abs(turn)) + dt * 0.03));
    // come near to, it is gone, and does not come back at once
    const near = 1 - smooth(C.shy[0], C.shy[1], off(o));
    o.near = Math.max(near, o.near - dt * 0.15);
    const here = smooth(o.late, o.late + C.comes, v.age);
    o.shown = Math.min(here, smooth(0, 1, Math.min(1, going * 1.35 - 0.35 * o.seed))) * (1 - o.near);
  }
  for (const p of v.garden) {
    const near = smooth(C.shy[0] * 0.55, C.shy[1] * 0.8, off(p));
    p.shown = Math.min(smooth(2.5 * p.seed, 2.5 * p.seed + C.comes, v.age), smooth(0, 1, Math.min(1, going * 1.4 - 0.4 * p.seed))) * near;
  }
  return true;
}
