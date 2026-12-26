/**
 * The silver key as it goes to ash in the hand (2026-12-25; its form is silverKey.ts's since 2026-12-26): it crumbles from its bit to its bow along an edge that is never straight, and what was metal
 * lies a moment in the palm, fine and grey, runs out between the fingers and falls as ash does, some of it carried off on the air; a little heap of it stays. The same at the same moment. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRng } from '../../core/rng';
import type { Kit } from './setKit';
import { KEY, silverKey } from './silverKey';

const LONG = 0.118; // metres, of the whole key
const SIZE = LONG / (KEY.head - KEY.foot);
const [TIP, END] = [(-KEY.foot - 0.016) * SIZE, (-KEY.head - 0.016) * SIZE]; // along x, as it lies: its bit's end and its bow's
const COUNT = 3200;
const EATEN = 0.74; // the share of the whole time in which the key is eaten
const SECONDS = 4; // what the whole of it lasts (data/filmsEnding.ts `ash`)
const EDGE = 0.011; // how ragged the edge is that eats it, metres

export interface KeyAsh {
  /** `gone`: 0 whole, 1 all of it fallen; the key lies at `at`, turned as `lies` says; `slips`: the way it runs off the palm. */
  at(gone: number, at: THREE.Vector3, lies: THREE.Quaternion, slips: THREE.Vector3): void;
  hide(): void;
}

/** Its triangles in the order they are eaten: from the bit back to the bow, some before their time. Gives the place on x at which each goes. */
function fromTheBit(g: THREE.BufferGeometry): Float32Array {
  const pos = g.getAttribute('position');
  const lump = (x: number, y: number, z: number): number => Math.sin(x * 900 + 1.3 * Math.sin(z * 700)) * 0.5 + Math.sin(z * 1300 + y * 1700) * 0.3 + Math.sin(x * 2900 + z * 2300) * 0.2;
  const when = Array.from({ length: pos.count / 3 }, (_, i) => {
    const [x, y, z] = [0, 1, 2].map((a) => (pos.array[i * 9 + a] + pos.array[i * 9 + 3 + a] + pos.array[i * 9 + 6 + a]) / 3);
    return x + EDGE * lump(x, y, z);
  });
  const order = when.map((_, i) => i).sort((a, b) => when[a] - when[b]);
  for (const name of Object.keys(g.attributes)) {
    const a = g.getAttribute(name) as THREE.BufferAttribute;
    const was = a.array.slice();
    const n = a.itemSize * 3;
    order.forEach((from, to) => a.array.set(was.subarray(from * n, from * n + n), to * n));
  }
  return new Float32Array(order.map((i) => when[i]));
}

export function keyAsh(kit: Kit): KeyAsh {
  const whole = mergeGeometries(silverKey().map((g) => (g.index ? g.toNonIndexed() : g)));
  whole.translate(0, 0.016, 0).scale(SIZE, SIZE, SIZE).rotateZ(-Math.PI / 2).rotateX(Math.PI / 2).rotateY(Math.PI); // (laid flat, its bit toward +x)
  const key = kit.thing('metal', whole);
  key.name = 'filmKey';
  const goes = fromTheBit(key.geometry);
  const flakes = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), new THREE.MeshBasicMaterial(), COUNT);
  flakes.frustumCulled = false;
  kit.root.add(flakes);
  const rng = createRng(4);
  const seeds = Array.from({ length: COUNT }, (_, i) => ({ born: (i + rng()) / COUNT, a: rng(), b: rng(), c: rng(), d: rng(), e: rng() }));
  const tone = new THREE.Color();
  seeds.forEach(({ d, e }, i) => {
    const l = d > 0.985 ? 0.6 : 0.17 + 0.3 * e * e;
    flakes.setColorAt(i, tone.setRGB(l, l * 0.97, l * 0.93));
  });
  const [m, q, e, p, size, up] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)];
  return {
    hide() {
      key.visible = flakes.visible = false;
    },
    at(gone, at, lies, slips) {
      const front = TIP + EDGE + (END - TIP - 2 * EDGE) * Math.min(1, gone / EATEN);
      let left = goes.length;
      if (gone > 0) while (left > 0 && goes[left - 1] > front) left--;
      key.visible = left > 0;
      key.geometry.setDrawRange(0, left * 3);
      key.position.copy(at);
      key.quaternion.copy(lies);
      flakes.visible = gone > 0;
      if (!flakes.visible) return;
      const across = slips.clone().cross(up).normalize();
      seeds.forEach(({ born, a, b, c, d, e: f }, i) => {
        const age = (gone - born * EATEN) * SECONDS;
        const [stays, blown] = [f < 0.3, f > 0.86];
        const rest = 0.12 + 0.6 * b * b; // it lies this long, then slides for as long as it takes, then falls
        const long = 0.22 + 0.3 * c;
        const slide = stays ? 0 : Math.min(1, Math.max(0, age - rest) / long);
        const fall = stays ? 0 : Math.max(0, age - rest - long);
        const r = Math.sqrt(-2 * Math.log(1 - 0.98 * a)) * 0.0075;
        p.set(TIP + (END - TIP) * born, 0, (c - 0.5) * (born < 0.3 ? 0.022 : 0.01)).applyQuaternion(lies);
        const sunk = Math.min(1, Math.max(0, age) * 3.2);
        p.x += (Math.cos(d * 40) * r - p.x) * 0.72 * sunk * sunk; // (it gathers in the hollow of the hand)
        p.z += (Math.sin(d * 40) * r - p.z) * 0.72 * sunk * sunk;
        p.y -= 0.0062 * sunk - (stays ? 0.0045 * Math.exp(-((r / 0.011) ** 2)) * b * sunk : 0);
        const gap = (Math.floor(b * 2.999) - 1) * 0.02; // which two fingers it goes between
        const aside = p.dot(across);
        p.addScaledVector(slips, 0.052 * slide * slide * (0.8 + 0.4 * d)).addScaledVector(across, (gap + 0.013 * (d - 0.5) * (1 - 0.6 * slide) + 0.004 * Math.sin(slide * 5 + c * 20) - aside) * slide);
        p.y -= 0.014 * slide * slide;
        const speed = blown ? 0.05 + 0.1 * c : 0.34 + 0.42 * c; // (what falls through air falls no faster than this)
        const ran = fall - 0.13 * (1 - Math.exp(-fall / 0.13));
        p.y -= speed * ran;
        const drift = blown ? 0.16 : 0.035;
        p.x += drift * ran * (0.75 + 0.5 * d) + (blown ? 0.03 : 0.008) * Math.sin(age * (3 + 3 * c) + a * 9) * Math.min(1, fall * 2);
        p.z -= drift * 0.55 * ran * (0.5 + d) - (blown ? 0.03 : 0.008) * Math.cos(age * (3 + 2 * b) + c * 9) * Math.min(1, fall * 2);
        const s = age <= 0 ? 0 : (0.0003 + 0.0008 * c * c * c) * (blown ? 0.8 : 1);
        q.setFromEuler(e.set(a * 6 + fall * 9 * b, b * 6 + fall * 7 * c, c * 6));
        flakes.setMatrixAt(i, m.compose(p.add(at), q, size.set(s, s * 0.35, s * 1.3)));
      });
      flakes.instanceMatrix.needsUpdate = true;
    },
  };
}
