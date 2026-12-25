/**
 * The fire of a shot that burns (2026-12-23): a tongue of a pillar's flame, a torch, whatever a horror throws whose matter is flame. It was a
 * body in one flat colour within a flat disc of glow, with a small flame behind it; what other flames it had began inside the body, which hid them. It is
 * wreathed now: it flies in one body of flame that streams out behind it, and licks of fire begin on its faces, about it and ahead of its middle
 * (`flameSeats` finds where, on any shot). It is lit by them (render/boltViews.ts `BURNS`). Render only; pure.
 */

import type * as THREE from 'three';
import { FIRE_BOOK } from '../data/fireIndex';
import { SHOT_FIRE } from '../data/fxTuning';
import type { ShotForm } from '../data/shotForms';
import { hueOf, type FlameHue } from './flameRamp';
import type { Rgb } from './palette';
import { eachPoint } from './surfacePoints';

/** Where a flame begins, in the shot's own frame and size, how tall it is there, how wide it is drawn, and which of the book's it is. */
export interface FlameSeat {
  at: readonly [x: number, y: number, z: number];
  tall: number;
  wide: number;
  form: 'lick' | 'mantle';
}

/** The shots that are fire themselves, whoever throws them, in the hue of their own fire or in their thrower's; null: one that never burns as it flies, though its thrower's blows are flame. */
const AFLAME: Partial<Record<ShotForm, FlameHue | 'thrower' | null>> = {
  flame: 'thrower', // (a tongue of the uncouth flames of an Ib platter, or of the Cavern of Flame's pillar)
  brand: 'warm', // (a torch, whoever lobs it)
  phial: null, // ("a phial of colourless liquid": glass, until it bursts)
};

/** The hue a shot of `form` burns in, thrown by one whose blows are of the colour `tone` and are flame (`burns`) or not; null: it does not burn. */
export function fireOf(form: ShotForm, tone: Rgb, burns: boolean): FlameHue | null {
  const own = AFLAME[form];
  if (own === null) return null;
  if (own && own !== 'thrower') return own;
  return own || burns ? hueOf(tone) : null;
}

/** The flames of a burning `body` (it flies toward +z). */
export function flameSeats(body: THREE.BufferGeometry): FlameSeat[] {
  body.computeBoundingBox();
  const { min, max } = body.boundingBox!;
  const long = max.z - min.z;
  const [cx, cy, mid] = [(min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2];
  const level = max.z - Math.min(SHOT_FIRE.from[0] * long, SHOT_FIRE.from[1]);
  const about = SHOT_FIRE.about.map(([turn, tall]) => ({ out: [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)] as const, tall, best: -Infinity, at: [cx, cy, level] as [number, number, number] }));
  eachPoint(body, 0.08, (p, count) => {
    for (let i = 0; i < count; i += 3) {
      const [x, y, z] = [p[i]!, p[i + 1]!, p[i + 2]!];
      if (z <= mid + 0.02 * long) continue;
      for (const f of about) { // (the farthest out that way, but not far from the level they begin at)
        const out = (x - cx) * f.out[0] + (y - cy) * f.out[1] - 1.2 * Math.abs(z - level);
        if (out > f.best) [f.best, f.at] = [out, [x, y, z]];
      }
    }
  });
  const M = SHOT_FIRE.mantle;
  const across = Math.max(M.least, M.over * Math.max(max.x - min.x, max.y - min.y));
  const tall = Math.min(level - min.z + M.tail, M.slender * across);
  return [
    { at: [cx, cy, level], tall, wide: across / (FIRE_BOOK.fires.hearth.aspect * M.fills * tall), form: 'mantle' },
    ...about.map(({ at, out, tall }) => ({ at: [at[0] + out[0] * 0.04, at[1] + out[1] * 0.04, at[2]] as const, tall, wide: SHOT_FIRE.wide, form: 'lick' as const })),
  ];
}
