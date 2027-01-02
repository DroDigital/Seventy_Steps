/**
 * 2026-12-15, a perched critter sits on what is drawn (data/fauna.ts, world/haunts.ts). The haunts set a bird or a cat up on its prop
 * by the prop's planned height, but the prop is drawn otherwise: every piece stands a hand under its plan (world/propDrop.ts), a
 * stone's or a cross's top is rounded or narrower than its box, a house's roof runs higher than the plan, and a tree's limbs are
 * where the flora library grew them. So a crow stood 15 cm over a headstone, 30 over a rock, 40 over a cross, sat inside a roof, or
 * on the air beside a bough. Here a perch is carried onto the drawn prop: the highest face under it that faces up by the normals
 * it is lit by (an underside is no seat; leaves only when nothing else will do), with nothing solid just over it and, for a
 * perching bird, up off the ground as the haunts would have it; else the nearest such face, nearest first.
 */

import * as THREE from 'three';
import { CRITTERS, perches, ROOM } from '../data/fauna';
import { PERCH_UP, type Nest } from '../world/haunts';
import { propDrop } from '../world/propDrop';
import type { Prop } from '../world/props';
import { surface } from '../world/terrain';
import { isMoving } from './motion';
import { housePieces } from './houseMesh';
import { propPieces, type PropMat } from './propShapes';
import { SETTLE, settleOnLand } from './propSettle';

const GREY = [0.5, 0.5, 0.5] as const;
/** What a critter does not sit on: light, panes and what is not solid; leaves only when nothing else will do. */
const NO_SEAT: ReadonlySet<PropMat> = new Set<PropMat>(['glow', 'pane', 'glass', 'glassware', 'liquid', 'mirror']);
const LEAVES: ReadonlySet<PropMat> = new Set<PropMat>(['leaf', 'foliage']);
export const PERCH = {
  up: 0.55, // the least a face's normal points up to be sat on
  below: 1.2, // metres under the planned perch a face under it may lie and still be its seat
  above: 1.0, // ...and over it (a roof's ridge above its eaves)
  reach: 1.8, // metres from the planned perch the nearest seat is looked for when none is under it
  clear: 0.6, // metres over a seat that must be clear of the prop (no bough or eave over it)
};

interface Seat { x: number; y: number; z: number }

/** A prop as drawn: its faces in world coordinates (nine numbers a face), how far each faces up (-1..1, by its drawn normals), and which are leaves. */
export interface Drawn { pts: Float32Array; up: Float32Array; leaf: Uint8Array; grid: Map<number, number[]> }

/** Metres a side of the cells the faces are filed in by where they lie on the ground, so a look straight up or down reads only those over it. */
const CELL = 0.5;
const cellOf = (x: number, z: number): number => (Math.floor(z / CELL) + 32768) * 65536 + Math.floor(x / CELL) + 32768;

/** The faces of a prop's solid pieces as drawn by propMeshes: dropped, turned, set down and settled on the land. */
function build(p: Prop, region: string | undefined): Drawn {
  const pieces = p.kind === 'house' ? housePieces(p, GREY, region) : propPieces(p, GREY, region);
  const keep = pieces.map((q) => (q.geo && !NO_SEAT.has(q.mat) && !isMoving(q.geo) ? { mat: q.mat, geo: q.geo } : undefined));
  const put = keep.map((q) => q?.geo.rotateY(p.yaw).translate(p.x, p.y - propDrop(p), p.z));
  if (SETTLE[p.kind] === 'drape') settleOnLand(put, p, surface); // a draped wall rides the land; a rigid prop's settling moves only its foot, never a seat
  const [pts, up, leaf]: number[][] = [[], [], []];
  const [n0, n1, n2] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  put.forEach((g, k) => {
    if (!g) return;
    const pos = g.getAttribute('position');
    const nor = g.getAttribute('normal');
    const idx = g.getIndex();
    const count = idx ? idx.count : pos.count;
    const leafy = LEAVES.has(keep[k]!.mat) ? 1 : 0;
    for (let i = 0; i + 2 < count; i += 3) {
      const v = [0, 1, 2].map((j) => (idx ? idx.getX(i + j) : i + j));
      for (const w of v) pts.push(pos.getX(w), pos.getY(w), pos.getZ(w));
      a.fromBufferAttribute(pos, v[0]);
      b.fromBufferAttribute(pos, v[1]);
      c.fromBufferAttribute(pos, v[2]);
      nor0.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a));
      const len = nor0.length();
      let u = len > 1e-9 ? nor0.y / len : 0; // by its winding...
      if (nor && len > 1e-9) { // ...but the normals it is lit by say which side is its face
        n0.fromBufferAttribute(nor, v[0]).add(n1.fromBufferAttribute(nor, v[1])).add(n2.fromBufferAttribute(nor, v[2]));
        if (n0.dot(nor0) < 0) u = -u;
      }
      up.push(leafy ? Math.abs(u) : u); // a leaf card is drawn on both sides
      leaf.push(leafy);
    }
    g.dispose();
  });
  const grid = new Map<number, number[]>();
  for (let k = 0; k < up.length; k++) {
    const [xs, zs] = [[pts[k * 9], pts[k * 9 + 3], pts[k * 9 + 6]], [pts[k * 9 + 2], pts[k * 9 + 5], pts[k * 9 + 8]]];
    const [i0, i1, j0, j1] = [Math.floor(Math.min(...xs) / CELL), Math.floor(Math.max(...xs) / CELL), Math.floor(Math.min(...zs) / CELL), Math.floor(Math.max(...zs) / CELL)];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const key = (j + 32768) * 65536 + i + 32768;
      grid.get(key)?.push(k) ?? grid.set(key, [k]);
    }
  }
  return { pts: new Float32Array(pts), up: new Float32Array(up), leaf: new Uint8Array(leaf), grid };
}

