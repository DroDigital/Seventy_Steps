/**
 * What parts the far land from the near (2026-12-31; docs/HORIZON.md). The far bodies and the far sea stand past the world's far plane, and are drawn
 * before it with a depth of their own that has no far end (shaders/farPlace.ts), so that one hides another as it should. When the last of them is
 * drawn this wipes that depth: the world is drawn over them all as over the sky, and what the picture's depth says of them is what it says of
 * the sky (the mist and the post pass read it so). It draws nothing itself. Render only.
 */

import * as THREE from 'three';

/** Where the far land lies in the order of what is drawn: after the sky (-1000), and the curtain after it all. */
export const FAR_ORDER = { body: -999, sea: -950, veil: -940, light: -930, curtain: -900 } as const;

const WIPED = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }); // (one for all: asked for ahead, render/far/farKinds.ts)

export function createCurtain(): THREE.Mesh {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
  const mesh = new THREE.Mesh(geometry, WIPED);
  mesh.name = 'the far land drawn';
  mesh.renderOrder = FAR_ORDER.curtain;
  mesh.frustumCulled = false;
  mesh.onBeforeRender = (renderer) => renderer.clearDepth();
  return mesh;
}
