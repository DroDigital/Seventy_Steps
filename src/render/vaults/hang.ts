/**
 * What hung from a boss hall's flat ceiling, hung from its raised roof (2026-12-25): a hall's lore was all built to a slab six metres up
 * (render/hallRoof.ts, render/lore/). What is all up there, with whatever touches it, goes up whole: a stain, a row of icicles, a beam. What
 * comes down from it, a lamp on its chain, a swag, stays where it was: a rope or a post is drawn up after the roof, and anything else is
 * hung by a cord. What stands against a wall is held by that: the walls are as high as they were. Render only.
 */

import * as THREE from 'three';
import type { RoomLayout } from '../../world/dungeonKit';
import { floorRange } from '../../world/dungeonKit';
import { DIRS } from '../../world/worldMap';
import { DUNGEON } from '../../data/tuning';
import type { VaultShape } from './shape';

const AT = 0.3; // metres under the slab a thing's top is still at it
const SHALLOW = 1.3; // metres: what hangs no lower than that is all of it up there
const FREE = 1.2; // metres from the walls' faces what hangs is clear of them
const BROAD = 2.5; // metres: broader, it is bent to the roof however that goes, or hung by more than one cord
const SMALL = 1; // metres: smaller, it hangs from the roof over the top of it
const TOUCH = 0.05; // metres between two things that hold each other
const SUNK = 0.02; // metres a thing is set into the roof it hangs from

