/**
 * The limbs on the investigator, heard as one of them stirs (docs/OUTSIDENESS.md 7.3): the cloth that gives a little and the wet of it, close at his left
 * ear and low, for most of what they do is done while he is thinking of something else; its tip on glass and on stone; three raps on a
 * wall. What its blow does to a body is heard with every other blow (blowAudio.ts, data/blowSounds.ts `limb`), and a jar on the floor with
 * every other jar. The recordings are those his coat and the creatures have already (data/samples.ts), each at a pitch of its own.
 */

import { RAPS, STIR_DEFS, type StirKind } from '../../data/limbStirs';
import { SAMPLE_SETS } from '../../data/samples';
import type { Game } from '../../systems/components';
import { stirNow } from '../../systems/limbs';
import type { Sampler } from './sampler';

/** What is heard of one: on which frame, what, how loud, how high. */
interface Heard { at: number; set: keyof typeof SAMPLE_SETS; gain: number; pitch: number; low?: number }

const LEFT = -0.35;
const on = (k: StirKind, after = 0): number => STIR_DEFS[k].does + after;
const HEARD: Readonly<Record<StirKind, readonly Heard[]>> = {
  strike: [{ at: 4, set: 'tentacleSpill', gain: 0.6, pitch: 1.25 }, { at: on('strike', 11), set: 'slime', gain: 0.26, pitch: 1 }],
  snuff: [{ at: 8, set: 'coatStrain', gain: 0.22, pitch: 1.1 }, { at: on('snuff', -1), set: 'slime', gain: 0.2, pitch: 1.25 }, { at: on('snuff', 54), set: 'fleshStrain', gain: 0.14, pitch: 1.2 }],
  topple: [{ at: 7, set: 'tentacleSpill', gain: 0.2, pitch: 1.35 }],
  knock: [{ at: 9, set: 'coatStrain', gain: 0.2, pitch: 1.05 }, ...RAPS.map((r, n): Heard => ({ at: on('knock', r), set: 'blowBody', gain: 0.5 - 0.06 * n, pitch: 1.5 + 0.06 * n }))],
  fetch: [{ at: 8, set: 'tentacleSpill', gain: 0.34, pitch: 1.3 }],
  warn: [{ at: 7, set: 'tentacleSpill', gain: 0.4, pitch: 1.1 }, { at: on('warn', 4), set: 'fleshStrain', gain: 0.26, pitch: 1.1 }],
  feel: [{ at: 10, set: 'coatStrain', gain: 0.18, pitch: 1.1 }, { at: on('feel', 20), set: 'slime', gain: 0.14, pitch: 1.3, low: 2600 }, { at: on('feel', 84), set: 'slime', gain: 0.12, pitch: 1.15, low: 2600 }],
  point: [{ at: 10, set: 'fleshStrain', gain: 0.24, pitch: 0.85 }, { at: on('point', 6), set: 'boneSwell', gain: 0.2, pitch: 0.8, low: 1800 }],
  close: [{ at: 12, set: 'tentacleSpill', gain: 0.18, pitch: 1.1, low: 2600 }],
  hide: [{ at: on('hide'), set: 'tentacleSpill', gain: 0.34, pitch: 1.2 }, { at: on('hide', 12), set: 'coatStrain', gain: 0.3, pitch: 1 }],
  fidget: [{ at: 30, set: 'slime', gain: 0.14, pitch: 1.3 }, { at: 92, set: 'slime', gain: 0.12, pitch: 1.4 }, { at: 150, set: 'slime', gain: 0.12, pitch: 1.2 }],
};

export interface LimbAudio { update(): void }

export function createLimbAudio(g: Game, sampler: Sampler): LimbAudio {
  let told = { seed: -1, n: 0 };
  return {
    update() {
      const x = stirNow(g);
      if (!x || x.over >= 0) return;
      if (told.seed !== x.seed) told = { seed: x.seed, n: 0 };
      const list = HEARD[x.kind];
      for (; told.n < list.length && list[told.n]!.at <= x.at; told.n++) {
        const { at, set, gain, pitch, low } = list[told.n]!;
        if (x.at - at > 8) continue; // (the tab was away)
        sampler.play(SAMPLE_SETS[set], { gain, pitch: pitch * (0.96 + Math.random() * 0.08), pan: LEFT, ...(low && { lowpass: low }) });
      }
    },
  };
}
