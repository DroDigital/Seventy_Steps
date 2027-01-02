/**
 * The lights of those he stood by, in their own windows and doors (2027-01-02; docs/OUTSIDENESS.md 8.3, 8.5, 8.7): a candle set behind the glass and put out again, a lamp lifted and set
 * down, a lit window turned up, a door left open by a hand's breadth. Never a hand and never a shape: what is drawn is a flame behind a dark pane, the warmth it throws on the glass about
 * it, and its light on what is before the house. Render only.
 */

import * as THREE from 'three';
import { REGIONS } from '../../data/regions';
import { propDrop } from '../../world/propDrop';
import type { Prop } from '../../world/props';
import type { ShutInSpot } from '../../world/shutInAt';
import { ADDED } from '../blend';
import { createHalos } from '../halos';
import { glassDepth, leafDepth, LEAF } from '../houseDetail';
import { housePieces } from '../houseMesh';
import { houseShape } from '../houseShape';
import { kindle, standFire } from '../looseFires';
import { regionStone } from '../propMeshes';
import { worldUniforms } from '../worldMaterial';

const WARM = [1, 0.66, 0.32] as const;
const MOST = 110;
const PANE = { w: 0.7, h: 1.05, sill: 0.34 } as const; // metres: the glass, and how far under its middle a candle stands on the sill
const PROUD = 0.02;
const SEEN = 70; // metres from the lens

/** A window of somebody's, in the world. */
export interface Glass { x: number; y: number; z: number; yaw: number }

const THICK = 0.03; // metres from the middle of a pane to its face (houseMesh.ts)
const windows = new WeakMap<Prop, readonly Glass[]>();
/** The dark windows in a house's front, the nearest to its door first. A house never asked about before costs the making of its shape: one a frame. */
export function glassesOf(p: Prop, region: string): readonly Glass[] {
  let all = windows.get(p);
  if (!all) {
    const stone = regionStone(REGIONS.find((r) => r.id === region)!);
    const { wd, style } = houseShape(p, stone, region);
    all = housePieces(p, stone, region).flatMap((q) => q.dark ?? []).sort((a, b) => Math.abs(a[0]) - Math.abs(b[0])).map(([x, y]) => at(p, x, y, wd + glassDepth(style) + THICK + PROUD));
    windows.set(p, all);
  }
  return all;
}
/** The first of them; null where it has none. */
export const glassOf = (p: Prop, region: string): Glass | null => glassesOf(p, region)[0] ?? null;
export const asked = (p: Prop): boolean => windows.has(p);

/** A point of a house's own frame, in the world. */
function at(p: Prop, x: number, y: number, z: number): Glass {
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  return { x: p.x + x * c + z * s, y: p.y - propDrop(p) + y, z: p.z - x * s + z * c, yaw: p.yaw };
}

/** The window of somebody shut in, and the crack of their door and its step. */
export const litGlass = (s: ShutInSpot): Glass => ({ ...s.window, yaw: s.house.yaw });
export function crackOf(s: ShutInSpot, region: string): { crack: Glass; step: Glass } {
  const { wd, style } = houseShape(s.house, regionStone(REGIONS.find((r) => r.id === region)!), region);
  return { crack: at(s.house, LEAF.w / 2 - 0.035, LEAF.foot + LEAF.h / 2, wd - leafDepth(style) + 0.05), step: at(s.house, 0.15, 0.55, wd + 0.7) };
}

const VERT = /* glsl */ `
attribute vec4 aGlow; // where its flame is on it (across, up, metres), how bright, and how broad the warmth about it
attribute vec3 aHalf; // half its breadth and height, and whether it is lit all over (a crack)
uniform float uFogNear;
uniform float uFogFar;
varying vec2 vQ;
varying vec4 vGlow;
varying float vAll;
varying float vKeep;
varying vec2 vHalf;
void main() {
  vQ = position.xy * 2.0 * aHalf.xy;
  vHalf = aHalf.xy;
  vGlow = aGlow;
  vAll = aHalf.z;
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position.xy * 2.0 * aHalf.xy, 0.0, 1.0);
  vKeep = 1.0 - 0.7 * clamp((length(mv.xyz) - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  gl_Position = projectionMatrix * mv;
}
`;
const FRAG = /* glsl */ `
varying vec2 vQ;
varying vec4 vGlow;
varying float vAll;
varying float vKeep;
varying vec2 vHalf;
void main() {
  float d = length((vQ - vGlow.xy) * vec2(1.0, 0.8));
  float warm = mix(0.62 * exp(-d * d / (vGlow.w * vGlow.w)) + 0.2, 1.0, vAll);
  vec2 bars = abs(vQ); // the sash before it
  float sash = mix(step(0.018, bars.x) * step(0.018, bars.y), 1.0, vAll);
  float edge = smoothstep(0.0, 0.03, vHalf.x - bars.x + vAll) * smoothstep(0.0, 0.03, vHalf.y - bars.y + vAll);
  gl_FragColor = vec4(vec3(${WARM.join(', ')}) * warm * vGlow.z * vKeep * mix(0.25, 1.0, sash) * edge, 1.0);
}
`;

