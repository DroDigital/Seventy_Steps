/**
 * A dungeon as it is seen from outside (playtest round 13: every dungeon was a maze of bare walls standing open in a field). Its
 * kit (data/kits.ts) chooses: a mound lies under a hill of its realm's ground (2026-12-23: world/moundHill.ts is its shape and
 * what stops feet at it, hillMesh.ts draws it, hillWorks.ts its way in and its crown), and nothing of it is built here; a building
 * is a house of its town (2026-11-29: shellHouse.ts, shellFacade.ts, data/dungeonShells.ts), its rooms at ground level or above
 * roofed; ruins stand bare. Inside, a roof of beams hangs dark timbers under the boards. Pure geometry.
 */

import * as THREE from 'three';
import { houseShell } from '../data/dungeonShells';
import { roomKitId } from '../data/kits';
import { DUNGEON } from '../data/tuning';
import { floorRange, kitOfRoom, type DungeonLayout, type RoomLayout } from '../world/dungeonKit';
import type { Part } from '../world/dungeonParts';
import { bankEnds, grounded } from '../world/moundBanks';
import { DIRS } from '../world/worldMap';
import { cutAway, type CutBox } from './cutAway';
import { box } from './meshKit';
import type { Rgb } from './palette';
import { dressDoor, dressWall, stoodBefore } from './shellFacade';
import { houseRoom, planRoof, type RoomRoof } from './shellHouse';
import type { Group } from './siteMeshes';
import { vaultOf } from './vaults/vaultPieces';

export interface ShellPiece {
  texture: Group;
  geo: THREE.BufferGeometry;
  within?: true; // seen from inside: a roof's beams
}

const DARK_WOOD: Rgb = [0.42, 0.36, 0.3];
const top = (r: RoomLayout): number => floorRange(r)[1] + DUNGEON.height;

/** Dark beams across a roof of boards, under it. */
function beams(r: RoomLayout): THREE.BufferGeometry[] {
  const y = top(r) - 0.3;
  const alongX = DIRS[r.axis].x !== 0; // beams run across the axis
  const span = 2 * r.half;
  const out: THREE.BufferGeometry[] = [];
  for (let t = -r.half + 2; t <= r.half - 2; t += 3) {
    out.push(alongX ? box(0.35, 0.5, span, r.x + t, y, r.z, DARK_WOOD) : box(span, 0.5, 0.35, r.x, y, r.z + t, DARK_WOOD));
  }
  return out;
}

/** Metres into the wall before a room that what stands outside it stops. */
const BURIED = 0.06;

/** What a room is within: its floor to the middle of its ceiling, between its walls' faces and a little into them. */
export function insideOf(r: RoomLayout): CutBox {
  const half = r.half - DUNGEON.wall / 2 + BURIED;
  return { min: [r.x - half, floorRange(r)[0] - 0.02, r.z - half], max: [r.x + half, top(r) + 0.2, r.z + half] };
}

/**
 * What a dungeon wears outside, and its beams within (the hill over its mound rooms is hillMesh.ts's, its mouth hillWorks.ts's). (2026-12-22: nothing of the outside shows in a room. A room's roof, attic wall and
 * dressings run on past its walls' faces, over a room beside it as low as itself; where that one is taller, the roof stood out of its wall
 * by up to a metre, and the attic wall lay in the wall's own face and flickered there. All of it is cut away where a room is.)
 */
export function* dungeonShell(d: DungeonLayout, parts: readonly Part[]): Generator<ShellPiece, void> {
  const rooms = d.rooms.map(insideOf);
  for (const s of worn(d, parts)) {
    const geo = s.within ? s.geo : cutAway(s.geo, rooms);
    if (geo) yield geo === s.geo ? s : { ...s, geo };
  }
}

function* worn(d: DungeonLayout, parts: readonly Part[]): Generator<ShellPiece, void> {
  const seed = Math.abs(Math.round(d.origin.x * 3 + d.origin.z * 7));
  const lookOf = (r: RoomLayout) => houseShell(d.def.id, roomKitId(d.def.id, { kit: r.def.kit, sunk: floorRange(r)[0] < d.base - 1.5 }));
  const above = (r: RoomLayout): boolean => floorRange(r)[0] >= d.base - 1.5;
  const housed = (r: RoomLayout) => {
    const kit = kitOfRoom(d, r);
    return kit.shell === 'building' && kit.roof !== 'open' && above(r) ? lookOf(r) : null;
  };
  const roofs = new Map<RoomLayout, RoomRoof>(); // every room's roof is planned before the first is built
  for (const r of d.rooms) {
    const look = housed(r);
    if (look) roofs.set(r, planRoof(d, r, look, seed, roofs.size === 0));
  }
  let entrance = true; // the first house room above the ground (the entrance's, as the rooms are listed) bears the tower
  for (const r of d.rooms) {
    const kit = kitOfRoom(d, r);
    if (kit.roof === 'beams' && !vaultOf(d, r)) yield* beams(r).map((geo) => ({ texture: 'wood' as const, geo, within: true as const }));
    const look = housed(r);
    if (look) {
      yield* houseRoom(d, r, look, seed, entrance, roofs);
      entrance = false;
    }
  }
  for (const p of parts) {
    if (p.shape !== 'box' || !p.outer || p.look !== 'wall') continue;
    const r = d.rooms[p.room];
    const kit = kitOfRoom(d, r);
    if (kit.roof === 'open' || kit.shell !== 'building' || !above(r)) continue;
    const look = lookOf(r);
    if (look) yield* grounded(d, p) ? dressWall(p, bankEnds(d, parts, p), look, seed, stoodBefore(p, parts)) : dressDoor(p, look, r.level);
  }
}
