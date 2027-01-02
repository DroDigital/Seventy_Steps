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
import { isWash, stainsOf, type Stain } from './wallWash';
import { clearOfDoors, roomPassages, type Passage } from './doorClear';
import type { XZ } from '../core/geom';
import { createRng, hash2, type Rng } from '../core/rng';
import { HALL_LORE } from '../data/hallLore';
import type { DungeonKit } from '../data/kits';
import { DUNGEON, type LightKind } from '../data/tuning';
import { floorRange, roomPoint, type DungeonLayout, type RoomLayout } from '../world/dungeonKit';
import type { Dressed } from './dungeonDressing';
import { roomLook } from './dungeonLook';
import { dressGroups, type Spot } from './hallLore';
import { emptyOut, type HallOut } from './hallWalls';
import { hangLamp } from './hangLamp';
import { roomWindows } from './roomWindows';
import type { Lamp } from './lampForms';
import type { Move } from './motion';
import { ROOM_OWN } from './lore/index';
import { RoomLedger } from './roomLedger';
import { emptyRoom } from './roomLives';
import { vaultOf } from './vaults/vaultPieces';
import type { Rgb } from './palette';
import type { Niche } from './siteMeshes';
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
  raised: boolean; // its roof is a boss hall's own (2026-12-25: data/hallVaults.ts), far over `top`: nothing built up to a flat one is wanted
  half: number; // metres from its centre to each wall
  rng: Rng;
  avoid: readonly Spot[]; // its torches and its set's pieces: stand clear of them
  niches: readonly Niche[]; // where its dungeon's walls are cut (siteMeshes.ts `nicheSpots`)
  ledger: RoomLedger; // what is laid in it already, for what is laid after (2026-12-22)
  out: HallOut; // where the geometry goes: wall, wood, beam, trim, glow, cloth, shine, faint, iron, glassware, pool
  /** A point of the room: `u` metres to the right of the way through it, `v` along it from its centre (the far wall is at +half, the way in at -half). */
  at(u: number, v: number): XZ;
  /** A light at a point of the world (a flame's kind has its pixel flame: render/worldLights.ts). */
  light(kind: LightKind, x: number, y: number, z: number, o?: Partial<Omit<LightSpot, 'x' | 'y' | 'z' | 'kind'>>): void;
  /** Hangs a lamp (render/lampForms.ts) from, or stands it on, `u` and `v` of the room, `y` over its floor, its flame and its light with it, all going by `m` where it swings (in the room's frame, or that turned by `turn` about the room's middle). */
  hang(l: Lamp, at: readonly [u: number, y: number, v: number], m?: Move, turn?: number, o?: Partial<LightSpot>): void;
}

export type RoomOwnFn = (x: RoomCtx) => void;

type Origin = { x: number; z: number };
const WARM: Rgb = [0.86, 0.62, 0.34];

/** A room begun: `ledger`, where what stands in it is written down, `laid`, what its builder built into it, and `done`, which lays the litter at its walls' feet, clear of all that was, and gives what is built into it. */
export interface RoomBegun { ledger: RoomLedger; laid: readonly THREE.BufferGeometry[]; done(): Dressed[] }

/** Lays what the room's own builder builds into it, if it has one, and writes it down; what a doorway's passage takes out of it, into `lost` (2026-12-22: the first of a room's layers, so that the lore, the furniture and the litter keep off it). */
export function beginRoom(d: DungeonLayout, r: RoomLayout, kit: DungeonKit, c: Rgb, at: Origin, avoid: readonly Spot[], lost?: THREE.BufferGeometry[], niches: readonly Niche[] = []): RoomBegun {
  const fn = ROOM_OWN[`${d.def.id}/${r.def.id}`];
  const ledger = new RoomLedger(r);
  if (!fn && !DUNGEON_GREEBLES[d.def.id] && !roomLook(d, r).windows) return { ledger, laid: [], done: () => [] };
  const out = emptyOut();
  const lit: Dressed[] = [];
  const lamps: LightSpot[] = [];
  const floor = floorRange(r)[1];
  const [o, ahead] = [roomPoint(r, 0, 0), roomPoint(r, 0, 1)];
  const lore = r.def.boss ? HALL_LORE[r.def.boss[0]!] : undefined;
  const x: RoomCtx = {
    d, r, kit, c, glow: lore?.glow ?? WARM, floor, top: floor + DUNGEON.height - 0.05, open: kit.roof === 'open', raised: !!vaultOf(d, r), half: r.half, avoid, niches, ledger, out,
    rng: createRng((hash2(Math.round(r.x), Math.round(r.z), 1212) * 4294967296) >>> 0),
    at: (u, v) => roomPoint(r, u, v),
    light: (kind, x, y, z, o = {}) => void lit.push({ kind: 'glow', kit, light: { x, y, z, kind, ...o } }),
    hang: (l, p, m, turn = 0, more) => hangLamp(out, lamps, l, p, m, { x: o.x, y: floor, z: o.z, yaw: Math.atan2(ahead.x - o.x, ahead.z - o.z) + turn }, more),
  };
  emptyRoom(x);
  fn?.(x);
  const all = (): THREE.BufferGeometry[] => Object.values(out).flat().filter((g) => !isWash(g));
  const own = all();
  ledger.add(own);
  roomWindows(x); // (2026-12-31: a house's outer walls have windows, where its own builder left them bare)
  const laid = all();
  ledger.add(laid.filter((g) => !own.includes(g)));
  const done = (): Dressed[] => {
    greeble(x, !!fn); // (2026-12-14: what lies at its walls' feet and grows there, by its dungeon's tale)
    const passages = roomPassages(d, r); // (2026-12-15: nothing it lays stands in a doorway's or a window's way; render/doorClear.ts)
    const lists = Object.entries(out) as [keyof HallOut, THREE.BufferGeometry[]][];
    const stains = lists.flatMap(([, list]) => list.filter(isWash).flatMap(stainsOf)).filter((s) => !passages.some((p) => p.hidden && reaches(s, p))); // (2026-12-22: worked into the walls' own faces, render/wallStain.ts; none by a veiled doorway, whose slab would be left clean in it and give it away)
    for (const [key, list] of lists) out[key] = list.filter((g) => !isWash(g)).flatMap((g) => clearOfDoors(g, passages, lost) ?? []);
    return [...dressGroups(out, kit, at), ...lit, ...lamps.map((light) => ({ kind: 'glow' as const, kit, light })), ...(stains.length ? [{ kind: 'wall' as const, kit, stains }] : [])];
  };
  return { ledger, laid, done };
}

/** The room's own built things, if it has any, and its litter. */
export const roomOwn = (...a: Parameters<typeof beginRoom>): Dressed[] => beginRoom(...a).done();

/** Whether a stain comes to the opening of a passage. */
const reaches = (s: Stain, p: Passage): boolean => {
  const [rx, rz] = [Math.abs(s.along[0]) * s.rx, Math.abs(s.along[1]) * s.rx];
  return s.x + rx > p.min[0] && s.x - rx < p.max[0] && s.y + s.ry > p.min[1] && s.y - s.ry < p.max[1] && s.z + rz > p.min[2] && s.z - rz < p.max[2];
};
