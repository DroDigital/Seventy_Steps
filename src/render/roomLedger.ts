/**
 * What stands in a dungeon's room already, for whatever is laid in it next (2026-12-22; reported: "windows are clipping into furniture and
 * doorway"). A room is dressed in layers: what its own builder builds into it by its tale (render/lore), a boss hall's lore, the kit's
 * furniture along the walls, the litter at their feet. Each kept off the doorways, the torches and the set's pieces, and none knew of the
 * others: a chest stood through a row of pigeonholes, a case of books hid a portrait and came out through its frame. Now the room's own
 * things are laid first and written down here, and what comes after is laid only where it meets none of them. A thing is written down by
 * its faces, cell by cell; what only dresses the wall itself (panelling, plaster, a string course: nothing further out than a case's back
 * stands, `BACK`) is no hindrance, but what hangs there to be seen (a picture, a window) is not to be stood before. Render only.
 */

import type * as THREE from 'three';
import { DUNGEON } from '../data/tuning';
import { floorRange, type RoomLayout } from '../world/dungeonKit';
import { piecesOf } from './cutAway';
import { local } from './roomWalls';

const CELL = 0.09; // metres a side
/** Metres out from a wall's face within which a thing is the wall's own dressing: a case's back stands clear of it (kitItems.ts). */
const BACK = 0.195;
/** Metres over the floor below which what lies there is trodden or stood on. */
const LOW = 0.12;
/** What hangs on a wall to be seen: its foot at least this high, this much of it at least each way, and no wider than a wall's run of panelling. */
const HUNG = { foot: 0.95, head: 4.6, least: 0.16, most: 4.2 } as const;

type Vec = readonly [number, number, number];
/** A piece that may hang on a wall: its box, and the height of its room's floor. */
export interface Piece { box: [number, number, number, number, number, number]; floor: number }
interface Face { side: number; s0: number; s1: number; y0: number; y1: number }

/** Marks a geometry as soft: a strip of paper, a weed, a web, a crust that grows on the wall. The wall's own relief may stand before it, and what is laid next need not keep off it as it would off a picture. */
export function soft(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const of = g.index ? g.toNonIndexed() : g; // (the kits take a geometry's index out as they stand it, and all but its attributes with it)
  of.userData.soft = true;
  return of;
}

