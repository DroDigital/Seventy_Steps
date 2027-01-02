/**
 * How one walks about a laid dungeon of chambers (2026-12-31, docs/CHAMBERS.md §3): a net of places half a metre apart on every floor and deck, joined where a body can go from one to the next,
 * and the shortest ways on it. Foes go by it where they have no straight line to their quarry or their post, a friend where the investigator has gone; validate.ts asks it whether every deck can
 * be come to and left; the tests walk it through the true colliders.
 *
 * **True to the solids.** A place is where surfaces.ts says feet can stand with a body's height of air over them, and it knows how far the nearest solid is (`clear`), measured to the colliders
 * themselves (solids.ts) by the same rules by which bodies are pushed out of them: so a dais's side stops who comes at it from below and nobody on it, and an open edge holds whoever stands on it.
 * Nothing here knows of walls, rails or pillars by name. What comes too near a solid is no place; two places next to one another are joined if a step joins their heights, or if they are
 * the same stretch of the same stair; a slanting step asks that both ways round its corner are free, so none goes through a corner.
 *
 * **Where a grid is too coarse.** A doorway a metre broad that stands askew may fall between the grid's places, and the inner side of a winding stair is steeper than a step. So every way, every
 * narrow stair and every spiral has a line of places of its own down its middle, tied to the grid about its ends.
 *
 * **What only some may use** is another kind of link: a ladder, a lift from stop to stop (its car is a place at each of them), a drop, which goes one way. `BY.walk` alone is a foe's net, `BY.all` the
 * investigator's or a friend's. A place in a way's passage knows the way, so that one who asks can say which doors are shut.
 *
 * **Quick.** A* over flat arrays used again at each call. Its guess of what is left is the straight line, or what some landmarks know if that is more: the lengths from a few places far from one another
 * to every other are worked out once, and a way through a maze is found almost without looking aside. Pure: no Three.js.
 */

import type { V3, XZ } from '../../core/geom';
import { CHAMBER } from '../../data/chambers';
import { colliderBounds, toBoxFrame, type Collider } from '../colliders';
import type { DungeonLayout } from '../dungeonKit';
import { inBox, inside, toFrame } from './outline';
import type { Solids } from './solids';
import { floorsIn, inThroat, standsIn } from './surfaces';
import type { ChamberLayout, Surface } from './types';

/** How a link is gone along. Used as a mask of what one may use. */
export const BY = { walk: 1, ladder: 2, lift: 4, drop: 8, all: 15 } as const;
export type By = 'walk' | 'ladder' | 'lift' | 'drop';
const NAMES: Readonly<Record<number, By>> = { 1: 'walk', 2: 'ladder', 4: 'lift', 8: 'drop' };

export interface Nav {
  n: number;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  clear: Float32Array; // metres to the nearest solid, as far as `REACH`
  room: Int16Array; // the chamber it is in (in a passage, the one the way opens from)
  way: Int16Array; // the way whose passage it is in, or -1
  on: Int16Array; // which of its chamber's decks it is on, or -1
  // The links from place i are start[i] to start[i + 1]:
  start: Int32Array;
  to: Int32Array;
  cost: Float32Array;
  by: Uint8Array;
  // The places of each square of the grid, k = i * nz + j, are at[first[k]] to at[first[k + 1]]:
  x0: number;
  z0: number;
  nx: number;
  nz: number;
  first: Int32Array;
  at: Int32Array;
  part: Int16Array; // the piece of the net it is in: one walks between two places of the same piece, and of no others
  marks: Float32Array[]; // from each landmark, the length to every place by any means
}

/** One place on the way from here to there, and how one comes to it from the one before. */
export interface NavStep extends V3 {
  by: By;
  way?: number; // it lies in this way's passage
}

const G = CHAMBER.nav;
const REACH = 1; // metres to which a place knows its room about it
const NEAR = 0.27; // metres from a solid, nearer than which there is no place: two that are joined can have no wall between them
const TALL = CHAMBER.body.h;
const STEP = CHAMBER.step;
const LINE = 0.45; // metres between the places of a line of its own
const LINED = 0.02; // metres behind a face's line that are still before it: a place drawn on the very line is no place
const TIE = 0.85; // metres within which such a line is tied to the grid

/** Whether a collider has anything to say to a body whose feet are at `y`, as `pushOut` (world/colliders.ts) asks it. */
function meetsBody(c: Collider, y: number): boolean {
  if (c.kind === 'box') return y + TALL > c.min.y && y < c.max.y;
  if (y + TALL <= c.y0 || y >= c.y1) return false;
  return c.kind === 'cylinder' || !((c.under && y > c.y0 - 1) || (c.edge && y < c.y0 - 0.5));
}

/** Metres from a place to a collider; Infinity from behind one that stops only what comes at its front. */
function gapOf(c: Collider, x: number, z: number): number {
  if (c.kind === 'cylinder') return Math.max(0, Math.hypot(x - c.x, z - c.z) - c.radius);
  if (c.kind === 'box') return Math.hypot(Math.max(c.min.x - x, 0, x - c.max.x), Math.max(c.min.z - z, 0, z - c.max.z));
  const q = toBoxFrame(c, x, z);
  if (c.side && q.z < c.hz - LINED) return Infinity;
  return Math.hypot(Math.max(Math.abs(q.x) - c.hx, 0), Math.max(Math.abs(q.z) - c.hz, 0));
}

