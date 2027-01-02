/**
 * What breaks off where a blow or a shot lands, as things and not as specks (docs/FX_FIDELITY.md, "The matters"; render only): lumps of
 * stone and soil, slivers of ice, glass and bone, flakes of paper, ash and petal that turn as they come down, drops drawn out along their
 * way. Each is a small body with faces the light falls on. It is thrown once and moved by the graphics card alone: up, down to the floor it
 * was given, one low hop, and still; then the picture's own dither takes it. Four shapes, one instanced mesh each. (The stones a strike of
 * the investigator's knocks loose have a physics of their own: render/debris.ts.)
 */

import * as THREE from 'three';
import type { V3 } from '../core/geom';
import { CHIPS, type Chip } from '../data/matterKinds';
import type { Rgb } from './palette';
import { MATTER_FRAG_GLSL, MATTER_VERT_GLSL } from './shaders/fxMatter';
import { worldUniforms } from './worldMaterial';

const MOST = 260; // of each shape at once: past them the oldest gives its place
const HOP = 0.26; // of its fall that a piece keeps as it springs up again

const VERT = /* glsl */ `
${MATTER_VERT_GLSL}
uniform float uNow;
attribute vec4 iAt; // where it is let go, and the second it was
attribute vec4 iGo; // the way it goes (m/s), and how long it lasts
attribute vec4 iMade; // its size, the floor under it, its seed, the light it gives of itself
attribute vec4 iWay; // what brings it down (m/s²), what slows it (per second), the second of its life it is down at (0: never), how wet its face is
attribute vec3 iBody;
varying vec3 vColor;
varying vec3 vLight;
varying vec3 vWorld;
varying vec3 vKnow; // its age (0..1), the light of itself, its wetness
varying float vFog;
varying float vNear;
mat3 about(vec3 a, float r) {
  float s = sin(r), c = cos(r), o = 1.0 - c;
  return mat3(o * a.x * a.x + c, o * a.x * a.y + a.z * s, o * a.z * a.x - a.y * s, o * a.x * a.y - a.z * s, o * a.y * a.y + c, o * a.y * a.z + a.x * s, o * a.z * a.x + a.y * s, o * a.y * a.z - a.x * s, o * a.z * a.z + c);
}
void main() {
  float age = uNow - iAt.w;
  float t = age / max(iGo.w, 0.001);
  if (t < 0.0 || t >= 1.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  float down = iWay.z > 0.0 ? iWay.z : 1e6;
  float hop = iWay.z > 0.0 ? 2.0 * ${HOP.toFixed(2)} * (iWay.x * iWay.z - iGo.y) / max(iWay.x, 0.1) : 0.0; // seconds its one hop takes
  float air = min(age, down);
  float after = clamp(age - down, 0.0, hop);
  float k = air + 0.4 * after;
  k = iWay.y > 0.0 ? (1.0 - exp(-iWay.y * k)) / iWay.y : k;
  vec3 at = iAt.xyz + vec3(iGo.x * k, 0.0, iGo.z * k);
  float vy = iWay.z > 0.0 ? iGo.y : iGo.y * exp(-iWay.y * age * 0.5);
  at.y += iWay.z > 0.0 ? iGo.y * air - 0.5 * iWay.x * air * air : (iWay.y > 0.0 ? iGo.y * (1.0 - exp(-iWay.y * age)) / iWay.y : iGo.y * age) - 0.5 * iWay.x * age * age * 0.35;
  if (age > down) at.y = iMade.y + ${HOP.toFixed(2)} * (iWay.x * down - iGo.y) * after - 0.5 * iWay.x * after * after;
  at.y = max(at.y, iMade.y) + iMade.x * 0.3;
  float seed = iMade.z;
  float turned = min(age, down + hop);
  vec3 p = position * iMade.x * (1.0 - smoothstep(0.75, 1.0, t)); // (it dwindles, and does not fade)
#ifdef DROP
  vec3 way = vec3(iGo.x, vy - iWay.x * air, iGo.z) * (age < down ? 1.0 : 0.0);
  float fast = length(way);
  if (age < down) { // drawn out along its way...
    p.z *= 1.0 + min(2.6, fast * 0.16);
    vec3 f = way / max(fast, 0.001);
    vec3 r = normalize(cross(vec3(0.0, 1.0, 0.001), f));
    p = r * p.x + cross(f, r) * p.y + f * p.z;
  } else { // ...and flat where it falls
    p.xz *= 1.7;
    p.y *= 0.24;
  }
#else
  vec3 axis = normalize(vec3(sin(seed * 5.1), cos(seed * 3.7), sin(seed * 8.3 + 1.0)));
  p = about(axis, seed * 6.0 + turned * (3.0 + 9.0 * fract(seed * 7.7))) * p;
#ifdef FLAKE
  at.xz += vec2(sin(turned * 4.0 + seed * 20.0), cos(turned * 3.3 + seed * 13.0)) * iMade.x * 1.6 * min(1.0, turned * 2.0); // (it sidles as it comes down)
#endif
#endif
  vec3 wp = at + p;
  vWorld = wp;
  vColor = iBody * (0.75 + 0.5 * fract(seed * 11.3));
  vLight = matterLight(wp);
  vKnow = vec3(t, iMade.w, iWay.w);
  vec4 vp = viewMatrix * vec4(displace(wp), 1.0);
  vFog = matterFog(vp);
  vNear = smoothstep(0.5 + iMade.x * 3.0, 1.2 + iMade.x * 7.0, -vp.z); // (one that flies at the lens is gone before it fills it)
  gl_Position = snap(projectionMatrix * vp);
}
`;

