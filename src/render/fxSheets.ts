/**
 * Matter that stands up where a horror's blow lands (docs/FX_FIDELITY.md; render only): a burst was a few hundred round specks thrown from
 * one point, and water, dust and ash are none of them that. A sheet here is a wall thrown up round a point, or along an arc of it: a
 * crown where a hand comes down on the flood, the ring of a breach, a jet; it opens fast and slows, hangs and falls, its lip leans out,
 * its top runs up in fingers and tears. Or it lies flat, the foam that runs out over the water (or, drawn inward, the sea going back
 * before a surge). What it is made of is its `kind` (data/matterKinds.ts), each with a pattern of its own (shaders/matterKinds.ts): billows,
 * tongues, spikes, writing. All are one instanced mesh moved by the graphics card alone, dithered, lit as thrown matter is (shaders/fxMatter.ts).
 */

import * as THREE from 'three';
import type { V3 } from '../core/geom';
import { FX_WATER } from '../data/fxMatter';
import { kindOf } from '../data/matterKinds';
import { FLAME_MARK } from './flames';
import { LAID_GLSL, LAID_ORDER, standing } from './laidSoft';
import type { Rgb } from './palette';
import { MATTER_FRAG_GLSL, MATTER_VERT_GLSL } from './shaders/fxMatter';
import { MATTER_KINDS_GLSL } from './shaders/matterKinds';
import { worldUniforms } from './worldMaterial';

const MOST = 192; // sheets at once: past them the oldest gives its place
const [ROUND, UP] = [56, 8]; // quads round a sheet and up it

const VERT = /* glsl */ `
${MATTER_VERT_GLSL}
uniform float uNow;
attribute vec4 iAt; // its middle, and the second it was thrown
attribute vec4 iSize; // its radius as it opens and as it ends, its height (a flat one's width), its life in seconds
attribute vec4 iForm; // the yaw it begins and ends at, how far its lip leans out (of its height), its seed
attribute vec4 iMake; // 1 for one that lies flat, 1 for one that opens evenly, how far its top runs up in fingers, how solid it is
attribute vec3 iKind; // which matter, the light it gives of itself, and 0 for one thrown up and down again, 1 for one that rises and stays
attribute vec2 iSlope; // how the ground under it rises toward +x and +z
attribute vec3 iBody;
attribute vec3 iFoam;
varying vec2 vKind;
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
    r *= 1.0 + (lobe - 0.5) * (iKind.x < 0.5 ? 0.48 : mix(0.48, 0.14, smoothstep(2.0, 8.0, r))); // (what is not water runs truer the wider it runs: a hoop twelve metres across has no corners)
    p.xz += dir * (r + (v - 1.0) * wide);
    p.y += 0.05;
    seen = v * wide;
  } else {
    float w = mix(4.0 * sqrt(t) * (1.0 - sqrt(t)), (1.0 - pow(1.0 - t, 4.0)) * (0.9 + 0.2 * t), iKind.z); // up fast, a moment there, down; or up, and there
    float tall = iSize.z * w * (0.72 + 0.56 * lobe);
    float lean = iForm.z * iSize.z * v * v * (0.25 + 0.6 * t);
    p.xz += dir * (r * (0.9 + 0.2 * lobe) + lean);
    p.y += tall * v;
    seen = v * iSize.z;
  }
  p.y += dot(p.xz - iAt.xz, iSlope);
  vKind = iKind.xy;
  vMat = vec4(t, v, iMake.z, iForm.w);
  float fine = iKind.x < 0.5 ? 1.0 : clamp(1.7 / max(max(iSize.x, iSize.y), iSize.z), 1.0, 2.2); // (a hand's breadth of it is patterned to a hand's measure)
  vPlace = vec3(a * max(0.6, mix(iSize.x, iSize.y, 0.7)) * fine, seen * fine, iMake.x);
  vBody = iBody;
  vFoam = iFoam;
  vSolid = iMake.w;
  vLight = matterLight(p);
  vec4 vp = viewMatrix * vec4(displace(p), 1.0);
  vFog = matterFog(vp);
  vNear = mix(smoothstep(0.7, 1.9, -vp.z), matterNear(vp), smoothstep(2.0, 5.0, max(iSize.y, iSize.z))); // (one that would fill the picture goes as it comes to the lens; a small one need not)
  gl_Position = snap(projectionMatrix * vp);
}
`;

