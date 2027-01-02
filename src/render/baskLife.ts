/**
 * How a lizard lives on its stone (2027-01-01; render/warmStones.ts, docs/FAUNA_REALMS.md): it lies to the warmth, and now and then does its push-ups at the others, or cocks its head. At whoever comes it
 * lifts itself on its hands and looks; nearer, and it is over the edge and in a crack before one has well seen it. When it has been quiet its head comes up again where it went. Presentation only. Pure:
 * no Three.js.
 */

import type { V3, XZ } from '../core/geom';
import { BASK } from '../data/lifeTuning';
import type { Life } from './critterLife';
import { noticed, ofAll } from './walkers';

const wrap = (a: number): number => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const between = (l: Life, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * l.rng();

/** How the stone lies under it, turned as it is: up before it, and up to its left. */
function lean(l: Life, rises: { x: number; z: number }): void {
  const [s, c] = [Math.sin(l.face), Math.cos(l.face)];
  l.tilt = [Math.atan(rises.x * s + rises.z * c), Math.atan(rises.x * c - rises.z * s)];
}

/** Sends it off from `from`, if it is not gone already: true if it went. */
export function dart(l: Life, from: XZ): boolean {
  const ways = l.nest.ways;
  if (!ways?.length || l.mode === 'flee' || l.mode === 'gone') return false;
  const away = Math.atan2(l.nest.x - from.x, l.nest.z - from.z);
  let [best, least] = [ways[0]!, Infinity];
  for (const w of ways) { // the one that leads off, and the sooner it is out of sight the better
    const end = w[w.length - 1]!;
    const turn = Math.abs(wrap(Math.atan2(end.x - l.nest.x, end.z - l.nest.z) - away));
    const cost = turn * 0.5 + w.length * BASK.step * 0.9 + (turn > 2.2 ? 2 : 0);
    if (cost < least) [best, least] = [w, cost];
  }
  if (l.mode === 'move' && l.way) best = l.way; // (it was on its way up: back the way it came)
  Object.assign(l, { way: best, along: l.mode === 'move' ? (l.along ?? 0) : 0, mode: 'flee', t: -0.03 - l.rng() * BASK.beat, act: undefined, heeds: undefined });
  return true;
}

/** Carried along its way, `along` metres from where it lies: where it is there, and how steep. */
function go(l: Life, dt: number, pace: number): boolean {
  const w = l.way!;
  l.along = Math.max(0, (l.along ?? 0) + pace * dt);
  let [k, left] = [0, l.along];
  const long = (i: number): number => Math.hypot(w[i + 1]!.x - w[i]!.x, w[i + 1]!.y - w[i]!.y, w[i + 1]!.z - w[i]!.z);
  while (k < w.length - 2 && left > long(k)) left -= long(k++);
  const [a, b] = [w[k]!, w[Math.min(w.length - 1, k + 1)]!];
  const q = Math.min(1, left / Math.max(1e-4, long(k)));
  const was = { x: l.x, z: l.z };
  [l.x, l.y, l.z] = [a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q, a.z + (b.z - a.z) * q];
  if (dt > 0) [l.vx, l.vz] = [(l.x - was.x) / dt, (l.z - was.z) / dt];
  const flat = Math.hypot(b.x - a.x, b.z - a.z);
  const to = Math.atan2(b.x - a.x, b.z - a.z) + (pace < 0 ? Math.PI : 0);
  l.face += Math.max(-BASK.turn * dt, Math.min(BASK.turn * dt, wrap(to - l.face)));
  const steep = Math.atan2(b.y - a.y, Math.max(1e-4, flat)) * (pace < 0 ? -1 : 1) * Math.cos(wrap(to - l.face));
  const now = l.tilt ?? [0, 0];
  l.tilt = [now[0] + (steep - now[0]) * Math.min(1, dt * 22), now[1] * Math.max(0, 1 - dt * 14)];
  return pace > 0 ? k >= w.length - 2 && q >= 1 : l.along <= 0;
}

/** One moment of it; `other`: who else is about. True as it takes fright. */
export function bask(l: Life, dt: number, time: number, me: V3, pace: number, other?: V3): boolean {
  const [def, n] = [l.def, l.nest];
  if (!n.ways) return false;
  const d = Math.hypot(n.x - me.x, n.z - me.z);
  if (l.mode === 'gone') {
    if ((l.wait -= dt) > 0 || !ofAll(me, other, (w) => Math.hypot(n.x - w.x, n.z - w.z) >= (def.back?.beyond ?? 11)) || !l.way || l.homeless) return false;
    Object.assign(l, { mode: 'move', t: 0, seen: 1, act: undefined, start: 0, goes: false });
    return false;
  }
  if (l.mode === 'flee') {
    if (l.t < 0) return false;
    if (go(l, dt, def.speed * Math.min(1, 0.4 + l.t * 6))) [l.mode, l.wait, l.seen] = ['gone', between(l, def.back?.after ?? [9, 26]), 0];
    return false;
  }
  const loud = noticed(def.habit, pace);
  if (!l.nest.set && d < def.startle * loud) return dart(l, me);
  if (l.mode === 'move') { // coming up again: a little way, and it stops and looks
    l.seen = 1;
    if ((l.start = (l.start ?? 0) - dt) <= 0) [l.goes, l.start] = [!l.goes, l.goes ? 0.5 + l.rng() * 1.8 : 0.12 + l.rng() * 0.2];
    if (!l.goes) return [l.vx, l.vz] = [0, 0], false;
    if (go(l, dt, -def.speed * 0.34)) Object.assign(l, { mode: 'rest', t: 0, wait: between(l, [1, 4]), act: 'alert', vx: 0, vz: 0, way: undefined });
    return false;
  }
  l.seen = Math.min(1, l.seen + dt / 0.4);
  const off = wrap((n.yaw ?? 0) - l.face); // (it comes round to the light, or stays as it lay)
  if (Math.abs(off) > 0.02) l.face += Math.max(-2.5 * dt, Math.min(2.5 * dt, off));
  lean(l, n.rises ?? { x: 0, z: 0 });
  if (d < (def.watch ?? 8) * loud) {
    l.heeds ??= time + l.rng() * 0.7;
    if (time >= l.heeds) [l.act, l.wait] = ['alert', 0.8 + l.rng() * 2];
  } else l.heeds = undefined;
  l.act ??= 'bask';
  if ((l.wait -= dt) > 0) return false;
  l.act = def.rests![Math.floor(l.rng() * def.rests!.length)]!;
  l.wait = def.lasts?.[l.act] ?? between(l, def.feeds ?? [5, 15]);
  return false;
}
