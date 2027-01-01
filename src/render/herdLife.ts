/**
 * How the companies of the ground live (2027-01-01; data/herds.ts, world/herds.ts, docs/FAUNA_REALMS.md): one feeds while another looks about, and they stroll a
 * little way and feed again. Whoever comes near is seen by one of them first: its head goes up, then the others', and for a while nothing moves but their ears.
 * Nearer, and they are off, a beat apart, all one way, each by a path of its own. What a shot or a fight does is the same. They come back when it has been
 * quiet, and never in sight. Some do not run: they take wing, or go into the water, or shut. Presentation only: it reads the game. Pure: no Three.js.
 */

import type { V3, XZ } from '../core/geom';
import type { Critter } from '../data/fauna';
import { HERD_LIFE as H } from '../data/lifeTuning';
import type { Herd } from '../world/herds';
import { waterOver } from '../world/herds';
import { standable, surface } from '../world/terrain';
import { wayClear } from '../world/wayClear';
import type { Life } from './critterLife';

/** What those of one piece of ground have in common. */
export interface Company {
  readonly herd: Herd;
  readonly all: Life[];
  /** When somebody was last seen near, and by which of them; when they took fright, and the way they went. */
  seen: number;
  first: Life | null;
  fled: number;
  way: number;
  /** What they have their heads turned to, where that is not somebody (forebodings.ts). */
  eyes: V3 | null;
}

export const companyOf = (herd: Herd): Company => ({ herd, all: [], seen: -Infinity, first: null, fled: -Infinity, way: 0, eyes: null });

const TAU = Math.PI * 2;
const wrap = (a: number): number => a - TAU * Math.round(a / TAU);
const between = (l: Life, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * l.rng();

/** Its ground a way `to` is open to it: nothing stands in it, it is no cliff and no water (unless that is where it lives). */
function open(l: Life, x: number, z: number): boolean {
  const deep = waterOver(x, z);
  const wades = l.nest.herd!.rule.ground.depth;
  return standable(x, z) && (wades ? deep < wades[1] : deep < 0) && wayClear(l.x, l.z, x, z);
}

/** What one does where it stands: of its kind's own ways one, or else it grazes, or sits (`share`: how often it grazes). */
function does(l: Life, c: Company, share: number): string {
  let k = l.rng();
  const rests = c.herd.rule.ways?.rests;
  if (!rests) return k < share ? 'graze' : 'sit';
  for (const [act, often] of rests) if ((k -= often) < 0) return act;
  return rests[0]![0];
}

/** Something they know of is abroad (forebodings.ts): every head goes up, to that side; and they are off, if it is near. */
export function forebode(c: Company, at: V3, near: boolean, time: number): boolean {
  if (near) return scare(c, at, time);
  if (!c.all.length || time - c.fled < H.calm) return false;
  if (!c.eyes) c.first = c.all.reduce((a, b) => (Math.hypot(b.x - at.x, b.z - at.z) < Math.hypot(a.x - at.x, a.z - at.z) ? b : a));
  [c.eyes, c.seen] = [at, time];
  return false;
}

/** The whole company takes fright at `from`, now: the nearest first, and the others as it reaches them. */
export function scare(c: Company, from: XZ, time: number): boolean {
  if (time - c.fled < H.calm || !c.all.length || !c.all[0]!.def.startle) return false;
  const one = c.all.filter((l) => l.mode === 'rest' || l.mode === 'move');
  if (!one.length) return false;
  [c.fled, c.eyes] = [time, null];
  const away = Math.atan2(c.herd.x - from.x, c.herd.z - from.z);
  // Of the ways that lead off, the one that is open farthest, and least aside.
  let [best, most] = [away, -Infinity];
  for (let k = 0; k < H.ways; k++) {
    const turn = ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.9) / (H.ways / 2);
    const [s, o] = [Math.sin(away + turn), Math.cos(away + turn)];
    let far = 0;
    while (far < H.look && open(one[0]!, c.herd.x + s * (far + 4), c.herd.z + o * (far + 4))) far += 4;
    const worth = far - Math.abs(turn) * 5;
    if (worth > most) [best, most] = [away + turn, worth];
  }
  c.way = best;
  const near = (l: Life): number => Math.hypot(l.x - from.x, l.z - from.z);
  const first = one.reduce((a, b) => (near(b) < near(a) ? b : a));
  c.first = first;
  for (const l of one) {
    l.mode = 'flee';
    l.t = -(l === first ? 0.06 : 0.12 + Math.hypot(l.x - first.x, l.z - first.z) * H.spreads + l.rng() * 0.28);
    l.to = l.def.goes === 'dives' ? c.herd.water : null;
    l.act = undefined;
    if (l.def.goes === 'flies') {
      const turn = best + (l.rng() - 0.5) * 0.7;
      [l.vx, l.vz, l.vy] = [Math.sin(turn) * l.def.speed, Math.cos(turn) * l.def.speed, 1.5 + l.rng() * 1.2];
    } else [l.vx, l.vz] = [Math.sin(best) * l.def.speed, Math.cos(best) * l.def.speed];
  }
  return true;
}

