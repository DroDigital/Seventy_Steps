/** A geometry as bare numbers, for one that is made on another thread and handed over (2026-12-28; render/madeWorker.ts). */
import * as THREE from 'three';

export interface Sculpted {
  index: Uint32Array;
  attrs: { name: string; size: number; array: Float32Array }[];
}

export const sculptedOf = (g: THREE.BufferGeometry): Sculpted => ({
  index: Uint32Array.from(g.index!.array),
  attrs: Object.entries(g.attributes).map(([name, a]) => ({ name, size: a.itemSize, array: a.array as Float32Array })),
});

export function geometryOf({ index, attrs }: Sculpted): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setIndex(new THREE.BufferAttribute(index, 1));
  for (const { name, size, array } of attrs) g.setAttribute(name, new THREE.BufferAttribute(array, size));
  return g;
}

/** The numbers themselves, to be handed over and not copied. */
export const numbersIn = ({ index, attrs }: Sculpted): (Uint32Array | Float32Array)[] => [index, ...attrs.map((a) => a.array)];
