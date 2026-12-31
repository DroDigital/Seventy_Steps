/**
 * The corpse-lights over what the foes have left (2026-12-28, docs/LOOT.md; asked: "make the new loot more visible"): the pale flame that
 * country people saw standing over the dead, here over what the dead have dropped. A slim tongue rooted in the thing, white where it is
 * rooted and of the thing's own hue above, that wavers, is torn at its tip and leans with the wind; over a star-stone or a shard it is a
 * tall one, a veil of light that climbs. It stands higher than the grass, so a thing is found by it from the game's own camera and
 * from across a yard: past `LOOT_GLINT.flame.full` metres it grows with the distance, never thinner than a few of the picture's pixels.
 *
 * Each is one upright card turned to the eye, all of them one instanced batch, drawn after the world with the halos (softParticles.ts), so
 * that the ground and the grass do not cut it in a hard line, and written proof against the realm's grade (shaders/lightKeep.ts): its hue
 * says what lies there. Fill it with `put` between `begin` and `end` each frame. Render only.
 *
 * The post pass lays the mist over a pixel by how far off what stands there is (shaders/post.ts), and what is drawn without a depth has all the
 * mist before the hills behind it laid over it: in a bank a flame seven metres off was gone, however bright. So once all is drawn the
 * flames are drawn again, into the depth alone (`veils`): where a flame stands the mist is laid by its own distance, and by `through` of that,
 * for a light comes through mist as a dark thing does not. Only the pixels it is there in.
 */
import * as THREE from 'three';
import { LOOT_GLINT } from '../data/foeLootTuning';
import { softBatch } from './halos';
import { BAYER_GLSL } from './shaders/displace';
import { LIGHT_KEEP_GLSL } from './shaders/lightKeep';
import { TONE_GLSL } from './shaders/tone';
import { SOFT_GLSL } from './softParticles';
import { worldUniforms } from './worldMaterial';

const VERT = /* glsl */ `
attribute vec4 aFoot; // where it is rooted, and how tall it stands
attribute vec4 aLight; // its light, and half its width
attribute vec4 aOwn; // its own seconds, how far the wind bends its tip (x, z, metres), and how much of it is there (0..1), with 2 more for a tall one
uniform float uFogNear;
uniform float uFogFar;
varying vec2 vQ; // -1..1 across, 0..1 up
varying vec3 vCol;
varying vec3 vOwn; // its seconds, 1 for a tall one, how much of it is there
varying float vMetres;
varying vec2 vLens; // what makes a depth of metres
void main() {
  vec3 to = cameraPosition - aFoot.xyz;
  vec3 side = normalize(vec3(to.z, 0.0, -to.x) + vec3(1e-5, 0.0, 0.0));
  float up = position.y;
  vec3 at = aFoot.xyz + side * position.x * aLight.w * 2.0;
  at.y += up * aFoot.w;
  at.xz += aOwn.yz * up * up;
  vec4 mv = viewMatrix * vec4(at, 1.0);
  float d = length(mv.xyz);
  vMetres = -mv.z;
  vLens = vec2(projectionMatrix[2][2], projectionMatrix[3][2]);
  gl_Position = projectionMatrix * mv;
  vQ = vec2(position.x * 2.0, up);
  float fog = clamp((d - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  vCol = aLight.rgb;
  float tall = step(1.5, aOwn.w);
  vOwn = vec3(aOwn.x, tall, (aOwn.w - 2.0 * tall) * (1.0 - 0.35 * fog));
}
`;

