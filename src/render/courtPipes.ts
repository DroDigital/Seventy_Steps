/**
 * Who pipes at the Court now, and what, and how far the land's music, its wind and what roars there give way for it. courtPiping.ts says it once a frame; courtPlays.ts shows the flutes at it, and
 * claimQuiet.ts lets the rest go by it. It stands apart from the first so that whoever asks does not bring that along: there is no Court in the demo. Render only.
 */

import type { SungNote } from '../data/claimNights';

export interface Piper {
  readonly n: number; // which of the great flutes
  readonly notes: readonly SungNote[];
  readonly t: number; // seconds into them
  readonly much: number; // how far it bends with them, 0 to 1
}

/** What gives way for it, and by how much of itself: 0 to 1. */
export interface Lulled { music: number; wind: number; far: number }

/** `who`: whoever pipes now. (Not by the word for them: that is a horror's name, and this is with the demo.) */
export const COURT_PIPES: { who: readonly Piper[]; gives: Lulled } = { who: [], gives: { music: 0, wind: 0, far: 0 } };