/** Which of a geometry's points hang together: the first of each one's body. */
function bodies(geo: THREE.BufferGeometry): Int32Array {
  const pos = geo.getAttribute('position');
  const index = geo.getIndex();
  const up = Int32Array.from({ length: pos.count }, (_, i) => i);
  const find = (i: number): number => {
    while (up[i] !== i) i = up[i] = up[up[i]!]!;
    return i;
  };
  const at = new Map<string, number>();
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 500)},${Math.round(pos.getY(i) * 500)},${Math.round(pos.getZ(i) * 500)}`;
    const other = at.get(key);
    if (other === undefined) at.set(key, i);
    else up[find(i)] = find(other);
  }
  const n = index ? index.count : pos.count;
  for (let i = 0; i + 2 < n; i += 3) {
    const a = find(index ? index.getX(i) : i);
    up[find(index ? index.getX(i + 1) : i + 1)] = a;
    up[find(index ? index.getX(i + 2) : i + 2)] = find(a);
  }
  for (let i = 0; i < pos.count; i++) up[i] = find(i);
  return up;
}

/** A line that something now hangs by. */
export interface Cord { x: number; z: number; from: number; to: number }

/** One thing in one piece: its box, and its points. */
interface Body { geo: THREE.BufferGeometry; pts: number[]; x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }

function bodiesOf(geo: THREE.BufferGeometry, least: number): Body[] {
  const pos = geo.getAttribute('position');
  const of = bodies(geo);
  const out = new Map<number, Body>();
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const b = out.get(of[i]!);
    if (!b) {
      out.set(of[i]!, { geo, pts: [i], x0: x, x1: x, y0: y, y1: y, z0: z, z1: z });
      continue;
    }
    b.pts.push(i);
    b.x0 = Math.min(b.x0, x);
    b.x1 = Math.max(b.x1, x);
    b.y0 = Math.min(b.y0, y);
    b.y1 = Math.max(b.y1, y);
    b.z0 = Math.min(b.z0, z);
    b.z1 = Math.max(b.z1, z);
  }
  return [...out.values()].filter((b) => b.y1 > least);
}

/** Where the highest point of them all is. */
function topOf(lot: readonly Body[]): [number, number] {
  let [x, y, z] = [0, -Infinity, 0];
  for (const b of lot) {
    const pos = b.geo.getAttribute('position');
    for (const i of b.pts) if (pos.getY(i) > y) [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
  }
  return [x, z];
}

const breadth = (b: Pick<Body, 'x0' | 'x1' | 'z0' | 'z1'>): number => Math.max(b.x1 - b.x0, b.z1 - b.z0);
const near = (a: Body, b: Body): boolean => a.x0 < b.x1 + TOUCH && b.x0 < a.x1 + TOUCH && a.y0 < b.y1 + TOUCH && b.y0 < a.y1 + TOUCH && a.z0 < b.z1 + TOUCH && b.z0 < a.z1 + TOUCH;

/** Hangs what of `geos` hung from the slab of `r` from its raised roof; the cords it wants besides. */
export function hangAll(geos: readonly THREE.BufferGeometry[], r: RoomLayout, s: VaultShape): Cord[] {
  const floor = floorRange(r)[1];
  const slab = floor + DUNGEON.height;
  const low = floor + 2.4; // (a chain is followed down past the heads of those under it)
  const all: Body[] = [];
  for (const geo of geos) {
    geo.computeBoundingBox();
    const box = geo.boundingBox!;
    if (box.max.y < low || box.min.x > r.x + r.half || box.max.x < r.x - r.half || box.min.z > r.z + r.half || box.max.z < r.z - r.half) continue;
    all.push(...bodiesOf(geo, low));
  }
  const a = DIRS[r.axis];
  const e = s.half - 0.05;
  const within = (w: number): number => Math.max(-e, Math.min(e, w));
  const rise = (x: number, z: number): number => {
    const [dx, dz] = [x - r.x, z - r.z];
    return Math.max(0, s.heightAt(within(dx * a.z - dz * a.x), within(dx * a.x + dz * a.z)) - DUNGEON.height);
  };
  const clear = (b: Body): boolean => Math.max(Math.abs((b.x0 + b.x1) / 2 - r.x), Math.abs((b.z0 + b.z1) / 2 - r.z)) <= s.half - FREE;
  const atSlab = (b: Body): boolean => b.y1 >= slab - AT && b.y1 <= slab + 0.6;

  // what touches what up there, by the cubic metre it is in
  const cells = new Map<number, number[]>();
  const over = function* (b: Body): Generator<number> {
    const [x, y, z] = [r.x - r.half - 4, low - 4, r.z - r.half - 4];
    for (let i = Math.floor(b.x0 - x); i <= Math.floor(b.x1 - x); i++) for (let j = Math.floor(Math.max(b.y0, low) - y); j <= Math.floor(b.y1 - y); j++) for (let k = Math.floor(b.z0 - z); k <= Math.floor(b.z1 - z); k++) yield (i * 256 + k) * 64 + j;
  };
  all.forEach((b, i) => { for (const c of over(b)) (cells.get(c) ?? cells.set(c, []).get(c)!).push(i); });
  const held = (from: number): Set<number> => {
    const seen = new Set([from]);
    for (const i of seen) for (const c of over(all[i]!)) for (const j of cells.get(c)!) if (!seen.has(j) && near(all[i]!, all[j]!)) seen.add(j);
    return seen;
  };

  const cords: Cord[] = [];
  const pivots = new Map<string, { up: number; long: number }>(); // by a pendulum's pivot: how far it went up, and how much longer it hangs
  const pivotKey = (x: number, z: number): string => `${Math.round(x * 50)},${Math.round(z * 50)}`;
  const done = new Set<number>();
  all.forEach((seed, at) => {
    if (done.has(at) || !atSlab(seed) || !clear(seed)) return;
    const group = [...held(at)];
    const lot = group.map((i) => all[i]!);
    group.forEach((i) => done.add(i));
    const up = (b: Body, i: number, by: number): void => {
      const pos = b.geo.getAttribute('position');
      pos.setY(i, pos.getY(i) + by);
    };
    if (lot.every((b) => b.y0 >= slab - SHALLOW && clear(b))) { // all of it is up there: it goes up whole
      const [x0, x1, z0, z1] = [Math.min(...lot.map((b) => b.x0)), Math.max(...lot.map((b) => b.x1)), Math.min(...lot.map((b) => b.z0)), Math.max(...lot.map((b) => b.z1))];
      const gap = Math.max(0, slab - Math.max(...lot.map((b) => b.y1)));
      const wide = breadth({ x0, x1, z0, z1 });
      const over = [[x0, z0], [x0, z1], [x1, z0], [x1, z1]].map(([x, z]) => rise(x!, z!));
      const bent = wide > BROAD || Math.max(...over) - Math.min(...over) < 1.6 * wide; // (but over the edge of a nave the roof steps up, and a small thing goes with one side of it)
      const whole = (wide < SMALL ? rise(...topOf(lot)) : Math.min(...over)) + gap + SUNK;
      for (const b of lot) {
        const pos = b.geo.getAttribute('position');
        const pivot = b.geo.getAttribute('aPivot');
        if (pivot) pivots.set(pivotKey(pivot.getX(b.pts[0]!), pivot.getZ(b.pts[0]!)), { up: bent ? rise(pivot.getX(b.pts[0]!), pivot.getZ(b.pts[0]!)) : whole, long: 0 });
        for (const i of b.pts) up(b, i, bent ? rise(pos.getX(i), pos.getZ(i)) + gap + SUNK : whole);
      }
      return;
    }
    for (const b of lot) { // some of it comes down: it stays, and is hung
      if (!atSlab(b) || !clear(b)) continue;
      const pos = b.geo.getAttribute('position');
      const wide = breadth(b);
      if (wide <= BROAD && b.y1 - b.y0 > SHALLOW) { // a rope or a post: its top is drawn up after the roof
        const by = rise((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) + slab - b.y1 + SUNK;
        const pivot = b.geo.getAttribute('aPivot');
        if (pivot) pivots.set(pivotKey(pivot.getX(b.pts[0]!), pivot.getZ(b.pts[0]!)), { up: by, long: by });
        for (const i of b.pts) if (pos.getY(i) > b.y1 - 0.12) up(b, i, by);
        continue;
      }
      if (b.y0 < low) continue; // (built up from the floor)
      const step = Math.max(1.6, wide / 4);
      const tops = new Map<string, Cord>();
      for (const i of b.pts) {
        const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
        if (y < b.y1 - 0.14) continue;
        const key = wide <= BROAD ? '' : `${Math.round(x / step)},${Math.round(z / step)}`;
        const c = tops.get(key);
        if (!c || y > c.from) tops.set(key, { x, z, from: y, to: slab + rise(x, z) + 0.1 });
      }
      for (const c of tops.values()) if (c.to - c.from > 0.3) cords.push({ ...c, from: c.from - 0.03 });
    }
  });
  for (const geo of new Set(all.map((b) => b.geo))) {
    const [pivot, move] = [geo.getAttribute('aPivot'), geo.getAttribute('aMove')];
    if (pivot && move) for (let i = 0; i < pivot.count; i++) { // a pendulum hung higher swings from there, as wide at its foot as it did
      const p = Math.abs(pivot.getY(i) - slab) < AT ? pivots.get(pivotKey(pivot.getX(i), pivot.getZ(i))) : undefined;
      if (!p) continue;
      pivot.setY(i, pivot.getY(i) + p.up);
      move.setY(i, (move.getY(i) * 2.5) / (2.5 + p.long));
    }
    geo.computeBoundingBox();
  }
  return cords;
}