const FRAG = /* glsl */ `
#include <packing>
varying vec2 vQ;
varying vec3 vCol;
varying vec3 vOwn;
varying float vMetres;
varying vec2 vLens;
${SOFT_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
${BAYER_GLSL}
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float grain(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  float t = vOwn.x;
  float tall = vOwn.y;
  float v = vQ.y;
  float sway = (sin(t * 2.6 - v * 4.5) * 0.6 + sin(t * 4.3 - v * 8.0 + 1.3) * 0.4) * v * mix(0.5, 0.2, tall); // it wavers more the farther from its root
  float lick = grain(vec2(vQ.x * 1.6, v * 2.4 - t * 2.1)) - 0.5; // its edge is torn by what climbs along it
  float x = vQ.x - sway + lick * mix(0.55, 0.3, tall) * smoothstep(0.1, 0.7, v);
  float belly = 0.42 + 0.58 * smoothstep(0.0, 0.24, v); // narrow at the root, fullest a quarter up, and drawn out to its tip
  float wide = belly * mix(1.0 - v * v * (1.6 - 0.6 * v), 1.0 - 0.65 * v, tall) * 0.74;
  float r = abs(x) / max(wide, 0.02);
  float body = pow(1.0 - smoothstep(0.15, 1.0, r), mix(1.0, 1.3, tall)); // (a tall one softer at its edges: a veil and not a tube)
  float veil = grain(vec2(x * 1.7 + 3.1, v * 5.0 - t * 0.9)) * 0.6 + grain(vec2(x * 3.1, v * 11.0 - t * 1.7)) * 0.4; // a tall one is a veil of light, climbing
  float flame = 1.0 - smoothstep(0.45, 1.0, v + lick * 0.5);
  float column = pow(1.0 - v, 1.1) * (0.3 + 1.1 * veil);
  float sheath = body * mix(flame, column, tall);
  float core = pow(max(0.0, 1.0 - r * 1.35), 1.4) * (1.0 - smoothstep(0.05, mix(0.55, 0.3, tall), v));
  float whole = (sheath + core) * smoothstep(0.0, mix(0.07, 0.035, tall), v); // (it comes up out of its root, with no edge there: a shard hangs clear of the ground, and its light's foot is seen)
  if (uSoft > 0.0) whole *= clamp((sceneMetres() - vMetres) / 0.35 + 1.0, 0.0, 1.0); // rooted among stones and stems, and not cut by them
  whole = min(whole * vOwn.z, ${LOOT_GLINT.flame.most.toFixed(3)}); // even its heart is seen through
  if (whole < bayerAt(gl_FragCoord.xy)) discard; // it is there by the picture's own sieve, as all that is thin in the game is: a pixel of light, or none
#ifdef VEIL
  if (uSoft <= 0.0) discard;
  float metres = min(sceneMetres(), vMetres * ${LOOT_GLINT.flame.through.toFixed(3)});
  gl_FragDepth = (vLens.y / metres - vLens.x) * 0.5 + 0.5;
  gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); // (its mark: a dry surface of the world, not the puddle or the coat behind it)
  return;
#endif
  float peak = max(vCol.r, max(vCol.g, vCol.b));
  vec3 lit = mix(vCol * mix(vec3(1.0), vCol / max(peak, 1e-4), 0.5), vec3(peak), 0.35 * clamp(core, 0.0, 1.0)); // paler where it is rooted
  lit *= mix(0.5, 1.0, clamp(sheath * 0.7 + core, 0.0, 1.0)); // dimmer as it thins: it goes out into the dark, and no dot of it stands alone
  gl_FragColor = vec4(keepWhole(vec3(0.0), lit, 0.0), ${LOOT_GLINT.flame.hides.toFixed(3)}); // (its alpha is only how much it hides of what is behind it: the picture's own is left as it was)
}
`;

export interface CorpseLights {
  /** The flames, and what they are to the mist. */
  readonly meshes: readonly [flames: THREE.Mesh, veils: THREE.Mesh];
  begin(): void;
  /** A flame rooted at (x, y, z), `height` metres tall and `half` metres to either side; `there`: how much of it is there (0..1), which thins it and does not darken it; `own`: its own seconds; `bend`: how far the wind carries its tip; `tall`: one of the rare two's. False once the batch is full. */
  put(x: number, y: number, z: number, height: number, half: number, rgb: ArrayLike<number>, there: number, own: number, bend: readonly [number, number], tall: boolean): boolean;
  end(): void;
}

export function createCorpseLights(capacity: number): CorpseLights {
  const geo = new THREE.InstancedBufferGeometry();
  geo.copy(new THREE.PlaneGeometry(1, 1, 1, 6).translate(0, 0.5, 0) as unknown as THREE.InstancedBufferGeometry);
  const [foot, light, its] = ['aFoot', 'aLight', 'aOwn'].map((name) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    a.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  }) as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute];
  geo.instanceCount = 0;
  const material = new THREE.ShaderMaterial({
    uniforms: { uFogNear: worldUniforms.uFogNear, uFogFar: worldUniforms.uFogFar, uSpriteTints: worldUniforms.uSpriteTints, uGradeShare: worldUniforms.uGradeShare, uSoftDepth: { value: null }, uSoft: { value: 0 } },
    vertexShader: VERT,
    fragmentShader: FRAG,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor, // light alone is washed out by the mist and lost on snow: it hides a part of what stands behind it
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4; // with the halos
  const veil = material.clone();
  Object.assign(veil, { uniforms: { ...material.uniforms, uSoftDepth: { value: null }, uSoft: { value: 0 } }, defines: { VEIL: '' }, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor, depthWrite: true, depthFunc: THREE.AlwaysDepth });
  const veils = new THREE.Mesh(geo, veil);
  veils.frustumCulled = false;
  veils.renderOrder = 60; // after the particles, which are cut by nothing of it
  softBatch(mesh);
  softBatch(veils);
  let count = 0;
  return {
    meshes: [mesh, veils],
    begin: () => void (count = 0),
    put(x, y, z, height, half, rgb, there, own, bend, tall) {
      if (count >= capacity) return false;
      foot.setXYZW(count, x, y, z, height);
      light.setXYZW(count, rgb[0], rgb[1], rgb[2], half);
      its.setXYZW(count, own, bend[0], bend[1], Math.min(1, there) + (tall ? 2 : 0));
      count++;
      return true;
    },
    end() {
      geo.instanceCount = count;
      for (const a of [foot, light, its]) a.needsUpdate = true;
    },
  };
}
