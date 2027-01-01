/**
 * How the penguins live (2027-01-01; data/wondersFaunaWing.ts PENGUINS; docs/FAUNA_REALMS.md): a file goes its round over the snow (penguinWays.ts), one behind the other, each at its own gap and with
 * its own way of falling behind and catching up; at the brink of a slope each in turn falls on its breast and goes down it, and gets up at the foot; now and then they stop and stand about, and one
 * says what it thinks and others answer. Before a squall they draw together with their backs to it. Whoever comes near is looked at, and two or three leave the file, come up to him, and stand before
 * him with their heads on one side; he may walk, and they come after him, but not toward the doors of the city under the ice. In a fight they are on their breasts and away. Pure: no Three.js.
 */

import type { V3, XZ } from '../../core/geom';
import type { Rng } from '../../core/rng';
import { LIFE_MODELS } from '../../data/lifeModels';
import { PENGUINS } from '../../data/wondersFaunaWing';
import { lyingAt, roundAt, type OnRound, type Round } from './penguinWays';

const P = PENGUINS;
const BODY = LIFE_MODELS.penguin!;
const TAU = Math.PI * 2;
const [DROPS, RISES, CALLS] = [34 / 60, 52 / 60, 252 / 60]; // seconds its clips of those take (tools/fauna/penguin.py)
export const between = (rng: Rng, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * rng();
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const wrap = (a: number): number => a - TAU * Math.round(a / TAU);

export type Act = 'sit' | 'alert' | 'call' | 'huddle' | 'walk' | 'run' | 'shuffle' | 'drop' | 'coast' | 'sled' | 'rise';

/** What one is about: in its place in the file; standing where the others stand; on its way up to somebody, and there; on its way back; running from him; gone from a fight. */
type Mode = 'file' | 'stands' | 'comes' | 'back' | 'runs' | 'flees' | 'gone';

export interface Penguin extends V3 {
  n: number; // its place in the file, 0 the first
  s: number; // metres along the round, past as many times round as it has been
  mode: Mode;
  act: Act;
  t: number; // seconds at that
  wait: number; // ...to the next, where it stands
  yaw: number;
  v: number; // m/s
  grade: number; // how the ground goes up before it, metres to a metre
  gap: number;
  aside: number;
  off: XZ; // metres it is from its place on the line
  to: (XZ & { yaw: number }) | null; // where it is going, and how it will stand there
  heeds: number; // 0..1: how much it looks at the investigator
  lean: number; // radians, into the wind
  seen: number;
  seed: number;
  size: number;
}

export interface File {
  round: Round;
  birds: Penguin[];
  lead: number; // metres along the round the first place of it is
  mode: 'goes' | 'stands' | 'visits' | 'huddles' | 'gone';
  t: number;
  wait: number; // seconds more of that (metres to the next stop, as it goes)
  wonders: number; // seconds before they wonder about him again
  curious: Penguin[];
  me: V3; // where he was...
  pace: number; // ...and how fast he goes, evened
}

/** What a file is told of the world. */
export interface About {
  me: V3;
  peace: number;
  gale: number;
  /** The way the wind blows, and how hard it does just now (1: as on a calm night). */
  wind: XZ;
  blows: number;
  /** Whether one may stand at a point, and metres to the nearest thing there and the way out from it. */
  may(x: number, z: number): boolean;
  room(x: number, z: number): { room: number; x: number; z: number };
  clear(a: XZ, b: XZ): boolean;
  height(x: number, z: number): number;
  /** Metres to the nearest door of the city. */
  doors(x: number, z: number): number;
}

export function newFile(round: Round, rng: Rng): File {
  const many = Math.round(between(rng, P.of));
  const lead = rng() * round.long;
  const birds: Penguin[] = [];
  let behind = 0;
  for (let n = 0; n < many; n++) {
    const gap = n ? between(rng, P.gap) : 0;
    behind += gap;
    birds.push({
      n, s: lead - behind, mode: 'file', act: 'sit', t: rng() * 9, wait: between(rng, P.acts), x: 0, y: 0, z: 0, yaw: 0, v: 0, grade: 0, gap: behind, aside: P.aside * (2 * rng() - 1), off: { x: 0, z: 0 }, to: null, heeds: 0,
      lean: 0, seen: 1, seed: rng(), size: BODY.scale * (1 + BODY.spread * (2 * rng() - 1)),
    });
  }
  const f: File = { round, birds, lead, mode: 'goes', t: 0, wait: between(rng, P.walks) * rng(), wonders: 0, curious: [], me: { x: 1e6, y: 0, z: 1e6 }, pace: 0 };
  for (const b of birds) settleOn(f, b);
  return f;
}

const on: OnRound = { x: 0, y: 0, z: 0, yaw: 0, grade: 0 };

/** Puts one where its place on the line is. */
function settleOn(f: File, b: Penguin): void {
  roundAt(f.round, b.s, b.aside, on);
  Object.assign(b, { x: on.x, y: on.y, z: on.z, yaw: on.yaw, grade: on.grade, off: { x: 0, z: 0 } });
}

const does = (b: Penguin, act: Act): void => {
  if (b.act !== act) [b.act, b.t] = [act, 0];
};
const lies = (b: Penguin): boolean => b.act === 'drop' || b.act === 'coast' || b.act === 'sled';
const upright = (b: Penguin): void => {
  if (b.v > 0.8) does(b, 'run');
  else if (b.v > 0.07) does(b, 'walk');
  else if (b.act === 'walk' || b.act === 'run') does(b, 'sit');
};
const toward = (b: Penguin, yaw: number, most: number): number => {
  const by = wrap(yaw - b.yaw);
  b.yaw += clamp(by, -most, most);
  return by;
};

/** One in its place in the file, a step on. */
function files(f: File, b: Penguin, dt: number, a: About): void {
  const behind = f.lead - b.gap - b.s;
  const ahead = f.birds.find((o) => o.n === b.n - 1 && o.mode === 'file');
  const free = ahead ? ahead.s - b.s : Infinity; // metres to the one before it
  const way = lyingAt(f.round, b.s);
  if (b.act === 'rise') {
    b.v *= Math.exp(-dt * 5);
    if (b.t >= RISES) does(b, 'sit');
  } else if (lies(b)) {
    if (b.act === 'drop' && b.t >= DROPS) does(b, b.grade < -0.06 ? 'coast' : 'sled');
    if (b.act !== 'drop') {
      const slides = b.grade < -0.05 || b.v > P.rows * 1.25;
      does(b, slides ? 'coast' : 'sled');
      if (slides) b.v = Math.max(way?.on.down ? P.rows * 0.7 : 0, b.v + dt * (9.8 * P.slides * Math.max(0, -b.grade) - P.rubs - P.air * b.v));
      else b.v += clamp((way || behind > 1.2 ? P.rows : 0) - b.v, -P.rubs * 2 * dt, 0.9 * dt);
      b.v = Math.min(b.v, P.fastest, free < 2 && ahead ? Math.max(0.2, ahead.v + (free - 1) * 1.6) : Infinity);
      if (b.v < P.gets && (free < 1.2 || (!way && behind < 1.2))) does(b, 'rise');
    } else b.v += (0.95 - b.v) * Math.min(1, dt * 5);
  } else {
    const held = way === null && Math.hypot(a.me.x - b.x, a.me.z - b.z) < 0.9; // (he is in its very way)
    const want = behind < 0.04 || held || free < 0.5 ? 0 : Math.min(P.quick, P.pace * (0.55 + 0.75 * behind));
    b.v += clamp(want - b.v, -1.6 * dt, 0.9 * dt);
    upright(b);
    if (b.v > 0.25 && ((way && way.into < 1.6 && (way.on.to - way.on.from) - way.into > 2) || behind > P.lags) && free > 1.1) does(b, 'drop');
  }
  b.s += b.v * dt;
  roundAt(f.round, b.s, b.aside, on);
  // he stands in the way of them: the line bends about him
  const gone = b.v * dt;
  const keeps = Math.exp(-gone * 0.8);
  [b.off.x, b.off.z] = [b.off.x * keeps, b.off.z * keeps];
  let [x, z] = [on.x + b.off.x, on.z + b.off.z];
  const d = Math.hypot(x - a.me.x, z - a.me.z);
  if (d < P.parts) {
    const out = (P.parts - d) * Math.min(1, dt * 4);
    const [dx, dz] = d > 0.05 ? [(x - a.me.x) / d, (z - a.me.z) / d] : [Math.cos(on.yaw), -Math.sin(on.yaw)];
    [b.off.x, b.off.z] = [b.off.x + dx * out, b.off.z + dz * out];
    [x, z] = [on.x + b.off.x, on.z + b.off.z];
  }
  // (and two of them are never in one place: each gives way to its own side)
  for (const o of f.birds) {
    if (o === b || o.seen < 0.3) continue;
    const near = Math.hypot(x - o.x, z - o.z);
    if (near > P.elbow) continue;
    const side = (x - o.x) * Math.cos(on.yaw) - (z - o.z) * Math.sin(on.yaw) + (b.n - o.n) * 1e-3 > 0 ? 1 : -1;
    const by = (P.elbow - near) * side * Math.min(1, dt * 5);
    [b.off.x, b.off.z] = [b.off.x + Math.cos(on.yaw) * by, b.off.z - Math.sin(on.yaw) * by];
    [x, z] = [on.x + b.off.x, on.z + b.off.z];
  }
  [b.x, b.z, b.grade] = [x, z, on.grade];
  toward(b, on.yaw, (P.turns + b.v * 1.5) * dt);
}

/** One walks to `to`, by itself; whether it is there. */
function walks(f: File, b: Penguin, dt: number, a: About, pace: number): boolean {
  const to = b.to!;
  const [dx, dz] = [to.x - b.x, to.z - b.z];
  const far = Math.hypot(dx, dz);
  if (far < 0.12 || (far < 0.3 && b.v < 0.12)) {
    b.v = Math.max(0, b.v - 2 * dt);
    const left = Math.abs(toward(b, to.yaw, 1.5 * dt));
    does(b, left > 0.25 ? 'shuffle' : b.act === 'shuffle' || b.act === 'walk' || b.act === 'run' ? 'sit' : b.act);
    return left < 0.3;
  }
  // round what stands there, and round one another
  const g = a.room(b.x, b.z);
  const near = g.room < 0.7 ? (0.7 - g.room) * 2.4 : 0;
  let [wx, wz] = [dx / far + g.x * near, dz / far + g.z * near];
  for (const o of f.birds) {
    if (o === b || o.seen < 0.3) continue;
    const [ox, oz] = [b.x - o.x, b.z - o.z];
    const d = Math.hypot(ox, oz);
    if (d > 0.62 || d < 1e-3) continue;
    const k = ((0.62 - d) / 0.62) * 1.5;
    [wx, wz] = [wx + (ox / d) * k + (oz / d) * k * 0.5, wz + (oz / d) * k - (ox / d) * k * 0.5];
  }
  const err = toward(b, Math.atan2(wx, wz), P.turns * dt);
  const want = Math.min(pace, 0.14 + far * 1.1) * clamp(Math.cos(err), 0, 1);
  b.v += clamp(want - b.v, -1.8 * dt, 1.1 * dt);
  if (b.v < 0.08 && Math.abs(err) > 0.3) does(b, 'shuffle');
  else upright(b);
  const [x, z] = [b.x + Math.sin(b.yaw) * b.v * dt, b.z + Math.cos(b.yaw) * b.v * dt];
  if (a.room(x, z).room > 0.16 || g.room <= 0.16) [b.x, b.z] = [x, z];
  b.grade = (a.height(b.x + Math.sin(b.yaw) * 0.3, b.z + Math.cos(b.yaw) * 0.3) - a.height(b.x, b.z)) / 0.3;
  return false;
}

/** One that stands: what it does there, and whether somebody has an answer to it. */
function stands(f: File, b: Penguin, dt: number, rng: Rng, looks: boolean): void {
  b.v = Math.max(0, b.v - 2 * dt);
  if (lies(b)) does(b, 'rise');
  if (b.act === 'rise') {
    if (b.t < RISES) return;
    does(b, 'sit');
  }
  if (b.act === 'walk' || b.act === 'run') upright(b);
  if (b.act === 'call') {
    if (b.t >= CALLS) [b.act, b.t, b.wait] = ['sit', 0, between(rng, P.acts)];
    return;
  }
  b.wait -= dt;
  if (b.wait > 0) return;
  b.wait = between(rng, P.acts);
  if (rng() < P.calls && !looks) {
    does(b, 'call');
    for (const o of f.birds) if (o !== b && o.act === 'sit' && Math.hypot(o.x - b.x, o.z - b.z) < 3.4 && rng() < P.answers) [o.act, o.t, o.wait] = ['sit', o.t, Math.min(o.wait, 0.3 + 1.7 * rng())];
    return;
  }
  does(b, looks && rng() < 0.75 ? 'alert' : 'sit');
}

/** They stand about near the line: each goes to a place of its own, `room` apart. */
function gather(f: File, room: number, a: About, rng: Rng, yaw: number | null): void {
  const some = f.birds.filter((b) => b.mode === 'file' || b.mode === 'stands');
  if (!some.length) return;
  const mid = some[Math.floor(some.length / 2)]!;
  const turn = rng() * TAU;
  const spots: XZ[] = [];
  for (let k = 0; k < some.length * 3 && spots.length < some.length; k++) {
    const [r, c] = [room * Math.sqrt(k + 0.4) * 1.05, turn + k * 2.39996];
    const p = { x: mid.x + Math.sin(c) * r, z: mid.z + Math.cos(c) * r };
    if (a.may(p.x, p.z) && a.room(p.x, p.z).room > 0.3 && a.clear(mid, p)) spots.push(p);
  }
  for (const b of some) { // (each the nearest that is left)
    let best = -1;
    spots.forEach((p, i) => {
      if (best < 0 || Math.hypot(p.x - b.x, p.z - b.z) < Math.hypot(spots[best]!.x - b.x, spots[best]!.z - b.z)) best = i;
    });
    const [p] = best < 0 ? [] : spots.splice(best, 1);
    b.mode = 'stands';
    b.to = p ? { ...p, yaw: yaw === null ? b.yaw + (rng() - 0.5) * 3.4 : yaw + (rng() - 0.5) * 0.5 } : null;
  }
}

/** The line goes on from where it stands. */
function goesOn(f: File, rng: Rng): void {
  [f.mode, f.t, f.wait] = ['goes', 0, between(rng, P.walks)];
  f.curious.length = 0;
}

/** One finds its place again: the nearest point of the line that is not before its own. */
function rejoins(f: File, b: Penguin, dt: number, a: About): void {
  const want = Math.max(b.s, Math.min(f.lead - b.gap, b.s + f.round.long * 0.4));
  // (its own place on it, or the point of it nearest to it that it may cut across to)
  let [best, near] = [b.s, Infinity];
  for (let s = b.s; s <= want + 1e-6; s += 0.5) {
    roundAt(f.round, s, b.aside, on);
    const d = Math.hypot(on.x - b.x, on.z - b.z) + (want - s) * 0.5;
    if (d < near && (d < 1.5 || a.clear(b, on))) [best, near] = [s, d];
  }
  roundAt(f.round, best, b.aside, on);
  b.to = { x: on.x, z: on.z, yaw: on.yaw };
  if (Math.hypot(on.x - b.x, on.z - b.z) < 0.5) {
    b.s = best;
    b.off = { x: b.x - on.x, z: b.z - on.z };
    [b.mode, b.to] = ['file', null];
    return;
  }
  walks(f, b, dt, a, P.quick * 0.85);
}

/** Where each of the curious would stand: before him, a little to each side of one another. */
function before(f: File, b: Penguin, a: About): (XZ & { yaw: number }) | null {
  const k = f.curious.indexOf(b);
  const [cx, cz] = [f.round.at.x - a.me.x, f.round.at.z - a.me.z];
  const first = f.curious[0]!;
  const from = Math.hypot(first.x - a.me.x, first.z - a.me.z) > 0.3 ? Math.atan2(first.x - a.me.x, first.z - a.me.z) : Math.atan2(cx, cz);
  const side = from + (k === 0 ? 0 : (k % 2 ? 1 : -1) * (0.55 + 0.35 * b.seed) * Math.ceil(k / 2));
  const r = P.comes[0] + (P.comes[1] - P.comes[0]) * b.seed;
  const p = { x: a.me.x + Math.sin(side) * r, z: a.me.z + Math.cos(side) * r };
  return a.may(p.x, p.z) && a.room(p.x, p.z).room > 0.25 ? { ...p, yaw: Math.atan2(a.me.x - p.x, a.me.z - p.z) + (b.seed - 0.5) * 0.9 } : null;
}

/** One that has gone up to him. */
function visits(f: File, b: Penguin, dt: number, a: About, rng: Rng): void {
  const [dx, dz] = [a.me.x - b.x, a.me.z - b.z];
  const off = Math.hypot(dx, dz);
  const face = Math.atan2(dx, dz);
  const home = Math.hypot(b.x - f.round.at.x, b.z - f.round.at.z);
  if (off < P.close && !lies(b)) { // he comes too near: back a little, treading round, its eye on him
    does(b, 'shuffle');
    b.v = 0;
    const by = 0.34 * dt;
    const [x, z] = [b.x - (dx / (off || 1)) * by, b.z - (dz / (off || 1)) * by];
    if (a.room(x, z).room > 0.2 && a.may(x, z)) [b.x, b.z] = [x, z];
    toward(b, face, 2 * dt);
    b.to = null;
    return;
  }
  const at = b.to;
  const left = at ? Math.hypot(a.me.x - at.x, a.me.z - at.z) : Infinity;
  if (off < P.sees * 1.4 && (!at || left > P.comes[1] + P.follows || left < P.comes[0] - 0.25) && (off > P.comes[1] + P.follows * 0.7 || b.act !== 'alert')) b.to = before(f, b, a) ?? at;
  // no farther than this from the others, and toward the doors not a step
  const stops = b.to && (a.doors(b.to.x, b.to.z) < P.doors || home > P.far + P.ring[1]);
  if (!b.to || stops) {
    const err = toward(b, face, 1.4 * dt);
    b.v = Math.max(0, b.v - 2 * dt);
    if (Math.abs(err) > 0.3) does(b, 'shuffle');
    else stands(f, b, dt, rng, true);
    return;
  }
  if (walks(f, b, dt, a, P.pace * 1.25)) {
    if (b.act === 'sit' && b.t > 0.35) [b.act, b.t, b.wait] = ['alert', 0, between(rng, P.acts) + 3];
    stands(f, b, dt, rng, true);
  }
}

/** A file, one step on. */
export function goes(f: File, dt: number, a: About, rng: Rng): void {
  const { birds } = f;
  const went = dt > 0 ? Math.hypot(a.me.x - f.me.x, a.me.z - f.me.z) / dt : 0;
  f.pace += (Math.min(went, 12) - f.pace) * Math.min(1, dt * 3);
  f.me = { ...a.me };
  f.t += dt;
  f.wonders -= dt;
  const off = (b: Penguin): number => Math.hypot(b.x - a.me.x, b.z - a.me.z);

  // ---- what the file is about ----
  if (a.peace < 0.5 && f.mode !== 'gone') {
    [f.mode, f.t] = ['gone', 0];
    f.curious.length = 0;
    for (const b of birds) {
      if (b.mode === 'gone') continue;
      b.mode = 'flees';
      b.wait = 0.9 * b.seed;
      b.to = null;
    }
  }
  if (f.mode === 'gone') {
    if (a.peace > 0.98 && birds.every((b) => b.mode === 'gone') && f.t > P.back[0]) {
      // on the far side of their round, if he is not too near that either
      let [best, far] = [0, 0];
      for (let s = 0; s < f.round.long; s += 4) {
        roundAt(f.round, s, 0, on);
        const d = Math.hypot(on.x - a.me.x, on.z - a.me.z);
        if (d > far) [best, far] = [s, d];
      }
      if (far > P.back[1]) {
        f.lead = best;
        for (const b of birds) {
          [b.s, b.mode, b.act, b.v, b.to, b.seen] = [best - b.gap, 'file', 'sit', 0, null, 0];
          settleOn(f, b);
        }
        goesOn(f, rng);
      }
    }
  } else if (f.mode !== 'huddles' && a.gale > P.squall[0]) {
    [f.mode, f.t] = ['huddles', 0];
    for (const b of f.curious) b.mode = 'stands';
    f.curious.length = 0;
    gather(f, P.packed, a, rng, Math.atan2(a.wind.x, a.wind.z));
  } else if (f.mode === 'huddles' && a.gale < P.squall[1]) goesOn(f, rng);
  else if (f.mode === 'goes' || f.mode === 'stands') {
    // somebody: they stop, and the boldest go and see
    const calm = f.pace < P.calm && f.wonders <= 0;
    const some = calm ? birds.filter((b) => !lies(b) && b.act !== 'rise' && off(b) < P.sees && off(b) > P.close).sort((p, q) => off(p) * (0.6 + p.seed) - off(q) * (0.6 + q.seed)) : [];
    if (some.length && a.doors(a.me.x, a.me.z) > P.doors * 0.9) {
      [f.mode, f.t, f.wait] = ['visits', 0, between(rng, P.stays)];
      f.curious = some.slice(0, 1 + Math.floor(rng() * P.bold));
      for (const b of birds) if (b.mode === 'file' && !lies(b)) [b.mode, b.to] = ['stands', null];
      f.curious.forEach((b, k) => {
        [b.mode, b.to, b.wait] = ['comes', null, 0.4 + 1.4 * k * rng()];
      });
    } else if (f.mode === 'stands') {
      f.wait -= dt;
      if (f.wait <= 0) goesOn(f, rng);
    } else {
      const last = birds.reduce((w, b) => Math.max(w, f.lead - b.gap - b.s), 0);
      const first = birds.find((b) => b.n === 0)!;
      const by = last > P.waits ? 0 : P.pace * dt;
      f.lead = Math.max(f.lead + by, first.mode === 'file' ? Math.min(first.s, f.lead + P.fastest * dt) : 0);
      f.wait -= by;
      const level = lyingAt(f.round, f.lead) ?? lyingAt(f.round, f.lead - 6) ?? lyingAt(f.round, f.lead + 4);
      if (f.wait <= 0 && !level && last < 2.5) {
        [f.mode, f.t, f.wait] = ['stands', 0, between(rng, P.stops)];
        gather(f, P.room, a, rng, null);
      }
    }
  } else if (f.mode === 'visits') {
    f.wait -= dt;
    const lost = f.curious.every((b) => off(b) > P.sees * 1.3);
    if (f.wait <= 0 || (lost && f.t > 6) || f.pace > P.rushed[1]) {
      f.wonders = between(rng, P.again);
      for (const b of f.curious) if (b.mode === 'comes') b.mode = 'back';
      goesOn(f, rng);
    }
  }

  // ---- and what each is ----
  for (const b of birds) {
    b.t += dt;
    const near = off(b);
    const heed = f.mode === 'gone' ? 0 : near < P.sees && b.act !== 'call' && b.act !== 'huddle' ? (b.mode === 'comes' && b.act === 'alert' ? 0 : 1) : 0;
    b.heeds += (heed - b.heeds) * Math.min(1, dt * 4);
    if (b.mode !== 'gone' && b.mode !== 'flees') b.seen = Math.min(1, b.seen + dt / 1.6);
    if (near < P.rushed[0] && f.pace > P.rushed[1] && !lies(b) && b.mode !== 'runs' && b.mode !== 'flees' && b.mode !== 'gone') {
      const out = Math.atan2(b.x - a.me.x, b.z - a.me.z);
      for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 2, -2]) {
        const p = { x: b.x + Math.sin(out + turn) * P.runs, z: b.z + Math.cos(out + turn) * P.runs };
        if (!a.may(p.x, p.z) || !a.clear(b, p)) continue;
        [b.mode, b.to, b.wait] = ['runs', { ...p, yaw: out + turn + Math.PI }, 1.5 + 3 * b.seed];
        break;
      }
    }
    if (b.mode === 'file') files(f, b, dt, a);
    else if (b.mode === 'comes') {
      b.wait -= b.to ? 0 : dt;
      if (b.to || b.wait <= 0) visits(f, b, dt, a, rng);
    } else if (b.mode === 'runs') {
      if (walks(f, b, dt, a, P.quick * 1.5)) {
        b.wait -= dt;
        does(b, 'sit');
        if (b.wait <= 0) b.mode = 'back';
      }
    } else if (b.mode === 'flees') flees(b, dt, a);
    else if (b.mode === 'stands') {
      const there = !b.to || walks(f, b, dt, a, P.pace * 1.1);
      if (f.mode === 'huddles') {
        if (there && b.act !== 'huddle' && b.t > 0.4) does(b, 'huddle');
        b.v = there ? 0 : b.v;
      } else if (there) stands(f, b, dt, rng, near < P.sees * 0.8);
      // it is its turn to go on
      if (f.mode === 'goes' && f.lead - b.gap > b.s && b.act !== 'call' && b.act !== 'rise' && f.t > 0.5 * b.seed) b.mode = 'back';
      else if (f.mode === 'goes' && b.act === 'huddle' && f.t > 1 + 3 * b.seed) does(b, 'sit');
    } else if (b.mode === 'back') rejoins(f, b, dt, a);
    if (b.mode !== 'gone') b.y = a.height(b.x, b.z);
    // into the wind it leans, by gusts
    const meets = -(Math.sin(b.yaw) * a.wind.x + Math.cos(b.yaw) * a.wind.z);
    const want = lies(b) || b.act === 'rise' ? 0 : P.leans * meets * clamp(a.blows - 0.8, 0, 1.4) * (b.act === 'huddle' ? -0.6 * Math.sign(meets) : 1);
    b.lean += (want - b.lean) * Math.min(1, dt * 2.5);
  }

  // who comes back to the line before another that was before it has that one's place now
  const line = birds.filter((b) => b.mode === 'file').sort((p, q) => p.n - q.n);
  for (let k = 1; k < line.length; k++) {
    const [p, q] = [line[k - 1]!, line[k]!];
    if (p.s < q.s) [p.n, q.n, p.gap, q.gap, line[k - 1], line[k]] = [q.n, p.n, q.gap, p.gap, q, p];
  }
}

