/**
 * What the road was made of, heard, while the answer that ends it is held (2026-12-29; docs/OUTSIDENESS.md 9.2, 9.3): one low note with each of
 * the nine turnings at the Guide, one with each of the seven names at the Court. They fall by the share of the hold, by the same rule as the names
 * and the turnings are seen by (data/held.ts), and begin again from the first when a hand lets go and closes again; what has sounded rings out.
 *
 * The seven go up from a low D and come home to it, an octave higher. The nine go down, and do not come home. The names
 * that are read to the tall man go down too, and however few they are they end on the lowest. Read-only on the simulation.
 */

import { strokesBy, type HeldWhat } from '../../data/held';
import { noise, tone, type Sound } from '../../data/sounds';
import type { Game } from '../../systems/components';
import { heldCount } from '../../systems/courtTalk';

/** Hertz, a note to a stroke. */
export const HELD_NOTES: Readonly<Record<HeldWhat, readonly number[]>> = {
  voices: [73.4, 82.4, 87.3, 98, 110, 116.5, 146.8],
  turnings: [146.8, 138.6, 123.5, 110, 103.8, 92.5, 82.4, 77.8, 65.4],
  names: [146.8, 130.8, 116.5, 110, 98, 87.3, 82.4, 73.4, 58.3], // (they go down the steps the seven came up by, and past the one on which those began)
};

/** One of them: a low struck string in a great room; more of its own overtones than of its root, so that it is heard on a small speaker too. The last rings the longest. */
export function heldNote(hz: number, last: boolean): Sound {
  const long = last ? 3.4 : 1.7;
  return [
    tone('sine', hz, long, 0.34, { attack: 0.012 }),
    tone('triangle', hz * 2, long * 0.7, 0.13, { attack: 0.008 }),
    tone('sine', hz * 3.01, long * 0.45, 0.05, { attack: 0.006 }),
    tone('sine', hz * 1.004, long * 0.9, 0.12, { attack: 0.02 }), // (a hair beside it: the two beat slowly against each other)
    noise('lowpass', 420, 0.06, 0.12, { to: 140 }), // the finger on the string
  ];
}

export function createHeldAudio(g: Game, recipe: (key: string, sound: Sound, o: { gain: number; vary: number }) => boolean): void {
  if (__DEMO__) return;
  let fallen = 0;
  g.events.on('Holding', ({ what, share }) => {
    if (share === null) {
      fallen = 0;
      return;
    }
    const of = heldCount(g, what);
    const now = strokesBy(share, of);
    if (now < fallen) fallen = 0; // (begun again)
    if (now === fallen) return;
    fallen = now; // (one note however long the frame was: two at once are a chord nobody wrote)
    recipe(`held:${what}`, heldNote(HELD_NOTES[what].at(now - 1 - of)!, now === of), { gain: 0.8, vary: 0 });
  });
}
