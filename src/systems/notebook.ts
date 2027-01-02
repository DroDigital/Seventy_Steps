/**
 * The leaves of the investigator's own notebook that lie among what he has read (ui/journal.ts), in the order in which he began them (2027-01-02; docs/OUTSIDENESS.md 3.4, 8.1): the page
 * that he does not remember writing, and *Those I stood by*. Neither stands before the other by right: which of them comes first is which of them
 * came first. *What is sung* goes by the same rule (4.6); and the pages that were read aloud, with which the notebook begins, lie last. Pure: no Three.js.
 */

import { DEEDS } from '../data/deeds';
import { deedKey, drownedKey, stepTaken, stoodKey, sungKey, turnedKey } from '../data/outsideKeys';
import type { Game } from './components';
import { pageLines } from './outsideness';
import { stoodPage } from './stoodPage';
import { sungPage } from './sungPage';

export type Leaf = 'book' | 'stood' | 'sung' | 'diary';

const BEGUN: Readonly<Record<Exclude<Leaf, 'diary'>, (key: string) => boolean>> = {
  book: (key) => key.startsWith(deedKey('')) || key === stepTaken(1),
  stood: (key) => key.startsWith(stoodKey('')) || (key.startsWith(turnedKey('')) && !!DEEDS[key.slice(turnedKey('').length)]?.about),
  sung: (key) => [1, 2, 3, 4, 5].some((n) => key === sungKey(n) || key.startsWith(drownedKey(n))),
};

/** The leaves that there are, the oldest first. */
export function leavesOf(g: Game): readonly Leaf[] {
  const there = [...(pageLines(g).length ? ['book' as const] : []), ...(stoodPage(g) ? ['stood' as const] : []), ...(sungPage(g) ? ['sung' as const] : [])];
  const told = [...(g.overworld?.told ?? [])];
  const begun = new Map(there.map((leaf) => [leaf, told.findIndex(BEGUN[leaf])]));
  return [...there.sort((a, b) => begun.get(a)! - begun.get(b)!), ...(g.overworld ? ['diary' as const] : [])];
}