/** Lists that grow. */
class Places {
  x: number[] = [];
  y: number[] = [];
  z: number[] = [];
  clear: number[] = [];
  room: number[] = [];
  way: number[] = [];
  on: number[] = [];
  of: (Surface | null)[] = [];
  add(x: number, y: number, z: number, room: number, way: number, on: number, of: Surface | null, clear = REACH): number {
    this.x.push(x);
    this.y.push(y);
    this.z.push(z);
    this.clear.push(clear);
    this.room.push(room);
    this.way.push(way);
    this.on.push(on);
    this.of.push(of);
    return this.x.length - 1;
  }
}

/** The links as they are found. */
class Links {
  n = 0;
  a = new Int32Array(1 << 16);
  b = new Int32Array(1 << 16);
  cost = new Float32Array(1 << 16);
  by = new Uint8Array(1 << 16);
  push(a: number, b: number, cost: number, by: number): void {
    if (this.n === this.a.length) {
      const grown = <T extends Int32Array | Float32Array | Uint8Array>(from: T, to: T): T => {
        to.set(from as never);
        return to;
      };
      this.a = grown(this.a, new Int32Array(this.n * 2));
      this.b = grown(this.b, new Int32Array(this.n * 2));
      this.cost = grown(this.cost, new Float32Array(this.n * 2));
      this.by = grown(this.by, new Uint8Array(this.n * 2));
    }
    this.a[this.n] = a;
    this.b[this.n] = b;
    this.cost[this.n] = cost;
    this.by[this.n++] = by;
  }
}

const over: { y: number; under: number; of: Surface | null }[] = [];

/** The heights in a chamber at a place where a body can stand upright, into `found`. */
function roomFor(c: ChamberLayout, lowRoof: number, x: number, z: number, found: (y: number, of: Surface | null) => void): void {
  over.length = 0;
  standsIn(c, x, z, (s) => void (!Number.isNaN(s.y) && over.push({ y: s.y, under: s.under, of: s.of })));
  for (const s of over) {
    const k = s.of;
    if (k?.kind === 'chasm' || (k?.kind === 'pool' && c.pits[k.of]!.water! - s.y > CHAMBER.wade)) continue;
    let clear = true;
    for (const o of over) if (o.y > s.y + 1e-3 && o.under < s.y + TALL) clear = false;
    if (!clear) continue;
    if (s.y + TALL > lowRoof) {
      const [u, v] = toFrame(c.frame, x, z);
      if (c.floor + c.roof(u, v) < s.y + TALL) continue;
    }
    found(s.y, k);
  }
}

const lowRoofOf = (c: ChamberLayout): number => (c.def.roof?.kind === 'slant' ? c.floor + Math.min(c.def.high, c.def.roof.low) : c.def.roof?.kind === 'follow' ? -Infinity : c.spring);

/** The colliders that may stop a body, by squares of 2 m, for the few places that are not on the grid. */
function squares(list: readonly Collider[]): (x: number, z: number) => readonly Collider[] {
  const S = 2;
  const cells = new Map<number, Collider[]>();
  const key = (i: number, j: number): number => (i + 4096) * 8192 + j + 4096;
  for (const c of list) {
    const b = colliderBounds(c);
    for (let i = Math.floor((b.x0 - REACH) / S); i <= Math.floor((b.x1 + REACH) / S); i++) {
      for (let j = Math.floor((b.z0 - REACH) / S); j <= Math.floor((b.z1 + REACH) / S); j++) {
        const k = key(i, j);
        const at = cells.get(k);
        if (at) at.push(c);
        else cells.set(k, [c]);
      }
    }
  }
  return (x, z) => cells.get(key(Math.floor(x / S), Math.floor(z / S))) ?? [];
}

