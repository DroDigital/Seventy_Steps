/** Tells a body's material where its sleeves end (2027-01-02), for the hem that is drawn there (shaders/sleeveHem.ts): of the investigator's, whose coat is cut out of his skin. Render only. */

import * as THREE from 'three';
import type { Net } from './clothCut';

/** `nets`: his sleeves', as they were cut (clothCut.ts): their first row is the mouth. */
export function hemmed(material: THREE.ShaderMaterial, nets: readonly Net[]): void {
  const [low, high, p] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const told = (v: THREE.Vector3): string => `vec3(${v.toArray().map((x) => x.toFixed(6)).join(', ')})`;
  for (const { name, rest, cols } of nets) {
    low.set(0, 0, 0);
    high.set(0, 0, 0);
    for (let c = 0; c < cols; c++) {
      low.addScaledVector(p.fromArray(rest, c * 3), 1 / cols);
      high.addScaledVector(p.fromArray(rest, (cols * 3 + c) * 3), 1 / cols);
    }
    const side = name.slice(-1);
    material.defines[`HEM_${side}`] = told(low);
    material.defines[`HEM_UP_${side}`] = told(high.sub(low).normalize());
  }
  material.defines.SLEEVE_HEMS = '';
  material.needsUpdate = true;
}