/** Somewhere on their ground that none of the others is at. */
function elsewhere(l: Life, c: Company): XZ | null {
  const r = c.herd.rule.spread;
  const { stroll, apart } = c.herd.rule.ways ?? H;
  for (let i = 0; i < 6; i++) {
    const a = l.face + (l.rng() - 0.5) * (i < 3 ? 2 : TAU); // (on ahead, by choice)
    const d = stroll[0] + (stroll[1] - stroll[0]) * l.rng();
    const to = { x: l.x + Math.sin(a) * d, z: l.z + Math.cos(a) * d };
    if (Math.hypot(to.x - c.herd.x, to.z - c.herd.z) > r || c.all.some((o) => o !== l && Math.hypot((o.to ?? o).x - to.x, (o.to ?? o).z - to.z) < apart) || !open(l, to.x, to.z)) continue;
    return to;
  }
  return null;
}

/** Turns toward a way at `rate` radians a second at the most; how squarely it faces it then. */
function steer(l: Life, to: number, rate: number, dt: number): number {
  const off = wrap(to - l.face);
  const step = Math.max(-rate * dt, Math.min(rate * dt, off));
  l.face += step;
  return Math.cos(off - step);
}

const settle = (l: Life): void => void (l.y = l.nest.herd!.rule.ground.depth ? Math.max(surface(l.x, l.z), l.y - 1) && surface(l.x, l.z) : surface(l.x, l.z));

/** Running: along the company's way by a path of its own, round what stands in it. */
function runs(l: Life, c: Company, dt: number, def: Critter): void {
  const zig = def.zig ? Math.sin(l.t * def.zig[1] + l.phase) * def.zig[0] * Math.min(1, l.t * 1.5) : 0;
  let want = l.to ? Math.atan2(l.to.x - l.x, l.to.z - l.z) : c.way + (l.phase / TAU - 0.5) * 0.5 + zig + (l.turned ?? 0);
  if ((l.looked = (l.looked ?? 0) - dt) <= 0) { // what is ahead of it, looked at now and then
    l.looked = 0.14;
    const ahead = Math.max(H.ahead, def.speed * H.sees);
    const free = (a: number): boolean => open(l, l.x + Math.sin(a) * ahead, l.z + Math.cos(a) * ahead);
    if (!l.to && !free(want)) {
      const turn = [0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1].find((k) => free(want + k)) ?? Math.PI;
      l.turned = (l.turned ?? 0) + turn;
      want += turn;
    } else if (!l.to) l.turned = (l.turned ?? 0) * 0.9;
  }
  const square = steer(l, want, c.herd.rule.ways?.turns[1] ?? H.turn, dt);
  const pace = def.speed * Math.min(1, 0.35 + l.t * 2.2) * Math.max(0.35, square);
  [l.vx, l.vz] = [Math.sin(l.face) * pace, Math.cos(l.face) * pace];
  [l.x, l.z] = [l.x + l.vx * dt, l.z + l.vz * dt];
  settle(l);
}

