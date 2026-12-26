/**
 * The silver key as it goes to ash in the hand (2026-12-25): it crumbles from its bit to its bow, and what was metal lies a moment in the palm as grey flakes, slides between the
 * fingers and falls, turning, as ash does. The same at the same moment. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import { box, tint } from '../meshKit';
import type { Rgb } from '../palette';
import { rod } from './furnish';
import type { Kit } from './setKit';

const SILVER: Rgb = [0.85, 0.87, 0.9];
const [TIP, END] = [0.046, -0.06]; // along the key, metres: its bit's end and its bow's
const COUNT = 560;
const EATEN = 0.7; // the share of the whole time in which the key is eaten
const SECONDS = 4; // what the whole of it lasts (data/filmsEnding.ts `ash`)
const SIZE = 1.3;

export interface KeyAsh {
  /** `gone`: 0 whole, 1 all of it fallen; the key lies at `at`, turned by `yaw`; `slips`: the way it runs off the palm. */
  at(gone: number, at: THREE.Vector3, yaw: number, slips: THREE.Vector3): void;
  hide(): void;
}

/** Its triangles from the bit back to the bow, so that drawing fewer of them draws less of the key. */
function fromTheBit(g: THREE.BufferGeometry): void {
  const pos = g.getAttribute('position');
  const order = Array.from({ length: pos.count / 3 }, (_, i) => i).sort((a, b) => pos.getX(b * 3) + pos.getX(b * 3 + 1) + pos.getX(b * 3 + 2) - pos.getX(a * 3) - pos.getX(a * 3 + 1) - pos.getX(a * 3 + 2)).reverse();
  for (const name of Object.keys(g.attributes)) {
    const a = g.getAttribute(name) as THREE.BufferAttribute;
    const was = a.array.slice();
    const n = a.itemSize * 3;
    order.forEach((from, to) => a.array.set(was.subarray(from * n, from * n + n), to * n));
  }
}

export function keyAsh(kit: Kit): KeyAsh {
  const shaft = Array.from({ length: 30 }, (_, i) => rod([-0.03 + i * 0.0025, 0, 0], [-0.0275 + i * 0.0025, 0, 0], 0.0032, SILVER, 10));
  const key = kit.thing('metal', [
    ...shaft,
    tint(new THREE.TorusGeometry(0.0135, 0.0033, 12, 44).rotateX(Math.PI / 2).translate(-0.043, 0, 0), SILVER),
    tint(new THREE.TorusGeometry(0.0042, 0.0016, 12, 36).rotateY(Math.PI / 2).translate(-0.024, 0, 0), SILVER),
    box(0.012, 0.003, 0.016, 0.036, 0, 0.009, SILVER), box(0.005, 0.003, 0.012, 0.022, 0, 0.007, SILVER),
  ]);
  key.name = 'filmKey';
  key.scale.setScalar(SIZE);
  fromTheBit(key.geometry);
  const triangles = key.geometry.getAttribute('position').count / 3;
  const place = key.geometry.getAttribute('position');
  const flakes = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), new THREE.MeshBasicMaterial(), COUNT);
  flakes.frustumCulled = false;
  kit.root.add(flakes);
  const rng = createRng(4);
  const seeds = Array.from({ length: COUNT }, (_, i) => ({ born: i / COUNT, a: rng(), b: rng(), c: rng(), d: rng() }));
  const tone = new THREE.Color();
  seeds.forEach(({ d }, i) => {
    const l = 0.32 + 0.42 * d * d;
    flakes.setColorAt(i, tone.setRGB(l, l * 0.96, l * 0.9));
  });
  const [m, q, e, p, size, down] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)];
  return {
    hide() {
      key.visible = flakes.visible = false;
    },
    at(gone, at, yaw, slips) {
      const eaten = Math.min(1, gone / EATEN);
      const front = TIP + (END - TIP) * eaten;
      let left = triangles;
      while (left > 0 && (place.getX(left * 3 - 1) + place.getX(left * 3 - 2) + place.getX(left * 3 - 3)) / 3 > front) left--;
      key.visible = left > 0;
      key.geometry.setDrawRange(0, left * 3);
      key.position.copy(at);
      key.rotation.set(0, yaw, 0);
      flakes.visible = gone > 0 && gone < 1;
      if (!flakes.visible) return;
      const across = slips.clone().cross(down).normalize();
      seeds.forEach(({ born, a, b, c, d }, i) => {
        const age = (gone - born * EATEN) * SECONDS;
        const rest = 0.25 + 0.7 * b; // it lies this long, then slides for as long as it takes, then falls
        const slide = Math.min(1, Math.max(0, age - rest) / (0.3 + 0.3 * c));
        const fall = Math.max(0, age - rest - 0.3 - 0.3 * c);
        p.set((TIP + (END - TIP) * born) * SIZE, 0, (c - 0.5) * 0.012).applyAxisAngle(down, yaw).add(at);
        p.y -= 0.007 * Math.min(1, age * 5) - 0.002 * a;
        const gap = (Math.floor(a * 3) - 1) * 0.021; // which two fingers it goes between
        const here = p.clone().sub(at).dot(across);
        p.addScaledVector(slips, 0.045 * slide * slide * (0.7 + 0.6 * d)).addScaledVector(across, (gap - here) * slide);
        p.y -= 0.012 * slide * slide + 0.55 * fall * fall * (0.35 + 0.65 * c);
        p.x += fall * 0.05 * (d - 0.35) + 0.012 * fall * Math.sin(age * 7 + a * 9);
        p.z += fall * 0.05 * (b - 0.4) + 0.012 * fall * Math.cos(age * 6 + c * 9);
        const s = age <= 0 ? 0 : (0.0007 + 0.0019 * a * a) * Math.max(0, 1 - Math.max(0, fall - 0.7) * 2.5);
        q.setFromEuler(e.set(a * 6 + fall * 9 * b, b * 6 + fall * 7 * c, c * 6));
        flakes.setMatrixAt(i, m.compose(p, q, size.set(s, s * 0.35, s * 1.3)));
      });
      flakes.instanceMatrix.needsUpdate = true;
    },
  };
}
