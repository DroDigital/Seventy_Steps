/**
 * Round 80, the pieces of a region's own litter (data/coverKinds.ts): weed lying where the tide left it, a bleached rib standing from the
 * sand, a potsherd, a pale fungus. A few faces each, lit as the ground is (the cover builder's normals face up), drawn into the same merged
 * geometry as the rest of the ground cover, so no draw call is added. Render only, seeded by the chunk's own random stream.
 */

import type { Rng } from '../core/rng';
import { PIECE_COLORS, pieceOf, type Piece } from '../data/coverKinds';
import type { Builder } from './coverBuilder';
import { splinter, strap, toadstools, turned } from './plantForms';

type Rgb = readonly [number, number, number];
type V = readonly [number, number, number];
const GAIN = 1.8; // textures average about half brightness: vertex colours are raised to show their own (groundCover.ts)
const dim = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];
const pick = (cs: readonly Rgb[], rng: Rng): Rgb => dim(cs[Math.floor(rng() * cs.length)], GAIN);

/** A flat ribbon from p to q, `w` wide to each side. */
function strip(b: Builder, p: V, q: V, w: number, vertical: boolean, c0: Rgb, c1: Rgb): void {
  const [dx, dz] = [q[0] - p[0], q[2] - p[2]];
  const len = Math.max(Math.hypot(dx, dz), 1e-4);
  const [nx, nz] = vertical ? [0, 0] : [(-dz / len) * w, (dx / len) * w];
  const ny = vertical ? w : 0;
  const [a, bb, c, d]: V[] = [[p[0] - nx, p[1] - ny, p[2] - nz], [p[0] + nx, p[1] + ny, p[2] + nz], [q[0] + nx, q[1] + ny, q[2] + nz], [q[0] - nx, q[1] - ny, q[2] - nz]];
  b.tri(a, bb, c, c0, c0, c1);
  b.tri(a, c, d, c0, c1, c1);
}

/** Weed: a tangle of straps lying where the tide left them, winding, a bladder or two among them. */
function wrack(b: Builder, rng: Rng, x: number, y: number, z: number): void {
  for (let i = 0, n = 4 + Math.floor(rng() * 4); i < n; i++) {
    const c = pick(PIECE_COLORS.wrack, rng);
    let [px, pz, a] = [x + (rng() - 0.5) * 0.35, z + (rng() - 0.5) * 0.35, rng() * Math.PI * 2];
    const [w, len] = [0.022 + 0.026 * rng(), 0.09 + 0.08 * rng()];
    const pts: V[] = [[px, y + 0.02, pz]];
    for (let s = 1; s <= 6; s++) {
      a += (rng() - 0.5) * 1.3;
      [px, pz] = [px + Math.sin(a) * len, pz + Math.cos(a) * len];
      pts.push([px, y + 0.02 + 0.035 * rng(), pz]);
    }
    strap(b, pts, (t) => w * (0.6 + 0.8 * Math.sin(Math.PI * Math.min(1, t + 0.15))) * (1 - 0.6 * t ** 4), (t) => dim(c, 0.72 + 0.4 * (t % 0.4)));
    if (rng() < 0.5) turned(b, pts[4][0], pts[4][1] - 0.01, pts[4][2], [[0.012, 0], [0.024, 0.016], [0, 0.036]], 6, 'cap', (t) => dim(c, 0.9 + 0.5 * t), { above: true });
  }
}

/** A rib: a half-buried arc standing from the sand, two ribbons crossed so it reads from any side. */
function rib(b: Builder, rng: Rng, x: number, y: number, z: number): void {
  const c = pick(PIECE_COLORS.rib, rng);
  const [reach, rise] = [0.35 + 0.25 * rng(), 0.5 + 0.4 * rng()];
  const a = rng() * Math.PI;
  const [ux, uz] = [Math.sin(a), Math.cos(a)];
  const point = (t: number): V => {
    const th = Math.PI * (0.08 + 0.84 * t);
    return [x + ux * Math.cos(th) * reach, y - 0.08 + Math.sin(th) * rise, z + uz * Math.cos(th) * reach];
  };
  for (let s = 0; s < 6; s++) {
    const [p, q] = [point(s / 6), point((s + 1) / 6)];
    const w = 0.045 * (1 - 0.5 * (s / 6));
    strip(b, p, q, w, true, dim(c, 0.8), c);
    strip(b, p, q, w, false, dim(c, 0.8), c);
  }
}

