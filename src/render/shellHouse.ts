/**
 * The roofs of a house-kit dungeon's rooms (2026-11-29): each room its own form from its house's list (data/dungeonShells.ts),
 * its ridge along or across it, an attic storey of its own height under it (so a house's rooms stand at heights of their own,
 * with windows in that storey too), a ridge board, a chimney on some, and over its entrance room the house's steeple, cupola
 * or belfry. Pure geometry (render/shellRoofs.ts the shapes; render/shellFacade.ts the windows).
 */

import { hash2 } from '../core/rng';
import type { HouseShell, RoofForm } from '../data/dungeonShells';
import { DUNGEON } from '../data/tuning';
import { floorRange, roomAt, type DungeonLayout, type RoomLayout } from '../world/dungeonKit';

import { DIRS } from '../world/worldMap';
import { box } from './meshKit';
import { scaleRgb } from './palette';
import type { ShellPiece } from './dungeonShell';
import { windowAt, windowSlots, type WallFrame } from './shellFacade';
import { PITCH, pyramid, roofHeightAt, roofPieces, twoSided, type RoofSpot } from './shellRoofs';

const OVER = 0.7; // the eaves' reach past a wall that has outside beyond it
const top = (r: RoomLayout): number => floorRange(r)[1] + DUNGEON.height;

/** A room's own roll, 0..1, by its dungeon and place and what is rolled for. */
const roll = (seed: number, r: RoomLayout, k: number): number => hash2(seed + r.i * 31, r.j * 17 + k, 59 + k);

/** The attic storey a room has under its roof: none for some, its house's span for the rest; the entrance room the highest. */
function storeyOf(look: HouseShell, r: RoomLayout, seed: number, entrance: boolean): number {
  const [lo, hi] = look.storey;
  if (hi <= 0) return 0;
  if (entrance) return hi;
  if (roll(seed, r, 1) < 0.3) return lo;
  return lo + (hi - lo) * roll(seed, r, 2);
}

/** A room's roof as it is planned: where it stands, its form and its rise, over an attic `storey` high. */
export interface RoomRoof {
  spot: RoofSpot;
  form: RoofForm;
  rise: number;
  storey: number;
}

/** Whether a room of the house lies past a room's side. */
const beside = (d: DungeonLayout, r: RoomLayout) => (dx: number, dz: number): boolean => roomAt(d, r.x + dx * (r.half + DUNGEON.wall + 0.6), r.z + dz * (r.half + DUNGEON.wall + 0.6)) !== undefined;

/** A room's roof planned (2026-12-28: before any is built, so that a room's attic windows know the roofs beside them). */
export function planRoof(d: DungeonLayout, r: RoomLayout, look: HouseShell, seed: number, entrance: boolean): RoomRoof {
  const next = beside(d, r);
  const reach = (dx: number, dz: number): number => r.half + (next(dx, dz) ? DUNGEON.wall : DUNGEON.wall / 2 + OVER);
  const face = r.half + DUNGEON.wall / 2; // the walls' outer faces, from the room's middle
  const [ex, wx, ez, wz] = [reach(1, 0), reach(-1, 0), reach(0, 1), reach(0, -1)];
  const big = r.half > DUNGEON.cell;
  const axisX = DIRS[r.axis].x !== 0;
  const alongX = big || roll(seed, r, 3) < 0.6 ? axisX : !axisX; // a hall's ridge runs its length; a small room's now and then across
  const form: RoofForm = look.roofs[Math.floor(roll(seed, r, 4) * look.roofs.length)] ?? 'gable';
  const storey = storeyOf(look, r, seed, entrance);
  const y0 = top(r) + storey + 0.4;
  const [a0, a1, b0, b1] = alongX ? [-wx, ex, -wz, ez] : [-wz, ez, -wx, ex];
  const spot: RoofSpot = { x: r.x, z: r.z, alongX, a0, a1, b0, b1, y0, gable0: -face, gable1: face };
  const [pitch, most] = PITCH[form];
  const rise = Math.min(most * (big ? 1.25 : 1), ((b1 - b0) / 2) * pitch * (0.9 + 0.25 * roll(seed, r, 5)));
  return { spot, form, rise, storey };
}

