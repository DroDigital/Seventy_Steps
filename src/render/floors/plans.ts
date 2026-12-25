/**
 * How the stones of a court's floor lie (2026-12-25; data/courtFloors.ts says which court has which): each plan is a list of polygons about the
 * fight's centre, `z` along the way out of the gate and `x` to the right of it, with a share of the pale stone each is, whether it is the other stone, and what
 * no plan of one tile over and over has: a middle. Pure.
 */

import { createRng, hash2, type Rng } from '../../core/rng';
import type { CourtFloor, FloorForm } from '../../data/courtFloors';
import { cellOf, type XZ } from '../yaddithGho/voronoi';

export interface Stone {
  poly: readonly XZ[];
  pale: number; // 0..1 from the dark tone to the pale
  other?: boolean; // of the accent's stone
}

const TAU = Math.PI * 2;
const at = (r: number, a: number): XZ => [Math.sin(a) * r, Math.cos(a) * r];
const about = (n: number, r: number, turn: number, c: XZ): XZ[] => Array.from({ length: n }, (_, i) => { const [x, z] = at(r, turn + (i / n) * TAU); return [c[0] + x, c[1] + z]; });

/** A stone of a ring: from `r0` to `r1`, between two bearings, its arcs in as many straight pieces as keep them round. */
function wedge(r0: number, r1: number, a0: number, a1: number): XZ[] {
  const n = Math.max(1, Math.ceil((a1 - a0) / 0.2));
  const arc = (r: number): XZ[] => Array.from({ length: n + 1 }, (_, i) => at(r, a0 + ((a1 - a0) * i) / n));
  return r0 < 0.05 ? [[0, 0], ...arc(r1)] : [...arc(r0).reverse(), ...arc(r1)];
}

type Plan = (f: CourtFloor, R: number, rng: Rng) => Stone[];

/** Rings about a round stone; every fourth ring is of the other stone, turn about with the pale. */
const rings: Plan = (f, R, rng) => {
  const out: Stone[] = [{ poly: about(20, f.size * 0.9, 0, [0, 0]), pale: 0.9, other: true }];
  let r = f.size * 0.9;
  for (let k = 1; r < R; k++) {
    const band = k % 4 === 0;
    const deep = band ? f.size * 0.42 : f.size * (0.86 + 0.3 * rng());
    const n = Math.max(6, 2 * Math.round((TAU * (r + deep / 2)) / (f.size * (band ? 0.62 : 1.5)) / 2));
    const turn = rng() * TAU;
    for (let i = 0; i < n; i++) out.push({ poly: wedge(r, r + deep, turn + (i / n) * TAU, turn + ((i + 1) / n) * TAU), pale: rng(), other: band && i % 2 === 0 });
    r += deep;
  }
  return out;
};

/** Arms of stones that turn in to the middle, one in four of them the other stone. */
const spiral: Plan = (f, R, rng) => {
  const out: Stone[] = [{ poly: about(24, f.size, 0, [0, 0]), pale: 0.2, other: true }];
  const arms = 24;
  const [grow, twist] = [1 + TAU / arms, 0.62];
  let r = f.size;
  while (r < R) {
    const next = r * Math.min(grow, 1 + (f.size * 1.5) / r);
    const n = arms * Math.max(1, Math.round((TAU * r) / arms / (f.size * 1.4)));
    const lean = (q: number): number => twist * Math.log(q / f.size) * 1.6;
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
      const arm = Math.floor((i / n) * arms) % 4 === 0;
      const m = Math.max(1, Math.ceil((b - a) / 0.2));
      const edge = (q: number): XZ[] => Array.from({ length: m + 1 }, (_, j) => at(q, a + ((b - a) * j) / m + lean(q)));
      out.push({ poly: [...edge(r).reverse(), ...edge(next)], pale: arm ? 0.6 + 0.4 * rng() : rng(), other: arm });
    }
    r = next;
  }
  return out;
};

