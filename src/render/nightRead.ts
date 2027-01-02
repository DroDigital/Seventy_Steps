/**
 * The light a body beyond any lantern takes over what the night gives the stones (data/creatureFx.ts NIGHT_READ; 2026-12-23, Cthulhu). It
 * follows the darkness it makes up for: all of it in the deep of the night under the open sky, less at dusk and in the grey hour, and none
 * by a full light (an arena, a gallery) or under a roof. It is a share of the night's own light alone: what a flash of lightning adds is
 * not taken over again, and what a cloud, an eclipse or a failing mind takes away is taken from it too.
 */

import * as THREE from 'three';
import { NIGHT_READ } from '../data/creatureFx';
import { NIGHT_DARK } from '../data/lifeTuning';
import { night } from './realmLook';
import { worldUniforms } from './worldMaterial';

/** How many times over a light is taken in a night laid `dark` deep (0..1), if `deepest` times over in the deepest, which leaves `floor` of that light. */
export const nightGain = (deepest: number, floor: number, dark: number): number => (1 - dark * (1 - deepest * floor)) / (1 - dark * (1 - floor));

const seen = new THREE.Vector3();

const lay = (out: THREE.Vector3, now: THREE.Vector3, own: THREE.Vector3, gain: number): void =>
  void out.copy(now).min(own).multiplyScalar(gain - 1);

/** Lays in `sky` and `moon` what the model `id` takes this frame over the world's own; nothing for one that takes no more than the stones do. `read`: for one drawn where no lantern ever comes (render/models/lentBodies.ts), its own. */
export function layNightRead(id: string, sky: THREE.Vector3, moon: THREE.Vector3, read = NIGHT_READ[id]): void {
  if (!read) return;
  lay(sky, worldUniforms.uAmbient.value, night.ambient, nightGain(read[0], NIGHT_DARK.ambient, night.open));
  lay(moon, seen.copy(worldUniforms.uLightColor.value).multiplyScalar(worldUniforms.uMoonRound.value), night.moon, nightGain(read[1], NIGHT_DARK.moon, night.open));
}
