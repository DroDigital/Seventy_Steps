/**
 * The standard enemies' pace (2026-12-02; docs/CREATURE_MODELS.md §10: "tells stay honest and learnable: a quick blow winds up short and
 * small, a heavy one long and large ... a ranged blow from outside the picture is announced by its sound, with a wind-up long enough to turn
 * to ... wind-ups obey a floor as the horrors' do"). A standard enemy's own blow (data/foeMoves.ts) is paced as it is compiled
 * (data/attacks.ts `pacedAttack`), as a horror's is by data/bossPace.ts: none winds up for less than this floor, more for weight and for
 * the ground the body carries itself over; a chain's later link no quicker than `link`; a blow from afar never under `afar`, the time it
 * takes to hear its tell (data/creatureSounds.ts `tells`) and turn to it. The shared library's numbers, and the foes still on them, are as
 * they were. Pure data.
 */

import { strikesDirect } from './bossPace';

export const FOE_PACE = {
  quick: 18, // frames: the least wind-up of a blow at close quarters (0.3 s: the library's least, its bite's)
  heavy: 8, // frames more for each point of the blow's power past 1
  lunge: 3, // frames more for each metre past the first the body carries itself through the blow...
  lungeMost: 9, // ...at most
  link: 14, // frames: the least wind-up of a chain's later link (the library's own second blow)...
  linkHeavy: 12, // ...and this many more for each point of its power past 1
  afar: 40, // frames: the least wind-up of a blow from afar (0.67 s: its tell is heard as it begins, and there is time to turn to it and step aside)
  blade: 3, // metres: a blow that reaches past this without the body closing is from afar
} as const;

/** What of a blow its pace reads (data/attacks.ts `AttackDef`). */
interface Paced {
  kind: 'melee' | 'ranged' | 'area' | 'special';
  windup: number;
  power: number;
  range: readonly [number, number];
  far?: number;
  lunge?: number;
  sanity?: number;
  marks?: { delay: number; stagger: number; pattern?: string };
  wave?: unknown;
  cloud?: unknown;
}

/**
 * Whether a blow is struck from afar: it reaches past a blade's length without the body closing. A bolt, spit, a thrown thing, a beam, marked
 * ground, a cloud, or a cry that takes the mind; not a leap that closes the ground, which is a blow at close quarters, nor a step or a summons.
 */
export function fromAfar(a: Paced): boolean {
  if ((a.far ?? a.range[1]) <= FOE_PACE.blade || a.lunge) return false;
  return a.kind === 'ranged' || (a.kind === 'area' && !strikesDirect(a)) || (a.kind === 'special' && !!a.sanity);
}

/** The least wind-up of a standard enemy's own blow, given the blow that leads into it (if it is a chain's link). */
export function leastFoeWindup(a: Paced, lead?: Paced): number {
  const afar = fromAfar(a);
  if (!afar && !strikesDirect(a)) return 0; // (a step, a summons: nothing to read)
  const past = Math.max(0, a.power - 1);
  if (lead) return Math.round(FOE_PACE.link + FOE_PACE.linkHeavy * past);
  if (afar) return FOE_PACE.afar;
  return Math.round(FOE_PACE.quick + FOE_PACE.heavy * past + Math.min(FOE_PACE.lungeMost, FOE_PACE.lunge * Math.max(0, (a.lunge ?? 0) - 1)));
}
