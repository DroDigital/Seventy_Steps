/**
 * The tails of the magah birds as they are drawn (2027-01-01; data/wondersFaunaWing.ts MAGAH.tail; magahLife.ts has how each feather moves): five feathers to a bird, each a strip along its
 * chain of joints, all of them one mesh. What is in the strip, its colours and its barbs, is the shader's (shaders/magah.ts). Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { MAGAH } from '../../data/wondersFaunaWing';
import { MAGAH_FRAG, MAGAH_VERT } from '../shaders/magah';
import { worldUniforms } from '../worldMaterial';
import type { Feather } from './magahLife';

const T = MAGAH.tail;
const ROWS = (T.joints - 1) * 2 + 1; // (twice as many as there are joints, along the curve through them)
const ease = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** How wide it is at each row: a wire at its root, a feather, a wire again, and the disc at its end. */
const WIDE = Float32Array.from({ length: ROWS }, (_, i) => {
  const v = i / (ROWS - 1);
  const blade = T.wide * ease(0, 0.16, v) * (1 - 0.72 * ease(0.5, 0.84, v));
  const disc = T.eye * Math.sqrt(Math.max(0, 1 - ((v - 0.932) / 0.07) ** 2));
  return Math.max(0.004, blade * (1 - ease(0.84, 0.87, v) * 0.6), disc);
});

export interface Tails {
  begin(): void;
  /** One feather: `across`: the way its flat lies, where it grows; `ran`: how many of its colours have gone by; `seen` (0..1). */
  put(f: Feather, across: V3, size: number, ran: number, seen: number): void;
  end(): void;
}

export function createTails(scene: THREE.Object3D, most: number): Tails {
  const verts = most * ROWS * 3;
  const geo = new THREE.BufferGeometry();
  const own = (name: string, n: number): Float32Array => {
    const a = new THREE.BufferAttribute(new Float32Array(verts * n), n).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a.array as Float32Array;
  };
  const [pos, side, along, told, wide] = [own('position', 3), own('aSide', 3), own('aAlong', 3), own('aFeather', 4), own('aWide', 1)];
  const index = new Uint32Array(most * (ROWS - 1) * 12);
  for (let f = 0, k = 0; f < most; f++) for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < 2; c++) {
    const a = (f * ROWS + r) * 3 + c;
    for (const i of [a, a + 1, a + 3, a + 1, a + 4, a + 3]) index[k++] = i;
  }
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.setDrawRange(0, 0);
  const material = new THREE.ShaderMaterial({
    uniforms: { ...worldUniforms, uSeven: { value: MAGAH.seven.map(([r, g, b]) => new THREE.Vector3(r, g, b)) }, uTail: { value: new THREE.Vector4(T.turns, T.sheen, T.flash, T.flashes) } },
    vertexShader: MAGAH_VERT, fragmentShader: MAGAH_FRAG, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  let n = 0;
  const [p, q, s, was] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

  /** The curve through the joints at row `r`: on a joint, or between two. */
  const point = (now: Float32Array, r: number, out: THREE.Vector3): THREE.Vector3 => {
    const i = r >> 1;
    const at = (k: number, c: number): number => now[Math.min(T.joints - 1, Math.max(0, k)) * 3 + c]!;
    if (!(r & 1)) return out.set(at(i, 0), at(i, 1), at(i, 2));
    const mid = (c: number): number => (9 * (at(i, c) + at(i + 1, c)) - at(i - 1, c) - at(i + 2, c)) / 16;
    return out.set(mid(0), mid(1), mid(2));
  };

  return {
    begin() {
      n = 0;
    },
    put(f, across, size, ran, seen) {
      if (n >= most || seen <= 0) return;
      const at = n++ * ROWS * 3;
      was.set(across.x, across.y, across.z);
      for (let r = 0; r < ROWS; r++) {
        point(f.now, r, p);
        point(f.now, Math.min(ROWS - 1, r + 1), q);
        if (r === ROWS - 1) q.copy(p).multiplyScalar(2).sub(point(f.now, r - 1, s));
        q.sub(p).normalize();
        s.copy(was).addScaledVector(q, -was.dot(q)); // (its flat is carried along the shaft, and turns no more than the shaft does)
        if (s.lengthSq() < 1e-6) s.set(q.z, 0, -q.x);
        s.normalize();
        was.copy(s);
        for (let c = 0; c < 3; c++) {
          const v = at + r * 3 + c;
          pos.set([p.x, p.y, p.z], v * 3);
          side.set([s.x, s.y, s.z], v * 3);
          along.set([q.x, q.y, q.z], v * 3);
          told.set([c - 1, r / (ROWS - 1), ran, seen], v * 4);
          wide[v] = WIDE[r]! * size;
        }
      }
    },
    end() {
      mesh.visible = n > 0;
      geo.setDrawRange(0, n * (ROWS - 1) * 12);
      if (!n) return;
      for (const a of Object.values(geo.attributes) as THREE.BufferAttribute[]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * ROWS * 3 * a.itemSize);
        a.needsUpdate = true;
      }
    },
  };
}
