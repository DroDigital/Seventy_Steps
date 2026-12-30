/**
 * What Alice Keezar waits with (render/personActs/alice.ts): the college's folding chair, and the empty one beside it; her black handbag, whose frame opens; the glove. Metres;
 * a chair's origin is on the floor under the middle of its seat, and it looks to +z; the bag's is the middle of its foot. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash2 } from '../../core/rng';
import { part, shade, type Figure } from '../figures';
import { box, tint } from '../meshKit';
import { BASE, mixRgb, type Rgb } from '../palette';

export const CHAIR = { high: 0.43, half: 0.215, ahead: 0.185 } as const; // to the top of its seat; half as broad; and from the middle of the seat to its front edge

const joined = (all: readonly THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(all.map((g) => (g.index ? g.toNonIndexed() : g)));

/** A bar from one point to another. */
function bar(a: readonly [number, number, number], b: readonly [number, number, number], w: number, d: number, c: Rgb): THREE.BufferGeometry {
  const [from, to] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const way = to.clone().sub(from);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize());
  return box(w, way.length(), d, 0, 0, 0, c).applyQuaternion(turn).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}

/** `seed`: no two slats are quite of one colour. */
export function chairForm(seed: number): THREE.BufferGeometry {
  const wood = (i: number): Rgb => shade(mixRgb(mixRgb(BASE.rust, BASE.bone, 0.45), BASE.charcoal, 0.42), 0.85 + 0.25 * hash2(seed, i, 1));
  const [h, x] = [CHAIR.high, CHAIR.half];
  const all: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) all.push(box(2 * x - 0.03, 0.016, 0.055, 0, h - 0.008, -0.165 + i * 0.064, wood(i)));
  for (const s of [-1, 1]) {
    all.push(bar([s * x, 0, 0.2], [s * x, 0.93, -0.27], 0.022, 0.034, wood(10 + s))); // the long leg, which goes on into the back
    all.push(bar([s * (x - 0.026), 0, -0.24], [s * (x - 0.026), h - 0.012, 0.19], 0.02, 0.032, wood(14 + s)));
  }
  for (const [y, z, tall] of [[0.86, -0.236, 0.1], [0.71, -0.16, 0.055]] as const) all.push(box(2 * x - 0.02, tall, 0.014, 0, 0, 0, wood(20 + Math.round(y * 9))).rotateX(-0.46).translate(0, y, z));
  all.push(bar([-x, 0.13, 0.135], [x, 0.13, 0.135], 0.018, 0.018, wood(30)), bar([-x + 0.02, 0.13, -0.12], [x - 0.02, 0.13, -0.12], 0.018, 0.018, wood(31)));
  return joined(all);
}

/** One of them for a grown man, who sits on it as he does in his own chair: at his feet, its seat as high as that one's. */
export function foldingChair(f: Figure): THREE.Group {
  const g = new THREE.Group();
  part(f, g, chairForm(7), 'wood').scale.setScalar(TALLER);
  g.visible = false;
  f.root.add(g);
  return g;
}
const TALLER = 1.09;

export const BAG = { wide: 0.26, high: 0.15, deep: 0.075, handle: 0.062, jaw: 0.065 } as const;

export interface Handbag {
  group: THREE.Group;
  /** `gape` 0 (shut) to 1; `held` 0 (its handle lies over) to 1 (it stands up, for a hand is in it). */
  set(gape: number, held: number): void;
}

export function handbag(f: Figure, parent: THREE.Object3D): Handbag {
  const leather = shade(BASE.charcoal, 1.15);
  const worn = shade(mixRgb(BASE.charcoal, BASE.rust, 0.16), 1.45);
  const steel = shade(mixRgb(BASE.seaGrey, BASE.bone, 0.62), 2);
  const group = new THREE.Group();
  parent.add(group);
  const { wide, high, deep, handle, jaw } = BAG;
  const low = high - jaw;
  part(f, group, joined([
    tint(new THREE.CylinderGeometry(0.5, 0.56, low, 4, 1).rotateY(Math.PI / 4).scale(wide * 1.36, 1, deep * 1.42).translate(0, low / 2, 0), leather),
    box(wide * 0.98, 0.012, deep * 1.02, 0, 0.006, 0, worn),
    box(wide * 0.86, 0.008, deep * 0.6, 0, low - 0.012, 0, shade(BASE.charcoal, 0.45)), // the dark in it
  ]), 'cloth');
  // Its two sides from half way up lean to one another, and stand apart when it is open; the frame runs along their tops, and the clasp is on the middle of it.
  const sides = [1, -1].map((s) => {
    const hinge = new THREE.Group();
    hinge.position.set(0, low, (s * deep) / 2);
    group.add(hinge);
    part(f, hinge, joined([
      box(wide * 0.94, jaw, 0.012, 0, jaw / 2, 0, shade(leather, 1.12)),
      box(wide * 0.9, 0.013, 0.012, 0, jaw, 0, steel),
      ...[-1, 1].map((x) => box(0.01, jaw * 0.5, 0.013, (x * wide * 0.89) / 2, jaw * 0.76, 0, steel)),
    ]), 'stone');
    return hinge;
  });
  const clasp = part(f, group, joined([tint(new THREE.SphereGeometry(0.0125, 6, 5).translate(-0.007, 0.01, 0), steel), tint(new THREE.SphereGeometry(0.0125, 6, 5).translate(0.009, 0.014, 0), shade(steel, 1.1))]), 'stone');
  const loop = part(f, group, tint(new THREE.TorusGeometry(handle, 0.0075, 5, 12, Math.PI), worn), 'cloth');
  return {
    group,
    set(gape, held) {
      const leans = Math.atan2(deep / 2 - 0.006, jaw);
      sides[0].rotation.x = -leans + gape * (leans + 0.42);
      sides[1].rotation.x = leans - gape * (leans + 0.3);
      const top = sides[0].rotation.x;
      clasp.position.set(0, low + jaw * Math.cos(top), deep / 2 + jaw * Math.sin(top));
      loop.position.set(0, high - 0.006, -0.004);
      loop.rotation.x = 1.45 * (1 - held); // over to the front
    },
  };
}

/** A man's left-hand glove, grey kid, laid flat: its cuff at -x, its fingers to +x, its back up; and the thumb, which has been mended twice. */
export function gloveForm(): THREE.BufferGeometry {
  const kid = shade(mixRgb(BASE.seaGrey, BASE.bone, 0.45), 1.7);
  const finger = (z: number, long: number, turn: number): THREE.BufferGeometry => box(long, 0.012, 0.018, long / 2, 0, 0, shade(kid, 0.95 + 0.1 * hash2(4, Math.round(z * 1000), 1))).rotateY(turn).translate(0.045, 0.007, z);
  return joined([
    box(0.1, 0.013, 0.088, 0, 0.007, 0, kid), box(0.035, 0.011, 0.076, -0.062, 0.006, 0, shade(kid, 0.88)),
    finger(-0.033, 0.066, 0.08), finger(-0.011, 0.08, 0.02), finger(0.012, 0.074, -0.03), finger(0.034, 0.056, -0.1),
    box(0.062, 0.012, 0.02, 0.02, 0.007, -0.058, kid).rotateY(0.12), box(0.012, 0.014, 0.022, 0.026, 0.0075, -0.0615, shade(BASE.charcoal, 1.7)).rotateY(0.12),
  ]);
}
