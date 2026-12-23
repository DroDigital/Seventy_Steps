/**
 * What is built into one room and no other (2026-12-12; render/lore/rooms*.ts, by 'dungeon/room'): a builder is handed the room and
 * puts geometry into the room's groups (the kit's stone, timber, relief on a wall or a beam, cloth, glow, glow as relief, the faint
 * light) and lights where it wants them. Its geometry is in the world's frame (`at(u, v)` gives a point of the room: `u` metres to the
 * right of the way through it, `v` along it from its centre), stands on `floor`, under `top`. Nothing here has a collider: it is for
 * what hangs, floats, is carved or painted, or lies flat; a thing a body bumps into is a piece of the room's set. What moves of itself
 * is made with `moving` (render/motion.ts). Render only.
 */

import { DUNGEON_GREEBLES } from '../data/dungeonGreebles';
import { greeble } from './dungeonGreeble';
import type * as THREE from 'three';
import { isWash, settleWash } from './wallWash';
import { clearOfDoors, roomPassages } from './doorClear';
import type { XZ } from '../core/geom';
import { createRng, hash2, type Rng } from '../core/rng';
import { HALL_LORE } from '../data/hallLore';
import type { DungeonKit } from '../data/kits';
import { DUNGEON, type LightKind } from '../data/tuning';
import { floorRange, roomPoint, type DungeonLayout, type RoomLayout } from '../world/dungeonKit';
import type { Dressed } from './dungeonDressing';
import { dressGroups, type Spot } from './hallLore';
import type { HallOut } from './hallWalls';
import { ROOM_OWN } from './lore/index';
import type { Rgb } from './palette';
import type { LightSpot } from './worldLights';

export interface RoomCtx {
  d: DungeonLayout;
  r: RoomLayout;
  kit: DungeonKit;
  c: Rgb; // the room's stone
  glow: Rgb; // its own light: a boss hall's (data/hallLore.ts), else a warm one
  floor: number; // the height of its floor (its upper level, where it has two)
  top: number; // the underside of its roof (an open room: the height a roof would be at)
  open: boolean; // open to the sky
  half: number; // metres from its centre to each wall
  rng: Rng;
  avoid: readonly Spot[]; // its torches and its set's pieces: stand clear of them
  out: HallOut; // where the geometry goes: wall, wood, beam, trim, glow, cloth, shine, faint
  /** A point of the room: `u` metres to the right of the way through it, `v` along it from its centre (the far wall is at +half, the way in at -half). */
  at(u: number, v: number): XZ;
  /** A light at a point of the world (a flame's kind has its pixel flame: render/worldLights.ts). */
  light(kind: LightKind, x: number, y: number, z: number, o?: Partial<Omit<LightSpot, 'x' | 'y' | 'z' | 'kind'>>): void;
}

export type RoomOwnFn = (x: RoomCtx) => void;

type Origin = { x: number; z: number };
const WARM: Rgb = [0.86, 0.62, 0.34];

/** The room's own built things, if it has any. */
export function roomOwn(d: DungeonLayout, r: RoomLayout, kit: DungeonKit, c: Rgb, at: Origin, avoid: readonly Spot[]): Dressed[] {
  const fn = ROOM_OWN[`${d.def.id}/${r.def.id}`];
  if (!fn && !DUNGEON_GREEBLES[d.def.id]) return [];
  const out: HallOut = { wall: [], wood: [], beam: [], polishedWood: [], trim: [], glow: [], cloth: [], paper: [], wash: [], shine: [], faint: [] };
  const lit: Dressed[] = [];
  const floor = floorRange(r)[1];
  const lore = r.def.boss ? HALL_LORE[r.def.boss[0]!] : undefined;
  const x: RoomCtx = {
    d, r, kit, c, glow: lore?.glow ?? WARM, floor, top: floor + DUNGEON.height - 0.05, open: kit.roof === 'open', half: r.half, avoid, out,
    rng: createRng((hash2(Math.round(r.x), Math.round(r.z), 1212) * 4294967296) >>> 0),
    at: (u, v) => roomPoint(r, u, v),
    light: (kind, x, y, z, o = {}) => void lit.push({ kind: 'glow', kit, light: { x, y, z, kind, ...o } }),
  };
  fn?.(x);
  greeble(x, !!fn); // (2026-12-14: what lies at its walls' feet and grows there, by its dungeon's tale)
  const washes = (Object.values(out) as THREE.BufferGeometry[][]).flatMap((list) => list.filter(isWash)); // (2026-12-14: a stain takes the room's stone at its rim, render/wallWash.ts...
  for (const key of Object.keys(out) as (keyof HallOut)[]) out[key] = out[key].filter((g) => !isWash(g));
  out.wash = washes.map((g) => settleWash(g, c)); // ...and is drawn in the wall's own texture, whatever the room's stonework is of: in any other its rim shows (2026-12-23)
  const passages = roomPassages(d, r); // (2026-12-15: nothing it lays stands in a doorway's or a window's way; render/doorClear.ts)
  for (const [key, list] of Object.entries(out) as [keyof HallOut, THREE.BufferGeometry[]][]) out[key] = list.flatMap((g) => clearOfDoors(g, passages) ?? []);
  return [...dressGroups(out, kit, at), ...lit];
}