/** Whether a room or its roof takes any of the heights `y0`..`y1` over the point (x, z) of the land: all that is under its roof within its walls, the roof alone under its eaves. */
function roofMeets({ spot: s, form, rise }: RoomRoof, x: number, z: number, y0: number, y1: number): boolean {
  const [a, b] = s.alongX ? [x - s.x, z - s.z] : [z - s.z, x - s.x];
  if (a < s.a0 || a > s.a1 || b < s.b0 || b > s.b1) return false;
  const roof = roofHeightAt(s, form, rise, a, b);
  return roof > y0 && (roof < y1 || Math.max(Math.abs(a), Math.abs(b)) <= s.gable1);
}

/** A room's roof, attic storey, ridge board, chimney and (over the entrance) tower. `roofs`: every room's of the house, planned. */
export function houseRoom(d: DungeonLayout, r: RoomLayout, look: HouseShell, seed: number, entrance: boolean, roofs: ReadonlyMap<RoomLayout, RoomRoof>): ShellPiece[] {
  const out: ShellPiece[] = [];
  const { spot, form, rise, storey } = roofs.get(r)!;
  const { alongX, a0, a1, b0, b1, y0 } = spot;
  const face = r.half + DUNGEON.wall / 2; // the walls' outer faces, from the room's middle
  const pieces = roofPieces(spot, form, rise);
  out.push({ texture: 'shingle', geo: twoSided(pieces.roof, look.roof) });
  const cladTex = look.clad;
  if (pieces.gables.length) out.push({ texture: cladTex, geo: twoSided(pieces.gables, scaleRgb(look.cladTint, 0.92), 2) });
  if (storey > 0.2) out.push(...attic(r, face, top(r), y0, look, seed, beside(d, r), [...roofs].filter(([q]) => q !== r).map(([, roof]) => roof)));
  const at = (a: number, b: number): [number, number] => (alongX ? [r.x + a, r.z + b] : [r.x + b, r.z + a]);
  if (pieces.ridge) {
    const [ra0, ra1, rb, ry] = pieces.ridge;
    if (ra1 - ra0 > 0.5) {
      const [cx, cz] = at((ra0 + ra1) / 2, rb);
      out.push({ texture: 'wood+', geo: alongX ? box(ra1 - ra0 + 0.3, 0.22, 0.34, cx, ry + 0.06, cz, scaleRgb(look.roof, 0.7)) : box(0.34, 0.22, ra1 - ra0 + 0.3, cx, ry + 0.06, cz, scaleRgb(look.roof, 0.7)) });
    }
  }
  if (!entrance && roll(seed, r, 6) < look.chimneys) {
    const along = a0 + (a1 - a0) * (roll(seed, r, 7) < 0.5 ? 0.24 : 0.76);
    const across = (b0 + b1) / 2 + (roll(seed, r, 8) < 0.5 ? -1 : 1) * Math.min(1.6, (b1 - b0) * 0.12);
    const foot = roofHeightAt(spot, form, rise, along, across) - 0.8;
    const head = y0 + rise + 1.3 + roll(seed, r, 9) * 1.2;
    const [cx, cz] = at(along, across);
    out.push({ texture: 'brick', geo: box(1.15, head - foot, 1.15, cx, (head + foot) / 2, cz, [0.62, 0.5, 0.44], 1) });
    out.push({ texture: 'hewn+', geo: box(1.45, 0.22, 1.45, cx, head + 0.11, cz, [0.46, 0.46, 0.46]) });
  }
  if (entrance && look.tower) out.push(...tower(look, r, spot, form, rise, seed));
  return out;
}

/** The places along an attic's window, from its middle, where what may stand before it is looked for, every hand's breadth: over its frame and its sill, and over its shutters. */
const places = (half: number): number[] => Array.from({ length: Math.round(half * 20) + 1 }, (_, k) => k * 0.1 - half);
const FRAMED = places(0.75);
const SHUTTERED = places(1.4);

