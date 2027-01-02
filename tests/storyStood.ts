/**
 * Every line of the page *Those I stood by* (src/data/stoodWords.ts), as tests/storyText.ts holds the translations to it: of whoever can be spoken with
 * in the free demo too, and of the rest (src/data/lang/story/outside/stood.ts, stoodFar.ts).
 */

import { KEEP } from '../src/data/demoContent';
import { STOOD_WORDS } from '../src/data/stoodWords';

const NEAR: readonly string[] = [...KEEP.npcs, ...KEEP.shutIns, ...KEEP.placePeople];

export function stoodParts(): [string, string[]][] {
  const of = (near: boolean): string[] => [
    ...new Set(Object.entries(STOOD_WORDS).flatMap(([who, w]) => (NEAR.includes(who) === near ? [...(w.did ?? []).map(([, line]) => line), ...Object.values(w.right ?? {})] : []))),
  ];
  return [['stood', of(true)], ['stood_far', of(false)]];
}
