/**
 * While he is found to have walked in his sleep and nothing is to be seen yet (2027-01-02; sleepwalk.ts), he does nothing: the two seconds of the
 * dark. Apart from the night itself, so that whoever asks it (playerControl.ts) need not know of it.
 */

import type { Game } from './components';

const until = new WeakMap<Game, number>();
export const darkFor = (g: Game, frames: number): void => void until.set(g, g.frame + frames);
export const inTheDark = (g: Game): boolean => g.frame < (until.get(g) ?? 0);