export interface WindowLights {
  begin(eye: THREE.Vector3): void;
  /** A candle behind the glass, `lift` metres up from the sill, `power` (0..1) of it there. */
  candle(key: unknown, w: Glass, power: number, lift: number, t: number, lamp?: boolean, casts?: boolean): void;
  /** A lit window, or the crack of a door, so much brighter than it was. */
  turnedUp(key: unknown, w: Glass, power: number): void;
  ajar(key: unknown, crack: Glass, step: Glass, power: number): void;
  finish(): void;
}

export function createWindowLights(scene: THREE.Scene): WindowLights {
  const geo = new THREE.PlaneGeometry(1, 1);
  const glow = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  const half = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3);
  geo.setAttribute('aGlow', glow);
  geo.setAttribute('aHalf', half);
  const material = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uFogNear: worldUniforms.uFogNear, uFogFar: worldUniforms.uFogFar }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...ADDED });
  const mesh = new THREE.InstancedMesh(geo, material, MOST);
  mesh.frustumCulled = false;
  mesh.name = 'company-windows';
  mesh.count = 0;
  mesh.visible = false;
  scene.add(mesh);
  const halos = createHalos(MOST, 0.5, true);
  scene.add(halos.mesh);
  const from = new THREE.Vector3();
  const m = new THREE.Matrix4();
  const lit = new Set<unknown>();
  let now = new Set<unknown>();

  const pane = (w: Glass, [x, y]: readonly [number, number], power: number, wide: number, [hx, hy]: readonly [number, number], all: number): void => {
    if (mesh.count >= MOST || power < 0.01) return;
    const i = mesh.count++;
    mesh.setMatrixAt(i, m.makeRotationY(w.yaw).setPosition(w.x, w.y, w.z));
    glow.setXYZW(i, x, y, power, wide);
    half.setXYZ(i, hx, hy, all);
  };
  const light = (key: unknown, x: number, y: number, z: number, power: number): void => {
    kindle(key, { x, y, z, kind: 'lamp', flame: 0, haloGain: 0, power, slight: true });
    now.add(key);
  };
  const near = (w: Glass): boolean => Math.hypot(w.x - from.x, w.z - from.z) < SEEN;

  return {
    begin(eye) {
      from.copy(eye);
      mesh.count = 0;
      now = new Set();
      halos.begin();
    },
    candle(key, w, power, lift, t, lamp = false, casts = true) {
      if (power <= 0.01 || !near(w)) return;
      const [s, c] = [Math.sin(w.yaw), Math.cos(w.yaw)];
      const waver = 0.93 + 0.07 * Math.sin(t * 9 + w.x) * Math.sin(t * 5.3 + w.z);
      const up = -PANE.sill + lift;
      const tall = lamp ? 0.17 : 0.14;
      pane(w, [0, up + tall / 2], power * waver * (lamp ? 1.9 : 1.8), lamp ? 0.5 : 0.4, [PANE.w / 2, PANE.h / 2], 0);
      const [x, y, z] = [w.x + s * 0.03, w.y + up, w.z + c * 0.03];
      standFire(x, y, z, tall * Math.min(1, power * 1.4), { form: 'wick', full: tall, own: Math.abs(w.x * 0.137) % 1 });
      halos.put(x, y + tall * 0.6, z, lamp ? 1.3 : 1.15, WARM, (lamp ? 0.7 : 0.8) * power * waver);
      if (casts) light(key, w.x + s * 0.6, w.y + up, w.z + c * 0.6, (lamp ? 0.5 : 0.42) * power * waver);
    },
    turnedUp(key, w, power) {
      if (power <= 0.01 || !near(w)) return;
      const [s, c] = [Math.sin(w.yaw), Math.cos(w.yaw)];
      pane({ ...w, x: w.x + s * 0.03, z: w.z + c * 0.03 }, [0, -0.1], power * 0.9, 0.6, [PANE.w / 2, PANE.h / 2], 0);
      halos.put(w.x + s * 0.1, w.y, w.z + c * 0.1, 1.5, WARM, 0.35 * power);
      light(key, w.x + s * 0.7, w.y - 0.2, w.z + c * 0.7, 0.55 * power);
    },
    ajar(key, crack, step, power) {
      if (power <= 0.01 || !near(crack)) return;
      pane(crack, [0, 0], power * 1.1, 1, [0.04, LEAF.h / 2], 1);
      light(key, step.x, step.y, step.z, 0.5 * power);
    },
    finish() {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = glow.needsUpdate = half.needsUpdate = true;
      halos.end();
      for (const k of lit) if (!now.has(k)) kindle(k, null), lit.delete(k);
      for (const k of now) lit.add(k);
    },
  };
}
