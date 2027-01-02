/**
 * How the companies of the ground live (2027-01-01; data/herds.ts, world/herds.ts, docs/FAUNA_REALMS.md): one feeds while another looks about, and they stroll a
 * little way and feed again. Whoever comes near is seen by one of them first: its head goes up, then the others', and for a while nothing moves but their ears.
 * Nearer, and they are off, a beat apart, all one way, each by a path of its own. What a shot or a fight does is the same. They come back when it has been
 * quiet, and never in sight (what went to ground or into the water comes up where it went). Some do not run: they take wing, or go into the water, or shut. Presentation only: it reads the game. Pure: no Three.js.
 */

import type { V3, XZ } from '../core/geom';
import type { Critter } from '../data/fauna';
import { FAUNA, HERD_LIFE as H } from '../data/lifeTuning';
import type { Herd } from '../world/herds';
import { foothold, ground, waterOver } from '../world/herds';
import { sightClear, wayClear } from '../world/wayClear';
import type { Life } from './critterLife';
import { liveInRow, type RowGoes } from './rowLife';
import { goToGround, sidle, turnTo } from './sidleLife';
import { noticed, ofAll } from './walkers';

/** What those of one piece of ground have in common. */
export interface Company {
  readonly herd: Herd;
  readonly all: Life[];
  /** When somebody was last seen near, and by which of them; when they took fright, and the way they went. */
  seen: number;
  first: Life | null;
  from: XZ | null;
  fled: number;
  way: number;
  /** What they have their heads turned to, where that is not somebody (forebodings.ts). */
  eyes: V3 | null;
  /** Of a row that feels the light (rowLife.ts): what it does together, and how far off the investigator's light reaches one of them now. */
  row?: RowGoes;
  light?: number;
}

export const companyOf = (herd: Herd): Company => ({ herd, all: [], seen: -Infinity, first: null, from: null, fled: -Infinity, way: 0, eyes: null });