/** The net of a dungeon of chambers. */
export function navOf(d: DungeonLayout, solids: Solids): Nav {
  const q = d.chambers!;
  const [x0, z0] = [Math.floor(d.rect.x0 / G) * G - G, Math.floor(d.rect.z0 / G) * G - G];
  const [nx, nz] = [Math.ceil((d.rect.x1 - x0) / G) + 2, Math.ceil((d.rect.z1 - z0) / G) + 2];
  const p = new Places();
  const cell: number[] = []; // of each place of the grid
  const spot = (i: number): number => x0 + (i + 0.5) * G;
  const spotZ = (j: number): number => z0 + (j + 0.5) * G;

  // The grid: every floor with room for a body over it.
  const put = (k: number, y: number, x: number, z: number, room: number, way: number, of: Surface | null): void => {
    p.add(x, y, z, room, way, of && of.kind !== 'floor' && !isPit(of) ? of.of : -1, of);
    cell.push(k);
  };
  for (const c of q.list) {
    const low = lowRoofOf(c);
    for (let i = Math.floor((c.box.x0 - x0) / G); i <= (c.box.x1 - x0) / G; i++) {
      for (let j = Math.floor((c.box.z0 - z0) / G); j <= (c.box.z1 - z0) / G; j++) {
        const [x, z] = [spot(i), spotZ(j)];
        roomFor(c, low, x, z, (y, of) => put(i * nz + j, y, x, z, c.index, -1, of));
      }
    }
  }
  for (const w of q.ways) {
    if (!w.walked || w.kind === 'hatch') continue;
    for (let i = Math.floor((w.box.x0 - x0) / G); i <= (w.box.x1 - x0) / G; i++) {
      for (let j = Math.floor((w.box.z0 - z0) / G); j <= (w.box.z1 - z0) / G; j++) {
        const [x, z] = [spot(i), spotZ(j)];
        if (!inThroat(w, x, z) || inside(w.a.chamber!.outline, x, z) || (w.b && inside(w.b.chamber!.outline, x, z))) continue;
        put(i * nz + j, w.sill, x, z, w.a.index, w.index, null);
      }
    }
  }
  const onGrid = p.x.length;
  const mine = bySquare(cell, nx * nz);

  // How far each is from the solids about it.
  const stop: Collider[] = [];
  const tops = q.list.map((c) => c.surfaces.reduce((y, s) => Math.max(y, s.y1), -Infinity) + TALL);
  for (const s of solids.parts) if (s.what !== 'roof' || (s.collider.kind === 'obox' ? s.collider.y0 : -Infinity) < tops[s.room]!) stop.push(s.collider); // (a roof, where it comes down to one's head)
  for (const c of stop) measure(c, x0, z0, nx, nz, mine, p);
  const free = (n: number): boolean => p.clear[n]! >= NEAR;

  // Each joined to the one beside it.
  const links = new Links();
  const turnOf = (s: Surface): number => (s.spiral ? ((s.y1 - s.y0) * Math.PI) / Math.abs(s.spiral.sweep) : Infinity); // half of what it climbs in one turn
  const joined = (a: number, k: number): number => {
    let best = -1;
    let off = Infinity;
    for (let q = mine.first[k]!; q < mine.first[k + 1]!; q++) {
      const b = mine.at[q]!;
      if (!free(b)) continue;
      const dy = Math.abs(p.y[a]! - p.y[b]!);
      if (dy >= off) continue;
      if (dy > STEP) {
        const s = p.of[a];
        if (!s || s !== p.of[b] || !(s.climb || s.spiral) || dy > Math.min(1.3, turnOf(s))) continue;
      }
      best = b;
      off = dy;
    }
    return best;
  };
  const [east, north] = [new Int32Array(onGrid).fill(-1), new Int32Array(onGrid).fill(-1)];
  const price = (a: number, b: number): number => {
    const tight = Math.min(p.clear[a]!, p.clear[b]!);
    return Math.hypot(p.x[a]! - p.x[b]!, p.y[a]! - p.y[b]!, p.z[a]! - p.z[b]!) * (tight < 0.45 ? 1.7 : tight < 0.8 ? 1.25 : 1);
  };
  const both = (a: number, b: number): void => {
    const cost = price(a, b);
    links.push(a, b, cost, BY.walk);
    links.push(b, a, cost, BY.walk);
  };
  for (let a = 0; a < onGrid; a++) {
    if (!free(a)) continue;
    const k = cell[a]!;
    const e = joined(a, k + nz);
    const n = joined(a, k + 1);
    if (e >= 0 && joined(e, k) === a) both(a, (east[a] = e));
    if (n >= 0 && joined(n, k) === a) both(a, (north[a] = n));
  }
  for (let a = 0; a < onGrid; a++) { // and across the corners, where both ways round are free
    const e = east[a]!;
    const n = north[a]!;
    if (e >= 0 && n >= 0 && north[e]! >= 0 && north[e] === east[n]) {
      both(a, north[e]!);
      both(e, n);
    }
  }

  // The lines of their own.
  const about = squares(stop);
  const gapAt = (x: number, y: number, z: number): number => {
    let gap = REACH;
    for (const c of about(x, z)) if (meetsBody(c, y)) gap = Math.min(gap, gapOf(c, x, z));
    return gap;
  };
  const open = (a: number, b: number): boolean => {
    const long = Math.hypot(p.x[a]! - p.x[b]!, p.z[a]! - p.z[b]!);
    const cuts = Math.ceil(long / 0.2);
    for (let i = 1; i < cuts; i++) {
      const t = i / cuts;
      if (gapAt(p.x[a]! + (p.x[b]! - p.x[a]!) * t, p.y[a]! + (p.y[b]! - p.y[a]!) * t, p.z[a]! + (p.z[b]! - p.z[a]!) * t) < NEAR - 0.05) return false;
    }
    return true;
  };
  /** The places of the grid about a place, nearest first. */
  const beside = (x: number, y: number, z: number, far = TIE): number[] => {
    const some: { n: number; d: number }[] = [];
    for (let i = Math.max(0, Math.floor((x - far - x0) / G)); i <= Math.min(nx - 1, (x + far - x0) / G); i++) {
      for (let j = Math.max(0, Math.floor((z - far - z0) / G)); j <= Math.min(nz - 1, (z + far - z0) / G); j++) {
        for (let q = mine.first[i * nz + j]!; q < mine.first[i * nz + j + 1]!; q++) {
          const n = mine.at[q]!;
          const off = Math.hypot(p.x[n]! - x, p.z[n]! - z);
          if (free(n) && off <= far && Math.abs(p.y[n]! - y) <= STEP) some.push({ n, d: off });
        }
      }
    }
    return some.sort((a, b) => a.d - b.d || a.n - b.n).map((s) => s.n);
  };
  const extra: number[] = [];
  const single = (x: number, y: number, z: number, room: number, way: number, on: number): number => {
    const n = p.add(x, y, z, room, way, on, null, gapAt(x, y, z));
    extra.push(n);
    return n;
  };
  const tie = (n: number, most = 8): void => {
    let tied = 0;
    for (const g of beside(p.x[n]!, p.y[n]!, p.z[n]!)) {
      if (tied >= most) break;
      if (!open(n, g)) continue;
      both(n, g);
      tied++;
    }
  };
  /** A line of places, each tied to the grid; it is broken where there is no room for a body. */
  const line = (points: readonly { x: number; y: number; z: number; room: number; way: number; on: number }[]): number[] => {
    let last = -1;
    return points.map((o) => {
      const n = single(o.x, o.y, o.z, o.room, o.way, o.on);
      if (p.clear[n]! < NEAR - 0.05) {
        last = -1;
        return -1;
      }
      if (last >= 0) both(last, n);
      tie(n);
      last = n;
      return n;
    });
  };
  /** The floor of a chamber within a step of a height, with room for a body over it; NaN if there is none. */
  const levelAt = (c: ChamberLayout, x: number, y: number, z: number): { y: number; on: number } | null => {
    let best: { y: number; on: number } | null = null;
    if (!inBox(c.box, x, z) || !inside(c.outline, x, z)) return null;
    roomFor(c, lowRoofOf(c), x, z, (f, of) => {
      if (Math.abs(f - y) <= STEP + 1e-6 && (!best || Math.abs(f - y) < Math.abs(best.y - y))) best = { y: f, on: of && of.kind !== 'floor' && !isPit(of) ? of.of : -1 };
    });
    return best;
  };

  /**
   * Where one comes down who steps off over (x, z) from a height: the place of the net there, or -1 where a wall, a rail or a plank partition stands before it, or nobody can stand beneath. `edge`: what
   * one stepped off, and the way one went; the place is beyond it, never back under the floor one came from.
   */
  const lands = (c: ChamberLayout, x: number, y: number, z: number, edge?: XZ & { nx: number; nz: number }): number => {
    const room = (at: number, px: number, pz: number): boolean => {
      for (const k of about(px, pz)) if (!(k.kind === 'obox' && k.edge) && meetsBody(k, at) && gapOf(k, px, pz) < NEAR - 0.05) return false;
      return true;
    };
    const falling = (px: number, pz: number): boolean => !floorsIn(c, px, pz).some((f) => Math.abs(f - y) <= STEP); // (nothing there at the height one goes out from: a place under the next deck is not fallen to)
    if (!room(y, x, z) || !falling(x, z)) return -1;
    let floor = -Infinity;
    for (const f of floorsIn(c, x, z)) if (f < y - STEP && f > floor) floor = f;
    if (floor === -Infinity || !room(floor, x, z)) return -1;
    return beside(x, floor, z).find((n) => {
      if (edge && (p.x[n]! - edge.x) * edge.nx + (p.z[n]! - edge.z) * edge.nz < 0.2) return false;
      const [dx, dz] = [p.x[n]! - x, p.z[n]! - z];
      return falling(p.x[n]!, p.z[n]!) && [0.25, 0.5, 0.75].every((t) => room(floor, x + dx * t, z + dz * t) && falling(x + dx * t, z + dz * t));
    }) ?? -1;
  };
  const falls = (from: number, to: number): void => {
    const deep = p.y[from]! - p.y[to]!;
    if (deep <= CHAMBER.drop.most) links.push(from, to, 1 + deep / 4, BY.drop);
  };

  for (const w of q.ways) {
    if (!w.walked || w.kind === 'hatch') continue;
    const n = Math.max(2, Math.ceil((w.long + 1.3) / LINE) + 1);
    const points = Array.from({ length: n }, (_, i) => {
      const t = -(w.long / 2 + 0.65) + ((w.long + 1.3) * i) / (n - 1);
      const [x, z] = [w.x + w.out.x * t, w.z + w.out.z * t];
      const c = inside(w.a.chamber!.outline, x, z) ? w.a.chamber! : w.b && inside(w.b.chamber!.outline, x, z) ? w.b.chamber! : null;
      if (!c) return inThroat(w, x, z) ? { x, y: w.sill, z, room: w.a.index, way: w.index, on: -1 } : null;
      const f = levelAt(c, x, w.sill, z);
      return f ? { x, y: f.y, z, room: c.index, way: -1, on: f.on } : null;
    }).filter((o) => !!o);
    const made = line(points).filter((i) => i >= 0);
    if (w.drop > STEP && w.b && made.length) {
      const m = w.mouths[1]!;
      const to = lands(w.b.chamber!, m.x - m.out.x * 0.55, w.sill, m.z - m.out.z * 0.55, { x: m.x, z: m.z, nx: -m.out.x, nz: -m.out.z });
      if (to >= 0) falls(made[made.length - 1]!, to);
    }
  }
  for (const c of q.list) {
    for (const s of c.surfaces) {
      if (s.climb && Math.min(...[(c.def.decks![s.of] as { wide: number }).wide]) < 2) {
        const { climb: k } = s;
        const n = Math.max(2, Math.ceil((k.long + 0.9) / LINE) + 1);
        line(Array.from({ length: n }, (_, i) => {
          const t = -0.45 + ((k.long + 0.9) * i) / (n - 1);
          const [x, z, y] = [k.x + k.dx * t, k.z + k.dz * t, s.y0 + ((s.y1 - s.y0) * Math.min(k.long, Math.max(0, t))) / k.long];
          const f = levelAt(c, x, y, z);
          return f ? { x, y: f.y, z, room: c.index, way: -1, on: f.on } : null;
        }).filter((o) => !!o));
      }
      if (s.spiral && s.y1 > s.y0) {
        const { spiral: k } = s;
        const [rm, whole, by] = [(k.r0 + k.r1) / 2, Math.abs(k.sweep), Math.sign(k.sweep)];
        const n = Math.max(2, Math.ceil((whole * rm + 0.9) / LINE) + 1);
        line(Array.from({ length: n }, (_, i) => {
          const t = -0.45 / rm + ((whole + 0.9 / rm) * i) / (n - 1);
          const [x, z, y] = [k.x + rm * Math.sin(k.from + by * t), k.z - rm * Math.cos(k.from + by * t), s.y0 + ((s.y1 - s.y0) * Math.min(whole, Math.max(0, t))) / whole];
          const f = levelAt(c, x, y, z);
          return f ? { x, y: f.y, z, room: c.index, way: -1, on: f.on } : null;
        }).filter((o) => !!o));
      }
    }
    for (const l of c.ladders) {
      const ends = ([[l.foot, l.y0], [l.head, l.y1]] as const).map(([o, y]) => {
        const g = beside(o.x, y, o.z, 1).find(() => true);
        if (g === undefined) return -1;
        const n = single(o.x, p.y[g]!, o.z, p.room[g]!, -1, p.on[g]!);
        for (const k of beside(o.x, y, o.z, 1).slice(0, 4)) both(n, k);
        return n;
      });
      if (ends[0]! < 0 || ends[1]! < 0) continue;
      const cost = 1 + ((l.y1 - l.y0) / CHAMBER.ladder.speed) * 3;
      links.push(ends[0]!, ends[1]!, cost, BY.ladder);
      links.push(ends[1]!, ends[0]!, cost, BY.ladder);
    }
    for (const l of c.lifts) {
      const cars = l.stops.map((y) => {
        const car = p.add(l.x, y, l.z, c.index, -1, l.deck, null, REACH);
        extra.push(car);
        const seen = new Set<number>();
        l.floor.forEach((a, i) => { // what can be stepped on to from each side of it
          const b = l.floor[(i + 1) % l.floor.length]!;
          const long = Math.hypot(b.x - a.x, b.z - a.z);
          if (long < 0.05) return;
          const [ox, oz] = [(b.z - a.z) / long, (a.x - b.x) / long];
          for (const s of [0.5, 0.25, 0.75]) {
            const [x, z] = [a.x + (b.x - a.x) * s + ox * 0.5, a.z + (b.z - a.z) * s + oz * 0.5];
            const near = [...beside(x, y, z, 0.8).slice(0, 2), ...extra.filter((e) => e !== car && p.of[e] === null && Math.abs(p.y[e]! - y) <= STEP && Math.hypot(p.x[e]! - x, p.z[e]! - z) < 0.6 && p.clear[e]! >= NEAR - 0.05)];
            for (const g of near) if (!insideCar(l.floor, p.x[g]!, p.z[g]!)) seen.add(g);
          }
        });
        for (const g of seen) {
          links.push(car, g, 1, BY.lift);
          links.push(g, car, 1, BY.lift);
        }
        return car;
      });
      for (let i = 0; i < cars.length; i++) {
        for (let j = 0; j < cars.length; j++) {
          if (i !== j) links.push(cars[i]!, cars[j]!, 6 + (Math.abs(l.stops[i]! - l.stops[j]!) / CHAMBER.lift.speed) * 3, BY.lift);
        }
      }
    }
    for (const k of [...c.decks.map((o) => o.edges), ...c.pits.filter((o) => o.def.kind !== 'chasm' && !(o.water !== null && o.water - o.floor > CHAMBER.wade)).map((o) => o.edges)]) {
      for (const e of k) { // one may step off an open edge, and does not come back that way
        if (e.is !== 'open' || e.drop > CHAMBER.drop.most) continue;
        const long = Math.hypot(e.b.x - e.a.x, e.b.z - e.a.z);
        if (long < 0.8) continue;
        const [dx, dz] = [(e.b.x - e.a.x) / long, (e.b.z - e.a.z) / long];
        for (let s = Math.min(0.5, long / 2); s < long; s += 1.5) {
          const o: XZ = { x: e.a.x + dx * s, z: e.a.z + dz * s };
          const y = e.ya + ((e.yb - e.ya) * s) / long;
          const from = beside(o.x - dz * 0.5, y, o.z + dx * 0.5, 0.7)[0];
          const to = from === undefined ? -1 : lands(c, o.x + dz * 0.55, p.y[from]!, o.z - dx * 0.55, { ...o, nx: dz, nz: -dx });
          if (from !== undefined && to >= 0) falls(from, to);
        }
      }
    }
  }
  for (const w of q.ways) {
    if (w.kind !== 'hatch') continue;
    const to = lands(w.b!.chamber!, w.x, w.sill - w.long - 0.5, w.z);
    if (to < 0) continue;
    w.throat.forEach((a, i) => {
      const b = w.throat[(i + 1) % w.throat.length]!;
      const [x, z] = [(a.x + b.x) / 2, (a.z + b.z) / 2];
      const off = Math.hypot(x - w.x, z - w.z) || 1;
      const from = beside(x + ((x - w.x) / off) * 0.5, w.sill, z + ((z - w.z) / off) * 0.5, 0.7)[0];
      if (from !== undefined) falls(from, to);
    });
  }

  return flat(p, links, x0, z0, nx, nz);
}

