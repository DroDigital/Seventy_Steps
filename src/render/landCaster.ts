/**
 * The ground as a thing that casts (2026-12-31): the moon's maps had whatever stands on the land and never the land itself, so a hill lay in full
 * moonlight on its dark side and a valley was as light as its brow. It is drawn into both of the moon's maps, and into the picture of what stands over
 * each place (render/skyMap.ts), from a layer of its own that no other camera looks at. It is drawn a little farther from the moon than it lies, and
 * along the moon's own rays, so that it never shades itself however low the moon stands. Render only.
 */

import * as THREE from 'three';

/** The layer of the ground's own meshes, for the moon's cameras and the sky's. */
export const LAND_CASTER = 5;

const uBehind = { value: new THREE.Vector3() };

/** What the ground is drawn into the moon's maps with. */
export const LAND_DEPTH = new THREE.ShaderMaterial({
  uniforms: { uBehind },
  vertexShader: /* glsl */ `
uniform vec3 uBehind; // the way from the moon, as long as it is drawn behind itself
void main() {
  gl_Position = projectionMatrix * viewMatrix * vec4((modelMatrix * vec4(position, 1.0)).xyz + uBehind, 1.0);
}
`,
  fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }',
  side: THREE.DoubleSide,
  colorWrite: false,
});
LAND_DEPTH.name = 'land-cast';

/** Draws the ground into the map that `camera` has just drawn, `behind` metres farther from the moon than it lies, and gives the camera back its layer. */
export function castLand(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, toMoon: THREE.Vector3, behind: number): void {
  const [mask, clears, over] = [camera.layers.mask, renderer.autoClear, scene.overrideMaterial];
  uBehind.value.copy(toMoon).multiplyScalar(-behind);
  LAND_DEPTH.uniformsNeedUpdate = true;
  camera.layers.set(LAND_CASTER);
  scene.overrideMaterial = LAND_DEPTH;
  renderer.autoClear = false;
  renderer.render(scene, camera);
  renderer.autoClear = clears;
  scene.overrideMaterial = over;
  camera.layers.mask = mask;
}
