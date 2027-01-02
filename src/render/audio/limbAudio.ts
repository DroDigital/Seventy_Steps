/**
 * The limbs on the investigator, heard as they strike (docs/OUTSIDENESS.md 7.3). What a blow of theirs does to a body is heard with every other
 * blow (blowAudio.ts, data/blowSounds.ts `limb`); this is what goes before it and after it: the cloth that strains and the flesh that is
 * drawn out of it, wet, at his left ear; the ground where all of them come down on it together; what breaks the ground about a
 * foe; and the long way home over the stones. None of it is a weapon's: a blade whistles, and these do not. The recordings are those his coat and
 * the creatures have already (data/samples.ts, data/impactSamples.ts), each at a pitch and a length of its own.
 */

import type { V3 } from '../../core/geom';
import type { Entity } from '../../core/ecs';
import { LIMB_BLOWS, type LimbKind } from '../../data/limbBlows';
import { SAMPLE_SETS } from '../../data/samples';
import type { Game } from '../../systems/components';
import { limbActs } from '../../systems/limbs';
import type { ImpactEar } from './impactEar';
import type { Sampler } from './sampler';

/** What is heard of one: on which frame, what, how loud, how high; where the foe is, or (the rest) at his left ear. */
interface Heard { at: number; set: keyof typeof SAMPLE_SETS; gain: number; pitch: number; there?: boolean; low?: number }

const { own, hand, beckon, shadows, rhythm } = LIMB_BLOWS;
const LEFT = -0.3;
const HEARD: Readonly<Record<LimbKind, readonly Heard[]>> = {
  own: [{ at: 3, set: 'tentacleSpill', gain: 0.5, pitch: 1.3 }, { at: own.lands[0]![1] + 6, set: 'slime', gain: 0.28, pitch: 1.05 }],
  hand: [
    { at: 1, set: 'coatStrain', gain: 0.5, pitch: 1.05 }, { at: 6, set: 'fleshStrain', gain: 0.6, pitch: 0.9 }, { at: 12, set: 'tentacleSpill', gain: 0.95, pitch: 1.14 },
    { at: hand.lands[0]![1] + 9, set: 'slime', gain: 0.45, pitch: 0.8 }, { at: hand.back - 14, set: 'coatStrain', gain: 0.24, pitch: 0.9 },
  ],
  beckon: [{ at: 4, set: 'tentacleSpill', gain: 0.45, pitch: 0.86 }, { at: beckon.lands[0]![0] + 5, set: 'fleshStrain', gain: 0.4, pitch: 1.1 }, { at: beckon.lands[0]![0] + 18, set: 'fleshStrain', gain: 0.34, pitch: 1.18 }],
  shadows: [
    { at: 4, set: 'fleshStrain', gain: 0.55, pitch: 0.8 }, { at: 9, set: 'tentacleSpill', gain: 0.75, pitch: 0.72, there: true, low: 2400 }, { at: 16, set: 'tentacleSpill', gain: 0.6, pitch: 0.84, there: true },
    { at: shadows.lands[0]![0], set: 'wetCrush', gain: 0.9, pitch: 0.7, there: true }, { at: shadows.lands[0]![0] + 2, set: 'slimeCrush', gain: 0.5, pitch: 0.8 }, { at: shadows.back - 8, set: 'slime', gain: 0.5, pitch: 0.7, there: true, low: 2000 },
  ],
  rhythm: [
    { at: 2, set: 'coatStrain', gain: 0.7, pitch: 0.85 }, { at: 10, set: 'tentacleSpill', gain: 1, pitch: 0.8 }, { at: 18, set: 'boneSwell', gain: 0.5, pitch: 0.9 },
    ...rhythm.lands.flatMap(([at], n): Heard[] => [
      { at, set: 'slimeCrush', gain: 0.95, pitch: 0.82 - 0.05 * n }, { at: at + 1, set: 'blowBody', gain: 0.85, pitch: 0.66 - 0.03 * n }, ...(n < 2 ? [{ at: at + 9, set: 'fleshStrain', gain: 0.36, pitch: 1.05 } as const] : []),
    ]),
    { at: rhythm.back - 28, set: 'slime', gain: 0.5, pitch: 0.74 },
  ],
};

export interface LimbAudio { update(): void }

export function createLimbAudio(g: Game, sampler: Sampler, ear: ImpactEar): LimbAudio {
  const told = new Map<number, number>(); // by the blow: how many of its sounds have been given
  const spot = (e: Entity | null): V3 | null => {
    const at = e === null ? null : g.ecs.c.transform.get(e)?.pos;
    return at ? { x: at.x, y: at.y + 0.6, z: at.z } : null;
  };
  return {
    update() {
      const acts = limbActs(g);
      if (!acts.length) return void (told.size && told.clear());
      for (const x of acts) {
        const list = HEARD[x.kind];
        let n = told.get(x.seed) ?? 0;
        for (; n < list.length && list[n]!.at <= x.at; n++) {
          const { at, set, gain, pitch, there, low } = list[n]!;
          if (x.at - at > 8) continue; // (the tab was away)
          const from = there ? spot(x.target) : null;
          const loud = from ? gain / (1 + ear.metres(from) * 0.07) : gain;
          sampler.play(SAMPLE_SETS[set], { gain: loud, pitch: pitch * (0.97 + Math.random() * 0.06), pan: from ? ear.side(from) : LEFT, ...(low && { lowpass: low }) });
        }
        told.set(x.seed, n);
      }
    },
  };
}
