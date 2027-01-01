/** The small scenes the kit is judged by (studio.ts): parts of it standing together as they would in a place, with a figure for size. */
import { Parts, type Slot, type V3 } from '../../src/render/chambers/kit/mesh';
import { block, loft } from '../../src/render/chambers/kit/stone';

export interface View { eye: V3; to: V3; fov?: number; lamp?: V3 | null; outside?: boolean }
export interface KitScene {
  parts: Parts;
  views: Record<string, View>;
  fires?: { x: number; y: number; z: number; kind: 'torch' | 'fire' | 'lamp'; walled?: true }[];
  moon?: V3; // the way to it, where the moon comes in
  enclosed?: boolean; // true
  sky?: boolean;
  gloom?: number;
  region?: string;
  skin?: string;
  floor?: number;
}

/** Someone 1.75 m tall in a long coat, to judge sizes by. */
export function figure(): Parts {
  const out = new Parts();
  /** A limb or a trunk: rings of (height, half breadth, half depth, how far forward), eight or so to a body. */
  const body = (rows: readonly (readonly [number, number, number, number])[], x = 0, lean = 0): void => {
    const ring = ([y, a, b, f]: readonly [number, number, number, number]): V3[] => [...Array(12).keys()].map((i): V3 => [x + lean * (y - rows[0][0]) + Math.sin((i / 12) * Math.PI * 2) * a, y, f + Math.cos((i / 12) * Math.PI * 2) * b]);
    for (let i = 0; i + 1 < rows.length; i++) loft(out, 'rope', ring(rows[i]), ring(rows[i + 1]), { closed: true, facing: (p) => [p[0] - x - lean * (p[1] - rows[0][0]), 0.02, p[2]] });
  };
  for (const s of [-1, 1]) {
    body([[0, 0.06, 0.14, 0.04], [0.09, 0.055, 0.1, 0.02], [0.14, 0.055, 0.06, 0], [0.5, 0.07, 0.075, 0]], s * 0.1);
    body([[1.47, 0.055, 0.06, 0], [1.15, 0.05, 0.055, 0.0], [0.86, 0.04, 0.045, 0.06], [0.76, 0.035, 0.05, 0.08]], s * 0.22, -s * 0.07);
  }
  body([[0.42, 0.24, 0.19, -0.01], [0.95, 0.19, 0.145, 0], [1.12, 0.175, 0.13, 0], [1.34, 0.215, 0.14, 0], [1.46, 0.2, 0.11, 0], [1.52, 0.08, 0.07, 0.01], [1.57, 0.055, 0.06, 0.015]]);
  body([[1.55, 0.05, 0.055, 0.02], [1.6, 0.07, 0.085, 0.03], [1.68, 0.078, 0.1, 0.025], [1.73, 0.08, 0.1, 0.02], [1.735, 0.15, 0.17, 0.02], [1.75, 0.15, 0.17, 0.02], [1.755, 0.088, 0.108, 0.01], [1.86, 0.075, 0.095, 0], [1.87, 0.01, 0.01, 0]]);
  return out.shade(() => [0.5, 0.47, 0.45]);
}

export const slab = (slot: Slot, at: V3, size: V3): Parts => {
  const out = new Parts();
  block(out, at, size, { slot, bevel: 0, rough: 0, vary: 0 });
  return out;
};

export const SCENES: Record<string, () => KitScene> = {};
