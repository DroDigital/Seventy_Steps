/**
 * A dungeon boss hall dressed as its own (round 108; data/hallLore.ts): what is built on its walls and closes its far wall
 * (hallWalls.ts) and what hangs under its roof (hallRoof.ts), each piece in its group: the kit's stone, timber, relief on a wall or a
 * beam, cloth, glow and glow as relief. Render only (round 108's floor sigils were taken out again before it was merged, asked).
 */

import * as THREE from 'three';
import { createRng, hash2 } from '../core/rng';
import { HALL_LORE } from '../data/hallLore';
import type { DungeonKit } from '../data/kits';
import type { DungeonLayout, RoomLayout } from '../world/dungeonKit';
import type { Prop } from '../world/props';
import type { Dressed } from './dungeonDressing';
import { hallRoof } from './hallRoof';
import { emptyOut, hallWalls, type HallOut } from './hallWalls';
import { mergeFlat } from './mergeFlat';
import { worldUv } from './meshKit';
import { isMoving } from './motion';
import { isTread } from './siteMaterials';
import type { Rgb } from './palette';
import { soft, type RoomLedger } from './roomLedger';
import { onTop } from './ruinWay';
import type { LightSpot } from './worldLights';

type Origin = { x: number; z: number };
/** What a room has already at a place: a torch, or (`prop`) a piece of its set; `r` metres about it are its own. */
export type Spot = { x: number; z: number; r: number; prop?: Prop };

/** A geometry with room for a texture's place, where it was made with none. */
const finish = (g: THREE.BufferGeometry): THREE.BufferGeometry => {
  if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2));
  return g;
};

/** A boss hall's lore, if it has one (by its first boss). */
export const loreOf = (r: RoomLayout) => (r.def.boss ? HALL_LORE[r.def.boss[0]] : undefined);

/** The dressing of a boss hall that has a lore of its own; `avoid` are the torches and the set's pieces, `ledger` what its own builder laid in it. */
export function hallLore(d: DungeonLayout, r: RoomLayout, kit: DungeonKit, c: Rgb, at: Origin, avoid: readonly Spot[], ledger?: RoomLedger): Dressed[] {
  const lore = loreOf(r);
  if (!lore) return [];
  const rng = createRng((hash2(Math.round(r.x), Math.round(r.z), 108) * 4294967296) >>> 0);
  const open = kit.roof === 'open';
  const out = emptyOut();
  const lights: LightSpot[] = [];
  hallWalls(d, r, lore, c, open, avoid, out, lights, ledger);
  hallRoof(r, lore, c, open, out, lights, rng);
  return [...dressGroups(out, kit, at), ...lights.map((light) => ({ kind: 'glow' as const, kit, light }))];
}

/** A room's groups of geometry merged, each kind in its kit's texture; what moves of itself (render/motion.ts) in a mesh of its own. */
export function dressGroups(out: HallOut, kit: DungeonKit, at: Origin): Dressed[] {
  const group = (kind: Dressed['kind'], geos: THREE.BufferGeometry[], own = false): Dressed[] =>
    ([undefined, 'soft', 'onTop'] as const).flatMap((mark) => { // (what is soft apart: roomLedger.ts; and what stands on a wall's top: ruinWay.ts)
      const of = geos.filter((g) => (g.userData.soft ? 'soft' : g.userData.onTop ? 'onTop' : undefined) === mark);
      return [of.filter((g) => !isMoving(g) && !isTread(g)), of.filter(isMoving), of.filter(isTread)].flatMap((gs) => {
        if (!gs.length) return [];
        const geo = own ? mergeFlat(gs.map(finish)) : worldUv(mergeFlat(gs.map(finish)), at);
        return [{ kind, kit, geo: mark === 'soft' ? soft(geo) : mark ? onTop(geo) : geo }];
      });
    });
  return [
    ...group('wall', out.wall), ...group('wood', out.wood), ...group('trim', out.trim), ...group('beam', out.beam),
    ...group('polishedWood', out.polishedWood),
    ...group('glow', out.glow), ...group('cloth', out.cloth), ...group('paper', out.paper, true), ...group('shine', out.shine), ...group('faint', out.faint),
    ...group('iron', out.iron), ...group('glassware', out.glassware),
    ...out.pool.map((geo): Dressed => ({ kind: 'pool', kit, geo })), // (each water apart: the mist and the mirror ask where each lies)
  ];
}
