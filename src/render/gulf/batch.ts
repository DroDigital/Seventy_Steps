/** One thing of the gulf drawn many times: its geometry with a row of numbers to each, and how a thing that is half seen is laid over what is behind it (2027-01-02). Render only. */

import * as THREE from 'three';

/** Laid over what is behind it by its own alpha; what the picture's alpha says of that stays (render/blend.ts). `lit`: its colour is laid on whole, and its alpha is only what it hides. */
export const over = (lit = false) => ({
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: lit ? THREE.OneFactor : THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true,
} as const);

export interface Rows {
  readonly geo: THREE.InstancedBufferGeometry;
  row(name: string, n: number): THREE.InstancedBufferAttribute;
  /** So many are drawn, and their numbers have changed. */
  done(count: number): void;
}

/** What a thing has until its points have come: none, but told as they will be, for a program is made for a mesh with normals or for one without, and not for both. */
export function pointless(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  for (const name of ['position', 'normal']) geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(0), 3));
  return geo;
}

/** How many are drawn of what is not to be seen yet, whose place and size are in `at`: none, or the first, with no size, where the card is to have it before it is (arrival.ts). None at all would do for its points, but many a driver builds a program only as something is drawn with it. */
export function unseen(at: THREE.InstancedBufferAttribute, wanted: boolean): number {
  if (!wanted) return 0;
  at.setW(0, 0);
  return 1;
}

/** `of`'s points, drawn for up to `most`. */
export function rows(of: THREE.BufferGeometry, most: number): Rows {
  const geo = new THREE.InstancedBufferGeometry();
  for (const [name, a] of Object.entries(of.attributes)) geo.setAttribute(name, a as THREE.BufferAttribute);
  geo.setIndex(of.index);
  geo.instanceCount = 0;
  const all: THREE.InstancedBufferAttribute[] = [];
  return {
    geo,
    row(name, n) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(most * n), n).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute(name, a);
      all.push(a);
      return a;
    },
    done(count) {
      geo.instanceCount = count;
      for (const a of all) a.needsUpdate = true;
    },
  };
}
