/** Lets the investigator's skin show what blows have left on it (docs/IMPACT.md §4): the marks themselves are struckWounds.ts's, their look shaders/figureWounds.ts's. */

import * as THREE from 'three';
import { STRUCK_WOUNDS } from '../data/struckWounds';

export function takesWounds(m: THREE.ShaderMaterial): void {
  m.defines.FIGURE_WOUNDS = '';
  m.uniforms.uWounds = { value: Array.from({ length: STRUCK_WOUNDS.most * 3 }, () => new THREE.Vector4()) };
  m.uniforms.uWoundCount = { value: 0 };
}
