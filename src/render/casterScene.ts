/**
 * What stands in a flame's way, as a scene of its own (2026-12-27; the lantern's map, render/lanternShadow.ts, and the lamps' faces, render/lampShadows.ts).
 * Three walks through every object of a scene for each picture it draws of it, and a frame draws ten such maps of the few dozen things that
 * cast: they are looked out once a frame, and the maps are drawn of them alone. They are drawn by both their faces: a point is read against its own
 * surface (shaders/softShadow.ts), so the face a wall shows the flame does not shade itself, and what stands on the ground throws its shadow from
 * its very foot. Render only.
 */

import * as THREE from 'three';

/** The layer of what stands in the way of the lantern and the lamps: their cameras see it, the investigator's does not look. */
export const LANTERN_CASTER = 2;
/** The layer of what the lamps see and the lantern does not: whoever carries it, and what they ride. */
export const LAMP_CASTER = 4;

/** The vertex shader of the shadow passes' own materials: a body's position in the light's clip, and, for an instanced mesh, by its instance's matrix. */
export const INSTANCED_POSITION = /* glsl */ `
void main() {
  vec4 p = vec4(position, 1.0);
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
#endif
  gl_Position = projectionMatrix * modelViewMatrix * p;
}
`;

let numbered = 1000; // (far from any an attribute that was never given could read as)
/** A number for a thing a flame burns within, its own among all that stand (`aOwn`). */
export const ownNumber = (): number => ++numbered;

/** The solids as the flames' maps see them. `uOwn`: the thing that holds the flame, where that burns through it (a pyre): it throws no shadow of its light. */
export const SOLID = new THREE.ShaderMaterial({
  uniforms: { uOwn: { value: 0 } },
  vertexShader: /* glsl */ `
attribute float aOwn;
uniform float uOwn;
void main() {
  vec4 p = vec4(position, 1.0);
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
#endif
  gl_Position = uOwn > 0.5 && abs(aOwn - uOwn) < 0.5 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * modelViewMatrix * p;
}
`,
  fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }',
  side: THREE.DoubleSide,
  colorWrite: false,
});
SOLID.name = 'solid-cast';
SOLID.defaultAttributeValues = { aOwn: [0] } as unknown as typeof SOLID.defaultAttributeValues; // (most of what casts has none)

const FLAMES = (1 << LANTERN_CASTER) | (1 << LAMP_CASTER);
const flat = new THREE.Scene();
flat.name = 'casters';
flat.matrixWorldAutoUpdate = false; // (its things stand where their own scene has them)

function gather(o: THREE.Object3D): void {
  if (!o.visible) return;
  if (o.layers.mask & FLAMES) flat.children.push(o); // (and three goes on to what it holds)
  else for (const c of o.children) gather(c);
}

/** What casts in `scene` now, to be drawn into the flames' maps: the same scene each time, filled afresh. The matrices of `scene` must be up to date. */
export function castersIn(scene: THREE.Scene): THREE.Scene {
  flat.children.length = 0;
  flat.onBeforeRender = scene.onBeforeRender; // (the long meshes are cut to what each lens can see: render/streamCulling.ts)
  for (const c of scene.children) gather(c);
  return flat;
}

/** A body and a crowd of bodies that wear `SOLID`, so that its two programs are compiled ahead (render/pipeline.ts): the first lamp met would stop the frame for them. */
export function solidAhead(): THREE.Scene {
  const speck = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
  return new THREE.Scene().add(new THREE.Mesh(speck, SOLID), new THREE.InstancedMesh(speck, SOLID, 1));
}
