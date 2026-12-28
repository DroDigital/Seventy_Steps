/**
 * The blows the investigator takes, heard from inside (2026-12-28; docs/IMPACT.md §4 and §6): by where on him they land, cloth and ribs and
 * breath, not flesh at arm's length. Each sound is given its level for the lightest blow and for the hardest; `voice` is one of his own
 * (a cry, a breath), which is not begun again while the last is still in his mouth. Data only.
 */

import type { Zone } from '../render/struckHim';
import type { SampleSetId } from './samples';

export interface StruckSound {
  set: SampleSetId;
  gain: readonly [light: number, hard: number];
  delay?: number; // seconds after the blow...
  late?: number; // ...and as many more for the hardest
  pitch?: number;
  voice?: true;
}

const ARM: readonly StruckSound[] = [
  { set: 'himCloth', gain: [0.75, 1] },
  { set: 'blowBody', gain: [0.25, 0.6], pitch: 1.16 },
  { set: 'breathTeeth', gain: [0.4, 1], delay: 0.11, voice: true },
];
const LEG: readonly StruckSound[] = [
  { set: 'blowBody', gain: [0.4, 0.85], pitch: 1.06 },
  { set: 'himCloth', gain: [0.7, 0.9] },
  { set: 'hurt', gain: [0.3, 0.7], delay: 0.08, pitch: 1.03, voice: true },
];

export const STRUCK_SOUNDS: Readonly<Record<Zone, readonly StruckSound[]>> = {
  head: [ // a knock of bone, and the world goes from him a moment
    { set: 'himHead', gain: [0.65, 1] },
    { set: 'blowBody', gain: [0.2, 0.6], pitch: 1.05 },
    { set: 'hurt', gain: [0.2, 0.55], delay: 0.1, pitch: 0.97, voice: true },
  ],
  chest: [ // a dull knock of ribs, a short breath
    { set: 'himRibs', gain: [0.65, 1] },
    { set: 'himCloth', gain: [0.5, 0.6] },
    { set: 'blowBody', gain: [0.25, 0.75] },
    { set: 'breathOut', gain: [0.6, 1], delay: 0.05, voice: true },
  ],
  belly: [ // the deepest thud, no breath at all, then one
    { set: 'himBelly', gain: [0.7, 1] },
    { set: 'blowBody', gain: [0.5, 1], pitch: 0.84 },
    { set: 'himCloth', gain: [0.4, 0.5] },
    { set: 'breathIn', gain: [0.45, 1], delay: 0.38, late: 0.4, voice: true },
  ],
  back: [ // a flat blow between the shoulders, and a cry
    { set: 'blowBody', gain: [0.45, 1], pitch: 0.95 },
    { set: 'himRibs', gain: [0.4, 0.75], pitch: 0.9 },
    { set: 'himCloth', gain: [0.55, 0.7] },
    { set: 'hurt', gain: [0.55, 0.95], delay: 0.05, voice: true },
  ],
  armR: ARM,
  armL: ARM,
  legR: LEG,
  legL: LEG,
};

/** What an edge adds: the cloth and what is under it, opened. */
export const STRUCK_EDGE: StruckSound = { set: 'himCut', gain: [0.6, 1], delay: 0.005 };

/** Taken on his guard: the sleeve and the breath of it (the arm that held rings in blowSounds.ts). */
export const STRUCK_GUARDED: readonly StruckSound[] = [
  { set: 'himCloth', gain: [0.35, 0.6], delay: 0.01 },
  { set: 'breathOut', gain: [0, 0.4], delay: 0.06, voice: true },
];

export const STRUCK_MIX = {
  wait: 0.07, // seconds a blow waits for the place it met him to be found; past it, what was heard before is
  voice: 0.5, // seconds before he cries or gasps again
  hard: 0.6, // from this weight a voice that is on its way gives way to the new one's knock alone (never two gasps)
  side: 0.4, // how far to the side a blow from the side is heard
  ring: { from: 0.25, gain: [0.012, 0.03] as readonly [number, number], hz: 3350, beat: 7, seconds: [0.9, 2.4] as readonly [number, number] }, // a blow to the head rings: from this weight, a thin pair of notes under everything
  daze: [0.35, 1] as readonly [number, number], // and shuts the world's high end by so much (impactMix.ts DAZE)
};
