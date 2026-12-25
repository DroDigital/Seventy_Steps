/**
 * Matter that stands up where a horror's blow lands (docs/FX_FIDELITY.md; render only): a burst was a few hundred round specks thrown from
 * one point, and water, dust and ash are none of them that. A sheet here is a wall thrown up round a point, or along an arc of it: a
 * crown where a hand comes down on the flood, the ring of a breach, a jet; it opens fast and slows, hangs and falls, its lip leans out,
 * its top runs up in fingers and tears. Or it lies flat, the foam that runs out over the water (or, drawn inward, the sea going back
 * before a surge). All are one instanced mesh moved by the graphics card alone, dithered, lit as thrown matter is (shaders/fxMatter.ts).
 */

import * as THREE from 'three';
import type { V3 } from '../core/geom';
import { FX_WATER } from '../data/fxMatter';
import type { Rgb } from './palette';
import { MATTER_FRAG_GLSL, MATTER_VERT_GLSL } from './shaders/fxMatter';
import { worldUniforms } from './worldMaterial';

const MOST = 96; // sheets at once: past them the oldest gives its place
const [ROUND, UP] = [56, 8]; // quads round a sheet and up it

const VERT = /* glsl */ `
${MATTER_VERT_GLSL}
uniform float uNow;
attribute vec4 iAt; // its middle, and the second it was thrown
attribute vec4 iSize; // its radius as it opens and as it ends, its height (a flat one's width), its life in seconds
attribute vec4 iForm; // the yaw it begins and ends at, how far its lip leans out (of its height), its seed
attribute vec4 iMake; // 1 for one that lies flat, 1 for one that opens evenly, how far its top runs up in fingers, how solid it is
attribute vec3 iBody;
attribute vec3 iFoam;
varying vec4 vMat; // its age, how far up it, how far its top runs up in fingers, its seed
varying vec3 vBody;
varying vec3 vFoam;
varying vec3 vLight;
varying vec3 vPlace; // metres round it, metres up it (or out along it), and 1 where it lies flat
varying float vFog;
varying float vNear;
varying float vSolid;
void main() {
  float t = (uNow - iAt.w) / max(iSize.w, 0.001);
  if (t < 0.0 || t >= 1.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  float a = mix(iForm.x, iForm.y, position.x);
  float v = position.y;
  vec2 dir = vec2(sin(a), cos(a));
  float open = mix(1.0 - pow(1.0 - t, 3.0), t, iMake.y);
  float r = mix(iSize.x, iSize.y, open);
  float lobe = 0.6 * vnoise(dir * 2.2 + iForm.w) + 0.4 * vnoise(dir * 5.0 + iForm.w * 1.7); // no water runs out in a true circle
  vec3 p = iAt.xyz;
  float seen;
  if (iMake.x > 0.5) { // flat: a band that runs out (or in), over whatever it lies on
    float wide = iSize.z * (0.45 + 0.55 * open);
    r *= 0.76 + 0.48 * lobe;
    p.xz += dir * (r + (v - 1.0) * wide);
    p.y += 0.05;
    seen = v * wide;
  } else {
    float w = 4.0 * sqrt(t) * (1.0 - sqrt(t)); // up fast, a moment there, down
    float tall = iSize.z * w * (0.72 + 0.56 * lobe);
    float lean = iForm.z * iSize.z * v * v * (0.25 + 0.6 * t);
    p.xz += dir * (r * (0.9 + 0.2 * lobe) + lean);
    p.y += tall * v;
    seen = v * iSize.z;
  }
  vMat = vec4(t, v, iMake.z, iForm.w);
  vPlace = vec3(a * max(0.6, mix(iSize.x, iSize.y, 0.7)), seen, iMake.x);
  vBody = iBody;
  vFoam = iFoam;
  vSolid = iMake.w;
  vLight = matterLight(p);
  vec4 vp = viewMatrix * vec4(displace(p), 1.0);
  vFog = matterFog(vp);
  vNear = matterNear(vp);
  gl_Position = snap(projectionMatrix * vp);
}
`;