/** One away from a fight: down on its breast, straight off over the snow, and out of sight. */
function flees(b: Penguin, dt: number, a: About): void {
  if (!b.to) {
    b.wait -= dt;
    if (b.wait > 0) return;
    const out = Math.atan2(b.x - a.me.x, b.z - a.me.z);
    b.to = { x: b.x, z: b.z, yaw: out };
    for (const turn of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2]) {
      const yaw = out + turn;
      if (!a.clear(b, { x: b.x + Math.sin(yaw) * P.fled * 1.5, z: b.z + Math.cos(yaw) * P.fled * 1.5 })) continue;
      b.to.yaw = yaw;
      break;
    }
    b.s = 0; // (metres it has gone: it finds its place on the line anew when they are back)
    if (!lies(b)) does(b, 'run');
  }
  const err = Math.abs(toward(b, b.to.yaw, 6 * dt));
  if (!lies(b) && err < 0.5 && b.v > 0.6) does(b, 'drop');
  else if (b.act === 'drop' && b.t >= DROPS) does(b, 'sled');
  b.v += clamp((lies(b) ? P.rows * 2 : P.quick * 1.2) * Math.cos(Math.min(1.4, err)) - b.v, -2 * dt, 2.4 * dt);
  const by = b.v * dt;
  b.s += by;
  [b.x, b.z] = [b.x + Math.sin(b.yaw) * by, b.z + Math.cos(b.yaw) * by];
  b.grade = (a.height(b.x + Math.sin(b.yaw) * 0.4, b.z + Math.cos(b.yaw) * 0.4) - a.height(b.x, b.z)) / 0.4;
  if (b.s > P.fled || b.t > 9) b.seen -= dt / 1.4;
  if (b.seen <= 0) [b.seen, b.mode, b.v] = [0, 'gone', 0];
}
