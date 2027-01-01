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

/** Lays one stem of it along `line`, whose points face `out`. */
export const draped = (d: Drape) => (b: Sprout, line: readonly V3[], out: readonly V3[], r: Rng): void => {
  const last = line.length - 1;
  const long = line.reduce((s, p, k) => (k ? s + Math.hypot(p.x - line[k - 1]!.x, p.y - line[k - 1]!.y, p.z - line[k - 1]!.z) : 0), 0);
  const phase = r();
  const facing = (k: number): V3 => unit({ x: out[k]!.x, y: Math.max(0, out[k]!.y) + 0.45, z: out[k]!.z });
  const across = (k: number): V3 => unit(cross({ x: 0, y: 1, z: 0 }, { x: out[k]!.x, y: 0, z: out[k]!.z }));
  const heart = [d.heart ?? 0, d.heart ?? 0] as const;
  const from = 1 - Math.min(1, long / 1.9); // (a short stem is the top of a tall one: its leaves keep their size)
  let k = 0;
  const lifted = line.map((p, i) => plus(p, out[i]!, 0.025 + 0.03 * r()));
  // The strip itself, a piece at a time: each faces as its own stone does.
  while (k < last) {
    const to = Math.min(last, k + 2);
    const piece = lifted.slice(k, to + 1);
    const [a, e] = [k / last, to / last];
    b.strip(piece, (t) => d.half[0] + (d.half[1] - d.half[0]) * (a + (e - a) * t), across(k), d.cell, {
      normal: facing(k), light: [0.74 + 0.3 * a, 0.74 + 0.3 * e], v: [from + (1 - from) * a * 0.98, from + (1 - from) * e * 0.98], flex: 0, flutter: 0.1, phase, heart,
    });
    k = to;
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