/** A potsherd: a flat angular piece a hand across, lying a little tilted. */
function sherd(b: Builder, rng: Rng, x: number, y: number, z: number): void {
  const c = pick(PIECE_COLORS.sherd, rng);
  const r = 0.07 + 0.09 * rng();
  const a = rng() * Math.PI * 2;
  const tilt = (rng() - 0.5) * 0.08;
  const corner = (k: number, rr: number): V => [x + Math.cos(a + k * 2.1) * rr, y + 0.03 + tilt * Math.cos(a + k * 2.1), z + Math.sin(a + k * 2.1) * rr];
  b.tri(corner(0, r), corner(1, r * 0.7), corner(2, r * 0.9), c, dim(c, 0.85), c);
}

/** Pale fungus: a troop of toadstools. */
function cap(b: Builder, rng: Rng, x: number, y: number, z: number): void {
  const c = pick(PIECE_COLORS.cap, rng);
  toadstools(b, rng, x, y, z, c, dim(c, 0.85), 1.35);
}

/** Round 111: a crust of lichen, flat irregular lobes pressed to the ground, each paler at its rim, where it grows. */
function lichen(b: Builder, rng: Rng, x: number, y: number, z: number): void {
  for (let i = 0; i < 4 + Math.floor(rng() * 4); i++) {
    const c = pick(PIECE_COLORS.lichen, rng);
    const [lx, lz, r, a] = [x + (rng() - 0.5) * 0.55, z + (rng() - 0.5) * 0.55, 0.05 + 0.08 * rng(), rng() * Math.PI];
    const ring = Array.from({ length: 9 }, (_, k): V => [lx + Math.cos(a + k * 0.698) * r * (0.62 + 0.6 * rng()), y + 0.012, lz + Math.sin(a + k * 0.698) * r * (0.62 + 0.6 * rng())]);
    const heart: V = [lx, y + 0.03, lz];
    for (let k = 0; k < 9; k++) b.stoneFace(ring[k], heart, ring[(k + 1) % 9], dim(c, 1.08), dim(c, 0.68), dim(c, 1.08), heart);
  }
}

/** A root breaking the surface: one or two low arcs, ribbons crossed so they read from any side. */
function root(b: Builder, rng: Rng, x: number, y: number, z: number): void {
  for (let n = 0; n < 1 + Math.floor(rng() * 2); n++) {
    const c = pick(PIECE_COLORS.root, rng);
    const [reach, rise, a] = [0.4 + 0.4 * rng(), 0.08 + 0.1 * rng(), rng() * Math.PI];
    const [ux, uz] = [Math.sin(a), Math.cos(a)];
    const point = (t: number): V => [x + ux * (t - 0.5) * 2 * reach, y - 0.03 + Math.sin(Math.PI * t) * rise, z + uz * (t - 0.5) * 2 * reach];
    for (let s = 0; s < 3; s++) {
      const [p, q] = [point(s / 3), point((s + 1) / 3)];
      strip(b, p, q, 0.035, true, dim(c, 0.8), c);
      strip(b, p, q, 0.035, false, dim(c, 0.8), c);
    }
  }
}

/** Ash: grey flakes lying flat, a drift of them. */
function ash(b: Builder, rng: Rng, x: number, y: number, z: number): void {
  for (let i = 0; i < 5; i++) {
    const c = pick(PIECE_COLORS.ash, rng);
    const [lx, lz, r, a] = [x + (rng() - 0.5) * 0.8, z + (rng() - 0.5) * 0.8, 0.05 + 0.07 * rng(), rng() * Math.PI * 2];
    b.tri([lx + Math.cos(a) * r, y + 0.02, lz + Math.sin(a) * r], [lx + Math.cos(a + 2.2) * r, y + 0.02, lz + Math.sin(a + 2.2) * r], [lx + Math.cos(a + 4.1) * r, y + 0.02, lz + Math.sin(a + 4.1) * r], c, dim(c, 0.9), c);
  }
}

