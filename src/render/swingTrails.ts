/**
 * The track of a blow (round 83; render only, read-only on the simulation): while the investigator's weapon is
 * cutting, the line its edge draws is left in the air for a fraction of a second, a ribbon from the weapon's
 * farthest point to a point back along it: a bright hair along the way the point went, a sheen behind it, both fading
 * with age, so the arc a blow takes and how wide it was are seen. Nothing is drawn for a weapon at rest, a shot or a
 * guard. Its geometry is one fixed ribbon through the last few samples, rounded between them (render/bodyTrails.ts
 * `curve`); it breaks at the start of each new blow. Laid smoothly over the picture, not dithered (2027-01-02, asked:
 * "eliminate all low-quality artifacts"): a ribbon this thin was a row of dots.
 */

import * as THREE from 'three';
import { COAT_FX } from '../data/ailLook';
import { SWING_TRAIL } from '../data/fxTuning';
import type { V3 } from '../core/geom';
import { OVER } from './blend';
import { curve } from './bodyTrails';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import { worldUniforms } from './worldMaterial';

const VERT = /* glsl */ `
uniform float uFogNear;
uniform float uFogFar;
attribute float aAlpha;
attribute float aAcross;
varying float vAlpha;
varying float vAcross;
varying float vFog;
void main() {
  vAlpha = aAlpha;
  vAcross = aAcross;
  vec4 vp = viewMatrix * modelMatrix * vec4(position, 1.0);
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  gl_Position = projectionMatrix * vp;
}
`;

const FRAG = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;
varying float vAcross;
varying float vFog;
void main() {
  float px = max(fwidth(vAcross), 1e-4);
  float line = smoothstep(1.0 - max(${SWING_TRAIL.line.toFixed(2)}, 1.6 * px), 1.0 - 0.6 * px, vAcross); // the way the point went: never thinner than a pixel
  float a = vAlpha * (1.0 - vFog) * max(line, ${SWING_TRAIL.sheen.toFixed(2)} * vAcross * vAcross);
  if (a < 0.01) discard;
  gl_FragColor = vec4(uColor * mix(0.8, 1.15, line), a);
}
`;

/** The edge of a weapon in the hand's frame: its farthest point from the grip, and a point back along it. Cached by geometry. */
const edges = new WeakMap<THREE.BufferGeometry, { tip: THREE.Vector3; base: THREE.Vector3 }>();
export function edgeOf(mesh: THREE.Mesh): { tip: THREE.Vector3; base: THREE.Vector3 } {
  const geo = mesh.geometry;
  let e = edges.get(geo);
  if (!e) {
    const p = geo.getAttribute('position');
    const tip = new THREE.Vector3();
    let far = -1;
    for (let i = 0; i < p.count; i++) {
      const d = p.getX(i) ** 2 + p.getY(i) ** 2 + p.getZ(i) ** 2;
      if (d > far) [far, tip.x, tip.y, tip.z] = [d, p.getX(i), p.getY(i), p.getZ(i)];
    }
    e = { tip, base: tip.clone().multiplyScalar(1 - Math.min(SWING_TRAIL.width, Math.sqrt(far) * 0.75) / Math.max(0.05, Math.sqrt(far))) };
    edges.set(geo, e);
  }
  return e;
}

interface Sample {
  tip: THREE.Vector3;
  base: THREE.Vector3;
  at: number; // render seconds
  start: boolean; // the first of a blow: the ribbon does not run back through the gap before it
}

/** How much of a sample is left `age` seconds after it was laid. */
export const trailAlpha = (age: number): number => (age < 0 || age >= SWING_TRAIL.life ? 0 : (1 - age / SWING_TRAIL.life) ** 1.5 * SWING_TRAIL.alpha);

/** The edge of a weapon that is cutting, in the world, and the colour of the oil on it (bladeCoat.ts). */
export interface SwingEdge {
  tip: THREE.Vector3;
  base: THREE.Vector3;
  oil?: Rgb;
}

export interface SwingTrails {
  /** Each drawn frame: the weapon's edge in world space while it is cutting, or null; `time` is render seconds. */
  update(edge: SwingEdge | null, time: number): void;
}

export function createSwingTrails(scene: THREE.Scene): SwingTrails {
  const kept = SWING_TRAIL.samples;
  const parts = SWING_TRAIL.between;
  const n = (kept - 1) * parts + 1; // the rows of the ribbon
  const geo = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage);
  const alpha = new THREE.BufferAttribute(new Float32Array(n * 2), 1).setUsage(THREE.DynamicDrawUsage);
  const across = new THREE.BufferAttribute(new Float32Array(n * 2), 1);
  for (let i = 0; i < n; i++) [across.array[i * 2], across.array[i * 2 + 1]] = [0, 1]; // base, then tip
  const index: number[] = [];
  for (let i = 0; i < n - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  geo.setAttribute('position', pos);
  geo.setAttribute('aAlpha', alpha);
  geo.setAttribute('aAcross', across);
  geo.setIndex(index);
  const material = new THREE.ShaderMaterial({
    uniforms: { uFogNear: worldUniforms.uFogNear, uFogFar: worldUniforms.uFogFar, uColor: { value: new THREE.Color(...SWING_TRAIL.color) } },
    vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, forceSinglePass: true, transparent: true, depthWrite: false, ...OVER,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 2;
  scene.add(mesh);
  const samples: Sample[] = []; // newest first
  let was = false;

  return {
    update(edge, time) {
      if (edge) (material.uniforms.uColor.value as THREE.Color).setRGB(...(edge.oil ? mixRgb(SWING_TRAIL.color, scaleRgb(edge.oil, 1.15), COAT_FX.trail) : SWING_TRAIL.color));
      if (edge) {
        const last = samples[0];
        if (!last || last.tip.distanceToSquared(edge.tip) > 1e-6) {
          samples.unshift({ tip: edge.tip.clone(), base: edge.base.clone(), at: time, start: !was });
          if (samples.length > kept) samples.pop();
        }
      }
      was = !!edge;
      while (samples.length && time - samples[samples.length - 1].at >= SWING_TRAIL.life) samples.pop();
      let used = 0;
      const row = (base: V3, tip: V3, at: number): void => {
        pos.setXYZ(used * 2, base.x, base.y, base.z);
        pos.setXYZ(used * 2 + 1, tip.x, tip.y, tip.z);
        alpha.array[used * 2] = alpha.array[used * 2 + 1] = trailAlpha(time - at);
        used++;
      };
      const begun = samples.findIndex((s) => s.start); // (a blow begins there: what is older is another blow's)
      const of = begun < 0 ? samples : samples.slice(0, begun + 1);
      of.forEach((s, i) => {
        row(s.base, s.tip, s.at);
        const on = of[i + 1];
        if (!on) return;
        const [before, after] = [of[i - 1] ?? s, of[i + 2] ?? on];
        for (let k = 1; k < parts; k++) {
          const t = k / parts;
          row(curve(before.base, s.base, on.base, after.base, t), curve(before.tip, s.tip, on.tip, after.tip, t), s.at + (on.at - s.at) * t);
        }
      });
      mesh.visible = used >= 2;
      if (!mesh.visible) return;
      geo.setDrawRange(0, (used - 1) * 6);
      pos.needsUpdate = alpha.needsUpdate = true;
    },
  };
}