/** How near a collider comes to the places about it. (Each square is asked thousands of times over, so what pushOut works out anew for every body is worked out once.) */
function measure(c: Collider, x0: number, z0: number, nx: number, nz: number, mine: Squares, p: Places): void {
  const b = colliderBounds(c);
  const turned = c.kind === 'obox';
  const sin = turned ? Math.sin(c.yaw) : 0;
  const cos = turned ? Math.cos(c.yaw) : 0;
  const j0 = Math.max(0, Math.floor((b.z0 - REACH - z0) / G));
  const j1 = Math.min(nz - 1, Math.floor((b.z1 + REACH - z0) / G));
  for (let i = Math.max(0, Math.floor((b.x0 - REACH - x0) / G)); i <= Math.min(nx - 1, (b.x1 + REACH - x0) / G); i++) {
    const x = x0 + (i + 0.5) * G;
    for (let j = j0; j <= j1; j++) {
      const last = mine.first[i * nz + j + 1]!;
      let gap = -1;
      for (let q = mine.first[i * nz + j]!; q < last; q++) {
        const n = mine.at[q]!;
        if (!meetsBody(c, p.y[n]!)) continue;
        if (gap < 0) {
          const z = z0 + (j + 0.5) * G;
          if (turned) {
            const u = (x - c.x) * cos - (z - c.z) * sin;
            const v = (x - c.x) * sin + (z - c.z) * cos;
            const du = Math.max(0, Math.abs(u) - c.hx);
            const dv = Math.max(0, Math.abs(v) - c.hz);
            gap = c.side && v < c.hz - LINED ? Infinity : Math.sqrt(du * du + dv * dv);
          } else gap = gapOf(c, x, z);
        }
        if (gap < p.clear[n]!) p.clear[n] = gap;
      }
    }
  }
}