const FRAG = /* glsl */ `
${MATTER_FRAG_GLSL}
varying vec3 vColor;
varying vec3 vLight;
varying vec3 vWorld;
varying vec3 vKnow;
varying float vFog;
varying float vNear;
void main() {
  if (vNear < 0.5) discard;
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  vec3 to = normalize(cameraPosition - vWorld);
  if (dot(n, to) < 0.0) n = -n;
  float lit = 0.5 + 0.42 * n.y + 0.22 * dot(n, normalize(vec3(0.5, 0.35, 0.6)));
  float wet = vKnow.z * pow(max(0.0, dot(n, normalize(to + vec3(0.35, 0.9, 0.2)))), 9.0);
  vec3 col = vColor * (vLight * lit * (1.0 - 0.8 * min(1.0, vKnow.y)) + vKnow.y) + wet * (0.35 * vLight + 0.25);
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount), 1.0);
}
`;

export interface ChipSpec {
  shape: Chip;
  at: V3; go: V3; // where it is let go, and its way (m/s)
  size: number; // metres
  life: number; // seconds
  falls: number; drag: number; // m/s², per second
  floor: number; // the height it comes to rest at
  body: Rgb;
  glow?: number; shine?: number;
}

export interface FxChips {
  throw(c: ChipSpec): void;
  update(time: number): void;
}

/** The pieces of one shape: `ends`, the second each place is free again. */
interface Batch { geo: THREE.InstancedBufferGeometry; mesh: THREE.Mesh; of: readonly THREE.InstancedBufferAttribute[]; ends: Float64Array; next: number; dirty: boolean }

/** Seconds from which a piece let go at `height` over its floor, going up at `up` m/s, is down (0: it floats, and never is). */
export const downAt = (height: number, up: number, falls: number): number => (falls < 2.5 ? 0 : (up + Math.sqrt(Math.max(0, up * up + 2 * falls * Math.max(0, height)))) / falls);

/** The four bodies, a metre across, each face its own. */
function bodies(): Record<Chip, THREE.BufferGeometry> {
  const from = (g: THREE.BufferGeometry, to: (x: number, y: number, z: number) => readonly [number, number, number]): THREE.BufferGeometry => {
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...to(p.getX(i), p.getY(i), p.getZ(i)));
    return g;
  };
  const jag = (x: number, y: number, z: number): number => 0.72 + 0.5 * Math.abs(Math.sin(x * 9.1 + y * 5.3 + z * 7.7));
  return {
    chunk: from(new THREE.IcosahedronGeometry(0.5, 1), (x, y, z) => { const k = jag(x, y, z); return [x * k * 1.15, y * k * 0.8, z * k]; }),
    sliver: from(new THREE.ConeGeometry(0.16, 1.5, 4, 1), (x, y, z) => [x + (y > 0 ? 0.09 : 0), y, z * 0.5]),
    flake: from(new THREE.PlaneGeometry(1, 0.7, 2, 1), (x, y) => [x + 0.12 * Math.sin(y * 9), y * (1 - 0.35 * Math.abs(x)), 0.16 * Math.cos(x * 3.1)]),
    drop: new THREE.IcosahedronGeometry(0.42, 1),
  };
}

/** The body of one shape, a metre across: for what hangs where it is put and is not thrown (render/stanceFx.ts). */
export const chipBody = (shape: Chip): THREE.BufferGeometry => bodies()[shape];

export function createFxChips(scene: THREE.Scene): FxChips {
  const uNow = { value: 0 };
  const made = bodies();
  const kinds = new Map(CHIPS.map((shape): [Chip, Batch] => {
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = made[shape].index;
    geo.setAttribute('position', made[shape].getAttribute('position'));
    const attr = (name: string, size: number): THREE.InstancedBufferAttribute => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * size), size).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute(name, a);
      return a;
    };
    const of = [attr('iAt', 4), attr('iGo', 4), attr('iMade', 4), attr('iWay', 4), attr('iBody', 3)] as const;
    const defines: Record<string, string> = shape === 'drop' ? { DROP: '' } : shape === 'flake' ? { FLAKE: '' } : {};
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ defines, uniforms: { ...worldUniforms, uNow }, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide }));
    mesh.name = `fx:chips:${shape}`;
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
    return [shape, { geo, mesh, of, ends: new Float64Array(MOST).fill(-Infinity), next: 0, dirty: false }];
  }));

  return {
    throw(c) {
      const k = kinds.get(c.shape)!;
      const i = k.next; // (they last much alike: the oldest's place is the next)
      k.next = (i + 1) % MOST;
      k.ends[i] = uNow.value + c.life;
      const [at, go, size, way, body] = k.of;
      at.setXYZW(i, c.at.x, c.at.y, c.at.z, uNow.value);
      go.setXYZW(i, c.go.x, c.go.y, c.go.z, c.life);
      size.setXYZW(i, c.size, c.floor, Math.random(), c.glow ?? 0);
      way.setXYZW(i, c.falls, c.drag, downAt(c.at.y - c.floor, c.go.y, c.falls), c.shine ?? 0);
      body.setXYZ(i, ...(c.body as [number, number, number]));
      k.dirty = true;
    },
    update(time) {
      uNow.value = time;
      for (const k of kinds.values()) {
        let last = -1;
        for (let i = 0; i < MOST; i++) if (k.ends[i] > time) last = i;
        k.mesh.visible = last >= 0;
        k.geo.instanceCount = last + 1;
        if (!k.dirty) continue;
        k.dirty = false;
        for (const a of k.of) a.needsUpdate = true;
      }
    },
  };
}
