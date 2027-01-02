/**
 * Something in brown paper leaning at the Elder Sign as he gets up (docs/OUTSIDENESS.md 8.3, IV): that it is there, and where. Whether there is anything for him, what is in it and what its
 * card says belong to the rule that puts it by for him, which calls `leaveParcel` when he has rested and `takeParcel` when he has it. Its look: render/company/parcel.ts. Pure: no Three.js.
 */

import type { V3 } from '../core/geom';
import type { Dir } from '../data/dungeons';
import { PLINTH } from '../world/shrine';
import { yawOfDir } from '../world/worldMap';
import type { Game } from './components';
import { hostId } from './seats';

export interface Parcel { at: V3; yaw: number } // where it stands, and the way its face looks
const there = new WeakMap<Game, Parcel>();
const BEFORE = 0.3; // metres its foot stands out from the middle of the standing stone, on its plinth
const ASIDE = 0.34; // ...and to the side of the sign cut there, so that it covers none of it

export const parcelNow = (g: Game): Parcel | null => there.get(g) ?? null;

/** Leans it against the standing stone of that sign, on the face he is before. */
export function leaveParcel(g: Game, sign: { x: number; y: number; z: number; face: Dir }): void {
  const { pos } = g.ecs.c.transform.get(hostId(g))!;
  const face = yawOfDir(sign.face);
  const before = (pos.x - sign.x) * Math.sin(face) + (pos.z - sign.z) * Math.cos(face) >= 0;
  const yaw = face + (before ? 0 : Math.PI);
  there.set(g, { at: { x: sign.x + Math.sin(yaw) * BEFORE + Math.cos(yaw) * ASIDE, y: sign.y + PLINTH, z: sign.z + Math.cos(yaw) * BEFORE - Math.sin(yaw) * ASIDE }, yaw });
}

export const takeParcel = (g: Game): void => void there.delete(g);
