/**
 * Geometries made one, with no index (2026-12-23). Where some of what is merged has an index and some has none, each that has was unrolled
 * into a geometry of its own first and copied again from that: half of what the last step of building a dungeon took. Here each point is
 * read through its geometry's index straight into the one array. What it returns is, number for number, what that gave.
 */

import * as THREE from 'three';

export function mergeFlat(list: readonly THREE.BufferGeometry[]): THREE.BufferGeometry {
  const first = list[0]!;
  const names = Object.keys(first.attributes);
  const count = list.reduce((n, g) => n + (g.index ? g.index.count : g.getAttribute('position').count), 0);
  for (const g of list) if (Object.keys(g.attributes).length !== names.length) throw new Error(`mergeFlat: a geometry has ${Object.keys(g.attributes)}, the first ${names}`);
  const out = new THREE.BufferGeometry();
  for (const name of names) {
    const like = first.getAttribute(name) as THREE.BufferAttribute;
    const size = like.itemSize;
    const to = new (like.array.constructor as Float32ArrayConstructor)(count * size);
    let w = 0;
    for (const g of list) {
      const a = g.getAttribute(name) as THREE.BufferAttribute | undefined;
      if (!a || a.itemSize !== size || a.array.constructor !== like.array.constructor) throw new Error(`mergeFlat: '${name}' is not the same in every geometry`);
      const [from, idx] = [a.array, g.index?.array];
      if (!idx) {
        to.set(from as Float32Array, w);
        w += from.length;
      } else for (let i = 0; i < idx.length; i++) {
        const at = idx[i]! * size;
        for (let k = 0; k < size; k++) to[w++] = from[at + k]!;
      }
    }
    out.setAttribute(name, new THREE.BufferAttribute(to, size, like.normalized));
  }
  return out;
}
