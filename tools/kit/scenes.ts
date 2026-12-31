/** The small scenes the kit is judged by (studio.ts): parts of it standing together as they would in a place, with a figure for size. */
import { Parts, type Slot, type V3 } from '../../src/render/chambers/kit/mesh';
import { rod } from '../../src/render/chambers/kit/profile';
import { block } from '../../src/render/chambers/kit/stone';
import { freeTrack, sweep } from '../../src/render/chambers/kit/sweep';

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
  const at = (y: number): V3 => [0, y, 0];
  sweep(out, rod(0.19, 10, 0.13), freeTrack([at(0), at(0.9), at(1.42), at(1.5)], [0, 0, 1]), { slot: 'rope', size: (s) => (s < 1.2 ? 1.1 - s * 0.12 : 1 - (s - 1.2) * 1.5), end: 'flat' });
  sweep(out, rod(0.1, 10), freeTrack([at(1.48), at(1.6), at(1.75)], [0, 0, 1]), { slot: 'rope', size: (s) => (s < 0.05 ? 0.6 : 1), end: 'flat' });
  return out.shade(() => [0.7, 0.62, 0.55]);
}

export const slab = (slot: Slot, at: V3, size: V3): Parts => {
  const out = new Parts();
  block(out, at, size, { slot, bevel: 0, rough: 0, vary: 0 });
  return out;
};

export const SCENES: Record<string, () => KitScene> = {};
