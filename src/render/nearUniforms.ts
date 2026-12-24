/**
 * 2026-12-21: the near field's uniforms, shared by every world material (worldMaterial.ts `worldUniforms`): where its displaced patches were
 * cut about and how far they reach (0: none, and every flat face drawn whole), the view they were cut for, and the table of their corners,
 * creases and pins (render/displaceField.ts, shaders/displace.ts). A material's own share of the reach is its `uNearReach`.
 */
import * as THREE from 'three';
import { SURFACE_RELIEF } from '../data/surfaceRelief';

/** A material's share of the near field's reach, by the deepest form of its slots (`uReliefSlot`: a slot's third number, metres). */
export function nearReach(slots: ArrayLike<number>): number {
  const { deep, least } = SURFACE_RELIEF.displace.share;
  let most = 0;
  for (let i = 2; i < slots.length; i += 4) most = Math.max(most, slots[i - 2] >= 0 ? slots[i] : slots[i - 2] < -1.5 ? deep : 0); // (snow, -2: as far as any)
  return Math.min(Math.max(most / deep, least), 1);
}

/** The table's texture: whole numbers, so that a float's bits are kept as they are. */
export function tableTexture(data: Uint32Array, width: number, height: number, name: string): THREE.DataTexture {
  const t = new THREE.DataTexture(data, width, height, THREE.RGBAIntegerFormat, THREE.UnsignedIntType);
  t.internalFormat = 'RGBA32UI';
  t.name = name;
  t.needsUpdate = true;
  return t;
}

export const NEAR_NONE = tableTexture(new Uint32Array(4), 1, 1, 'near:none');

export const nearUniforms = {
  uNearRelief: { value: new THREE.Vector4(0, 0, 0, 0) },
  uNearCone: { value: new THREE.Vector4(0, 0, 0, 10) }, // the view they were cut for: its axis times how far its apex stands behind the eye, its half angle (radians; more than pi: all about the eye)
  uNearStep: { value: new THREE.Vector2(SURFACE_RELIEF.displace.spacing[1], SURFACE_RELIEF.displace.ridge) }, // metres between the patches' points for each metre from the eye, on a face and along a ridge: more in a small picture (nearEngine.ts `choosing`)
  uNearData: { value: NEAR_NONE },
};
