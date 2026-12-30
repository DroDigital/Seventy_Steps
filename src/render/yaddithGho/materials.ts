/** What the crypt is drawn with: its basalt lit by the fire baked into it, the same with the carvings' relief, and the fire. */

import * as THREE from 'three';
import { CRYPT } from '../../data/yaddithGho';
import { createWorldMaterial } from '../worldMaterial';
import type { Sheet } from './carvings';

const ROCK = { texture: 'rock', seed: 4, vertexColors: true, vary: 0.5, bomb: true, coat: false, baked: true } as const;

let stone: THREE.ShaderMaterial | null = null;
export const stoneMaterial = (): THREE.ShaderMaterial => (stone ??= createWorldMaterial(ROCK));

/** The relief's picture on the card, with its coarser copies for afar. */
export function pictureOf(sheet: Sheet): THREE.DataTexture {
  const t = new THREE.DataTexture(sheet.data, sheet.w, sheet.h, THREE.RedFormat, THREE.UnsignedByteType);
  t.generateMipmaps = true;
  t.minFilter = THREE.NearestMipmapNearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

const cut = (carving: THREE.DataTexture): THREE.ShaderMaterial => createWorldMaterial({ ...ROCK, carving, carvedBy: CRYPT.panel.deep });

let carved: { sheet: Sheet; material: THREE.ShaderMaterial } | null = null;
export function carvedMaterial(sheet: Sheet): THREE.ShaderMaterial {
  if (carved?.sheet !== sheet) carved = { sheet, material: cut(pictureOf(sheet)) };
  return carved.material;
}

/** The same with nothing carved in it, for its program alone, before there is a crypt (render/kindsAhead.ts). */
export const uncarvedMaterial = (): THREE.ShaderMaterial => cut(new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat));
