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
import { eachPoint, type Box6 } from './surfacePoints';

const CELL = 0.09; // metres a side
const STEP = CELL * 0.8; // and between the points a thing's faces are read at
/** Metres out from a wall's face within which a thing is the wall's own dressing: a case's back stands clear of it (kitItems.ts). */
const BACK = 0.195;
/** Metres over the floor below which what lies there is trodden or stood on. */
const LOW = 0.12;
/** Metres over the floor above which nothing is written down. */
const ROOF = DUNGEON.height + 2;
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

/** The cells of a room, `high` of them up from its floor, each marked or not: a bit apiece, for they are marked and asked by the million as a dungeon is built. */
class Cells {
  private readonly from: number;
  private readonly wide: number;
  private readonly bits: Uint32Array;
  any = false;

  constructor(half: number, private readonly high: number) {
    this.from = Math.round((40 - half) / CELL);
    this.wide = Math.round((40 + half) / CELL) - this.from + 1;
    this.bits = new Uint32Array(Math.ceil((this.wide * this.wide * high) / 32));
  }

  /** The cell at (u, v) of the room and `y` metres over its floor, or -1 outside. */
  at(u: number, v: number, y: number): number {
    const [i, j, k] = [Math.round((u + 40) / CELL) - this.from, Math.round((v + 40) / CELL) - this.from, Math.round((y + 14) / CELL) - Math.round(14 / CELL)];
    return i < 0 || j < 0 || k < 0 || i >= this.wide || j >= this.wide || k >= this.high ? -1 : (k * this.wide + j) * this.wide + i;
  }

  mark(cell: number): void {
    if (cell < 0) return;
    this.bits[cell >> 5]! |= 1 << (cell & 31);
    this.any = true;
  }

  has(cell: number): boolean {
    return cell >= 0 && (this.bits[cell >> 5]! & (1 << (cell & 31))) !== 0;
  }
}

export class RoomLedger {
  private readonly cells: Cells;
  private readonly feet: Cells; // the floor under what stands on it
  private readonly hung: Face[] = [];
  /** Every piece laid higher than a chair's seat, but what is `soft` (a strip of paper, a weed, a web: the wall is seen through and behind it): what a wall's own relief may have to give way to (reliefWay.ts). */
  readonly pieces: Piece[] = [];
  private readonly face: number; // metres from the room's middle to its walls' faces
  private readonly within: Box6; // where furniture could meet a thing: in the room, higher than what is trodden and lower than its roof, and clear of the wall's own dressing
  private readonly turn: readonly [uu: number, uv: number]; // the room's frame, `local`'s: u = dx·uu − dz·uv, v = dx·uv + dz·uu

  constructor(private readonly r: RoomLayout) {
    this.face = r.half - DUNGEON.wall / 2;
    const [u, v] = local(r, { x: r.x + 1, z: r.z });
    this.turn = [u, v];
    const f = this.face - BACK;
    this.within = [r.x - f, r.level + LOW, r.z - f, r.x + f, r.level + DUNGEON.height, r.z + f];
    this.cells = new Cells(r.half, Math.ceil(ROOF / CELL));
    this.feet = new Cells(r.half, 1);
  }

  /** The cell a point of the world is in, or -1 where it is only the wall's own dressing (read at a million points as a dungeon is built: no array or object made). */
  private cellAt(x: number, y: number, z: number): number {
    const [uu, uv] = this.turn;
    const [dx, dz] = [x - this.r.x, z - this.r.z];
    const u = dx * uu - dz * uv;
    const v = dx * uv + dz * uu;
    return this.face - Math.max(Math.abs(u), Math.abs(v)) > BACK ? this.cells.at(u, v, y - this.r.level) : -1;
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

  /** Writes down what is laid (geometry in the world's frame); `stands`: it stands on the floor, and nothing is strewn under it. */
  add(geos: readonly THREE.BufferGeometry[], stands = false): void {
    const standing = this.r.def.kind === 'hall'; // (furniture stands in halls alone)
    for (const g of geos) {
      if (standing) eachPoint(g, STEP, (at, n) => {
        for (let i = 0; i < n; i += 3) {
          if (at[i + 1]! > this.r.level + LOW) this.cells.mark(this.cellAt(at[i]!, at[i + 1]!, at[i + 2]!));
          else if (stands) this.feet.mark(this.feet.at(...local(this.r, { x: at[i]!, z: at[i + 2]! }), 0));
        }
      }, stands ? undefined : this.within);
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
    if (!this.feet.any) return false;
    let met = false;
    eachPoint(g, STEP, (at, n) => {
      for (let i = 0; i < n && !met; i += 3) met = this.feet.has(this.feet.at(at[i]!, at[i + 2]!, 0));
      return met;
    });
    return met;
  }

  /** Whether a thing (its geometries, in the world's frame) would stand in what is written here, or before what hangs on the wall behind it (which is not asked of what `grows` over the wall: a root, a weed). */
  meets(geos: readonly THREE.BufferGeometry[], grows = false): boolean {
    if (!this.cells.any && !this.hung.length) return false;
    for (const g of geos) {
      let met = false;
      eachPoint(g, STEP, (at, n) => {
        for (let i = 0; i < n && !met; i += 3) met = at[i + 1]! >= this.r.level + LOW && this.cells.has(this.cellAt(at[i]!, at[i + 1]!, at[i + 2]!));
        return met;
      }, this.within);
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
