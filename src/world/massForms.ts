/**
 * The plans of what stands gathered on the lands that are not of the earth (2027-01-02; data/plantings.ts `Mass`, laid by masses.ts, each piece built by render/masses/; docs/FLORA_OUTER.md). A plan is a list of
 * pieces about a middle, its front +z, metres; a piece that hangs in the air names the one it hangs over (`of`). All of a place's say the one thing the place is:
 * - the Cloud Summit ("I am falling into the sky!"): naked crags in broken ridges, whose tops have come loose and go up, smaller and further apart; the ribs of the ships of cloud the gods came in; the searchers'
 *   cairns, whose last stones do not lie on them; ice that grew upward;
 * - the Pale Lattice (stilled time): a cliff of six-sided columns, a row of pillars caught in the middle of their fall, a prism burst and its pieces hung about it, an arch whose stones have let go of each other.
 * Pure.
 */

import type { Rng } from '../core/rng';

export interface MassPiece {
  readonly id: string;
  /** Metres to its left, and before it. */
  readonly x: number;
  readonly z: number;
  /** How high over the ground its foot is. */
  readonly y?: number;
  /** Half its breadth, half its depth (a round one's the same), its height. */
  readonly size: readonly [w: number, d: number, h: number];
  readonly yaw?: number;
  readonly v?: number;
  /** A box and not a column. */
  readonly boxy?: true;
  /** It hangs over this one of the plan, and is no hindrance to anybody. */
  readonly of?: number;
}
export type MassForm = (r: Rng, size: number) => MassPiece[];

const between = (r: Rng, a: number, b: number): number => a + (b - a) * r();
const round = (id: string, x: number, z: number, w: number, h: number, more: Partial<MassPiece> = {}): MassPiece => ({ id, x, z, size: [w, w, h], yaw: 0, ...more });

/** A ridge: needles shoulder to shoulder along x, the highest a third of the way, lower ones thrown before them; and over one of them what was its top. */
const ridge = (many: readonly [number, number], loose: number): MassForm => (r, s) => {
  const n = Math.round(between(r, many[0], many[1]));
  const out: MassPiece[] = [];
  const peak = between(r, 0.25, 0.7);
  const wide = (k: number): number => s * (1.5 + 1.9 * tall(k)) * 0.82;
  const tall = (k: number): number => Math.max(0.16, 1 - Math.abs(k / Math.max(1, n - 1) - peak) * 1.5) * (0.72 + 0.28 * Math.abs(Math.sin(k * 2.3 + peak * 9)));
  let x = 0;
  const line: MassPiece[] = [];
  for (let k = 0; k < n; k++) {
    const w = wide(k);
    x += w;
    line.push(round('pk_crag', x, between(r, -1, 1) * s, w, s * 12.5 * tall(k), { yaw: 0, v: 0 }));
    x += w * 1.02;
  }
  line.forEach((q) => out.push({ ...q, x: q.x - x / 2 }));
  out.sort((a, b) => b.size[2] - a.size[2]); // (the greatest first: where it cannot stand, none does)
  const cut = out.slice(0, loose).map((q, k): MassPiece => ({ ...q, v: 1, size: [q.size[0], q.size[1], q.size[2] * (k ? 0.8 : 0.7)] }));
  out.splice(0, cut.length, ...cut);
  const low = Math.round(n * 0.7);
  for (let k = 0; k < low; k++) {
    const w = between(r, 0.7, 1.35) * s;
    out.push(round('pk_crag', between(r, -0.6, 0.6) * x, (r() < 0.5 ? -1 : 1) * between(r, 4.4, 7.5) * s, w, w * between(r, 1.1, 2.2), { v: 2 }));
  }
  cut.forEach((q, k) => out.push({ id: 'pk_adrift', x: q.x, z: q.z, y: q.size[2] + 0.9, size: [q.size[0] * 0.5, q.size[0] * 0.5, q.size[2] * between(r, 1.25, 1.9)], of: k }));
  return out;
};

/** A ship of cloud, down: her keel in the snow, the post of her bow, and what ribs she has left, those on the one side higher. */
const ship: MassForm = (r, s) => {
  const long = 7.5 * s;
  const out: MassPiece[] = [{ id: 'pk_keel', x: 0, z: 0, size: [0.34 * s, long, 0.8 * s], boxy: true }];
  for (const side of [-1, 1]) for (let k = 0; k < 9; k++) {
    if (r() < (side > 0 ? 0.28 : 0.08)) continue;
    const t = (k + 0.5) / 9;
    const swell = Math.sin(Math.PI * (0.12 + 0.8 * t)) ** 0.7;
    const high = (side > 0 ? 4 : 6.2) * s * swell * between(r, 0.82, 1.05);
    out.push(round('pk_rib', side * 2.5 * s * swell, (t * 2 - 1) * long * 0.9, 0.3 * s, high, { yaw: side > 0 ? 0 : Math.PI, v: r() < (side > 0 ? 0.5 : 0.16) ? 1 : 0 }));
  }
  return out;
};

/** Steps cut for a greater stride than ours: up to where there is nothing, and the last of them go on without it. */
const stair: MassForm = (r, s) => {
  const out: MassPiece[] = [];
  const many = 5 + Math.floor(r() * 2);
  for (let k = 0; k < many; k++) out.push({ id: 'pk_step', x: (r() - 0.5) * 0.3 * s, z: (many / 2 - k) * 1.5 * s, size: [2.3 * s * (1 - 0.035 * k), 0.8 * s, (0.8 + 0.78 * k) * s], yaw: (r() - 0.5) * 0.08, boxy: true });
  out.reverse(); // (the highest first)
  const top = out[0]!;
  out.push({ id: 'pk_loose', x: top.x, z: top.z - 1.5 * s, y: top.size[2] + 0.35 * s, size: [2 * s, 5 * s, 6 * s], of: 0 });
  return out;
};

