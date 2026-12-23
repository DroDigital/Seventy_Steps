/**
 * What is laid on a broken wall ends where the wall does (2026-12-22, found with "floating prop residue in the middle of the air"). A
 * roofless kit's walls are drawn in sections, each fallen by its own measure (ruinWall.ts, ruinTops.ts); the rooms' builders lay their bands,
 * figures and crusts on the walls they were, and what lay over a gap hung in the air. Here every stone of a room's dressing that lies on
 * such a wall is broken with it: cut short at the section's edge and at its top, or gone with it where the most of it was on what fell.
 * What stands on a wall's top (`onTop`: towers, trees, the cats of Ulthar, ruinTops.ts `wallTop`) is left as it is. Render only.
 */

import * as THREE from 'three';
import type { Standing } from './ruinTops';
import { clamped, opened, putTogether, takenApart, type Stone } from './stoneCut';

/** What counts as laid on a wall's face: its back no farther off the face than this nor deeper in it than that, its front no farther out, its foot this far over the wall's. */
const LAID = { off: 0.2, deep: 0.3, out: 0.6, foot: 1 } as const;
/** Metres of it that may rise over the broken top. */
const OVER = 0.03;
/** Metres a cut face stands short of the wall's own broken edge: the two would lie in one plane. */
const SHY = 0.012;
/** A piece left smaller than this along or up the wall, or than this share of its height, falls with the rest. */
const LEAST = { along: 0.1, up: 0.07, share: 0.3 } as const;

/** Marks what stands on a wall's top: not broken with what is laid on its faces. */
export function onTop<T extends THREE.BufferGeometry>(g: T): T {
  g.userData.onTop = true;
  return g;
}

/** The broken wall a stone lies on the face of (the one that backs it best, where two meet at a corner), if any. */
function wallBehind(b: readonly number[], ruins: readonly Standing[]): Standing | null {
  let [best, least] = [null as Standing | null, Infinity];
  for (const w of ruins) {
    const p = w.part;
    const [thin, long] = w.alongX ? [2, 0] : [0, 2];
    const [lo, hi] = w.alongX ? [p.min.z, p.max.z] : [p.min.x, p.max.x];
    const [front, back] = (b[thin]! + b[thin + 3]!) / 2 > (lo + hi) / 2 ? [b[thin + 3]! - hi, b[thin]! - hi] : [lo - b[thin]!, lo - b[thin + 3]!];
    if (back > LAID.off || back < -LAID.deep || front > LAID.out || front < 0 || b[1]! < p.min.y + LAID.foot) continue;
    const middle = (b[long]! + b[long + 3]!) / 2;
    if (middle < w.sections[0]!.s0 - 0.05 || middle > w.sections[w.sections.length - 1]!.s1 + 0.05) continue;
    if (Math.abs(back) < least) [best, least] = [w, Math.abs(back)];
  }
  return best;
}

/** `g` as it lies on the dungeon's broken walls (`ruins`): the same geometry where none of it is over a gap, null where nothing is left. */
export function endAtRuins(g: THREE.BufferGeometry, ruins: readonly Standing[]): THREE.BufferGeometry | null {
  if (g.userData.onTop || !ruins.length) return g;
  if (!g.boundingBox) g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  const near = ruins.filter(({ part: p, sections, alongX }) => {
    if (min.x >= p.max.x + LAID.out || max.x <= p.min.x - LAID.out || min.z >= p.max.z + LAID.out || max.z <= p.min.z - LAID.out || min.y >= p.max.y) return false;
    const [from, to, last] = [alongX ? min.x : min.z, alongX ? max.x : max.z, sections.length - 1];
    return sections.some((s, i) => s.top < max.y - OVER && (i === 0 || s.s0 < to) && (i === last || s.s1 > from)); // (a gap it lies over, at the ends beyond them too)
  });
  if (!near.length) return g;
  const { attrs, stones } = takenApart(g);
  let changed = false;
  const live = stones.flatMap((s): Stone[] => {
    const wall = wallBehind(s.b, near);
    if (!wall) return [s];
    const long = wall.alongX ? 0 : 2;
    const [from, to, foot, head] = [s.b[long]!, s.b[long + 3]!, s.b[1]!, s.b[4]!];
    const last = wall.sections.length - 1;
    const runs: { a: number; b: number; top: number }[] = []; // the stretches of it, those with the wall whole behind them run together
    wall.sections.forEach((q, i) => {
      const [a, b] = [Math.max(from, i === 0 ? -Infinity : q.s0), Math.min(to, i === last ? Infinity : q.s1)];
      if (b <= a) return;
      const top = q.top < head - OVER ? q.top - SHY : Infinity;
      const was = runs[runs.length - 1];
      if (was && was.top === Infinity && top === Infinity) was.b = b;
      else runs.push({ a, b, top });
    });
    if (runs.every((r) => r.top === Infinity)) return [s];
    changed = true;
    const whole = opened(s, attrs);
    return runs.flatMap(({ a, b, top }) => {
      const [lo, hi] = [a > from ? a + SHY : a, b < to ? b - SHY : b];
      if (hi - lo < Math.min(LEAST.along, (to - from) * 0.5)) return [];
      if (Math.min(top, head) - foot < Math.max(LEAST.up, (head - foot) * LEAST.share)) return [];
      const along = lo > from || hi < to ? clamped(whole, long, lo, hi, attrs) : whole;
      return [top < head ? clamped(along, 1, -Infinity, top, attrs) : along];
    });
  });
  if (!changed) return g;
  return live.length ? putTogether(g, attrs, live) : null;
}
