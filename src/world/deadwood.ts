/**
 * Dead wood that somebody goes by (2027-01-01): which of a wood's fallen trunks, stumps and dead trees can be seen from a path or across a gap, and from which side; that is where what shines in the
 * night is worth having (render/wonders/woodShine.ts), and not in the black of a thicket where nobody will ever see it. And the great mossed trunks that lie by Vermont's roads at the edge of the wood,
 * laid last of all, where there was room for one: each on level ground, its side to the road, clear of whatever stands, grows or waits there. Pure: no Three.js.
 */

import { createRng } from '../core/rng';
import { NURSE_LOGS as N, SIGHT } from '../data/wonders';
import { standDef } from '../data/stands';
import { worldLayout } from './placements';
import { makeProp, type Prop } from './props';
import { segmentDistance, type Road } from './roads';
import { surface } from './terrain';

interface XZ { x: number; z: number }
/** A piece of a road. */
export interface Way { a: XZ; b: XZ; width: number }
/** The side a thing is seen from: which way that lies, how many metres of it are open, and whether a path is there. */
export interface Outlook { yaw: number; open: number; path: boolean }

/** Metres about a thing within which it hides what is behind it from somebody who stands on the ground; 0: it hides nothing. A pine's boughs begin low, a broad tree's over one's head. */
export function hides(p: Prop): number {
  if (p.kind === 'pine') return p.form === 'snag' ? 0.4 : 1.5;
  if (p.kind === 'tree') return 0.45;
  if (p.kind === 'bush') return p.h > 1 ? 0.8 : 0;
  if (p.h < 1.1) return 0;
  return p.kind === 'house' || p.kind === 'wall' || p.kind === 'ruin' ? Math.max(p.w, p.d) : p.w;
}

/** How far one sees from (x, z) the way (sin, cos), to `far` metres at the most. */
export function openTo(x: number, z: number, sin: number, cos: number, far: number, near: readonly Prop[], self?: Prop): number {
  let open = far;
  for (const p of near) {
    if (p === self) continue;
    const [dx, dz] = [p.x - x, p.z - z];
    const along = dx * sin + dz * cos;
    if (along < 0.6 || along > open + 2) continue;
    const r = hides(p);
    const aside = Math.abs(dx * cos - dz * sin);
    if (r && aside < r) open = Math.min(open, Math.max(0.5, along - Math.sqrt(r * r - aside * aside)));
  }
  return open;
}

/** What gives way to a great trunk that falls on it. */
const YIELDS: ReadonlySet<Prop['kind']> = new Set(['bush', 'stump', 'log', 'tree', 'pine']);

/** From where a thing at (x, z) is seen: from the nearest bit of a path that has it in sight; with none, out of the widest gap about it; null where it stands among other things and is never seen. */
export function outlookOf(x: number, z: number, ways: readonly Way[], near: readonly Prop[], self?: Prop): Outlook | null {
  const on: { yaw: number; d: number }[] = [];
  for (const w of ways) {
    const l = Math.hypot(w.b.x - w.a.x, w.b.z - w.a.z);
    for (let k = 0, n = Math.max(1, Math.ceil(l / 2.5)); k <= n; k++) {
      const [dx, dz] = [w.a.x + ((w.b.x - w.a.x) * k) / n - x, w.a.z + ((w.b.z - w.a.z) * k) / n - z];
      const d = Math.hypot(dx, dz);
      if (d > 2 && d < SIGHT.path) on.push({ yaw: Math.atan2(dx, dz), d });
    }
  }
  on.sort((p, q) => p.d - q.d);
  for (const o of on) if (openTo(x, z, Math.sin(o.yaw), Math.cos(o.yaw), o.d, near, self) >= o.d - 0.5) return { yaw: o.yaw, open: o.d, path: true };
  const all = Array.from({ length: SIGHT.ways }, (_, k) => {
    const a = (k / SIGHT.ways) * Math.PI * 2;
    return openTo(x, z, Math.sin(a), Math.cos(a), SIGHT.gap, near, self);
  });
  let best = -1;
  let most = 0;
  all.forEach((_, k) => {
    const least = Math.min(...[-1, 0, 1].map((o) => all[(k + o + all.length) % all.length]!));
    if (least > most) [best, most] = [k, least];
  });
  return most >= SIGHT.gap * 0.75 ? { yaw: (best / SIGHT.ways) * Math.PI * 2, open: most, path: false } : null;
}

const roadside = new WeakSet<Prop>();
/** Whether a fallen trunk is one of those laid by the roads, and not of the realm's planting (data/plantings/vermont.ts), whose lie deeper in the wood. */
export const byRoad = (p: Prop): boolean => roadside.has(p);

/**
 * Lays the great mossed trunks by the roads of realm `region`, among its `props`: the first near each of its Elder Signs, then wherever there is room, far from one another. Beside each a tree of the
 * wood is a dead one. `clear`: whether nothing that was placed there keeps (x, z) for itself to so many metres about.
 */