const FRAG = /* glsl */ `
${MATTER_FRAG_GLSL}
varying vec4 vMat;
varying vec3 vBody;
varying vec3 vFoam;
varying vec3 vLight;
varying vec3 vPlace;
varying float vFog;
varying float vNear;
varying float vSolid;
void main() {
  float t = vMat.x;
  float v = vMat.y;
  float seed = vMat.w;
  float there;
  float white;
  if (vPlace.z > 0.5) { // foam on the water: patches of it along a front that is nowhere whole, and lace behind that comes apart
    vec2 q = vPlace.xy + seed;
    float n = 0.65 * vnoise(q * 1.3) + 0.35 * vnoise(q * 3.3 + 5.0);
    float patches = vnoise(vec2(vPlace.x * 0.55 + seed, t * 1.4));
    float lace = 1.0 - smoothstep(0.0, 0.14, abs(n - 0.5));
    float front = smoothstep(0.45, 0.85, v) * (1.0 - smoothstep(0.9, 1.0, v + 0.25 * (n - 0.5)));
    there = max(lace * smoothstep(0.05, 0.6, v), front * smoothstep(0.34, 0.6, 0.5 * n + 0.5 * patches));
    there *= smoothstep(0.2, 0.5, patches + 0.25) * (1.0 - smoothstep(0.25, 0.95, t));
    white = 1.0;
  } else { // a wall of it: strands drawn upward, a top that runs up in fingers and lets go of drops, holes where it wears through
    float x = vPlace.x + seed;
    float y = vPlace.y;
    float finger = 0.55 * vnoise(vec2(x * 1.7, t * 1.5)) + 0.45 * vnoise(vec2(x * 4.6 + 9.0, t * 2.2));
    float top = 1.0 - vMat.z * (0.95 * (1.0 - finger) + 0.1) * (0.55 + 0.65 * t);
    float strand = 0.55 * vnoise(vec2(x * 3.4, y * 0.55 - t * 2.4)) + 0.45 * vnoise(vec2(x * 8.0 + 3.0, y * 1.1 - t * 3.6));
    float worn = 0.1 + 0.3 * v * v + 0.85 * pow(t, 1.7);
    float body = smoothstep(worn - 0.04, worn + 0.06, strand) * (1.0 - smoothstep(top - 0.03, top + 0.03, v));
    float drops = smoothstep(0.7, 0.8, vnoise(vec2(x * 6.0, y * 4.6 - t * 7.0))) * step(top, v) * (1.0 - t);
    there = max(body, drops);
    white = smoothstep(top - 0.26, top - 0.06, v); // along its broken top...
    white = max(white, smoothstep(0.56, 0.72, strand) * (0.45 + 0.55 * v)); // ...down its strands...
    white = max(white, 1.0 - smoothstep(worn + 0.02, worn + 0.11, strand)); // ...about each hole...
    white = max(white, 0.85 * (1.0 - smoothstep(0.02, 0.12, v))); // ...and where it stands up out of the water
    white = max(white, drops);
  }
  float solid = mix(0.8, 1.0, white) * vSolid * (1.0 - vFog * 0.6) * vNear;
  if (there * solid < bayer4(gl_FragCoord.xy)) discard;
  vec3 col = mix(vBody * (0.7 + 0.6 * v), vFoam, white) * (vLight + ${FX_WATER.glow.toFixed(3)} * (0.6 + 0.8 * white));
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount), 1.0);
}
`;

export interface SheetSpec {
  at: V3;
  from: number; to: number; // metres: its radius as it opens, and as it ends
  up: number; // metres: how high it stands (a flat one: how wide its band is)
  life: number; // seconds
  yaw?: number; arc?: number; // the arc of it, `arc` radians either side of `yaw` (default: all round)
  lean?: number; // how far its lip falls outward, of its height
  flat?: boolean; even?: boolean; // it lies on the water; it opens evenly, as a front that is timed does
  fingers?: number; // 0..1: how far its top runs up in fingers (default 1)
  solid?: number; // 0..1
  after?: number; // seconds it waits
  body: Rgb; foam: Rgb;
}

export interface FxSheets {
  throw(s: SheetSpec): void;
  update(time: number): void;
}

export function createFxSheets(scene: THREE.Scene): FxSheets {
  const pos: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= ROUND; i++) for (let j = 0; j <= UP; j++) {
    pos.push(i / ROUND, j / UP, 0);
    if (i < ROUND && j < UP) {
      const o = i * (UP + 1) + j;
      index.push(o, o + UP + 1, o + 1, o + 1, o + UP + 1, o + UP + 2);
    }
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  const attr = (name: string, size: number): THREE.InstancedBufferAttribute => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * size), size).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  };
  const [at, size, form, make, body, foam] = [attr('iAt', 4), attr('iSize', 4), attr('iForm', 4), attr('iMake', 4), attr('iBody', 3), attr('iFoam', 3)];
  const uNow = { value: 0 };
  const material = new THREE.ShaderMaterial({ uniforms: { ...worldUniforms, uNow }, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'fx:sheets'; // (counted by tools/fx_shots.mjs)
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const ends = new Float64Array(MOST).fill(-Infinity); // the second each place is free again
  let dirty = false;

  return {
    throw(s) {
      let i = ends.findIndex((e) => e <= uNow.value);
      if (i < 0) for (let k = i = 0; k < MOST; k++) if (ends[k] < ends[i]) i = k;
      const born = uNow.value + (s.after ?? 0);
      ends[i] = born + s.life;
      const [yaw, arc] = [s.yaw ?? Math.random() * Math.PI * 2, s.arc ?? Math.PI]; // (one all round has a seam where its ends meet: never twice on the same side)
      at.setXYZW(i, s.at.x, s.at.y, s.at.z, born);
      size.setXYZW(i, s.from, s.to, s.up, s.life);
      form.setXYZW(i, yaw - arc, yaw + arc, s.lean ?? 0, Math.random() * 40);
      make.setXYZW(i, s.flat ? 1 : 0, s.even ? 1 : 0, s.fingers ?? 1, s.solid ?? 1);
      body.setXYZ(i, ...(s.body as [number, number, number]));
      foam.setXYZ(i, ...(s.foam as [number, number, number]));
      dirty = true;
    },
    update(time) {
      uNow.value = time;
      let last = -1;
      for (let i = 0; i < MOST; i++) if (ends[i] > time) last = i;
      mesh.visible = last >= 0;
      geo.instanceCount = last + 1;
      if (!dirty) return;
      dirty = false;
      for (const a of [at, size, form, make, body, foam]) a.needsUpdate = true;
    },
  };
}