/** All of it in flat arrays, without the places that came to nothing. */
function flat(p: Places, links: Links, x0: number, z0: number, nx: number, nz: number): Nav {
  const kept = new Int32Array(p.x.length).fill(-1);
  const has = new Uint8Array(p.x.length);
  const many = links.n;
  for (let i = 0; i < many; i++) {
    has[links.a[i]!] = 1;
    has[links.b[i]!] = 1;
  }
  let n = 0;
  for (let i = 0; i < p.x.length; i++) if (has[i]) kept[i] = n++;
  const nav: Nav = {
    n, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), clear: new Float32Array(n), room: new Int16Array(n), way: new Int16Array(n), on: new Int16Array(n),
    start: new Int32Array(n + 1), to: new Int32Array(many), cost: new Float32Array(many), by: new Uint8Array(many),
    x0, z0, nx, nz, first: new Int32Array(0), at: new Int32Array(0), part: new Int16Array(n), marks: [],
  };
  for (let i = 0; i < p.x.length; i++) {
    const k = kept[i]!;
    if (k < 0) continue;
    nav.x[k] = p.x[i]!;
    nav.y[k] = p.y[i]!;
    nav.z[k] = p.z[i]!;
    nav.clear[k] = p.clear[i]!;
    nav.room[k] = p.room[i]!;
    nav.way[k] = p.way[i]!;
    nav.on[k] = p.on[i]!;
  }
  for (let i = 0; i < many; i++) nav.start[kept[links.a[i]!]! + 1]!++;
  for (let i = 0; i < n; i++) nav.start[i + 1]! += nav.start[i]!;
  const fill = nav.start.slice();
  for (let i = 0; i < many; i++) {
    const k = fill[kept[links.a[i]!]!]!++;
    nav.to[k] = kept[links.b[i]!]!;
    nav.cost[k] = links.cost[i]!;
    nav.by[k] = links.by[i]!;
  }
  const square = new Int32Array(n);
  for (let i = 0; i < n; i++) square[i] = Math.floor((nav.x[i]! - x0) / G) * nz + Math.floor((nav.z[i]! - z0) / G);
  Object.assign(nav, bySquare(square, nx * nz));
  pieces(nav);
  nav.marks = landmarks(nav);
  return nav;
}

