/**
 * How far off the investigator's light is felt by what shuns it (2027-01-01): the lice of R'lyeh's slabs (wonders/seaLice.ts), the grazers of Yuggoth's gardens (rowLife.ts).
 */

import type * as THREE from 'three';
import { worldUniforms } from './worldMaterial';

/** Metres: `bears` of what the lantern carries now, and with it out as near as his `foot` is felt. */
export function lanternReach(bears: number, foot: number): number {
  const shines = worldUniforms.uLanternColor.value as THREE.Vector3;
  const lit = Math.min(1, Math.max(shines.x, shines.y, shines.z) / 0.35);
  return Math.max(foot, lit * bears * (worldUniforms.uLanternRange.value as number));
}