const [a, b, c, e1, e2, nor0] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

/** Face `k`'s points into a, b, c. */
function load(d: Drawn, k: number): void {
  a.fromArray(d.pts, k * 9);
  b.fromArray(d.pts, k * 9 + 3);
  c.fromArray(d.pts, k * 9 + 6);
}

/** The height of the loaded face straight over or under (x, z), or null when (x, z) is not within it. */
function heightIn(x: number, z: number): number | null {
  const det = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
  if (Math.abs(det) < 1e-12) return null;
  const l1 = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / det;
  const l2 = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / det;
  const l3 = 1 - l1 - l2;
  return l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6 ? null : l1 * a.y + l2 * b.y + l3 * c.y;
}

/** Whether face `k` may be sat on, with `leaves` or without. */
const seatable = (d: Drawn, k: number, leaves: boolean): boolean => d.up[k] >= PERCH.up && (leaves || !d.leaf[k]);

/** The highest seat straight under (x, z) within the band about `y`, or null. */
export function under(d: Drawn, x: number, z: number, y: number, leaves: boolean, band: { below: number; above: number } = PERCH): number | null {
  let best: number | null = null;
  for (const k of d.grid.get(cellOf(x, z)) ?? []) {
    if (!seatable(d, k, leaves)) continue;
    load(d, k);
    const h = heightIn(x, z);
    if (h !== null && h >= y - band.below && h <= y + band.above && (best === null || h > best)) best = h;
  }
  return best;
}

/** The highest of it over (x, z) and how far that faces up, leaves and what hangs face down apart; null where there is none of it. */
export function topsOver(d: Drawn, x: number, z: number): { y: number; up: number } | null {
  let best: { y: number; up: number } | null = null;
  for (const k of d.grid.get(cellOf(x, z)) ?? []) {
    if (d.leaf[k] || d.up[k] < 0.12) continue;
    load(d, k);
    const y = heightIn(x, z);
    if (y !== null && (!best || y > best.y)) best = { y, up: d.up[k] };
  }
  return best;
}

/** Nothing solid of the prop drawn just over (x, y, z): a seat under a bough, an eave or its own top is no seat. */
export function open(d: Drawn, x: number, y: number, z: number): boolean {
  for (const k of d.grid.get(cellOf(x, z)) ?? []) {
    if (d.leaf[k]) continue; // leaves over a bough are where a bird sits
    load(d, k);
    const h = heightIn(x, z);
    if (h !== null && h > y + 0.02 && h < y + PERCH.clear) return false;
  }
  return true;
}

/** Whether `s` leaves one of `n`'s kind room beside those that sit already (data/fauna.ts ROOM). */
export const roomFor = (n: Nest, s: Seat, taken: readonly Nest[]): boolean => taken.every((o) => Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z) >= ((ROOM[n.critter] ?? 0) + (ROOM[o.critter] ?? 0)) / 2);

