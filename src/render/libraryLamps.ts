/** Bronze and amber-glass pendants over the University Library's entrance hall and reading aisle. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { DungeonKit } from '../data/kits';
import { DUNGEON } from '../data/tuning';
import { roomPoint, type RoomLayout } from '../world/dungeonKit';
import type { Dressed } from './dungeonDressing';
import { tint } from './meshKit';
import type { Rgb } from './palette';

const BRONZE: Rgb = [0.67, 0.48, 0.28];
const BRASS: Rgb = [0.88, 0.67, 0.35];
const GLASS: Rgb = [1.32, 0.86, 0.44];

function pendant(r: RoomLayout, kit: DungeonKit, v: number, size: number): Dressed[] {
  const { x, z } = roomPoint(r, 0, v);
  const y = r.level + 3.8;
  const ceiling = r.level + DUNGEON.height - 0.055;
  const lathe = (top: number, bottom: number, height: number, at: number, colour: Rgb): THREE.BufferGeometry =>
    tint(new THREE.CylinderGeometry(top * size, bottom * size, height, 8).translate(x, at, z), colour);
  const metal = [
    lathe(0.30, 0.22, 0.14, ceiling - 0.06, BRONZE),
    lathe(0.038, 0.045, ceiling - y - 0.43, (ceiling + y + 0.43) / 2, BRASS),
    lathe(0.11, 0.48, 0.24, y + 0.41, BRONZE),
    lathe(0.50, 0.46, 0.065, y + 0.28, BRASS),
    lathe(0.40, 0.33, 0.095, y - 0.15, BRASS),
    lathe(0.30, 0.065, 0.18, y - 0.28, BRONZE),
    lathe(0.076, 0.028, 0.12, y - 0.42, BRASS),
  ];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const mullion = new THREE.BoxGeometry(0.042, 0.43, 0.044)
      .rotateZ(-Math.atan2(0.083 * size, 0.41)).translate(0.418 * size, 0, 0).rotateY(a);
    metal.push(tint(mullion.translate(x, y + 0.065, z), BRONZE));
  }
  const glass = lathe(0.453, 0.37, 0.41, y + 0.065, GLASS);
  return [
    { kind: 'cloth', kit, geo: mergeGeometries(metal) },
    { kind: 'glow', kit, geo: glass },
    { kind: 'glow', kit, light: { x, y: y - 0.21, z, kind: 'fire', flame: 0, halo: 0.87, haloGain: 0.29, mendsSanity: false } }, // (its glass is what shines: a camp fire's flames were drawn inside it, 2026-12-22)
  ];
}

export function libraryLamps(r: RoomLayout, kit: DungeonKit): Dressed[] {
  if (r.def.id === 'foyer') return pendant(r, kit, 0.6, 1.55);
  if (r.def.id === 'reading') return [...pendant(r, kit, -3.4, 1), ...pendant(r, kit, 3.4, 1)];
  return [];
}