/** Numbers the pieces of the net that are joined by walking. */
function pieces(nav: Nav): void {
  const queue = new Int32Array(nav.n);
  let part = 0;
  for (let from = 0; from < nav.n; from++) {
    if (nav.part[from]) continue;
    nav.part[from] = ++part;
    queue[0] = from;
    for (let many = 1; many > 0; ) {
      const a = queue[--many]!;
      for (let k = nav.start[a]!; k < nav.start[a + 1]!; k++) {
        const b = nav.to[k]!;
        if (nav.by[k] !== BY.walk || nav.part[b]) continue;
        nav.part[b] = part;
        queue[many++] = b;
      }
    }
  }
}

/** Which places each square of the grid holds: those of square k are at[first[k]] to at[first[k + 1]]. */
interface Squares {
  first: Int32Array;
  at: Int32Array;
}

function bySquare(square: ArrayLike<number>, squares: number): Squares {
  const first = new Int32Array(squares + 1);
  const at = new Int32Array(square.length);
  for (let i = 0; i < square.length; i++) first[square[i]! + 1]!++;
  for (let k = 0; k < squares; k++) first[k + 1]! += first[k]!;
  const next = first.slice();
  for (let i = 0; i < square.length; i++) at[next[square[i]!]!++] = i;
  return { first, at };
}

const isPit = (s: Surface): boolean => s.kind === 'basin' || s.kind === 'pool' || s.kind === 'chasm';
const insideCar = (floor: readonly XZ[], x: number, z: number): boolean => inside(floor, x, z);

// Going by it.

/** What a search works with, used again by the next: `seen` says which search a place was last touched by. */
let size = 0;
let far = new Float32Array(0);
let came = new Int32Array(0);
let cameBy = new Uint8Array(0);
let seen = new Int32Array(0);
let done = new Int32Array(0);
let run = 0;
let heapKey = new Float32Array(1024);
let heapOf = new Int32Array(1024);
let heap = 0; // how many are in it

function ready(n: number): void {
  if (size < n) {
    size = n;
    far = new Float32Array(n);
    came = new Int32Array(n);
    cameBy = new Uint8Array(n);
    seen = new Int32Array(n);
    done = new Int32Array(n);
    run = 0;
  }
  run++;
  heap = 0;
}