const FRAG = /* glsl */ `
${MATTER_FRAG_GLSL}
${MATTER_KINDS_GLSL}
${LAID_GLSL}
varying vec2 vKind;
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
  int kind = int(vKind.x + 0.5);
  bool lies = vPlace.z > 0.5;
  vec3 is = lies ? matterFlat(kind, vPlace.x, vPlace.y, v, t, vMat.w) : matterWall(kind, vPlace.x + vMat.w, vPlace.y, v, t, vMat.z, vMat.w);
  bool thick = kind == M_ICHOR || kind == M_SHADOW || kind == M_EARTH || kind == M_VENOM || kind == M_FROST || kind == M_DUST; // (nothing is seen through these)
  float solid = mix(thick ? 0.97 : 0.8, 1.0, is.y) * vSolid * (1.0 - vFog * (thick ? 0.0 : 0.6)) * vNear;
  if (kind != M_WATER) solid = smoothstep(0.05, 0.7, solid); // (whole, or going: a thing a quarter gone is a screen of holes before the eye)
  float a = is.x * solid;
  lay(a, kind == M_FLAME ? ${FLAME_MARK.toFixed(1)} : 1.0); // (fire keeps its colours in every realm: render/flames.ts)
  float own = smoothstep(0.3, 1.0, vKind.y); // (a thing of light takes little of the world's)
  vec3 col = mix(vBody * (0.7 + 0.6 * v), vFoam, is.y) * (vLight * (1.0 - 0.85 * own) + vKind.y * mix(0.6 + 0.8 * is.y, 0.72 + 0.36 * is.y, own));
  col += is.z * (0.35 + 0.65 * vFoam);
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount), a);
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
  kind?: number; // which matter (data/matterKinds.ts `kindOf`; default 0, water)
  glow?: number; // the light it gives of itself (default water's)
  slope?: readonly [number, number]; // how the ground it lies on rises toward +x and +z
  hang?: number; // 0 (default): thrown up and down again; 1: it rises, and stays as it goes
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
  const [at, size, form, make, kind, slope, body, foam] = [attr('iAt', 4), attr('iSize', 4), attr('iForm', 4), attr('iMake', 4), attr('iKind', 3), attr('iSlope', 2), attr('iBody', 3), attr('iFoam', 3)];
  const uNow = { value: 0 };
  const worn = standing({ uniforms: { ...worldUniforms, uNow }, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide }, [1, FLAME_MARK]);
  worn.forEach((_, i) => geo.addGroup(0, index.length, i));
  const mesh = new THREE.Mesh(geo, worn);
  mesh.renderOrder = LAID_ORDER;
  mesh.name = 'fx:sheets'; // (counted by tools/fx_shots.mjs)
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const ends = new Float64Array(MOST).fill(-Infinity); // the second each place is free again
  let burnt = -Infinity; // ...and that at which the last of the fire is out
  let dirty = false;

  return {
    throw(s) {
      let i = ends.findIndex((e) => e <= uNow.value);
      if (i < 0) for (let k = i = 0; k < MOST; k++) if (ends[k] < ends[i]) i = k;
      const born = uNow.value + (s.after ?? 0);
      ends[i] = born + s.life;
      if (s.kind === kindOf('flame')) burnt = Math.max(burnt, ends[i]);
      const [yaw, arc] = [s.yaw ?? Math.random() * Math.PI * 2, s.arc ?? Math.PI]; // (one all round has a seam where its ends meet: never twice on the same side)
      at.setXYZW(i, s.at.x, s.at.y, s.at.z, born);
      size.setXYZW(i, s.from, s.to, s.up, s.life);
      form.setXYZW(i, yaw - arc, yaw + arc, s.lean ?? 0, Math.random() * 40);
      make.setXYZW(i, s.flat ? 1 : 0, s.even ? 1 : 0, s.fingers ?? 1, s.solid ?? 1);
      slope.setXY(i, ...(s.slope ?? [0, 0]));
      kind.setXYZ(i, s.kind ?? 0, s.glow ?? FX_WATER.glow, s.hang ?? 0);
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
      for (const k of [2, 3]) geo.groups[k].count = burnt > time ? index.length : 0; // (fire's turns)
      if (!dirty) return;
      dirty = false;
      for (const a of [at, size, form, make, kind, slope, body, foam]) a.needsUpdate = true;
    },
  };
}
