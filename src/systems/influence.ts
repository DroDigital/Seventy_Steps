/**
 * The influence (2026-12-28; built 2027-01-02; docs/OUTSIDENESS.md 6): what the night of the thing in the sky has left in the investigator's mind.
 * The voice (voice.ts), what is a little wrong (wrongThings.ts), the nights on which he walks in his sleep (sleepwalk.ts), and that he is turned to
 * the southeast when he stands still, and the walk north against it (byHand.ts). They have one clock between them, which is saved (influenceState.ts),
 * and one rule for when nothing comes (atPeace.ts). Before that night, in the arena and in the bestiary there is none of it. Its place in the order
 * is right after what is overheard (overheard.ts). Nothing of it draws from the game's chance: whoever is on neither road has the same fights. Pure: no Three.js.
 */

import { registerPeace, watchPeace } from './atPeace';
import { northSystem } from './byHand';
import type { Game } from './components';
import { ended } from './endings';
import { influenceOf } from './influenceState';
import { registerMoments, watchMoments } from './moments';
import { claimed } from './outsideness';
import { registerSleepwalk, sleepwalkSystem } from './sleepwalk';
import { registerVoice, voiceSystem } from './voice';
import { wrongSystem } from './wrongThings';

/** Every step. */
export function influenceSystem(g: Game): void {
  northSystem(g); // (and what is done against it, with the legs: byHand.ts)
  if (!g.overworld || !claimed(g) || ended(g)) return;
  influenceOf(g);
  watchPeace(g);
  watchMoments(g);
  voiceSystem(g);
  wrongSystem(g);
  sleepwalkSystem(g);
}

export function registerInfluence(g: Game): void {
  registerMoments(g);
  registerPeace(g);
  registerVoice(g);
  registerSleepwalk(g);
}