function push(key: number, n: number): void {
  if (heap === heapKey.length) {
    const [keys, of] = [new Float32Array(heap * 2), new Int32Array(heap * 2)];
    keys.set(heapKey);
    of.set(heapOf);
    heapKey = keys;
    heapOf = of;
  }
  let i = heap++;
  while (i > 0) {
    const up = (i - 1) >> 1;
    if (heapKey[up]! <= key) break;
    heapKey[i] = heapKey[up]!;
    heapOf[i] = heapOf[up]!;
    i = up;
  }
  heapKey[i] = key;
  heapOf[i] = n;
}

function pop(): number {
  const top = heapOf[0]!;
  const key = heapKey[--heap]!;
  const n = heapOf[heap]!;
  let i = 0;
  for (;;) {
    let k = 2 * i + 1;
    if (k >= heap) break;
    if (k + 1 < heap && heapKey[k + 1]! < heapKey[k]!) k++;
    if (heapKey[k]! >= key) break;
    heapKey[i] = heapKey[k]!;
    heapOf[i] = heapOf[k]!;
    i = k;
  }
  heapKey[i] = key;
  heapOf[i] = n;
  return top;
}

/** The lengths from a place to every other, by the links in `by`; Infinity where none leads. */
function spread(nav: Nav, from: number, by: number): Float32Array {
  const out = new Float32Array(nav.n).fill(Infinity);
  ready(nav.n);
  out[from] = 0;
  push(0, from);
  while (heap) {
    const key = heapKey[0]!;
    const a = pop();
    if (key > out[a]!) continue;
    for (let k = nav.start[a]!; k < nav.start[a + 1]!; k++) {
      if (!(nav.by[k]! & by)) continue;
      const b = nav.to[k]!;
      const g = Math.fround(key + nav.cost[k]!);
      if (g < out[b]!) {
        out[b] = g;
        push(g, b);
      }
    }
  }
  return out;
}

/**
 * Places far from one another. Their lengths bound every other: two places lie at least as far apart as their lengths from one landmark differ. That holds only for links that go both ways, and a drop
 * does not; but what is asked is a guess that leads, and a way found round a drop is a good way.
 */
function landmarks(nav: Nav): Float32Array[] {
  if (!nav.n) return [];
  const out: Float32Array[] = [];
  const least = new Float32Array(nav.n).fill(Infinity);
  let from = 0;
  for (let i = 0; i < 5; i++) {
    const m = spread(nav, from, BY.all & ~BY.drop);
    if (i > 0) out.push(m); // (the first is only to find the first of them)
    else least.fill(Infinity);
    let best = -1;
    for (let k = 0; k < nav.n; k++) {
      if (!Number.isFinite(m[k]!)) continue;
      least[k] = i === 0 ? m[k]! : Math.min(i === 1 ? Infinity : least[k]!, m[k]!);
      if (best < 0 || least[k]! > least[best]!) best = k;
    }
    if (best < 0) break;
    from = best;
  }
  return out;
}

/** The place of the net nearest to a point, on the floor it stands on; -1 where there is none within `reach` metres. */
export function nodeAt(nav: Nav, x: number, y: number, z: number, reach = 3): number {
  const [ci, cj] = [Math.floor((x - nav.x0) / G), Math.floor((z - nav.z0) / G)];
  let [best, off] = [-1, Infinity];
  for (let ring = 0; ring * G <= reach; ring++) {
    if (best >= 0 && (ring - 1) * G > off) break;
    for (let i = ci - ring; i <= ci + ring; i++) {
      if (i < 0 || i >= nav.nx) continue;
      const edge = Math.abs(i - ci) === ring;
      for (let j = cj - ring; j <= cj + ring; j += edge || ring === 0 ? 1 : 2 * ring) {
        if (j < 0 || j >= nav.nz) continue;
        const k = i * nav.nz + j;
        for (let q = nav.first[k]!; q < nav.first[k + 1]!; q++) {
          const n = nav.at[q]!;
          const dy = nav.y[n]! - y;
          if (dy > 1 || dy < -2.5) continue; // (one in the air, as one who falls, is over the floor beneath them)
          const o = Math.hypot(nav.x[n]! - x, nav.z[n]! - z) + Math.abs(dy) * 2;
          if (o < off) [best, off] = [n, o];
        }
      }
    }
  }
  return best;
}

export interface Going {
  by?: number; // the links one may use (BY): a foe's unless said
  r?: number; // half one's breadth: one keeps to places with room for it where there are any
  shut?: (way: number) => boolean; // whether a way's door is shut to one
  most?: number; // metres after which it is given up
}