/** A cell of a square net to every stone, its site somewhere in it: flags of every shape. */
function cells(R: number, size: number, rng: Rng, loose: number): XZ[][] {
  const n = Math.ceil(R / size) + 1;
  const wide = 2 * n + 1;
  const sites: XZ[] = [];
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) sites.push([(i + (rng() - 0.5) * loose) * size, (j + (rng() - 0.5) * loose) * size]);
  const out: XZ[][] = [];
  for (let k = 0; k < sites.length; k++) {
    const [i, j] = [Math.floor(k / wide), k % wide];
    if (Math.hypot(sites[k][0], sites[k][1]) > R + size) continue;
    const near: XZ[] = [sites[k]];
    for (let a = Math.max(0, i - 2); a <= Math.min(wide - 1, i + 2); a++) for (let b = Math.max(0, j - 2); b <= Math.min(wide - 1, j + 2); b++) if (a !== i || b !== j) near.push(sites[a * wide + b]);
    const [x, z] = sites[k];
    const w = size * 2.2;
    out.push([...cellOf(0, near, [[x - w, z - w], [x + w, z - w], [x + w, z + w], [x - w, z + w]], w * 3, () => 0).poly]);
  }
  return out;
}
const flags: Plan = (f, R, rng) => cells(R, f.size, rng, 0.86).map((poly) => ({ poly, pale: rng() }));

/** Setts in fans, as a street's are laid: overlapping arcs, and two gutters of pale stone that cross at the drain. */
const setts: Plan = (f, R, rng) => {
  const out: Stone[] = [{ poly: about(8, 0.95, TAU / 16, [0, 0]), pale: 0.5, other: true }];
  const [w, h] = [f.size, f.size * 0.72];
  const gutter = 0.7;
  const row = Math.ceil(R / h);
  for (let j = -row; j <= row; j++) {
    const n = Math.ceil(R / w) + 1;
    for (let i = -n; i <= n; i++) {
      const x = (i + (j % 2 ? 0.5 : 0) + (rng() - 0.5) * 0.12) * w;
      const bow = (q: number): number => 0.55 * Math.cos((q / 3.1) * TAU); // each row rises and falls with the fans
      const z = j * h;
      const corner = (dx: number, dz: number): XZ => [x + dx * w * 0.5, z + dz * h * 0.5 + bow(x + dx * w * 0.5)];
      const mid = Math.min(Math.abs(x), Math.abs(z + bow(x)));
      if (mid < gutter * 0.5 + 0.2 || Math.hypot(x, z) < 1.2) continue;
      out.push({ poly: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], pale: rng() * 0.8 + 0.1 * Math.cos((x / 3.1) * TAU) });
    }
  }
  for (const across of [false, true]) for (let k = -Math.floor(R / 1.1); k <= R / 1.1; k++) {
    if (Math.abs(k * 1.1) < 1.3) continue;
    const [a, b, g] = [k * 1.1 - 0.55, k * 1.1 + 0.55, gutter * 0.42];
    const poly: XZ[] = [[a, -g], [b, -g], [b, g], [a, g]];
    out.push({ poly: across ? poly.map(([x, z]): XZ => [-z, x]) : poly, pale: rng(), other: true });
  }
  return out;
};

/** Hexagons, and a ring of them of the other stone about the middle one. */
const hexes: Plan = (f, R, rng) => {
  const out: Stone[] = [];
  const r = f.size / Math.sqrt(3);
  const n = Math.ceil(R / (r * 1.5)) + 1;
  for (let q = -n; q <= n; q++) for (let s = -n; s <= n; s++) {
    const c: XZ = [f.size * (q + s / 2), r * 1.5 * s];
    if (Math.hypot(...c) > R) continue;
    const ring = Math.max(Math.abs(q), Math.abs(s), Math.abs(q + s));
    out.push({ poly: about(6, r, 0, c), pale: rng(), other: !!f.accent && (ring === 0 || ring === 3 || (ring > 3 && ring % 4 === 3 && (q === 0 || s === 0 || q + s === 0))) });
  }
  return out;
};

