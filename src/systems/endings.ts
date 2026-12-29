/**
 * The three endings (spec §5, Phase 5): wake and seal the Gate · pass through with 'Umr at-Tawil ·
 * become Nyarlathotep's herald. 'Umr at-Tawil opens the second, once he has yielded, to whoever shows
 * him nine turnings of the key (guide.ts). The other two are done in the world before the Court's Elder Sign once
 * Azathoth slumbers: the silver key, and the tall man aside (systems/finale.ts). An ending closes
 * the dream: the world remembers which (it is saved), and the investigator may walk on in it. What each of them wants
 * before it can be had is asked in roads.ts. Pure.
 */

import type { EndingId } from '../data/endings';
import { GUIDE_YIELDED } from '../data/outsideKeys';
import type { Game } from './components';

/** The Elder Sign in Azathoth's Court, where the court's two endings are chosen (none in the demo: its realms are not in it). */
export const COURT_SIGN = __DEMO__ ? '' : 'beyond_court';

/** Azathoth slumbers: it has been brought down, and the piping fades (never, in the demo). */
export const courtOpen = (g: Game): boolean => !__DEMO__ && !!g.overworld?.slain.has('boss:azathoth');

/** The dream has been brought to an ending (it is saved: the world remembers which). */
export const ended = (g: Game): boolean => !!g.overworld?.ending;

/** The Guide's roster id, and the spawn he stands by in the world; none in the demo. */
export const UMR = __DEMO__ ? '' : 'umr_at_tawil';
export const GUIDE_SPAWN = __DEMO__ ? '' : `boss:${UMR}`;

/**
 * Whether the boss of this fight (its roster id) has been parted from: the Guide, once he has yielded (guide.ts), has fallen or stood aside, or the
 * investigator has gone through the Gate with him. He takes no part in any fight more, and stands calm in his ring: he hunts nobody, the fight and
 * its fog are let go of (brain.ts, bossFight.ts), his nearness costs no sanity, and nothing announces him. Read from what is saved, so that a load
 * keeps it, and a save in which he was slain before he could be spoken with has him standing too (round 55; 2026-12-29).
 */
export function parted(g: Pick<Game, 'overworld'>, fightId: string | undefined): boolean {
  const ow = g.overworld;
  if (__DEMO__ || !ow || fightId !== UMR) return false;
  return ow.ending === 'silver_key' || ow.told.has(GUIDE_YIELDED) || ow.slain.has(GUIDE_SPAWN);
}

/** Whether a horror, by its spawn, keeps its place no longer: slain, or parted from. No fog stands before it, and nobody is unheard across its ring. */
export const quelled = (g: Pick<Game, 'overworld'>, spawn: string): boolean => !!g.overworld?.slain.has(spawn) || (spawn === GUIDE_SPAWN && parted(g, UMR));

/** The dream ends, once: a second ending is not told (round 55: it replayed the scene and the card, overwrote the first and counted twice). */
export function endGame(g: Game, id: EndingId): void {
  if (ended(g)) return;
  if (g.overworld) g.overworld.ending = id;
  g.events.emit('Ending', { id });
}
