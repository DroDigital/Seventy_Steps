/**
 * Every line of the page *Those I stood by* (src/data/stoodWords.ts), of *What is sung* and of what he wrote of that night (src/data/claimSong.ts, claimPage.ts), as tests/storyText.ts holds the translations to it: of whoever can be spoken with
 * in the free demo too, and of the rest (src/data/lang/story/outside/stood.ts, stoodFar.ts).
 */

import { CLAIM_ENTRY, CLAIM_LEAD } from '../src/data/claimPage';
import { RHYME } from '../src/data/claimSong';
import { KEEP } from '../src/data/demoContent';
import { introText } from '../src/data/intro';
import { STOOD_WORDS } from '../src/data/stoodWords';

const NEAR: readonly string[] = [...KEEP.npcs, ...KEEP.shutIns, ...KEEP.placePeople];

export function stoodParts(): [string, string[]][] {
  const of = (near: boolean): string[] => [
    ...new Set(Object.entries(STOOD_WORDS).flatMap(([who, w]) => (NEAR.includes(who) === near ? [...(w.did ?? []).map(([, line]) => line), ...Object.values(w.right ?? {})] : []))),
  ];
  return [['stood', of(true)], ['stood_far', of(false)], ['sung', [...RHYME.flat(), CLAIM_LEAD.title, CLAIM_LEAD.asks, CLAIM_ENTRY.heading, introText(CLAIM_ENTRY)]]];
}