/** A serpent's scales, each rounded over the head of the two behind it, all pointing in at the shrine; a dark diamond down the back. */
const scales: Plan = (f, R, rng) => {
  const out: Stone[] = [];
  const [w, h] = [f.size, f.size * 0.78];
  const n = Math.ceil(R / h) + 1;
  for (let j = -n; j <= n; j++) for (let i = -Math.ceil(R / w) - 1; i <= R / w + 1; i++) {
    const [x, z] = [(i + (j & 1 ? 0.5 : 0)) * w, j * h];
    if (Math.hypot(x, z) > R) continue;
    const poly: XZ[] = [[x - w / 2, z], ...Array.from({ length: 7 }, (_, k): XZ => { const t = (k / 6) * Math.PI; return [x - Math.cos(t) * w * 0.5, z - Math.sin(t) * h * 0.98]; }).slice(1, -1), [x + w / 2, z], [x, z + h * 0.02]];
    const diamond = Math.abs(((x / 6.2 + 1000.5) % 1) - 0.5) * 2 + Math.abs(((z / 9.4 + 1000.5) % 1) - 0.5) * 2;
    out.push({ poly, pale: rng(), other: diamond < 0.5 });
  }
  return out;
};

/** Courses of great blocks across the way in, no two of a length. */
const courses: Plan = (f, R, rng) => {
  const out: Stone[] = [];
  for (let z = -R; z < R; ) {
    const deep = f.size * (0.42 + 0.24 * rng());
    for (let x = -R - rng() * f.size; x < R; ) {
      const long = f.size * (0.7 + 0.9 * rng());
      const nick = (rng() - 0.5) * 0.16;
      out.push({ poly: [[x, z], [x + long, z], [x + long + nick, z + deep], [x, z + deep]], pale: rng() });
      x += long + Math.max(0, nick);
    }
    z += deep;
  }
  return out;
};

/** Bricks two to one, set at right angles into one another and across the way in. */
const herringbone: Plan = (f, R, rng) => {
  const out: Stone[] = [];
  const b = f.size / 2;
  const n = Math.ceil((R * 1.5) / b);
  const turn = ([x, z]: XZ): XZ => [(x - z) * Math.SQRT1_2, (x + z) * Math.SQRT1_2];
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const m = (((i - j) % 4) + 4) % 4; // which of the two bricks of its course a square begins
    if (m !== 0 && m !== 3) continue;
    const [w, h] = m === 0 ? [2, 1] : [1, 2];
    const [x, z] = [i * b, j * b];
    const poly = ([[x, z], [x + w * b, z], [x + w * b, z + h * b], [x, z + h * b]] as XZ[]).map(turn);
    if (Math.hypot(...poly[0]) < R) out.push({ poly, pale: rng() });
  }
  return out;
};

/** Ledger stones over the dead, in ranks with turf between them, their feet to the east as they were laid. */
const ledgers: Plan = (f, R, rng) => {
  const out: Stone[] = [];
  const [w, l] = [f.size * 0.46, f.size];
  for (let z = -R; z < R; z += l * 1.62) for (let x = -R; x < R; x += w * 2.5) {
    const [cx, cz, a] = [x + (rng() - 0.5) * 0.5, z + (rng() - 0.5) * 0.7, (rng() - 0.5) * 0.16];
    if (Math.abs(cx) < 1.6) continue; // the path up the middle
    const k = 0.86 + 0.24 * rng();
    const cut = rng() < 0.5 ? 0.12 : 0;
    const pts: XZ[] = [[-w / 2, -l / 2], [w / 2, -l / 2], [w / 2, l / 2 - cut], [w / 2 - cut, l / 2], [-w / 2 + cut, l / 2], [-w / 2, l / 2 - cut]];
    const poly = pts.map(([px, pz]): XZ => [cx + k * (px * Math.cos(a) - pz * Math.sin(a)), cz + k * (px * Math.sin(a) + pz * Math.cos(a))]);
    out.push({ poly: cut ? poly : [poly[0], poly[1], poly[2], poly[5]], pale: rng() });
  }
  for (let z = -R; z < R; z += 1.05) out.push({ poly: about(6, 0.56 + 0.1 * rng(), rng() * 6, [(rng() - 0.5) * 0.7, z]), pale: 0.3 + 0.7 * rng() });
  return out;
};

