/**
 * What stands in a flame's way, as a scene of its own (2026-12-27; the lantern's map, render/lanternShadow.ts, and the lamps' faces, render/lampShadows.ts).
 * Three walks through every object of a scene for each picture it draws of it, and a frame draws ten such maps of the few dozen things that
 * cast: they are looked out once a frame, and the maps are drawn of them alone. They are drawn by both their faces: a point is read against its own
 * surface (shaders/softShadow.ts), so the face a wall shows the flame does not shade itself, and what stands on the ground throws its shadow from
 * its very foot. Render only.
 */

import * as THREE from 'three';
import { MOVE_APPLY_GLSL, MOVE_GLSL } from './motion';
import { worldUniforms } from './worldMaterial';

/** The layer of what stands in the way of the lantern and the lamps: their cameras see it, the investigator's does not look. */
export const LANTERN_CASTER = 2;
/** The layer of what the lamps see and the lantern does not: whoever carries it, and what they ride. */
export const LAMP_CASTER = 4;

/** Where a caster's point stands in its mesh's own frame: by its instance's matrix if it is one of a crowd, and moved as it is drawn if it moves of itself (render/motion.ts), so what hangs and swings swings on the wall behind it too. */
const CASTER_POINT = /* glsl */ `
uniform float uTime;
${MOVE_GLSL}
vec4 casterPoint() {
  vec3 pos = position;
  if (aMove.x != 0.0 || aMove.y != 0.0 || aBob.x != 0.0) {
    vec3 nrm = vec3(0.0, 1.0, 0.0);
    ${MOVE_APPLY_GLSL}
  }
#ifdef USE_INSTANCING
  return instanceMatrix * vec4(pos, 1.0);
#else
  return vec4(pos, 1.0);
#endif
}
`;

/** What a point reads whose mesh does not move, or holds no flame: most of what casts. */
const STILL = { aPivot: [0, 0, 0], aAxis: [0, 1, 0], aMove: [0, 0, 0, 0], aBob: [0, 0] };
const restingAt = (m: THREE.ShaderMaterial, values: Readonly<Record<string, readonly number[]>>): void => {
  m.defaultAttributeValues = { ...values } as unknown as typeof m.defaultAttributeValues;
};

/** The solids as the moon's maps see them (render/moonShadow.ts). */
export const DEPTH_ONLY = new THREE.ShaderMaterial({
  uniforms: { uTime: worldUniforms.uTime },
  vertexShader: /* glsl */ `
${CASTER_POINT}
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * casterPoint();
}
`,
  fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }',
  side: THREE.DoubleSide,
  colorWrite: false,
});
DEPTH_ONLY.name = 'moon-cast';
restingAt(DEPTH_ONLY, STILL);

let numbered = 1000; // (far from any an attribute that was never given could read as)
/** A number for a thing a flame burns within, its own among all that stand (`aOwn`). */
export const ownNumber = (): number => ++numbered;

/** The solids as the flames' maps see them. `uOwn`: the thing that holds the flame, where that burns through it (a pyre): it throws no shadow of its light. */
export const SOLID = new THREE.ShaderMaterial({
  uniforms: { uOwn: { value: 0 }, uTime: worldUniforms.uTime },
  vertexShader: /* glsl */ `
attribute float aOwn;
uniform float uOwn;
${CASTER_POINT}
void main() {
  gl_Position = uOwn > 0.5 && abs(aOwn - uOwn) < 0.5 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * modelViewMatrix * casterPoint();
}
`,
  fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }',
  side: THREE.DoubleSide,
  colorWrite: false,
});
SOLID.name = 'solid-cast';
restingAt(SOLID, { ...STILL, aOwn: [0] });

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