/** Shards: a cluster of splinters standing from the ground at angles, one great and the rest about its foot, chips among them. */
function shard(b: Builder, rng: Rng, x: number, y: number, z: number): void {
  const c = pick(PIECE_COLORS.shard, rng);
  for (let i = 0, n = 3 + Math.floor(rng() * 4); i < n; i++) {
    const k = i ? 0.3 + 0.45 * rng() : 1;
    splinter(b, rng, x + (i ? (rng() - 0.5) * 0.34 : 0), y, z + (i ? (rng() - 0.5) * 0.34 : 0), (0.035 + 0.03 * rng()) * (0.5 + 0.5 * k), (0.2 + 0.22 * rng()) * k, dim(c, 0.85 + 0.3 * rng()));
  }
}

/** Pods: a clutch of round swellings, the skin of some puckered, half sunk in the ground. */
function pod(b: Builder, rng: Rng, x: number, y: number, z: number): void {
  for (let i = 0, n = 3 + Math.floor(rng() * 4); i < n; i++) {
    const c = pick(PIECE_COLORS.pod, rng);
    const [px, pz, r] = [x + (rng() - 0.5) * 0.42, z + (rng() - 0.5) * 0.42, 0.035 + 0.075 * rng()];
    turned(b, px, y - r * 0.2, pz, [[r * 0.8, 0], [r, r * 0.6], [r * 0.78, r * 1.2], [r * 0.3, r * 1.5], [0, r * 1.42]], 7, rng() < 0.4 ? 'warty' : 'cap', (t) => dim(c, 0.6 + 0.5 * t), { above: true });
  }
}

/** Coral: a small branching piece, bleached: fans crossed at one foot. */
function coral(b: Builder, rng: Rng, x: number, y: number, z: number): void {
  const c = dim(pick(PIECE_COLORS.coral, rng), 1.5); // (the atlas's bare twigs are dark)
  const [a0, h] = [rng() * Math.PI, 0.18 + 0.14 * rng()];
  for (let i = 0; i < 4; i++) {
    const a = a0 + i * 0.8;
    const [s, co] = [Math.sin(a), Math.cos(a)];
    b.bent([x, y - 0.02, z], [s * h * 0.2, h, co * h * 0.2], [co * h * 0.55, 0, -s * h * 0.55], [s * h * 0.3, 0, co * h * 0.3], 'bare', dim(c, 0.7), c, 0, 0, 0, [s * 0.4, 0.8, co * 0.4], { mirror: i % 2 === 1 });
  }
}

const BUILD: Record<Piece, (b: Builder, rng: Rng, x: number, y: number, z: number) => void> = { wrack, rib, sherd, cap, lichen, root, ash, shard, pod, coral };
/** What is drawn with what grows (into the leaf builder; a root, the weed and the pods lie there unblown); the rest is stone. */
const LEAFY: ReadonlySet<Piece> = new Set(['cap', 'root', 'wrack', 'pod', 'coral']);

/** One piece of a kind laid at (x, y, z), whatever region it is of (a strand's weed: strandCover.ts). */
export const layPiece = (piece: Piece, b: Builder, rng: Rng, x: number, y: number, z: number): void => BUILD[piece](b, rng, x, y, z);

/** The region's own piece for `roll` (0..1) laid at (x, y, z): into `leaf` (the fungus) or `stone`; false when the roll is for the ground's own cover. */
export function regionPiece(region: string, roll: number, leaf: Builder, stone: Builder, rng: Rng, x: number, y: number, z: number): boolean {
  const piece = pieceOf(region, roll);
  if (!piece) return false;
  BUILD[piece](LEAFY.has(piece) ? leaf : stone, rng, x, y, z);
  return true;
}
