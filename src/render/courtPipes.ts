/**
 * Who pipes at the Court now, and what, and how far the music gives way for it. courtPiping.ts says it once a frame; courtPlays.ts shows the flutes at it, and claimQuiet.ts lets the music go by
 * it. It stands apart from the first so that whoever asks does not bring that along: there is no Court in the demo. Render only.
 */

import type { SungNote } from '../data/claimNights';

export interface Piper {
  readonly n: number; // which of the great flutes
  readonly notes: readonly SungNote[];
  readonly t: number; // seconds into them
  readonly much: number; // how far it bends with them, 0 to 1
}

/** `who`: whoever pipes now. (Not by the word for them: that is a horror's name, and this is with the demo.) */
export const COURT_PIPES: { who: readonly Piper[]; music: number } = { who: [], music: 0 };