/** An attic storey's walls over a room's own, `face` out from its middle, from the walls' top to its roof's eaves; windows on the sides with outside beyond, but where a lower roof beside it runs up before one (`others`; 2026-12-28). */
function attic(r: RoomLayout, face: number, from: number, to: number, look: HouseShell, seed: number, next: (dx: number, dz: number) => boolean, others: readonly RoomRoof[]): ShellPiece[] {
  const out: ShellPiece[] = [];
  const cladTex = look.clad;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const alongX = dz !== 0;
    const fixed = alongX ? r.z + dz * face : r.x + dx * face;
    const [m0, m1] = alongX ? [r.x - face, r.x + face] : [r.z - face, r.z + face];
    const at = (a: number, y: number): number[] => (alongX ? [a, y, fixed] : [fixed, y, a]);
    out.push({ texture: cladTex, geo: twoSided([...at(m0, from), ...at(m1, from), ...at(m1, to), ...at(m0, from), ...at(m1, to), ...at(m0, to)], look.cladTint, 2) });
    if (next(dx, dz) || to - from < 1.6) continue;
    const f: WallFrame = { alongX, face: fixed, sign: alongX ? dz : dx, a0: m0, a1: m1, y0: from, y1: to };
    const y = from + Math.min(1.25, (to - from) / 2);
    const h = Math.min(1.2, to - from - 0.6);
    const covered = (a: number, across: readonly number[]): boolean => across.some((da) => [0.1, 0.3, 0.5, 0.7].some((o) => {
      const [x, z] = alongX ? [a + da, fixed + dz * o] : [fixed + dx * o, a + da];
      return others.some((q) => roofMeets(q, x, z, y - h / 2 - 0.25, y + h / 2 + 0.2));
    }));
    for (const a of windowSlots(m0, m1, 2.2, 4.2)) {
      if (!covered(a, FRAMED) && hash2(seed, Math.round(a * 5), 401) < look.windows) windowAt(f, a, y, 0.9, h, look, seed, out, 0.02, !covered(a, SHUTTERED));
    }
  }
  return out;
}

/** The house's tower over its entrance room's end: a steeple's tower and spire, a cupola on the ridge, or a small belfry. */
function tower(look: HouseShell, r: RoomLayout, spot: RoofSpot, form: RoofForm, rise: number, seed: number): ShellPiece[] {
  const out: ShellPiece[] = [];
  const { alongX, a0, a1 } = spot;
  const ridge = spot.y0 + rise;
  const entry = DIRS[r.entry];
  const towardEntry = alongX ? entry.x : entry.z; // which end of the ridge is the entrance's
  const kind = look.tower!;
  const w = kind === 'steeple' ? 4.6 : kind === 'cupola' ? 3.2 : 2.4;
  const along = kind === 'cupola' ? (a0 + a1) / 2 : towardEntry >= 0 ? a1 - w / 2 - 1.2 : a0 + w / 2 + 1.2;
  const [cx, cz] = alongX ? [r.x + along, r.z] : [r.x, r.z + along];
  const under = Math.min(...[-1, 1].flatMap((i) => [-1, 1].map((j) => roofHeightAt(spot, form, rise, along + (i * w) / 2, (j * w) / 2)))); // the roof at its lowest corner
  const foot = Math.min(ridge - (kind === 'steeple' ? 4 : 1.6), under - 0.3); // (2026-12-22: over a hipped end the slope is far below the ridge, and a belfry stood on the air)
  const head = ridge + (kind === 'steeple' ? 6.5 : kind === 'cupola' ? 2.6 : 2.2);
  const wall = kind === 'steeple' ? look.cladTint : look.trim;
  out.push({ texture: kind === 'steeple' ? (look.clad) : 'boards', geo: box(w, head - foot, w, cx, (head + foot) / 2, cz, wall, 1) });
  const louvre = Math.min(1.8, (head - foot) * 0.4);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const f: WallFrame = { alongX: dz !== 0, face: dz !== 0 ? cz + (dz * w) / 2 : cx + (dx * w) / 2, sign: dz !== 0 ? dz : dx, a0: 0, a1: 0, y0: foot, y1: head };
    windowAt(f, dz !== 0 ? cx : cz, head - louvre / 2 - 0.5, w * 0.36, louvre, { ...look, boarded: 0, shutters: 0, lit: kind === 'cupola' ? 0.5 : 0 }, seed + 3, out, 0.02);
  }
  out.push({ texture: 'wood+', geo: box(w + 0.5, 0.3, w + 0.5, cx, head + 0.15, cz, scaleRgb(look.trim, 0.85)) });
  const cap = kind === 'steeple' ? 11 : kind === 'cupola' ? 2.4 : 1.8;
  out.push({ texture: 'shingle', geo: twoSided(pyramid(cx, head + 0.3, cz, w + (kind === 'steeple' ? 0 : 0.6), cap), scaleRgb(look.roof, 0.9)) });
  return out;
}

