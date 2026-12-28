/**
 * Small sculptures carved in code (2026-12-27, for the things the side quests send one to fetch: a winged hound of jade, a marble head, an
 * idol): the forms are cut out of rounded solids in carveShape.ts, and here each is given its colours, every point shaded by how deep in a fold
 * it lies, so the form reads at the size of a thumb. The cutting is the long part of it, and can be done beforehand and elsewhere (2026-12-28:
 * errandCarveAhead.ts): `noting` runs what would carve and only writes down what is to be cut, `keepShape` takes that in when it is done, and
 * `carve` then finds it ready. Render only.
 */

import * as THREE from 'three';
import { shapeOf, type Block, type Shape, type Solid } from './carveShape';
import type { Rgb } from './palette';

export { block, cut, egg, heap, limb, melt, strand, twin, type Solid } from './carveShape';

/** What is to be cut, and the name its shape goes by. */
export interface Cutting extends Block {
  key: string;
}

const cutAhead = new Map<string, Shape>(); // shapes cut elsewhere, until they are used
let notes: Cutting[] | null = null; // (while `noting`)
/** What stands for a shape that is not cut yet: one face, of no size. */
const nothing = (): Shape => ({ points: new Float32Array(9), normals: new Float32Array(9), open: new Float32Array(3), index: new Uint32Array([0, 1, 2]) });

/** Runs what would carve, cutting nothing: what it made, with next to nothing in place of each shape that is not there yet, and what is to be cut for those. */
export function noting<T>(make: () => T): { made: T; cuttings: Cutting[] } {
  const [before, mine] = [notes, [] as Cutting[]];
  notes = mine;
  try {
    return { made: make(), cuttings: mine };
  } finally {
    notes = before;
  }
}

/** Takes in a shape cut elsewhere. */
export const keepShape = (key: string, shape: Shape): void => void cutAhead.set(key, shape);

function shaped(s: Solid, box: Block['box'], cell: number, hollow: number): Shape {
  if (!s.said) return shapeOf(s, box, cell, hollow);
  const cutting = { solid: s.said, box, cell, hollow };
  const key = JSON.stringify(cutting);
  const ready = cutAhead.get(key);
  if (notes) {
    if (ready) return { points: ready.points.slice(), normals: ready.normals.slice(), open: ready.open.slice(), index: ready.index.slice() };
    notes.push({ ...cutting, key });
    return nothing();
  }
  cutAhead.delete(key); // (what it is wanted for is kept whole: errandCurios.ts)
  return ready ?? shapeOf(s, box, cell, hollow);
}

/**
 * The skin of `s` within `box`, in cells `cell` metres across; `paint` colours a point by where it is, which way it faces and how open it lies
 * (0 deep in a fold, 1 out in the light), which the colour is darkened by as well.
 */
export function carve(s: Solid, box: Block['box'], cell: number, paint: (at: THREE.Vector3, n: THREE.Vector3, open: number) => Rgb, hollow = 6): THREE.BufferGeometry {
  const { points, normals, open, index } = shaped(s, box, cell, hollow);
  const n = open.length;
  const [uvs, colours] = [new Float32Array(n * 2), new Float32Array(n * 3)];
  const [at, face] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < n; i++) {
    at.fromArray(points, i * 3);
    uvs[i * 2] = at.x * 8;
    uvs[i * 2 + 1] = (at.y + at.z) * 8;
    const c = paint(at, face.fromArray(normals, i * 3), open[i]!);
    const lit = 0.34 + 0.66 * open[i]!;
    for (let k = 0; k < 3; k++) colours[i * 3 + k] = c[k]! * lit;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(points, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  return geo;
}
