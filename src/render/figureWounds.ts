/** Lets the investigator's skin show what blows have left on it (docs/IMPACT.md §4): the marks themselves are struckWounds.ts's, their look shaders/figureWounds.ts's. */

import * as THREE from 'three';
import { STRUCK_WOUNDS } from '../data/struckWounds';

/** Numbers to a wound in `uWounds`: its place and half its length; the way it runs, what it is and how far its blood has come; the way his skin looks there, and how fresh it is. */
export const WOUND_FLOATS = 12;

export function takesWounds(m: THREE.ShaderMaterial): void {
  m.defines.FIGURE_WOUNDS = '';
  // (a picture of three texels a wound: as so many uniforms they would be more than every device gives; tests/lanternShafts.test.ts)
  const wounds = new THREE.DataTexture(new Float32Array(STRUCK_WOUNDS.most * WOUND_FLOATS), 3, STRUCK_WOUNDS.most, THREE.RGBAFormat, THREE.FloatType);
  wounds.needsUpdate = true;
  m.uniforms.uWounds = { value: wounds };
  m.uniforms.uWoundCount = { value: 0 };
}
