/**
 * What comes down, and what it comes down on (2026-12-28; docs/IMPACT.md §6): the bodies, limbs, lumps, staves and shards the physics lets
 * fall (render/physics/knocks.ts), by what they weigh and how fast, and what is cracked and broken (systems/gameEvents.ts `Cracked`,
 * `Broke`). Data only.
 */

import type { KnockMatter } from '../render/physics/knocks';
import type { BreakMatter } from '../systems/gameEvents';
import type { SampleSetId } from './samples';

/** How one matter falls: the whole of it, a piece of it, and the piece's usual weight (kg): heavier is lower and louder. */
export interface FallVoice {
  piece: SampleSetId;
  kg: number;
  gain: number;
  shell?: SampleSetId; // heard over the thud of a body of it
}

export const FALL_VOICE: Readonly<Record<KnockMatter, FallVoice>> = {
  flesh: { piece: 'fallLimb', kg: 6, gain: 0.9 },
  hide: { piece: 'fallLimb', kg: 10, gain: 0.95 },
  wet: { piece: 'fallLimb', kg: 7, gain: 0.9, shell: 'fallGobbet' },
  dry: { piece: 'fallBone', kg: 3, gain: 0.7, shell: 'fallBone' },
  bone: { piece: 'fallBone', kg: 2, gain: 0.9, shell: 'fallBone' },
  chitin: { piece: 'fallShell', kg: 4, gain: 0.9, shell: 'fallShell' },
  slime: { piece: 'fallGobbet', kg: 6, gain: 1, shell: 'fallGobbet' },
  gobbet: { piece: 'fallGobbet', kg: 0.6, gain: 0.8 },
  wood: { piece: 'fallPlank', kg: 2, gain: 0.85 },
  pottery: { piece: 'fallShard', kg: 0.5, gain: 0.8 },
  glass: { piece: 'fallGlass', kg: 0.2, gain: 0.75 },
  iron: { piece: 'fallIron', kg: 3, gain: 0.9 },
};

export type FallGround = 'hard' | 'boards' | 'soft' | 'loose' | 'water';

/** What the ground makes of it: what is left of the thing's own sound, the top it leaves (Hz), and its own answer. */
export const FALL_GROUND: Readonly<Record<FallGround, { own: number; top: number; answer?: SampleSetId; level: number; pitch: number }>> = {
  hard: { own: 1, top: 18000, level: 0, pitch: 1 },
  boards: { own: 0.9, top: 9000, answer: 'stepBoards', level: 1, pitch: 0.7 },
  soft: { own: 0.72, top: 2600, answer: 'stepDirt', level: 1, pitch: 0.72 },
  loose: { own: 0.68, top: 3400, answer: 'stepLeaves', level: 0.8, pitch: 0.8 },
  water: { own: 0.3, top: 1400, level: 1, pitch: 1 },
};

export const FALL_MIX = {
  body: 25, // kg from which what falls is a body, whatever it is called
  trunk: 12, // ...and from which a trunk is (a small thing's trunk is a small thud)
  man: 70, // kg: a body of this weight is heard as recorded...
  fast: 4.5, // m/s: ...coming down at this
  deep: 0.11, // how much lower the heavier is (the power of the weights' ratio)
  heavy: 0.22, // and how much louder
  gain: [0, 1.15] as readonly [number, number],
  least: 0.05, // under this it is not heard
  splash: 8, // kg times m/s from which it is a great splash
  at: 3, // heard in one `gap`: a body's bones come down together...
  gap: 0.05, // seconds
  alike: 0.045, // ...and one sound is not begun again within this
  most: 7, // at once, of all that is falling
  wait: 0.34, // seconds a slain foe is given to be taken up by the physics; past it, the old fall is heard
  near: 2.6, // metres within which a fallen trunk is the slain one's
  old: 0.6, // the old fall's level
  his: 0.38, // seconds from the blow that kills the investigator until he is down (render/poses.ts `fall`)
};

/** What cracks and what comes apart. */
export const BREAK_VOICE: Readonly<Record<BreakMatter, { crack: SampleSetId; broke: SampleSetId; body: number }>> = {
  wood: { crack: 'crackWood', broke: 'breakWood', body: 0.55 },
  pottery: { crack: 'crackPot', broke: 'breakPot', body: 0.3 },
  glass: { crack: 'crackGlass', broke: 'breakGlass', body: 0.12 },
  wicker: { crack: 'crackWicker', broke: 'breakWicker', body: 0.3 },
};
export const BREAK_MIX = { crack: [0.55, 0.95] as readonly [number, number], broke: [0.8, 1.05] as readonly [number, number], loot: { gain: 0.7, delay: 0.24 }, together: 0.05 }; // by the force of it; what it held, quietly, after; two that go in one blow, so many seconds apart
