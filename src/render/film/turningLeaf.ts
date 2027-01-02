/**
 * A leaf of an open book that turns by itself (2027-01-01): nobody's hand is at it. Its free edge lifts first and the rest comes up after it, it stands and hesitates, goes over, and lies down from the
 * spine outwards, its edge last, for there is air under it. On its face is the page it was, on its back the page it comes to lie over: what is left open shows the same as before. Render only.
 */

import * as THREE from 'three';
import { casts } from './setKit';
import { during } from './filmMotion';
import { drawnOn, type Drawn } from './paper';

/** Across it from the spine to its edge, and along the spine. */
const [ACROSS, ALONG] = [44, 12];
/** How far its edge goes before its root as it is lifted, and behind it as it falls (of all its way); and one corner before the other. */
const [BEFORE, CORNER] = [0.55, 0.16];
const CLEAR = 0.0011; // metres over the page it lies on

export interface Leaf {
  readonly root: THREE.Group;
  /** How far over it is: 0 as it lay, 1 on the other side; only between the two is there a leaf to be seen. */
  turn(k: number): void;
}

/** A leaf of a book `wide` metres across both pages and `long` along its spine, printed as `book` is; `rise`: how high its pages lie, from the spine (0) to their edge (1). */
export function turningLeaf(book: Drawn, wide: number, long: number, rise: (x: number) => number): Leaf {
  const half = wide / 2;
  // how a page lies there, as the way it goes at each place from the spine out, in steps of one length
  const line = Array.from({ length: 201 }, (_, i) => [(i / 200) * half, rise(i / 200)] as const);
  const gone = [0];
  for (let i = 1; i < line.length; i++) gone.push(gone[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const length = gone[gone.length - 1];
  const step = length / ACROSS;
  const at = (s: number): readonly [x: number, y: number] => {
    const i = Math.min(line.length - 2, Math.max(0, gone.findIndex((g) => g > s) - 1));
    const k = Math.min(1, (s - gone[i]) / Math.max(1e-9, gone[i + 1] - gone[i]));
    return [line[i][0] + (line[i + 1][0] - line[i][0]) * k, line[i][1] + (line[i + 1][1] - line[i][1]) * k];
  };
  const lies = Array.from({ length: ACROSS }, (_, i) => {
    const [[x0, y0], [x1, y1]] = [at(i * step), at(Math.min(length - 1e-6, (i + 1) * step))];
    return Math.atan2(y1 - y0, x1 - x0);
  });
  const foot = at(0)[1];

  const count = (ACROSS + 1) * (ALONG + 1);
  const places = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const normals = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const behind = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const face: number[] = [];
  for (let j = 0; j < ALONG; j++) for (let i = 0; i < ACROSS; i++) {
    const a = j * (ACROSS + 1) + i;
    const b = a + ACROSS + 1;
    face.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const side = (back: boolean): THREE.Mesh => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', places);
    g.setAttribute('normal', back ? behind : normals);
    g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from({ length: count * 2 }, (_, n) => {
      const [i, j] = [(n >> 1) % (ACROSS + 1), Math.floor((n >> 1) / (ACROSS + 1))];
      const x = at(Math.min(length - 1e-6, i * step))[0] / half;
      return n % 2 ? 1 - j / ALONG : 0.5 + (back ? -0.5 : 0.5) * x;
    }), 2));
    g.setIndex(back ? face.slice().reverse() : face);
    const drawn = drawnOn(g, 4, 4, wide);
    drawn.material.uniforms.uMap.value = book.material.uniforms.uMap.value;
    drawn.material.side = THREE.FrontSide;
    drawn.mesh.frustumCulled = false;
    return casts(drawn.mesh);
  };
  const root = new THREE.Group();
  root.add(side(false), side(true));
  root.visible = false;

  const [u, v, n] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  return {
    root,
    turn(k) {
      root.visible = k > 0 && k < 1;
      if (!root.visible) return;
      for (let j = 0; j <= ALONG; j++) {
        const own = Math.min(1, Math.max(0, k + CORNER * (0.5 - j / ALONG) * Math.sin(Math.PI * k) ** 2));
        let [x, y] = [0, foot + CLEAR];
        for (let i = 0; i <= ACROSS; i++) {
          places.setXYZ(j * (ACROSS + 1) + i, x, y, (j / ALONG - 0.5) * long);
          if (i === ACROSS) break;
          const p = (i + 0.5) / ACROSS;
          const over = during(own + BEFORE * (p - 0.5) * Math.sin(2 * Math.PI * own) * 0.5, 0, 1);
          const way = lies[i] + (Math.PI - 2 * lies[i]) * over + 0.35 * Math.sin(Math.PI * over) * Math.sin(Math.PI * p) * (own < 0.5 ? 1 : -1) * Math.abs(Math.cos(Math.PI * own)); // (and it is bowed between its root and its edge)
          x += Math.cos(way) * step;
          y += Math.sin(way) * step;
        }
      }
      for (let j = 0; j <= ALONG; j++) for (let i = 0; i <= ACROSS; i++) {
        const o = j * (ACROSS + 1) + i;
        u.fromBufferAttribute(places, j * (ACROSS + 1) + Math.min(ACROSS, i + 1)).sub(n.fromBufferAttribute(places, j * (ACROSS + 1) + Math.max(0, i - 1)));
        v.fromBufferAttribute(places, Math.min(ALONG, j + 1) * (ACROSS + 1) + i).sub(n.fromBufferAttribute(places, Math.max(0, j - 1) * (ACROSS + 1) + i));
        n.crossVectors(v, u).normalize();
        normals.setXYZ(o, n.x, n.y, n.z);
        behind.setXYZ(o, -n.x, -n.y, -n.z);
      }
      for (const a of [places, normals, behind]) a.needsUpdate = true;
    },
  };
}