/** The searchers' cairns: one great, or two or three. */
const cairns: MassForm = (r, s) => {
  const n = 1 + Math.floor(r() * 2.6);
  const out: MassPiece[] = [];
  for (let k = 0; k < n; k++) {
    const a = k * 2.4 + r();
    const w = s * (k ? between(r, 0.5, 0.7) : 0.95);
    out.push(round('pk_cairn', k ? Math.sin(a) * 2.9 * s : 0, k ? Math.cos(a) * 2.9 * s : 0, w, w * 2.1, { yaw: r() * 6 }));
  }
  return out;
};

/** Ice stood up out of the ground, a fan of it and lesser ones about that. */
const ices: MassForm = (r, s) => {
  const out: MassPiece[] = [round('pk_ice', 0, 0, 1.25 * s, 5 * s, { yaw: r() * 6 })];
  const n = 2 + Math.floor(r() * 4);
  for (let k = 0; k < n; k++) {
    const [a, d] = [k * 1.9 + r(), between(r, 2.6, 4.6) * s];
    const w = between(r, 0.45, 0.85) * s;
    out.push(round('pk_ice', Math.sin(a) * d, Math.cos(a) * d, w, w * between(r, 2.6, 4), { yaw: r() * 6 }));
  }
  return out;
};

/** Columns packed as a comb is, `high` metres at the cliff's lip and lower behind it, each of them stopped at a height of its own: here one stands a head over its neighbours, there one broke off low. */
const rank = (wide: number, deep: number, high: number): MassForm => (r, s) => {
  const a = 0.78 * s;
  const out: MassPiece[] = [];
  const [lip, fall] = [between(r, -0.3, 0.3), between(r, 0.8, 1.25)];
  for (let i = -wide; i <= wide; i++) for (let j = 0; j < deep; j++) {
    const x = (i + (j % 2) * 0.5) * a * 2.02;
    const z = (deep / 2 - j) * a * 1.75;
    const u = x / (wide * a * 2);
    if (Math.hypot(u, (j / deep) * 0.9) > 1.02 - 0.16 * r()) continue;
    const h = high * s * Math.max(0, 1 - ((u - lip) * 1.25) ** 2) * Math.exp((-fall * 2.1 * j) / deep) * (r() < 0.22 ? between(r, 1.16, 1.5) : between(r, 0.6, 1.08));
    if (h < 0.7) continue;
    out.push(round('lt_prism', x, z, a, h, { v: r() < 0.14 ? 1 : 0 }));
  }
  return out.sort((p, q) => q.size[2] - p.size[2]);
};

/** A row of pillars that the gust threw one against the next, caught in the middle of it: the first stand, each further one has leaned more, and the last has broken and not come down. */
const felled: MassForm = (r, s) => {
  const [w, h, step] = [0.62 * s, 7.4 * s, 3.1 * s];
  const leans = [0, 0, 4, 10, 18, 28, 40];
  const gone = r() < 0.5 ? 1 : 3; // (one of them was down before)
  const out: MassPiece[] = [];
  leans.forEach((deg, k) => {
    if (k === gone) out.push(round('lt_prism', 0, (k - 3) * step, w, 1.2 * s, { v: 1, yaw: 0 }));
    else out.push(round('lt_lean', 0, (k - 3) * step, w, h, { v: deg }));
  });
  const end = out.push(round('lt_prism', 0, 4 * step, w, 1.5 * s, { v: 1 })) - 1;
  out.push({ id: 'lt_drums', x: 0, z: 4 * step, y: 1.9 * s, size: [w, h * 0.86, h * 0.72], of: end });
  return out;
};

/** A prism that burst: its stump, its pieces in a sphere about where it was, and some of its like, whole. */
const burst: MassForm = (r, s) => {
  const out: MassPiece[] = [round('lt_prism', 0, 0, 1.15 * s, 2 * s, { v: 1 })];
  const n = 2 + Math.floor(r() * 3);
  const from = r() * 6;
  for (let k = 0; k < n; k++) {
    const a = from + k * 0.72;
    const w = between(r, 0.5, 0.95) * s;
    out.push(round('lt_prism', Math.sin(a) * 4.6 * s, Math.cos(a) * 4.6 * s, w, w * between(r, 2.4, 6.5), { v: r() < 0.3 ? 1 : 0 }));
  }
  out.push({ id: 'lt_shards', x: 0, z: 0, y: 2.2 * s, size: [4.6 * s, 4.6 * s, 5.4 * s], of: 0 });
  return out;
};

/** Two piers and the arch that was over them. */
const gate: MassForm = (r, s) => {
  const [half, high] = [3.1 * s, 4.4 * s];
  const out: MassPiece[] = [round('lt_prism', -half, 0, 0.9 * s, high), round('lt_prism', half, 0, 0.9 * s, high * between(r, 0.86, 1))];
  out.push({ id: 'lt_arch', x: 0, z: 0, y: high + 0.1, size: [half, 0.7 * s, half * 1.2], of: 0 });
  for (const side of [-1, 1]) for (let k = 0; k < 2; k++) out.push(round('lt_prism', side * (half + (2 + k * 1.7) * s), between(r, -0.5, 0.5) * s, 0.72 * s, high * (0.62 - 0.27 * k) * between(r, 0.8, 1.1), { v: k }));
  return out;
};

export const MASS_FORMS: Readonly<Record<string, MassForm>> = __DEMO__ ? {} : {
  ridge: ridge([5, 8], 1),
  needles: ridge([2, 4], 2),
  ship, stair, cairns, ices,
  cliff: rank(5, 4, 9),
  steps: rank(3, 3, 2.6),
  felled, burst, gate,
};
