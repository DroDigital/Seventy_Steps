/**
 * How the gardens' grazers live (2027-01-01; data/herds.ts, world/bedRows.ts, docs/FAUNA_REALMS.md): a row of them lies along the edge of a bed and combs it, and now and then they draw on by a hand's breadth,
 * from the one end of the row to the other, all the one way for a while and then back again, and never turn. They have no eyes: what they feel is light. Whichever it falls on first shuts, and then the next
 * to it, and so along the row; and when it has been dark for a while they open again, last of all the one it fell on. A shot or a fight shuts them for as long as the light does (2027-01-02: they were open
 * again after a second, and shut, and open). Presentation only. Pure: no Three.js.
 */

import type { V3, XZ } from '../core/geom';
import { ROW_LIFE as R } from '../data/lifeTuning';
import { onRow, ROW_STEP } from '../world/bedRows';
import { ground } from '../world/herds';
import type { Life } from './critterLife';
import { scare, type Company } from './herdLife';

/** What a row does together: how far along its line it has gone, which way it goes now, and when it last set out. */
export interface RowGoes {
  shift: number;
  way: 1 | -1;
  at: number;
  /** When the light was last on any of them, or something else gave them a fright, and how long after that the first of them opens. */
  lit: number;
  holds: number;
}

const between = (l: Life, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * l.rng();

/** The row sets out for its next hand's breadth, if none of it is shut; at the end of its line it goes back the way it came. */
function goesOn(c: Company, l: Life, time: number): void {
  const go = c.row!;
  const line = c.herd.line!;
  const ends = ROW_STEP * (line.length - 1);
  const [low, high] = [Math.min(...c.all.map((q) => q.nest.along!)), Math.max(...c.all.map((q) => q.nest.along!))];
  let by = between(l, R.draws) * go.way;
  if (low + go.shift + by < 0 || high + go.shift + by > ends) [go.way, by] = [-go.way as 1 | -1, -by];
  go.shift = Math.max(-low, Math.min(ends - high, go.shift + by));
  go.at = time + between(l, R.feeds);
  const first = go.way > 0 ? high : low;
  for (const q of c.all) q.start = time + Math.abs(q.nest.along! - first) * R.wave + q.rng() * 0.3;
}

/** One moment of one of a row; `other`: who else is about, whose lantern gives no light. True as it shuts. */
export function liveInRow(l: Life, c: Company, dt: number, time: number, me: V3, other?: V3): boolean {
  const go = (c.row ??= { shift: 0, way: l.rng() < 0.5 ? 1 : -1, at: time + between(l, R.feeds) * l.rng(), lit: -Infinity, holds: R.holds[0] });
  l.seen = Math.min(1, l.seen + dt / 1.2);
  const near = (w: XZ, reach: number): boolean => Math.hypot(l.x - w.x, l.z - w.z) < reach;
  const touched = near(me, c.light ?? l.def.startle) ? me : other && near(other, R.foot) ? other : null;
  if (touched) [go.lit, go.holds] = [time, between(l, R.holds)];
  if (l.mode === 'flee') { // the light has come to it, or is about to: it is shut until that has long gone
    [l.vx, l.vz] = [0, 0];
    l.act = l.t < 0 ? 'graze' : 'shut';
    const shuts = l.t >= 0 && l.t - dt < 0;
    if (shuts && l === c.first) go.holds = between(l, R.holds);
    const opens = go.lit + go.holds + (c.from ? 1 / (0.35 + 0.12 * Math.hypot(l.x - c.from.x, l.z - c.from.z)) : 0);
    if (l.t > R.shuts && time > opens) Object.assign(l, { mode: 'rest', act: 'open', t: 0, wait: R.opens });
    return shuts; // (it is heard as it shuts, and then the next)
  }
  if (touched && scare(c, touched, time)) return false;
  const quiet = c.all.every((q) => q.mode !== 'flee' && q.act !== 'open');
  if (l === c.all[0] && quiet && time > go.at) goesOn(c, l, time);
  const at = (l.along ??= l.nest.along!);
  const left = l.nest.along! + go.shift - at;
  if (Math.abs(left) > 0.004 && l.act !== 'open' && time >= (l.start ?? 0)) { // it draws itself on
    const pace = Math.min(l.def.pace!, Math.abs(left) / Math.max(dt, 1e-3));
    l.side = left > 0 ? 1 : -1;
    l.along = at + l.side * pace * dt;
    const p = onRow(c.herd.line!, l.along);
    [l.vx, l.vz] = [Math.sin(p.yaw) * pace * l.side, Math.cos(p.yaw) * pace * l.side];
    Object.assign(l, { x: p.x, z: p.z, y: ground(p.x, p.z), face: p.yaw, mode: 'move', act: undefined });
    if (l.t < 0) l.t = 0;
    return false;
  }
  [l.vx, l.vz] = [0, 0];
  if (l.mode === 'move') Object.assign(l, { mode: 'rest', act: 'graze', wait: between(l, R.feeds) });
  if (l.act === undefined) l.act = 'graze';
  if ((l.wait -= dt) <= 0) [l.act, l.wait] = l.act === 'graze' && l.rng() < R.pauses ? ['sit', between(l, [2, 5])] : ['graze', between(l, R.feeds)];
  return false;
}
