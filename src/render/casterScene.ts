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
uniform vec2 uHas; // whether this mesh was given a motion of its own, and the numbers of what flames burn within (asked, below)
${MOVE_GLSL}
vec4 casterPoint() {
  vec3 pos = position;
  if (uHas.x > 0.5) {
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

/**
 * Tells the shader, mesh by mesh, what the mesh was given. An attribute that a geometry has not been given reads as whatever some other program last
 * left in its place on the graphics card, so a resting value written for one program (three's `defaultAttributeValues`) is another's nonsense: the
 * lamps' maps left the axis a still thing would turn about where the moon's looked for its motion, and every wall and stone was drawn into
 * the moon's maps at two thirds of its size, its shadow gone from its foot (2026-12-28; tests/groundedWebGL.test.ts).
 */
function asked(m: THREE.ShaderMaterial): THREE.ShaderMaterial {
  const has = m.uniforms.uHas!.value as THREE.Vector2;
  m.onBeforeRender = (_renderer, _scene, _camera, geometry) => {
    const [moves, own] = [geometry.attributes.aMove ? 1 : 0, geometry.attributes.aOwn ? 1 : 0];
    if (has.x === moves && has.y === own) return;
    has.set(moves, own);
    m.uniformsNeedUpdate = true;
  };
  return m;
}

/** The solids as the moon's maps see them (render/moonShadow.ts). */
export const DEPTH_ONLY = asked(new THREE.ShaderMaterial({
  uniforms: { uTime: worldUniforms.uTime, uHas: { value: new THREE.Vector2() } },
  vertexShader: /* glsl */ `
${CASTER_POINT}
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * casterPoint();
}
`,
  fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }',
  side: THREE.DoubleSide,
  colorWrite: false,
}));
DEPTH_ONLY.name = 'moon-cast';

let numbered = 0;
/** A number for a thing a flame burns within, its own among all that stand (`aOwn`). */
export const ownNumber = (): number => ++numbered;

/** The solids as the flames' maps see them. `uOwn`: the thing that holds the flame, where that burns through it (a pyre): it throws no shadow of its light. */
export const SOLID = asked(new THREE.ShaderMaterial({
  uniforms: { uOwn: { value: 0 }, uTime: worldUniforms.uTime, uHas: { value: new THREE.Vector2() } },
  vertexShader: /* glsl */ `
attribute float aOwn;
uniform float uOwn;
${CASTER_POINT}
void main() {
  gl_Position = uOwn > 0.5 && uHas.y > 0.5 && abs(aOwn - uOwn) < 0.5 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * modelViewMatrix * casterPoint();
}
`,
  fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }',
  side: THREE.DoubleSide,
  colorWrite: false,
}));
SOLID.name = 'solid-cast';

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

/**
 * Bodies and crowds of bodies that wear `SOLID`, so that its programs are compiled ahead (render/pipeline.ts): the first lamp met would stop the frame
 * for them. With normals and without: three makes a program of its own for what has them (2026-12-28: since its release 187; every wall has, and the
 * specks here had none, so that the first lamp met did stop the frame).
 */
export function solidAhead(): THREE.Scene {
  const bare = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
  const faced = bare.clone().setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
  return new THREE.Scene().add(...[bare, faced].flatMap((speck) => [new THREE.Mesh(speck, SOLID), new THREE.InstancedMesh(speck, SOLID, 1)]));
}
