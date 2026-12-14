import * as THREE from 'three';

export const MIST_SIZE = 32;

/** A repeating lattice for the fog march. Hardware interpolation replaces eight hashes
 * per octave. A fixed seed keeps the banks in place across scene and renderer rebuilds. */
export function mistNoise(): THREE.Data3DTexture {
  const values = new Uint8Array(MIST_SIZE ** 3);
  let seed = 7163;
  for (let i = 0; i < values.length; i++) {
    seed = Math.imul(seed, 1664525) + 1013904223;
    values[i] = seed >>> 24;
  }
  const field = new THREE.Data3DTexture(values, MIST_SIZE, MIST_SIZE, MIST_SIZE);
  field.format = THREE.RedFormat;
  field.wrapS = field.wrapT = field.wrapR = THREE.RepeatWrapping;
  field.minFilter = field.magFilter = THREE.LinearFilter;
  field.needsUpdate = true;
  return field;
}
