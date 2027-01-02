/** WebGL fixture for openLandWebGL.test.ts: a bare plain with a lane between two walls, a hill and a crown of leaves on it, lit by the game's own moon maps and its map of the sky (render/moonShadow.ts, render/skyMap.ts), and asked point by point. */
import * as THREE from 'three';
import type { V3 } from '../src/core/geom';
import { FOLIAGE_CASTER } from '../src/render/foliageShadow';
import { LAND_CASTER } from '../src/render/landCaster';
import { CASTER, createMoonShadow } from '../src/render/moonShadow';
import { cloudThrough, directOf, MOON_OUT } from '../src/render/moonOut';
import { SHADOW_GLSL } from '../src/render/shaders/shadow';
import { SKY_MAP_GLSL } from '../src/render/shaders/skyMap';
import { CLOUDS_NOW, createSkyMap, SKY_MAP } from '../src/render/skyMap';
import { worldUniforms } from '../src/render/worldMaterial';

/** The hill: where its brow is, how high, and how far to its foot. */
export const HILL = { x: 0, z: -40, high: 9, broad: 14 };
/** The lane: two walls along z, so far to each side of its middle, so high and so long. */
export const LANE = { x: 24, z: 0, half: 1.8, high: 7, long: 24, thick: 1 };
/** The crown of a tree: a flat roof of leaves over bare ground. */
export const CROWN = { x: -24, z: 0, high: 6, half: 4 };

export interface Asked { p: V3; n: V3 }
export interface Told { sky: number; moon: number; cloud: number; light: number }

const height = (x: number, z: number): number => HILL.high * Math.max(0, 1 - Math.hypot(x - HILL.x, z - HILL.z) / HILL.broad);

/** What each point has: the share of the sky it sees, of the moon that comes past what stands and past the land, and of it that comes straight through the clouds, and how much of its light there is for each of where one stands (the middle), at `time` seconds under `cover` of them, the moon standing `toMoon`. */
export function renderOpenLand(points: readonly Asked[], toMoon: V3, cover: number, time: number): Told[] {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer();
  const scene = new THREE.Scene();
  const plain = new THREE.PlaneGeometry(320, 320, 160, 160).rotateX(-Math.PI / 2);
  const at = plain.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < at.count; i++) at.setY(i, height(at.getX(i), at.getZ(i)));
  plain.computeVertexNormals();
  const add = (g: THREE.BufferGeometry, layer: number): THREE.Mesh => {
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    mesh.layers.set(layer);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  add(plain, LAND_CASTER);
  for (const side of [-1, 1]) add(new THREE.BoxGeometry(LANE.thick, LANE.high, LANE.long).translate(LANE.x + side * (LANE.half + LANE.thick / 2), LANE.high / 2, LANE.z), CASTER);
  scene.updateMatrixWorld(true);

  const u = worldUniforms;
  (u.uLightDir.value as THREE.Vector3).set(toMoon.x, toMoon.y, toMoon.z).normalize();
  u.uTime.value = time;
  Object.assign(CLOUDS_NOW, { cover, moon: true, over: 0, time });
  MOON_OUT.direct = directOf(cloudThrough(0, 0, u.uLightDir.value, cover, 0, time));
  const moon = createMoonShadow();
  moon.enabled = true;
  moon.render(renderer, scene);
  add(new THREE.PlaneGeometry(2 * CROWN.half, 2 * CROWN.half).rotateX(-Math.PI / 2).translate(CROWN.x, CROWN.high, CROWN.z), FOLIAGE_CASTER); // (its shadow is the trees' own affair: render/foliageShadow.ts)
  scene.updateMatrixWorld(true);
  createSkyMap(true).render(renderer, scene, new THREE.Vector3(), 1);

  const n = points.length;
  const told = (of: (a: Asked) => V3): THREE.DataTexture => {
    const t = new THREE.DataTexture(new Float32Array(points.flatMap((a) => [of(a).x, of(a).y, of(a).z, 0])), n, 1, THREE.RGBAFormat, THREE.FloatType);
    t.needsUpdate = true;
    return t;
  };
  const material = new THREE.ShaderMaterial({
    uniforms: { ...u, ...SKY_MAP, tPoint: { value: told((a) => a.p) }, tNormal: { value: told((a) => a.n) } },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D tPoint, tNormal;
      uniform vec3 uLightDir, uLanternPos;
      ${SHADOW_GLSL}
      ${SKY_MAP_GLSL}
      void main() {
        ivec2 at = ivec2(gl_FragCoord.xy);
        vec3 p = texelFetch(tPoint, at, 0).xyz, n = texelFetch(tNormal, at, 0).xyz;
        gl_FragColor = vec4(skySeen(p), moonLit(p, n, clamp(dot(n, uLightDir), 0.0, 1.0)), cloudsLeave(p).x, cloudsLeave(p).y);
      }`,
  });
  const target = new THREE.WebGLRenderTarget(n, 1, { type: THREE.FloatType, depthBuffer: false });
  renderer.setRenderTarget(target);
  renderer.render(new THREE.Scene().add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)), new THREE.Camera());
  const out = new Float32Array(n * 4);
  renderer.readRenderTargetPixels(target, 0, 0, n, 1, out);
  return points.map((_, i) => ({ sky: out[i * 4]!, moon: out[i * 4 + 1]!, cloud: out[i * 4 + 2]!, light: out[i * 4 + 3]! }));
}