export function layNurseLogs(region: string, props: Prop[], roads: readonly Road[], clear: (x: number, z: number, m: number) => boolean): Prop[] {
  if (__DEMO__ || region !== N.region) return []; // (the demo has no such wood)
  const rng = createRng(0x6e757273);
  const solid = standDef('nurse_log').solid!;
  const signs = worldLayout().signs.filter((s) => s.region === region);
  const all: { x: number; z: number; yaw: number; worth: number; under: readonly Prop[] }[] = [];
  const ways: Way[] = roads.flatMap((r) => r.pts.slice(1).map((b, i) => ({ a: r.pts[i]!, b, width: r.width })));
  for (const w of ways) {
    const l = Math.hypot(w.b.x - w.a.x, w.b.z - w.a.z);
    if (l < 1) continue;
    const [tx, tz] = [(w.b.x - w.a.x) / l, (w.b.z - w.a.z) / l];
    for (let at = 2 * rng(); at < l; at += 2) for (const side of [-1, 1]) {
      const off = w.width / 2 + N.off[0] + (N.off[1] - N.off[0]) * rng();
      const [x, z] = [w.a.x + tx * at - tz * side * off, w.a.z + tz * at + tx * side * off];
      const yaw = Math.atan2(tz * side, -tx * side) + (rng() - 0.5) * 0.7; // (its face to the road, or nearly)
      const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
      const along = [-1, 0, 1].map((k) => ({ x: x + cos * k, z: z - sin * k }));
      const lies = along.map((p) => surface(p.x, p.z));
      if (Math.max(...lies) - Math.min(...lies) > 0.4 || Math.abs(surface(x + sin * 0.5, z + cos * 0.5) - surface(x - sin * 0.5, z - cos * 0.5)) > 0.4) continue;
      if (!along.every((p) => clear(p.x, p.z, 1.6) && ways.every((o) => segmentDistance(p.x, p.z, o.a, o.b) > o.width / 2 + 1.8))) continue;
      const about = props.filter((p) => Math.abs(p.x - x) < 20 && Math.abs(p.z - z) < 20);
      const under = about.filter((p) => along.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < Math.max(p.w, p.d) + 0.65));
      const trees = under.filter((p) => p.kind === 'tree' || p.kind === 'pine').length; // (one: it is the tree that fell)
      if (trees > 1 || !under.every((p) => YIELDS.has(p.kind) && !p.set && !p.built && !p.form)) continue;
      if (about.some((p) => (p.kind === 'house' || p.kind === 'lamp') && Math.hypot(p.x - x, p.z - z) < 20)) continue; // (not by a town's wall, nor in a lamp's light)
      const stays = about.filter((p) => !under.includes(p));
      const seen = outlookOf(x, z, [w], stays);
      const wood = stays.filter((p) => (p.kind === 'tree' || p.kind === 'pine') && (p.x - x) * Math.sin(yaw) + (p.z - z) * Math.cos(yaw) < 0 && Math.hypot(p.x - x, p.z - z) < 13).length;
      if (!seen?.path || wood < 1) continue;
      const sign = Math.min(...signs.map((s) => Math.hypot(s.x - x, s.z - z)));
      all.push({ x, z, yaw, under, worth: Math.min(5, wood) + 2 * rng() + (sign > N.sign[0] && sign < N.sign[1] ? 20 : 0) });
    }
  }
  const out: Prop[] = [];
  for (const q of all.sort((a, b) => b.worth - a.worth)) {
    if (out.length >= N.most) break;
    if (out.some((p) => Math.hypot(p.x - q.x, p.z - q.z) < N.apart)) continue;
    const tall = N.tall[0] + (N.tall[1] - N.tall[0]) * rng();
    const laid = makeProp('log', q.x, q.z, rng, q.yaw, [solid.w * tall, solid.d! * tall, solid.h * tall]);
    const low = Math.min(...[-1, 1].map((k) => surface(q.x + Math.cos(q.yaw) * k, q.z - Math.sin(q.yaw) * k))); // (it has sunk into the ground where that is higher, and hangs over it nowhere)
    const trunk: Prop = { ...laid, y: Math.min(laid.y, low + 0.06), form: 'nurse_log' };
    roadside.add(trunk);
    out.push(trunk);
    for (const p of q.under) if (props.includes(p)) props.splice(props.indexOf(p), 1); // (the bush or the stump it fell on, and the tree it was)
    const by = props.filter((p) => (p.kind === 'tree' || p.kind === 'pine') && !p.form && !p.set).map((p) => ({ p, d: Math.hypot(p.x - q.x, p.z - q.z) })).filter(({ d }) => d < 9).sort((a, b) => a.d - b.d)[0];
    if (by) by.p.form = by.p.kind === 'pine' ? 'snag' : 'blasted';
  }
  props.push(...out);
  return out;
}
