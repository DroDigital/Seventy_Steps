/**
 * The University Library's great lanterns, one over its entrance hall and two along its reading aisle: bronze and amber glass with gas alight in them (render/lampForms.ts
 * `hallLantern`), each on its rod from a rose in the ceiling. (2026-12-23: they were one flat lump of glow each, with no flame.)
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { DungeonKit } from '../data/kits';
import { DUNGEON } from '../data/tuning';
import { roomPoint, type RoomLayout } from '../world/dungeonKit';
import type { Dressed } from './dungeonDressing';
import { emptyOut } from './hallWalls';
import { hangLamp } from './hangLamp';
import { hallLantern } from './lampForms';
import { tint } from './meshKit';
import type { Rgb } from './palette';
import type { LightSpot } from './worldLights';

const BRONZE: Rgb = [0.6, 0.42, 0.24];
const BRASS: Rgb = [0.86, 0.65, 0.34];
const FOOT = 3.15; // metres from the floor to the drop at a lantern's foot: well over a tall man's hat
const TALL = 1.17; // a lantern's own height, at its plain size
/** Where in each room one hangs, along it from its middle, and how large it is made. */
const HUNG: Readonly<Record<string, readonly (readonly [v: number, size: number])[]>> = { foyer: [[0.6, 1.45]], reading: [[-3.4, 1], [3.4, 1]] };

export function libraryLamps(r: RoomLayout, kit: DungeonKit): Dressed[] {
  const hung = HUNG[r.def.id];
  if (!hung) return [];
  const [out, lights] = [emptyOut(), [] as LightSpot[]];
  for (const [v, size] of hung) {
    const { x, z } = roomPoint(r, 0, v);
    const [ceiling, head] = [r.level + DUNGEON.height - 0.055, r.level + FOOT + TALL * size];
    const turned = (top: number, bottom: number, from: number, to: number, c: Rgb): THREE.BufferGeometry => tint(new THREE.CylinderGeometry(top * size, bottom * size, to - from, 8).translate(x, (from + to) / 2, z), c);
    out.iron.push(turned(0.3, 0.2, ceiling - 0.13, ceiling + 0.01, BRONZE), turned(0.13, 0.06, ceiling - 0.22, ceiling - 0.13, BRASS), turned(0.028, 0.028, head - 0.02, ceiling - 0.2, BRASS));
    for (const k of [0.36, 0.72]) out.iron.push(turned(0.05, 0.05, head + (ceiling - head) * k - 0.03, head + (ceiling - head) * k + 0.03, BRONZE)); // the rod's collars
    hangLamp(out, lights, hallLantern(size), [x, head, z]);
  }
  return [
    ...(['iron', 'glassware', 'glow'] as const).map((kind) => ({ kind, kit, geo: mergeGeometries(out[kind])! })),
    ...lights.map((light) => ({ kind: 'glow' as const, kit, light })),
  ];
}
