/**
 * The track of a blow (round 83; render only, read-only on the simulation): while the investigator's weapon is
 * cutting, the line its edge draws is left in the air for a fraction of a second, a dithered ribbon from the weapon's
 * farthest point to a point back along it, brightest at the point and fading with age, so the arc a blow takes and
 * how wide it was are seen. Of an oiled blade it is the oil
 * that is left there, in its own shapes, longer, and falling or rising as it would (shaders/swingTrail.ts; data/oilLook.ts `OIL_TRAIL`). Nothing is drawn for a weapon at rest, a
 * shot or a guard. Its geometry is one fixed ribbon through the last few samples, rounded between them
 * (render/bodyTrails.ts `curve`); it breaks at the start of each new blow.
 */

import * as THREE from 'three';
import { BLADE_OIL_IDS, type BladeOilId } from '../data/bladeOils';
import { SWING_TRAIL } from '../data/fxTuning';
import { OIL_TRAIL } from '../data/oilLook';
import type { V3 } from '../core/geom';
import { curve } from './bodyTrails';
import { flameRampValues } from './flameRamp';
import { SWING_FRAG, SWING_VERT } from './shaders/swingTrail';
import { worldUniforms } from './worldMaterial';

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
  run: number; // metres its point has gone...
  begun: number; // ...and since this blow began
  start: boolean; // the first of a blow: the ribbon does not run back through the gap before it
}

/** How much of a sample of bare steel's is left `age` seconds after it was laid. */
export const trailAlpha = (age: number): number => (age < 0 || age >= SWING_TRAIL.life ? 0 : (1 - age / SWING_TRAIL.life) ** 1.5 * SWING_TRAIL.alpha);

/** The edge of a weapon that is cutting, in the world, and the oil on it with how much of it is left (bladeCoat.ts). */
export interface SwingEdge {
  tip: THREE.Vector3;
  base: THREE.Vector3;
  oil?: { oil: BladeOilId; share: number };
}

export interface SwingTrails {
  /** Each drawn frame: the weapon's edge in world space while it is cutting, or null; `time` is render seconds. */
  update(edge: SwingEdge | null, time: number): void;
}

const OFTEN = 1 / 66; // seconds from one edge kept to the next, however often the picture is drawn

export function createSwingTrails(scene: THREE.Scene): SwingTrails {
  const longest = Math.max(SWING_TRAIL.life, ...Object.values(OIL_TRAIL).map((t) => t.life));
  const kept = Math.max(SWING_TRAIL.samples, Math.ceil(longest / OFTEN) + 1);
  const parts = SWING_TRAIL.between;
  const n = (kept - 1) * parts + 1 + 8; // the rows of the ribbon, and some to part two blows by
  const geo = new THREE.BufferGeometry();
  const buffer = (size: number): THREE.BufferAttribute => new THREE.BufferAttribute(new Float32Array(n * 2 * size), size).setUsage(THREE.DynamicDrawUsage);
  const [pos, old, across] = [buffer(3), buffer(1), buffer(3)];
  const index: number[] = [];
  for (let i = 0; i < n - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  geo.setAttribute('position', pos);
  geo.setAttribute('aAge', old);
  geo.setAttribute('aAcross', across);
  geo.setIndex(index);
  const track = new THREE.Vector3(-1, SWING_TRAIL.alpha, SWING_TRAIL.width);
  const { uFogNear, uFogFar, uAmbient, uLightColor, uMoonRound, uTime } = worldUniforms;
  const material = new THREE.ShaderMaterial({
    uniforms: { uFogNear, uFogFar, uAmbient, uLightColor, uMoonRound, uTime, uColor: { value: new THREE.Color(...SWING_TRAIL.color) }, uTrack: { value: track }, uFlameRamp: { value: flameRampValues() } },
    vertexShader: SWING_VERT, fragmentShader: SWING_FRAG, side: THREE.DoubleSide, depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 2;
  scene.add(mesh);
  const samples: Sample[] = []; // newest first
  let was = false;
  let [life, falls] = [SWING_TRAIL.life as number, 0];

  /** The edge now: one more, or the newest moved on. */
  function keep(edge: SwingEdge, time: number): void {
    const [first, second] = samples;
    if (first && was && first.tip.distanceToSquared(edge.tip) <= 1e-6) return;
    if (first && second && was && !first.start && time - second.at < OFTEN) {
      const on = second.tip.distanceTo(edge.tip);
      [first.run, first.begun] = [second.run + on, second.begun + on];
      first.tip.copy(edge.tip);
      first.base.copy(edge.base);
      first.at = time;
      return;
    }
    const on = first && was ? first.tip.distanceTo(edge.tip) : 0;
    samples.unshift({ tip: edge.tip.clone(), base: edge.base.clone(), at: time, run: first ? first.run + (was ? on : 1.7) : 0, begun: was && first ? first.begun + on : 0, start: !was });
    if (samples.length > kept) samples.pop();
  }

  return {
    update(edge, time) {
      if (edge) {
        const look = edge.oil && OIL_TRAIL[edge.oil.oil];
        track.set(edge.oil ? BLADE_OIL_IDS.indexOf(edge.oil.oil) : -1, look ? look.alpha * edge.oil!.share : SWING_TRAIL.alpha, edge.tip.distanceTo(edge.base));
        [life, falls] = look ? [look.life, look.falls] : [SWING_TRAIL.life, 0];
        keep(edge, time);
      }
      was = !!edge;
      while (samples.length && time - samples[samples.length - 1].at >= life) samples.pop();
      let used = 0;
      const row = (base: V3, tip: V3, at: number, run: number, begun: number, gone = false): void => {
        if (used >= n) return;
        const sunk = (falls * (time - at) ** 2) / 2;
        pos.setXYZ(used * 2, base.x, base.y - sunk, base.z);
        pos.setXYZ(used * 2 + 1, tip.x, tip.y - sunk, tip.z);
        old.array[used * 2] = old.array[used * 2 + 1] = gone ? 1 : Math.min(1, Math.max(0, (time - at) / life));
        across.setXYZ(used * 2, 0, run, begun);
        across.setXYZ(used * 2 + 1, 1, run, begun);
        used++;
      };
      const begun = samples.findIndex((s) => s.start); // (a blow begins there: what is older is another blow's, which bare steel leaves no track of)
      const of = begun < 0 || track.x >= 0 ? samples : samples.slice(0, begun + 1);
      of.forEach((s, i) => {
        row(s.base, s.tip, s.at, s.run, s.begun);
        const on = of[i + 1];
        if (!on) return;
        if (s.start) { // (and nothing is drawn from the one to the other)
          row(s.base, s.tip, s.at, s.run, s.begun, true);
          row(on.base, on.tip, on.at, on.run, on.begun, true);
          return;
        }
        const before = of[i - 1] && !of[i - 1].start ? of[i - 1] : s;
        const after = on.start ? on : of[i + 2] ?? on;
        for (let k = 1; k < parts; k++) {
          const t = k / parts;
          row(curve(before.base, s.base, on.base, after.base, t), curve(before.tip, s.tip, on.tip, after.tip, t), s.at + (on.at - s.at) * t, s.run + (on.run - s.run) * t, s.begun + (on.begun - s.begun) * t);
        }
      });
      mesh.visible = used >= 2;
      if (!mesh.visible) return;
      geo.setDrawRange(0, (used - 1) * 6);
      pos.needsUpdate = old.needsUpdate = across.needsUpdate = true;
    },
  };
}