const TAU = Math.PI * 2;
const wrap = (a: number): number => a - TAU * Math.round(a / TAU);
const between = (l: Life, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * l.rng();

const GREAT = 0.7; // metres: what is larger needs more room to go through...
const GIRTH = 0.24; // ...a share of its size to either side

/** Its ground a way `to` is open to it: nothing stands in it, it is no cliff and no water (unless that is where it lives). */
function open(l: Life, x: number, z: number): boolean {
  const wades = l.nest.herd!.rule.ground.depth;
  return foothold(x, z, wades) && (!!wades || waterOver(x, z) < 0) && wayClear(l.x, l.z, x, z, l.def.size > GREAT ? l.def.size * GIRTH : undefined);
}

/** What one does where it stands: of its kind's own ways one, or else it grazes, or sits (`share`: how often it grazes). */
function does(l: Life, c: Company, share: number): string {
  let k = l.rng();
  const own = l.def.rests;
  if (own) return own[Math.floor(k * own.length)]!;
  const rests = c.herd.rule.ways?.rests;
  if (!rests) return k < share ? 'graze' : 'sit';
  for (const [act, often] of rests) if ((k -= often) < 0) return act;
  return rests[0]![0];
}

/** How long it keeps to what it does: its company's way, or its kind's. */
const feedsOf = (l: Life, c: Company): readonly [number, number] => c.herd.rule.ways?.feeds ?? l.def.feeds ?? H.feeds;

/** Something they know of is abroad (forebodings.ts): every head goes up, to that side; and they are off, if it is near. */
export function forebode(c: Company, at: V3, near: boolean, time: number): boolean {
  if (near) return scare(c, at, time);
  if (!c.all.length || time - c.fled < H.calm) return false;
  if (!c.eyes) c.first = c.all.reduce((a, b) => (Math.hypot(b.x - at.x, b.z - at.z) < Math.hypot(a.x - at.x, a.z - at.z) ? b : a));
  [c.eyes, c.seen] = [at, time];
  return false;
}

/** The whole company takes fright at `from`, now: the nearest first, and the others as it reaches them. True if they did: whose cry is heard is `first`. */
export function scare(c: Company, from: XZ, time: number): boolean {
  if (c.row) c.row.lit = time; // (a row that is shut stays so for as long as it goes on)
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
    while (far < H.look && (one[0]!.def.goes === 'flies' || open(one[0]!, c.herd.x + s * (far + 4), c.herd.z + o * (far + 4)))) far += 4;
    const worth = far - Math.abs(turn) * 5;
    if (worth > most) [best, most] = [away + turn, worth];
  }
  c.way = best;
  const near = (l: Life): number => Math.hypot(l.x - from.x, l.z - from.z);
  const first = one.reduce((a, b) => (near(b) < near(a) ? b : a));
  c.first = first;
  c.from = { x: from.x, z: from.z };
  for (const l of one) {
    l.mode = 'flee';
    l.t = -(l === first ? 0.06 : 0.12 + Math.hypot(l.x - first.x, l.z - first.z) * (l.def.spreads ?? H.spreads) + l.rng() * 0.28);
    l.t -= l.def.slow ?? 0;
    l.to = l.def.goes === 'dives' ? c.herd.water : null;
    [l.act, l.down, l.start, l.goes] = [l.def.dares ? l.act : undefined, undefined, 0, false]; // (one that stands up to them stands so till it goes)
    if (l.def.goes === 'flies') {
      const turn = best + (l.rng() - 0.5) * 0.7;
      [l.vx, l.vz, l.vy] = [Math.sin(turn) * l.def.speed, Math.cos(turn) * l.def.speed, l.def.climb ? l.def.climb[0] * (0.8 + 0.4 * l.rng()) : 1.5 + l.rng() * 1.2];
    } else if (c.herd.rule.ways) [l.vx, l.vz] = [0, 0]; // (a great beast has yet to gather way)
    else [l.vx, l.vz] = [Math.sin(best) * l.def.speed, Math.cos(best) * l.def.speed];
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

const settle = (l: Life): void => void (l.y = ground(l.x, l.z));

/** Running: along the company's way by a path of its own, round what stands in it. */
function runs(l: Life, c: Company, dt: number, def: Critter): void {
  const zig = def.zig ? Math.sin(l.t * def.zig[1] + l.phase) * def.zig[0] * Math.min(1, l.t * 1.5) : 0;
  let want = l.to ? Math.atan2(l.to.x - l.x, l.to.z - l.z) : c.way + (((l.phase / TAU) % 1) - 0.5) * 0.5 + zig + (l.turned ?? 0);
  if (!l.to && c.from) { // never at whoever it runs from, though the others' way leads by them
    const off = Math.hypot(l.x - c.from.x, l.z - c.from.z);
    const clear = Math.atan2(l.x - c.from.x, l.z - c.from.z);
    const aside = wrap(want - clear);
    if (off < def.startle * 1.5 && Math.abs(aside) > H.aside) want = clear + Math.sign(aside) * H.aside;
  }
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
  const ways = c.herd.rule.ways;
  const square = steer(l, want, (ways?.turns[1] ?? H.turn) * (ways ? 1 + H.whirls * Math.max(0, 1 - l.t / 0.9) : 1), dt); // (it comes round on its haunches, and then goes)
  let pace = def.speed * Math.min(1, 0.35 + l.t * 2.2) * Math.max(0.35, square);
  if (ways) {
    const now = Math.hypot(l.vx, l.vz);
    const bar = !l.to && !open(l, l.x + Math.sin(l.face) * def.size, l.z + Math.cos(l.face) * def.size); // (something before its very breast)
    const will = def.speed * (bar ? 0 : Math.max(0.06, square));
    pace = now + Math.max(-26 * dt, Math.min(H.gathers * dt, will - now));
    if (bar) pace = Math.min(pace, 0.4);
  }
  [l.vx, l.vz] = [Math.sin(l.face) * pace, Math.cos(l.face) * pace];
  [l.x, l.z] = [l.x + l.vx * dt, l.z + l.vz * dt];
  settle(l);
}

/** Its way to the water, in leaps of about its own length: as near as it is, and a little way in. */
function wayIn(l: Life, to: XZ, long: number, deep = 0.1): NonNullable<Life['leap']> {
  const far = Math.hypot(to.x - l.x, to.z - l.z) || 1;
  const way = { x: (to.x - l.x) / far, z: (to.z - l.z) / far };
  let d = 0.35;
  while (d < far && waterOver(l.x + way.x * d, l.z + way.z * d) < deep) d += 0.1;
  d = Math.min(far, d + 0.2 + deep);
  const end = { x: l.x + way.x * d, z: l.z + way.z * d };
  return { from: { x: l.x, y: l.y, z: l.z }, to: { ...end, y: ground(end.x, end.z) + Math.max(0, waterOver(end.x, end.z)) }, of: Math.max(1, Math.round(d / long)), wet: false };
}

/** Leaping to the water: the ground between its leaps is where it sits for a moment, and the last of them ends under the surface. Whether it has gone in. */
function leaps(l: Life, c: Company, dt: number, { long, takes, enters, deep }: NonNullable<Critter['leap']>): boolean {
  const way = (l.leap ??= wayIn(l, l.to ?? c.herd, long, deep));
  const at = Math.min(way.of - 1e-6, l.t / takes);
  const nth = Math.floor(at);
  const last = nth === way.of - 1;
  l.through = at - nth;
  l.act = last ? 'dive' : 'leap';
  const carried = (nth + Math.min(1, Math.max(0, (l.through - 0.18) / 0.66))) / way.of; // (it gathers itself, goes, and lands: it is carried on only while it is in the air)
  const goes = Math.atan2(way.to.x - way.from.x, way.to.z - way.from.z);
  if (l.def.slow) steer(l, goes, l.def.turns ?? 9, dt); // (a heavy one comes round to it as it goes)
  else l.face = goes;
  [l.x, l.z] = [way.from.x + (way.to.x - way.from.x) * carried, way.from.z + (way.to.z - way.from.z) * carried];
  const floor = ground(l.x, l.z);
  l.y = floor;
  if (last) { // (from the bed it stands on up to the water's face, and not from the one to the other in a moment: a seal goes its last length through the shallows)
    const begins = ground(way.from.x + ((way.to.x - way.from.x) * nth) / way.of, way.from.z + ((way.to.z - way.from.z) * nth) / way.of);
    l.y = Math.max(floor, begins + (way.to.y - begins) * (carried * way.of - nth));
  }
  if (!last || l.through < enters) return false;
  if (!way.wet) l.splash = way.wet = true; // (whoever draws it makes its ring: render/fauna.ts)
  return l.t >= way.of * takes;
}

/**
 * Whether it may be on its ground again: whoever is about is well away, and what ran or took wing is not seen to come out of nothing (2027-01-02: a deer is drawn from twice as far off as it kept away,
 * and stood there again before his eyes). One that has its own way `back` went no farther than its water or its hole, and comes up there again.
 */
const mayReturn = (l: Life, c: Company, me: XZ, other: XZ | undefined): boolean => ofAll(me, other, (w) =>
  Math.hypot(w.x - c.herd.x, w.z - c.herd.z) > (l.def.back?.beyond ?? H.backBeyond)
  && (!!l.def.back || Math.hypot(w.x - l.nest.x, w.z - l.nest.z) > (l.def.far ?? FAUNA.draw) || !sightClear(w.x, w.z, l.nest.x, l.nest.z)));

/** One moment of one of a company; `other`: who else is about. True as they take fright, all of them at once. */
export function liveInCompany(l: Life, c: Company, dt: number, time: number, me: V3, pace: number, other?: V3): boolean {
  const def = l.def;
  if (c.herd.line) return liveInRow(l, c, dt, time, me, other);
  if (l.mode === 'gone') {
    if (time - c.fled <= l.wait) return false;
    if (!mayReturn(l, c, me, other)) l.wait = time - c.fled + H.asks;
    else Object.assign(l, { leap: undefined, through: undefined, down: undefined, x: l.nest.x, y: l.nest.y, z: l.nest.z, vx: 0, vy: 0, vz: 0, face: l.nest.yaw ?? l.face, mode: 'rest', t: 0, wait: between(l, [1, 5]), to: null, seen: 0, act: undefined, turned: 0 });
    return false;
  }
  if (l.mode === 'flee') {
    if (l.t < 0 && def.goes === 'digs') return false;
    if (l.act === 'alert') l.act = undefined;
    if (l.t < 0) return steer(l, l.to ? Math.atan2(l.to.x - l.x, l.to.z - l.z) : c.way, def.slow ? (def.turns ?? 9) : 9, dt), false;
    if (def.leap && l.to) {
      if (!leaps(l, c, dt, def.leap)) return false;
      [l.mode, l.wait, l.seen, l.act, l.through] = ['gone', between(l, def.back?.after ?? H.goneFor), 0, undefined, undefined];
      return false;
    }
    if (def.goes === 'digs') {
      if (goToGround(l, c.from ?? me, def.digs ?? 1, dt)) [l.mode, l.wait, l.seen, l.act, l.through] = ['gone', between(l, def.back?.after ?? H.goneFor), 0, undefined, undefined];
      return false;
    }
    const out = def.flight ?? H.flight;
    if (def.goes === 'flies') {
      const turn = (l.phase % 1 < 0.5 ? -0.16 : 0.16) * dt;
      [l.vx, l.vz] = [l.vx * Math.cos(turn) - l.vz * Math.sin(turn), l.vx * Math.sin(turn) + l.vz * Math.cos(turn)];
      l.vy = Math.max(def.climb?.[1] ?? 0.35, l.vy - 0.3 * dt);
      const way = 0.3 + 0.7 * Math.min(1, l.t / 0.7);
      [l.x, l.y, l.z, l.face] = [l.x + l.vx * way * dt, l.y + l.vy * dt, l.z + l.vz * way * dt, Math.atan2(l.vx, l.vz)];
    } else runs(l, c, dt, def);
    const wet = def.goes === 'dives' && waterOver(l.x, l.z) > 0.1;
    if (wet) l.splash = true; // (whoever draws it makes its ring: render/fauna.ts)
    const gone = wet || l.t >= out;
    l.seen = wet ? 0 : Math.min(l.seen, 1 - Math.max(0, Math.min(1, (l.t - out + H.fades) / H.fades)));
    if (gone) [l.mode, l.wait, l.seen] = ['gone', between(l, def.back?.after ?? H.goneFor), 0];
    return false;
  }
  l.seen = Math.min(1, l.seen + dt / 1.2);
  const d = Math.hypot(l.x - me.x, l.z - me.z);
  const loud = noticed(def.habit, pace); // (they bear with whoever stands still)
  if (def.startle && d < def.startle * loud && scare(c, me, time)) return true;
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
    if (def.dares) turnTo(l, Math.atan2(me.x - l.x, me.z - l.z), 4, dt);
    return false;
  }
  if (l.mode === 'move' && l.to) {
    if (l.t < 0) return false;
    const [dx, dz] = [l.to.x - l.x, l.to.z - l.z];
    const left = Math.hypot(dx, dz);
    const ways = c.herd.rule.ways;
    const there = def.sidles && sidle(l, l.to, def.pace ?? 0.3, false, dt);
    if (there || left < 0.12 || l.t > (ways ? 16 : 9)) [l.mode, l.t, l.to, l.vx, l.vz, l.wait, l.act] = ['rest', 0, null, 0, 0, between(l, feedsOf(l, c)), does(l, c, 0.75)];
    else if (!def.sidles) {
      const walk = def.pace ?? 0.9;
      const square = steer(l, Math.atan2(dx, dz), ways?.turns[0] ?? def.turns ?? 2.4, dt);
      let now = walk * Math.max(0.1, square) * Math.min(1, 0.3 + l.t * 1.4) * Math.min(1, 0.35 + left);
      if (ways && (left > 0.7 || square < 0.95) && !open(l, l.x + Math.sin(l.face) * 0.6, l.z + Math.cos(l.face) * 0.6)) { // (coming round it would go into something: it turns where it stands)
        now = 0;
        if (square > 0.99) l.t = 99;
      }
      [l.vx, l.vz] = [Math.sin(l.face) * now, Math.cos(l.face) * now];
      [l.x, l.z] = [l.x + l.vx * dt, l.z + l.vz * dt];
      settle(l);
    }
    return false;
  }
  if (l.act === undefined) l.act = def.lasts ? def.rests![0] : does(l, c, 0.8);
  if ((l.wait -= dt) > 0) return false;
  const to = (!def.rests || def.pace) && l.rng() < 0.7 ? elsewhere(l, c) : null;
  if (to) [l.mode, l.t, l.to, l.act] = ['move', -0.35, to, undefined];
  else [l.act, l.wait] = [does(l, c, 0.6), between(l, feedsOf(l, c))];
  if (!to && def.lasts?.[l.act!]) l.wait = def.lasts[l.act!]!;
  return false;
}