/** A seat a critter of its kind may take: a perching bird's up off the ground, as the haunts would have it, open above, and no other's. */
function fits(d: Drawn, n: Nest, s: Seat, taken: readonly Nest[]): boolean {
  if (!roomFor(n, s, taken)) return false;
  if (perches(CRITTERS[n.critter]) && s.y - surface(s.x, s.z) < PERCH_UP) return false;
  return open(d, s.x, s.y, s.z);
}

/** The middle of the nearest seatable face within `reach` of the planned perch that fits, nearest first (so few are tried). */
function nearest(d: Drawn, n: Nest, reach: number, leaves: boolean, taken: readonly Nest[]): Seat | null {
  const far = taken.length ? seatsNear(d, n, reach, leaves).filter((s) => roomFor(n, s, taken)) : seatsNear(d, n, reach, leaves);
  return far.slice(0, PERCH_TRIES).find((s) => fits(d, n, s, taken)) ?? null;
}

const ASIDE = { step: 0.08, far: 1.6, ways: 12 } as const; // metres a bird whose place is another's moves over at a time, and at the most; which ways off a thing that is not long

/** The seat nearest its own for one whose own is another's: along a ridge, a wall or a rail, or any way about on a stone. */
function beside(d: Drawn, n: Nest, p: Prop, leaves: boolean, taken: readonly Nest[]): Seat | null {
  const long = p.d < p.w * 0.6 || p.kind === 'house';
  const ways = long ? [0, Math.PI] : Array.from({ length: ASIDE.ways }, (_, i) => ((i + (n.seed % 7) / 7) * Math.PI * 2) / ASIDE.ways);
  for (let off: number = ASIDE.step; off <= ASIDE.far; off += ASIDE.step) for (const way of ways) {
    const [x, z] = [n.x + Math.cos(p.yaw + way) * off, n.z - Math.sin(p.yaw + way) * off];
    const y = under(d, x, z, n.y, leaves);
    if (y !== null && fits(d, n, { x, y, z }, taken)) return { x, y, z };
  }
  return null;
}

/** The middles of the faces within `reach` of `n` that may be sat on, nearest first. */
export function seatsNear(d: Drawn, n: Seat, reach: number, leaves: boolean): Seat[] {
  const near: { d2: number; s: Seat }[] = [];
  for (let k = 0; k < d.up.length; k++) {
    if (!seatable(d, k, leaves)) continue;
    load(d, k);
    const s = { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3, z: (a.z + b.z + c.z) / 3 }; // on the face itself
    const d2 = (s.x - n.x) ** 2 + (s.y - n.y) ** 2 + (s.z - n.z) ** 2;
    if (d2 < reach * reach) near.push({ d2, s });
  }
  return near.sort((p, q) => p.d2 - q.d2).map((q) => q.s);
}

/** The props last drawn here, kept a while: a murder of crows shares one tree, and its pieces are built once for them all. */
const RECENT = 16;
const recent = new Map<Prop, Drawn>();

/** Prop `p` as it is drawn in `region`'s forms. */
export function drawnOf(p: Prop, region: string | undefined): Drawn {
  let d = recent.get(p);
  if (!d) {
    recent.set(p, (d = build(p, region)));
    if (recent.size > RECENT) recent.delete(recent.keys().next().value!);
  }
  return d;
}

/** Seats tried, nearest first, before a pass gives up (each is a scan of the prop's faces). */
const PERCH_TRIES = 64;

/** Where a nest on a prop truly sits, its prop drawn in `region`'s forms: on the top under it, else the nearest top within reach,
 *  else the nearest anywhere on the prop, else the same among its leaves; one on no prop is as it was, and where nothing of its prop will bear it there is none of it. Where
 *  others sit there already (`taken`) it moves over, and there is none of it if they leave it no room. */
export function perchOf(n: Nest, region: string | undefined, taken: readonly Nest[] = []): Nest | null {
  if (!n.on) return n;
  const d = drawnOf(n.on, region);
  for (const leaves of [false, true]) {
    const y = under(d, n.x, n.z, n.y, leaves);
    if (y !== null && fits(d, n, { x: n.x, y, z: n.z }, taken)) return { ...n, y };
    const seat = (taken.length ? beside(d, n, n.on, leaves, taken) : null) ?? nearest(d, n, PERCH.reach, leaves, taken) ?? nearest(d, n, Infinity, leaves, taken);
    if (seat) return { ...n, ...seat };
  }
  return null;
}
