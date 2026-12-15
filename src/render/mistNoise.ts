import * as THREE from 'three';

export const MIST_SIZE = 32;
let shared: THREE.Data3DTexture | undefined;

/** A repeating lattice for the fog march. Hardware interpolation replaces eight hashes
 * per octave. A fixed seed keeps the banks in place across scene and renderer rebuilds. */
export function mistNoise(): THREE.Data3DTexture {
  if (shared) return shared;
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
  shared = field;
  return field;
}

/** The atmosphere and the clouds sample the same wrapping field. */
export const MIST_NOISE_GLSL = /* glsl */ `
uniform highp sampler3D tMist;
float fogNoise(vec3 p) {
  vec3 f = fract(p);
  vec3 cell = floor(p) + f * f * (3.0 - 2.0 * f);
  return textureLod(tMist, (cell + 0.5) / ${MIST_SIZE}.0, 0.0).r;
}
`;