/** Discs of every size, each as large as those laid before it leave room for, about one at the middle. */
const discs: Plan = (f, R, rng) => {
  const laid: [number, number, number][] = [[0, 0, f.size * 1.5]];
  for (let k = 0; k < 6; k++) laid.push([...at(f.size * 2.9, (k / 6) * TAU), f.size * 1.3] as [number, number, number]);
  const cell = f.size * 1.6;
  const net = new Map<string, [number, number, number][]>();
  const key = (x: number, z: number): string => `${Math.floor(x / cell)},${Math.floor(z / cell)}`;
  const enter = (d: [number, number, number]): void => void (net.get(key(d[0], d[1]))?.push(d) ?? net.set(key(d[0], d[1]), [d]));
  for (const d of laid) enter(d);
  for (const [size, tries] of [[1, 900], [0.62, 2600], [0.34, 5000], [0.18, 7000]] as const) for (let k = 0; k < tries; k++) {
    const [x, z] = at(Math.sqrt(rng()) * R, rng() * TAU);
    let room = f.size * size;
    for (let i = -2; i <= 2 && room > 0; i++) for (let j = -2; j <= 2; j++) for (const [a, b, r] of net.get(key(x + i * cell, z + j * cell)) ?? []) room = Math.min(room, Math.hypot(a - x, b - z) - r);
    if (room < f.size * size * 0.55) continue;
    laid.push([x, z, room]);
    enter(laid[laid.length - 1]);
  }
  const out: Stone[] = [];
  for (const [x, z, r] of laid) {
    const n = r > 1.4 ? 26 : r > 0.7 ? 16 : 10;
    const pale = rng();
    if (r < 0.9) out.push({ poly: about(n, r, 0, [x, z]), pale });
    else {
      const eye = r * (0.34 + 0.2 * rng());
      out.push({ poly: about(n, eye, 0, [x, z]), pale: 1 - pale, other: rng() < 0.4 });
      for (let i = 0; i < 6; i++) out.push({ poly: wedge(eye, r, (i / 6) * TAU, ((i + 1) / 6) * TAU).map(([a, b]): XZ => [a + x, b + z]), pale: Math.min(1, Math.max(0, pale + (rng() - 0.5) * 0.2)) });
    }
  }
  return out;
};

/** Penrose's two rhombs, five about the middle: order with no repeat in it. */
const rhombs: Plan = (f, R, rng) => {
  type Tri = [thin: boolean, a: XZ, b: XZ, c: XZ];
  const golden = (1 + Math.sqrt(5)) / 2;
  const part = (p: XZ, q: XZ): XZ => [p[0] + (q[0] - p[0]) / golden, p[1] + (q[1] - p[1]) / golden];
  const steps = Math.max(1, Math.ceil(Math.log((R * 1.2) / f.size) / Math.log(golden)));
  const big = f.size * golden ** steps;
  let tris: Tri[] = Array.from({ length: 10 }, (_, i) => {
    const [b, c] = [at(big, ((2 * i - 1) * Math.PI) / 10), at(big, ((2 * i + 1) * Math.PI) / 10)];
    return i % 2 ? [true, [0, 0], b, c] : [true, [0, 0], c, b];
  });
  for (let k = 0; k < steps; k++) tris = tris.flatMap(([thin, a, b, c]): Tri[] => {
    if (Math.min(Math.hypot(...a), Math.hypot(...b), Math.hypot(...c)) > R + f.size * golden ** (steps - k)) return [];
    if (thin) {
      const p = part(a, b);
      return [[true, c, p, b], [false, p, c, a]];
    }
    const [q, r] = [part(b, a), part(b, c)];
    return [[false, r, c, a], [false, q, r, b], [true, r, q, a]];
  });
  const out: Stone[] = [];
  const seen = new Set<string>();
  for (const [thin, a, b, c] of tris) { // each half with its mirror across its long or short side
    const d: XZ = [b[0] + c[0] - a[0], b[1] + c[1] - a[1]];
    const m = `${Math.round((b[0] + c[0]) * 40)},${Math.round((b[1] + c[1]) * 40)}`;
    if (seen.has(m)) continue;
    seen.add(m);
    out.push({ poly: [a, b, d, c], pale: rng(), other: thin && hash2(Math.round(b[0] * 9), Math.round(c[1] * 9), 5) < 0.4 });
  }
  return out;
};

