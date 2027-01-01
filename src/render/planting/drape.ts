/**
 * How a climber lies on what it climbs (2027-01-01; docs/FLORA.md, "Planting a realm"; render/planting/climbers.ts finds the face): a strip of its painted leaves along every stem's own way up, close on the
 * stone, and here and there a spray of them standing out from it, so that it has a depth of its own and its edge against the sky is leaves. Any realm's climber is this with its own cell. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import type { Rng } from '../../core/rng';
import { cross, plus, unit, v, type Sprout } from './sprout';

export interface Drape {
  /** The cell of leaves it wears, root down. */
  readonly cell: string;
  /** Half the breadth of a stem's leaves (metres), at its foot and at its tip. */
  readonly half: readonly [number, number];
  /** Sprays to a metre of stem, how far they stand out, and the part of the cell they are cut from. */
  readonly sprays: number;
  readonly out: number;
  readonly part: { readonly u: readonly [number, number]; readonly v: readonly [number, number] };
  /** How far its blossoms shine of themselves. */
  readonly heart?: number;
}

/** The metres of a stem its cell of leaves is painted for, and how far up the cell is its body, before it thins to the tip. */
const CELL = 1.9;
const REPEAT = 0.62;

/** Lays one stem of it along `line`, whose points face `out`. */
export const draped = (d: Drape) => (b: Sprout, line: readonly V3[], out: readonly V3[], r: Rng): void => {
  const last = line.length - 1;
  const long = line.reduce((s, p, k) => (k ? s + Math.hypot(p.x - line[k - 1]!.x, p.y - line[k - 1]!.y, p.z - line[k - 1]!.z) : 0), 0);
  const phase = r();
  const facing = (k: number): V3 => unit({ x: out[k]!.x, y: Math.max(0, out[k]!.y) + 0.45, z: out[k]!.z });
  const across = (k: number): V3 => unit(cross({ x: 0, y: 1, z: 0 }, { x: out[k]!.x, y: 0, z: out[k]!.z }));
  const heart = [d.heart ?? 0, d.heart ?? 0] as const;
  const lifted = line.map((p, i) => plus(p, out[i]!, 0.025 + 0.03 * r()));
  // The strip itself, a piece at a time: each faces as its own stone does. The cell is laid from the tip down, and its lower part again and again below that, so that a leaf is as long on a tall stem as on a
  // short one (drawn out over six metres of wall, they were dashes).
  const pieces: { from: number; to: number; v0: number; v1: number }[] = [];
  for (let to = last, top = 1; to > 0; ) {
    const at = Math.max(0, to - 2);
    let span = 0;
    for (let k = at; k < to; k++) span += Math.hypot(line[k + 1]!.x - line[k]!.x, line[k + 1]!.y - line[k]!.y, line[k + 1]!.z - line[k]!.z) / CELL;
    if (top - span < 0) top = REPEAT + span * 0.2;
    pieces.push({ from: at, to, v0: Math.max(0, top - span), v1: top });
    top -= span;
    to = at;
  }
  for (const { from, to, v0, v1 } of pieces) {
    const [a, e] = [from / last, to / last];
    b.strip(lifted.slice(from, to + 1), (t) => d.half[0] + (d.half[1] - d.half[0]) * (a + (e - a) * t), across(from), d.cell, {
      normal: facing(from), light: [0.74 + 0.3 * a, 0.74 + 0.3 * e], v: [v0 * 0.98, v1 * 0.98], flex: 0, flutter: 0.1, phase, heart,
    });
  }
  for (let n = Math.round(long * d.sprays); n > 0; n--) {
    const i = Math.min(last, Math.floor(r() * (last + 1)));
    const at = plus(lifted[i]!, across(i), (r() * 2 - 1) * d.half[0] * 0.8);
    const way = unit(plus(plus(out[i]!, across(i), (r() * 2 - 1) * 0.9), v(0, 1, 0), r() * 1.1 - 0.35));
    const reach = d.out * (0.6 + 0.6 * r());
    b.strip([at, plus(plus(at, way, reach * 0.55), v(0, 1, 0), reach * 0.08), plus(plus(at, way, reach), v(0, 1, 0), -reach * 0.2)], () => d.out * 0.55, unit(cross(way, plus(v(0, 1, 0), out[i]!, 0.2))), d.cell, {
      ...d.part, normal: facing(i), light: [0.8, 1.12], flex: 0, bough: [0, 0.25], flutter: 0.3, phase: (phase + r()) % 1, heart,
    });
  }
};
