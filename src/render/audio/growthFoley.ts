/**
 * The growth, heard (docs/OUTSIDENESS.md 7.1): cloth that strains, a limb that slides out of it, one that swells, the coat that gives. What is to be
 * heard and when is said by the coming of it (render/growthComing.ts `heard`); those of the Name come in the dark of a rest and are heard only.
 * The sounds are those of Wilbur Whateley's coat (data/samples.ts), softer, and at his ear: nothing dulls them.
 */

import { SAMPLE_SETS } from '../../data/samples';
import type { Game } from '../../systems/components';
import { growthNow, type GrowthSound } from '../growthComing';
import type { Sampler } from './sampler';

const SET = { strain: SAMPLE_SETS.coatStrain, spill: SAMPLE_SETS.tentacleSpill, swell: SAMPLE_SETS.boneSwell, burst: SAMPLE_SETS.coatBurst } as const;
const LOUD = 0.8;

export interface GrowthFoley { update(seconds: number): void }

export function createGrowthFoley(g: Game, sampler: Sampler): GrowthFoley {
  const waiting: { s: GrowthSound; at: number }[] = [];
  return {
    update(seconds) {
      for (const s of growthNow(g).heard.splice(0)) waiting.push({ s, at: seconds + s.wait });
      for (let i = waiting.length - 1; i >= 0; i--) {
        const { s, at } = waiting[i];
        if (seconds < at) continue;
        waiting.splice(i, 1);
        if (seconds - at < 1) sampler.play(SET[s.kind], { gain: LOUD * s.gain, pitch: s.pitch, pan: -0.25 }); // (his left)
      }
    },
  };
}