/** A pane struck once at its middle: cracks that run out and part again, and rings of them between. */
const shards: Plan = (f, R, rng) => {
  const out: Stone[] = [];
  let spokes = Array.from({ length: 11 }, (_, i) => ((i + (rng() - 0.5) * 0.5) / 11) * TAU);
  let inner = spokes.map(() => 0);
  let r = f.size * 0.5;
  while (r < R) {
    const outer = spokes.map(() => r + f.size * 0.6 * (rng() - 0.5)); // (never as far as the next ring's)
    const gapAt = (i: number): number => { const n = spokes.length; return (((spokes[(i + 1) % n] - spokes[i]) % TAU) + TAU) % TAU; };
    const drift = spokes.map((a, i) => a + (rng() - 0.5) * 0.3 * Math.min(gapAt(i), gapAt((i + spokes.length - 1) % spokes.length)));
    for (let i = 0; i < spokes.length; i++) {
      const j = (i + 1) % spokes.length;
      const poly = [at(inner[i], spokes[i]), at(outer[i], drift[i]), at(outer[j], drift[j]), at(inner[j], spokes[j])];
      out.push({ poly: inner[i] === 0 ? poly.slice(0, 3) : poly, pale: rng() });
    }
    const [next, far]: [number[], number[]] = [[], []];
    for (let i = 0; i < drift.length; i++) {
      const gap = (((drift[(i + 1) % drift.length] - drift[i]) % TAU) + TAU) % TAU;
      next.push(drift[i]);
      far.push(outer[i]);
      if (gap * r > f.size * 1.5) { // a crack begins in the middle of a wide shard's edge
        const j = (i + 1) % drift.length;
        const [p, q] = [at(outer[i], drift[i]), at(outer[j], drift[j])];
        const m: XZ = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        next.push(drift[i] + gap / 2);
        far.push(Math.hypot(...m));
      }
    }
    [spokes, inner] = [next, far];
    r += f.size * (0.8 + 0.5 * rng());
  }
  return out;
};

const PLANS: Readonly<Record<FloorForm, Plan>> = { rings, spiral, flags, setts, hexes, scales, courses, herringbone, ledgers, discs, rhombs, shards };

const middleOf = (poly: readonly XZ[]): XZ => [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length];

/** The stones of a floor whose fight's ring is `ring` metres: whole within it but for those lost, fewer and fewer to its edge. */
export function floorStones(f: CourtFloor, ring: number, seed: number): (Stone & { mid: XZ })[] {
  const rng = createRng(seed);
  const R = ring + f.reach;
  return PLANS[f.form](f, R, rng).flatMap((s) => {
    const mid = middleOf(s.poly);
    const far = Math.max(0, (Math.hypot(...mid) - ring) / f.reach); // 0 at the ring, 1 at its last stones
    return far < 1 && rng() > (f.lost ?? 0) + far * far ? [{ ...s, mid }] : [];
  });
}