/** Every triangle of `g` walked over, a point at least every `step` metres of it (one smaller than that is one point); `wanted` says of a triangle's box whether to walk it at all. */
export function eachPoint(g: THREE.BufferGeometry, step: number, f: (x: number, y: number, z: number) => void, wanted?: (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => boolean): void {
  const [p, idx] = [g.getAttribute('position').array, g.index?.array];
  const n = Math.floor((idx ? idx.length : p.length / 3) / 3);
  for (let t = 0; t < n; t++) {
    let [a, b, c] = idx ? [idx[t * 3]! * 3, idx[t * 3 + 1]! * 3, idx[t * 3 + 2]! * 3] : [t * 9, t * 9 + 3, t * 9 + 6];
    if (wanted && !wanted(Math.min(p[a]!, p[b]!, p[c]!), Math.min(p[a + 1]!, p[b + 1]!, p[c + 1]!), Math.min(p[a + 2]!, p[b + 2]!, p[c + 2]!), Math.max(p[a]!, p[b]!, p[c]!), Math.max(p[a + 1]!, p[b + 1]!, p[c + 1]!), Math.max(p[a + 2]!, p[b + 2]!, p[c + 2]!))) continue;
    const [ab, bc, ca] = [gap2(p, a, b), gap2(p, b, c), gap2(p, c, a)];
    if (Math.max(ab, bc, ca) < step * step) { f((p[a]! + p[b]! + p[c]!) / 3, (p[a + 1]! + p[b + 1]! + p[c + 1]!) / 3, (p[a + 2]! + p[b + 2]! + p[c + 2]!) / 3); continue; }
    if (bc >= ab && bc >= ca) [a, b, c] = [b, c, a]; // its longest side first
    else if (ca >= ab && ca >= bc) [a, b, c] = [c, a, b];
    const len2 = Math.max(ab, bc, ca, 1e-12);
    const [ax, ay, az] = [p[a]!, p[a + 1]!, p[a + 2]!];
    const [bx, by, bz] = [p[b]! - ax, p[b + 1]! - ay, p[b + 2]! - az];
    const [cx, cy, cz] = [p[c]! - ax, p[c + 1]! - ay, p[c + 2]! - az];
    const foot = Math.min(1, Math.max(0, (cx * bx + cy * by + cz * bz) / len2)); // where along it the third corner stands
    const along = Math.max(1, Math.ceil(Math.sqrt(len2) / step));
    const [hx, hy, hz] = [cx - bx * foot, cy - by * foot, cz - bz * foot];
    const high = Math.sqrt(hx * hx + hy * hy + hz * hz);
    for (let i = 0; i <= along; i++) {
      const k = i / along;
      const h = k <= foot ? (foot > 0 ? k / foot : 1) : foot < 1 ? (1 - k) / (1 - foot) : 1;
      const across = Math.max(1, Math.ceil((high * h) / step));
      for (let j = 0; j <= across; j++) {
        const m = (h * j) / across;
        f(ax + bx * k + hx * m, ay + by * k + hy * m, az + bz * k + hz * m);
      }
    }
  }
}

/** The square of the way between two corners of an array of points. */
const gap2 = (p: ArrayLike<number>, a: number, b: number): number => (p[a]! - p[b]!) ** 2 + (p[a + 1]! - p[b + 1]!) ** 2 + (p[a + 2]! - p[b + 2]!) ** 2;

export class RoomLedger {
  private readonly cells = new Set<number>();
  private readonly feet = new Set<number>(); // the floor under what stands on it
  private readonly hung: Face[] = [];
  /** Every piece laid higher than a chair's seat, but what is `soft` (a strip of paper, a weed, a web: the wall is seen through and behind it): what a wall's own relief may have to give way to (reliefWay.ts). */
  readonly pieces: Piece[] = [];
  private readonly face: number; // metres from the room's middle to its walls' faces
  private readonly turn: readonly [uu: number, uv: number]; // the room's frame, `local`'s: u = dx·uu − dz·uv, v = dx·uv + dz·uu

  constructor(private readonly r: RoomLayout) {
    this.face = r.half - DUNGEON.wall / 2;
    const [u, v] = local(r, { x: r.x + 1, z: r.z });
    this.turn = [u, v];
  }

  /** The cell a point of the world is in, or -1 where it is only the wall's own dressing (read at a million points as a dungeon is built: no array or object made). */
  private cellAt(x: number, y: number, z: number): number {
    const [uu, uv] = this.turn;
    const [dx, dz] = [x - this.r.x, z - this.r.z];
    const u = dx * uu - dz * uv;
    const v = dx * uv + dz * uu;
    return this.face - Math.max(Math.abs(u), Math.abs(v)) > BACK ? this.key(u, y, v) : -1;
  }

  private key(u: number, y: number, v: number): number {
    return Math.round((u + 40) / CELL) + Math.round((v + 40) / CELL) * 1024 + Math.round((y - this.r.level + 14) / CELL) * 1048576;
  }

  /** How far out from the nearest wall's face a point of the room is, which wall, and where along it. */
  private wall(u: number, v: number): { side: number; out: number; s: number } {
    const sideways = Math.abs(u) >= Math.abs(v);
    return { side: sideways ? (u > 0 ? 0 : 1) : v > 0 ? 2 : 3, out: this.face - (sideways ? Math.abs(u) : Math.abs(v)), s: sideways ? v : u };
  }

  /** The height of the floor under a point: a stair's, as the slope its steps are cut in runs. */
  private floorUnder(x: number, z: number): number {
    const { def, level, half } = this.r;
    if (def.kind !== 'stair') return level;
    const [lo, hi] = floorRange(this.r);
    const t = Math.min(1, Math.max(0, (local(this.r, { x, z })[1] + half) / (2 * half)));
    return (def.rise ?? 0) >= 0 ? lo + (hi - lo) * t : hi + (lo - hi) * t;
  }

  /** Whether a box is where furniture could meet it: in the room, higher than what is trodden and lower than its roof, and not all of it the wall's own dressing. */
  private readonly inReach = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): boolean => {
    const [f, { x, z, level }] = [this.face - BACK, this.r];
    return y1 > level + LOW && y0 < level + DUNGEON.height && x0 < x + f && x1 > x - f && z0 < z + f && z1 > z - f;
  };

  /** Writes down what is laid (geometry in the world's frame); `stands`: it stands on the floor, and nothing is strewn under it. */
  add(geos: readonly THREE.BufferGeometry[], stands = false): void {
    const standing = this.r.def.kind === 'hall'; // (furniture stands in halls alone)
    for (const g of geos) {
      if (standing) eachPoint(g, CELL * 0.8, (x, y, z) => {
        if (y <= this.r.level + LOW) {
          if (!stands) return;
          const [u, v] = local(this.r, { x, z });
          this.feet.add(this.key(u, this.r.level, v));
          return;
        }
        const cell = this.cellAt(x, y, z);
        if (cell >= 0) this.cells.add(cell);
      }, stands ? undefined : this.inReach);
      if (g.userData.soft || g.userData.onTop) continue; // (nor does what stands on a wall's top hang on its face: ruinWay.ts)
      for (const { min, max } of piecesOf(g)) {
        const floor = this.floorUnder((min[0] + max[0]) / 2, (min[2] + max[2]) / 2);
        if (min[1] > floor + 0.3) this.pieces.push({ box: [...min, ...max], floor });
        if (standing) this.hang(min, max);
      }
    }
  }

  private hang(min: Vec, max: Vec): void {
    const f = this.elevation(min, max);
    if (!f || f.y0 < this.r.level + HUNG.foot || f.y0 > this.r.level + HUNG.head) return;
    const [w, h] = [f.s1 - f.s0, f.y1 - f.y0];
    if (Math.min(w, h) >= HUNG.least && w <= HUNG.most) this.hung.push(f);
  }

  /** A box by a wall as it is seen on it, or null where it is not by one. */
  private elevation(min: Vec, max: Vec): Face | null {
    const [a, b] = [local(this.r, { x: min[0], z: min[2] }), local(this.r, { x: max[0], z: max[2] })];
    const [u, v] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const { side } = this.wall(u, v);
    const [deep, wide] = side < 2 ? [0, 1] : [1, 0];
    const sign = side % 2 ? -1 : 1;
    if (this.face - Math.max(a[deep]! * sign, b[deep]! * sign) > 0.5) return null; // out in the room
    return { side, s0: Math.min(a[wide]!, b[wide]!), s1: Math.max(a[wide]!, b[wide]!), y0: min[1], y1: max[1] };
  }

  /** Whether a small thing lying on the floor (made in the room's own frame, wakingAKit.ts) would lie under what stands there, or through it. */
  under(g: THREE.BufferGeometry): boolean {
    if (!this.feet.size) return false;
    let met = false;
    eachPoint(g, CELL * 0.8, (u, _y, v) => { met ||= this.feet.has(this.key(u, this.r.level, v)); });
    return met;
  }

  /** Whether a thing (its geometries, in the world's frame) would stand in what is written here, or before what hangs on the wall behind it (which is not asked of what `grows` over the wall: a root, a weed). */
  meets(geos: readonly THREE.BufferGeometry[], grows = false): boolean {
    if (!this.cells.size && !this.hung.length) return false;
    for (const g of geos) {
      let met = false;
      eachPoint(g, CELL * 0.8, (x, y, z) => {
        if (met || y < this.r.level + LOW) return;
        met = this.cells.has(this.cellAt(x, y, z));
      }, this.inReach);
      if (met) return true;
      if (grows || !this.hung.length) continue;
      g.computeBoundingBox();
      const { min, max } = g.boundingBox!;
      const f = this.elevation([min.x, min.y, min.z], [max.x, max.y, max.z]);
      if (f && this.hung.some((h) => h.side === f.side && Math.min(h.s1, f.s1) - Math.max(h.s0, f.s0) > 0.03 && Math.min(h.y1, f.y1) - Math.max(h.y0, f.y0) > 0.05)) return true;
    }
    return false;
  }
}
