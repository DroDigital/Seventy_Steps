/**
 * The form of a butterfly, one from wing tip to wing tip (2027-01-01; shaders/butterfly.ts wears it): a body of three parts, two feelers, and four wings, each a fan from its root to its margin, told by
 * how far out and how far round each point of it is. The two kinds differ in the cut of their margins. Render only.
 */

import * as THREE from 'three';

type P = readonly [number, number];
interface Cut {
  /** From the fore edge's end round to where the wing meets the body again: the margin, seen from above, the body along z. */
  fore: readonly P[];
  hind: readonly P[];
}

/** The mourning-cloak's is angled, with a tooth at the tip and a short tail; the white one's is round. */
export const CUTS: Readonly<Record<'cloak' | 'white', Cut>> = {
  cloak: {
    fore: [[0.455, 0.262], [0.5, 0.205], [0.462, 0.13], [0.44, 0.06], [0.425, -0.01], [0.37, -0.055], [0.235, -0.05]],
    hind: [[0.345, -0.03], [0.39, -0.1], [0.372, -0.18], [0.318, -0.242], [0.282, -0.33], [0.205, -0.3], [0.118, -0.33], [0.03, -0.3]],
  },
  white: {
    fore: [[0.45, 0.245], [0.492, 0.19], [0.487, 0.11], [0.452, 0.035], [0.39, -0.02], [0.25, -0.03]],
    hind: [[0.33, -0.015], [0.375, -0.09], [0.365, -0.18], [0.3, -0.255], [0.2, -0.29], [0.1, -0.28], [0.03, -0.24]],
  },
};
const ROOT: Readonly<Record<'fore' | 'hind', P>> = { fore: [0, 0.055], hind: [0, 0.0] };
const OUT = [0, 0.3, 0.62, 0.84, 1];

export function butterflyForm(cut: Cut): THREE.InstancedBufferGeometry {
  const [pos, nor, part, index]: [number[], number[], number[], number[]] = [[], [], [], []];
  const point = (x: number, y: number, z: number, n: readonly [number, number, number], of: readonly [number, number, number, number]): number => {
    pos.push(x, y, z);
    nor.push(...n);
    part.push(...of);
    return pos.length / 3 - 1;
  };
  for (const side of [1, -1]) for (const which of ['fore', 'hind'] as const) {
    const [margin, root] = [cut[which], ROOT[which]];
    const rows = margin.map(([mx, mz], j) => OUT.map((u) => {
      const v = j / (margin.length - 1);
      const bow = which === 'fore' ? 0.03 * Math.sin(Math.PI * u) * (1 - v) ** 3 : 0; // (the fore edge is a bow)
      return point(side * (root[0] + (mx - root[0]) * u), (which === 'fore' ? 0.013 : 0.009) + 0.008 * Math.sin(Math.PI * u), root[1] + (mz - root[1]) * u + bow, [0, 1, 0], [which === 'fore' ? 1 : 2, side, u, v]);
    }));
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < OUT.length - 1; i++) {
      const [a, b, c, d] = [rows[j]![i]!, rows[j]![i + 1]!, rows[j + 1]![i + 1]!, rows[j + 1]![i]!];
      if (i === 0) index.push(a, b, c);
      else index.push(a, b, c, a, c, d);
    }
  }
  // the body: head, breast and hind part, a spindle of six sides
  const SPINE: readonly (readonly [number, number])[] = [[0.155, 0.002], [0.142, 0.016], [0.118, 0.014], [0.09, 0.025], [0.03, 0.026], [0.0, 0.016], [-0.06, 0.02], [-0.15, 0.014], [-0.2, 0.002]];
  const rings = SPINE.map(([z, r]) => Array.from({ length: 6 }, (_, k) => {
    const a = (k / 6) * Math.PI * 2;
    return point(Math.cos(a) * r, Math.sin(a) * r, z, [Math.cos(a), Math.sin(a), 0], [0, 0, 0, 0]);
  }));
  for (let j = 0; j < rings.length - 1; j++) for (let k = 0; k < 6; k++) {
    const [a, b, c, d] = [rings[j]![k]!, rings[j]![(k + 1) % 6]!, rings[j + 1]![(k + 1) % 6]!, rings[j + 1]![k]!];
    index.push(a, b, c, a, c, d);
  }
  for (const side of [1, -1]) { // its feelers, each with a knob
    const line: readonly (readonly [number, number, number, number])[] = [[0.008, 0.01, 0.15, 0.003], [0.055, 0.05, 0.225, 0.003], [0.095, 0.072, 0.29, 0.007]];
    const ends = line.map(([x, y, z, w]) => [point(side * (x - w), y, z + w, [0, 1, 0], [3, side, 0, 0]), point(side * (x + w), y, z - w, [0, 1, 0], [3, side, 0, 0])] as const);
    for (let j = 0; j < 2; j++) index.push(ends[j]![0], ends[j]![1], ends[j + 1]![1], ends[j]![0], ends[j + 1]![1], ends[j + 1]![0]);
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 4));
  geo.setIndex(index);
  return geo;
}
