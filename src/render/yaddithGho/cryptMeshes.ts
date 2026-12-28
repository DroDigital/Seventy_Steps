/** The crypt as meshes, for the dungeon it is a room of (render/siteMeshes.ts). */

import * as THREE from 'three';
import type { Part } from '../../world/dungeonParts';
import type { RoomLayout } from '../../world/dungeonKit';
import type { Prop } from '../../world/props';
import { casting } from '../moonShadow';
import { emberMaterial } from './embers';
import { hallPieces } from './hall';
import { carvedMaterial, stoneMaterial } from './materials';

export function* cryptMeshes(room: RoomLayout, parts: readonly Part[], decor: readonly Prop[]): Generator<void, THREE.Mesh[]> {
  const { stone, carved, fire, sheet } = yield* hallPieces(room, parts, decor);
  yield;
  const relief = carvedMaterial(sheet);
  yield;
  return [casting(new THREE.Mesh(stone, stoneMaterial())), casting(new THREE.Mesh(carved, relief)), new THREE.Mesh(fire, emberMaterial())];
}