/** The places of the net from one to another by the shortest way; null where none leads. */
export function nodesTo(nav: Nav, from: number, to: number, { by = BY.walk, r = CHAMBER.body.r, shut, most = Infinity }: Going = {}): { n: number; by: number }[] | null {
  if (from < 0 || to < 0 || (by === BY.walk && nav.part[from] !== nav.part[to])) return null;
  ready(nav.n);
  const [tx, ty, tz] = [nav.x[to]!, nav.y[to]!, nav.z[to]!];
  const guess = (n: number): number => {
    let g = Math.hypot(nav.x[n]! - tx, nav.y[n]! - ty, nav.z[n]! - tz);
    for (const m of nav.marks) {
      const d = Math.abs(m[n]! - m[to]!);
      if (d > g && d < Infinity) g = d;
    }
    return g;
  };
  far[from] = 0;
  seen[from] = run;
  came[from] = -1;
  push(guess(from), from);
  while (heap) {
    const a = pop();
    if (a === to) break;
    if (done[a] === run) continue;
    done[a] = run;
    const g0 = far[a]!;
    if (g0 > most) return null;
    for (let k = nav.start[a]!; k < nav.start[a + 1]!; k++) {
      if (!(nav.by[k]! & by)) continue;
      const b = nav.to[k]!;
      if (done[b] === run || (shut && nav.way[b]! >= 0 && shut(nav.way[b]!))) continue;
      const g = Math.fround(g0 + nav.cost[k]! + (nav.clear[b]! < r - 0.1 && r > CHAMBER.body.r ? 2 : 0));
      if (seen[b] === run && g >= far[b]!) continue;
      seen[b] = run;
      far[b] = g;
      came[b] = a;
      cameBy[b] = nav.by[k]!;
      push(g + guess(b), b);
    }
  }
  if (seen[to] !== run) return null;
  const out: { n: number; by: number }[] = [];
  for (let n = to; n >= 0; n = came[n]!) out.push({ n, by: n === from ? BY.walk : cameBy[n]! });
  return out.reverse();
}

/** Whether one can walk straight from a place of the net to another: all the way there are places under one's feet, no more than a step over the last. */
export function straight(nav: Nav, a: V3, b: V3, r: number = CHAMBER.body.r, shut?: (way: number) => boolean): boolean {
  const long = Math.hypot(b.x - a.x, b.z - a.z);
  const cuts = Math.max(1, Math.ceil(long / 0.25));
  const need = Math.min(r, 0.42);
  let y = a.y;
  for (let i = 1; i <= cuts; i++) {
    const [x, z] = [a.x + ((b.x - a.x) * i) / cuts, a.z + ((b.z - a.z) * i) / cuts];
    const k = Math.floor((x - nav.x0) / G) * nav.nz + Math.floor((z - nav.z0) / G);
    let best = -1;
    let off: number = STEP;
    for (let q = nav.first[k] ?? 0; q < (nav.first[k + 1] ?? 0); q++) {
      const n = nav.at[q]!;
      const dy = Math.abs(nav.y[n]! - y);
      if (dy <= off && nav.clear[n]! >= need && !(shut && nav.way[n]! >= 0 && shut(nav.way[n]!))) [best, off] = [n, dy];
    }
    if (best < 0) return false;
    y = nav.y[best]!;
  }
  return Math.abs(y - b.y) <= STEP;
}

/** The way from one point to another, as the fewest places one must go by; null where none leads. The first step is the first place to go to. */
export function wayTo(nav: Nav, from: V3, to: V3, going: Going = {}): NavStep[] | null {
  const [a, b] = [nodeAt(nav, from.x, from.y, from.z), nodeAt(nav, to.x, to.y, to.z)];
  const nodes = nodesTo(nav, a, b, going);
  if (!nodes) return null;
  const step = (q: { n: number; by: number }): NavStep => ({ x: nav.x[q.n]!, y: nav.y[q.n]!, z: nav.z[q.n]!, by: NAMES[q.by]!, ...(nav.way[q.n]! >= 0 && { way: nav.way[q.n]! }) });
  const all = nodes.map(step);
  const out: NavStep[] = [];
  let here: V3 = from;
  let i = 0;
  while (i < all.length) {
    let j = i;
    if (all[i]!.by === 'walk') { // the farthest that is seen straight, found by doubling
      for (let by = 1; ; by = Math.min(by * 2, 64)) {
        const next = j + by;
        if (next < all.length && !all.slice(i, next + 1).some((s) => s.by !== 'walk') && straight(nav, here, all[next]!, going.r, going.shut)) {
          j = next;
          continue;
        }
        if (by === 1) break;
        by = 0.5;
      }
    }
    out.push(all[j]!);
    here = all[j]!;
    i = j + 1;
  }
  return out;
}

/** Which places can be come to from one, by the links in `by`; `back`, from which it can be come to. `shut` as above. */
export function reached(nav: Nav, from: readonly number[], by: number, o: { back?: boolean; shut?: (way: number, a: number, b: number) => boolean } = {}): Uint8Array {
  const out = new Uint8Array(nav.n);
  let [start, to, kinds] = [nav.start, nav.to, nav.by];
  if (o.back) {
    start = new Int32Array(nav.n + 1);
    to = new Int32Array(nav.to.length);
    kinds = new Uint8Array(nav.to.length);
    for (let k = 0; k < nav.to.length; k++) start[nav.to[k]! + 1]!++;
    for (let i = 0; i < nav.n; i++) start[i + 1]! += start[i]!;
    const fill = start.slice();
    for (let a = 0; a < nav.n; a++) for (let k = nav.start[a]!; k < nav.start[a + 1]!; k++) {
      const q = fill[nav.to[k]!]!++;
      to[q] = a;
      kinds[q] = nav.by[k]!;
    }
  }
  const queue = from.filter((m) => m >= 0);
  for (const n of queue) out[n] = 1;
  for (let a = queue.pop(); a !== undefined; a = queue.pop()) {
    for (let k = start[a]!; k < start[a + 1]!; k++) {
      const b = to[k]!;
      if (out[b] || !(kinds[k]! & by)) continue;
      const w = nav.way[b]! >= 0 ? nav.way[b]! : nav.way[a]!;
      if (o.shut && w >= 0 && (o.back ? o.shut(w, b, a) : o.shut(w, a, b))) continue;
      out[b] = 1;
      queue.push(b);
    }
  }
  return out;
}

export const navPoint = (nav: Nav, n: number): V3 => ({ x: nav.x[n]!, y: nav.y[n]!, z: nav.z[n]! });