/** One moment of one of a company. True as it takes fright, if it is the first to. */
export function liveInCompany(l: Life, c: Company, dt: number, time: number, me: V3, pace: number): boolean {
  const def = l.def;
  if (l.mode === 'gone') {
    const quiet = Math.hypot(me.x - c.herd.x, me.z - c.herd.z) > H.backBeyond;
    if (quiet && time - c.fled > l.wait) Object.assign(l, { x: l.nest.x, y: l.nest.y, z: l.nest.z, vx: 0, vy: 0, vz: 0, face: l.nest.yaw ?? l.face, mode: 'rest', t: 0, wait: between(l, [1, 5]), to: null, seen: 0, act: undefined, turned: 0 });
    return false;
  }
  if (l.mode === 'flee') {
    if (def.goes === 'shuts') { // it does not go: it is shut, and after a while it is not
      if (l.t >= (def.flight ?? 6) + l.phase * 0.4) [l.mode, l.t, l.wait] = ['rest', 0, between(l, [0.5, 2])];
      l.act = l.t >= 0 && l.mode === 'flee' ? 'shut' : undefined;
      return false;
    }
    if (l.t < 0) return steer(l, c.way, 9, dt), false;
    const out = def.flight ?? H.flight;
    if (def.goes === 'flies') {
      const turn = (l.phase % 1 < 0.5 ? -0.16 : 0.16) * dt;
      [l.vx, l.vz] = [l.vx * Math.cos(turn) - l.vz * Math.sin(turn), l.vx * Math.sin(turn) + l.vz * Math.cos(turn)];
      l.vy = Math.max(0.35, l.vy - 0.3 * dt);
      const way = 0.3 + 0.7 * Math.min(1, l.t / 0.7);
      [l.x, l.y, l.z, l.face] = [l.x + l.vx * way * dt, l.y + l.vy * dt, l.z + l.vz * way * dt, Math.atan2(l.vx, l.vz)];
    } else runs(l, c, dt, def);
    const wet = def.goes === 'dives' && waterOver(l.x, l.z) > 0.1;
    if (wet) l.splash = true; // (whoever draws it makes its ring: render/fauna.ts)
    const gone = wet || l.t >= out;
    l.seen = wet ? 0 : Math.min(l.seen, 1 - Math.max(0, Math.min(1, (l.t - out + H.fades) / H.fades)));
    if (gone) [l.mode, l.wait, l.seen] = ['gone', between(l, H.goneFor), 0];
    return false;
  }
  l.seen = Math.min(1, l.seen + dt / 1.2);
  const d = Math.hypot(l.x - me.x, l.z - me.z);
  const loud = pace > 4 ? H.loud : pace < 0.5 ? H.hushed : 1; // (they bear with whoever stands still)
  if (def.startle && d < def.startle * loud) {
    const went = scare(c, me, time);
    if (went) return c.first === l;
  }
  const watch = def.watch ?? def.startle * 2;
  if (def.startle && d < watch * loud) {
    if (time - c.seen > H.calm) c.first = l;
    [c.seen, c.eyes] = [time, null];
  }
  const since = time - c.seen;
  const wary = since < H.wary;
  if (wary && !l.heeds) l.heeds = time + (c.first === l ? 0 : 0.25 + l.rng() * 0.9 + (c.first ? Math.hypot(l.x - c.first.x, l.z - c.first.z) * H.spreads : 0)); // the one that saw, and then the others
  if (!wary) {
    if (l.heeds !== undefined) l.act = undefined;
    [l.heeds, c.eyes] = [undefined, null];
  }
  if (l.heeds !== undefined && time >= l.heeds) {
    [l.mode, l.to, l.vx, l.vz] = ['rest', null, 0, 0];
    const t = (time - l.heeds) % H.stamps.every;
    l.act = c.herd.rule.ways?.stamps && c.first === l && t > H.stamps.at && t < H.stamps.at + H.stamps.takes ? 'stamp' : 'alert';
    l.wait = 1 + l.rng() * 2.5;
    return false;
  }
  if (l.mode === 'move' && l.to) {
    if (l.t < 0) return false;
    const [dx, dz] = [l.to.x - l.x, l.to.z - l.z];
    const left = Math.hypot(dx, dz);
    if (left < 0.12 || l.t > (c.herd.rule.ways ? 16 : 9)) [l.mode, l.t, l.to, l.vx, l.vz, l.wait, l.act] = ['rest', 0, null, 0, 0, between(l, c.herd.rule.ways?.feeds ?? H.feeds), does(l, c, 0.75)];
    else {
      const walk = def.pace ?? 0.9;
      const square = steer(l, Math.atan2(dx, dz), c.herd.rule.ways?.turns[0] ?? 2.4, dt);
      const now = walk * Math.max(0.1, square) * Math.min(1, 0.3 + l.t * 1.4) * Math.min(1, 0.35 + left);
      [l.vx, l.vz] = [Math.sin(l.face) * now, Math.cos(l.face) * now];
      [l.x, l.z] = [l.x + l.vx * dt, l.z + l.vz * dt];
      settle(l);
    }
    return false;
  }
  if (l.act === undefined) l.act = does(l, c, 0.8);
  if ((l.wait -= dt) > 0) return false;
  const to = l.rng() < 0.7 ? elsewhere(l, c) : null;
  if (to) [l.mode, l.t, l.to, l.act] = ['move', -0.35, to, undefined];
  else [l.act, l.wait] = [does(l, c, 0.6), between(l, c.herd.rule.ways?.feeds ?? H.feeds)];
  return false;
}
