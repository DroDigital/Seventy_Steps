/**
 * What hangs in the air and is laid over the mist (2027-01-01). The post pass lays the mist on by the depth of what each pixel shows (shaders/post.ts), and a thing one sees through has no one
 * depth: given its own, the mist behind it was gone and it stood in a dark patch; given that of what is behind it, a drop two metres off was lost in the mist of fifty. The rain has a picture of
 * its own for that (rainPass.ts), laid over the finished mist, each thing in it dimmed by the mist before it alone. Whatever is marked here is drawn into the same picture, before the rain: in
 * colours as they are to be seen (no grade is laid on them), already weighed by their alpha, which is how much of what is behind them they take away. Render only.
 */

import * as THREE from 'three';

/** What their shaders read (shaders/overMist.ts): the world's depth, the mist. Set for each picture. */
export const OVER_MIST = {
  tDepth: { value: null as THREE.Texture | null },
  tMark: { value: null as THREE.Texture | null }, // the world's picture, for its alpha: what each pixel is, and how wet
  uLens: { value: new THREE.Vector2() },
  uFog: { value: new THREE.Vector4(0, 1, 0, 0) },
  uFogAir: { value: new THREE.Vector4(0, 1, 0, 0) },
  uFogStart: { value: new THREE.Vector2() },
};

/** Their colour is weighed by their alpha; they are tried against the world's depth in the shader, for the picture has none of its own. */
export const LAID = {
  transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
} as const;

/** They stand here, and not in the world's own scene: its other pictures (the shadows, the water's mirror) have none of them. */
export const overMist = new THREE.Scene();
overMist.matrixWorldAutoUpdate = true;

export function laidOverMist(mesh: THREE.Mesh): THREE.Mesh {
  overMist.add(mesh);
  return mesh;
}

/** Whether there is any to be drawn. */
export const anyOverMist = (): boolean => overMist.children.some((m) => m.visible);

/** Sets what they read: the world's depth and the mist of this picture, through this lens. */
export function tellOverMist(depth: THREE.Texture, post: Readonly<Record<string, THREE.IUniform>>, camera: THREE.PerspectiveCamera): void {
  OVER_MIST.tDepth.value = depth;
  OVER_MIST.tMark.value = post.tScene!.value as THREE.Texture;
  OVER_MIST.uFog.value = post.uFog!.value as THREE.Vector4;
  OVER_MIST.uFogAir.value = post.uFogAir!.value as THREE.Vector4;
  OVER_MIST.uFogStart.value = post.uFogStart!.value as THREE.Vector2;
  const e = camera.projectionMatrix.elements;
  OVER_MIST.uLens.value.set(e[10]!, e[14]!);
}
