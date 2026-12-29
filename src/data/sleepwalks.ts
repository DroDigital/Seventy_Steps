/**
 * The three nights on which he walks in his sleep (2026-12-28; docs/OUTSIDENESS.md 6.3, docs/THE_VOICE.md): "he must have been sleep-walking", they say
 * of Walter Gilman, whose feet were never muddy enough for where he had been. After the first rest at each of the second, third and fourth stages he
 * does not get up where he knelt. The rest is whole, and saved first. Then it is dark for two seconds, and the picture opens on his boots, some twenty
 * metres off, with the lamp out in his hand and the light of the sign in sight behind him; control is back at once. Nothing hunts there, nothing is
 * lost, and nobody ever says a word of it. (systems/sleepwalk.ts finds the spot beforehand; where there is none, it waits for another rest.)
 *
 * What is seen stands low on the screen as the picture opens, what he thinks a moment after it. Data only.
 */

import type { Stage } from './asks/types';
import { seen } from './speech';

export interface Sleepwalk {
  stage: Stage; // the first rest after this stage of the path was reached, and no other
  spot: 'open' | 'threshold' | 'door'; // open ground; a pace short of a hidden place not yet found; before a lit door whose favour is done
  faces: 'the_thing' | 'the_way_in' | 'the_door'; // which way he stands: to where the thing in the sky is; into the place; at the chalked sign
  seen: string;
  thinks: string;
}

export const SLEEPWALKS: readonly Sleepwalk[] = [
  { stage: 2, spot: 'open', faces: 'the_thing', seen: seen('My boots, and mud on them. The lamp is in my hand, and it is out.'), thinks: 'I had not lain down in my boots.' },
  ...(__DEMO__ ? [] : [
    // (the way in is shown, and it is his: he is led no farther)
    { stage: 3, spot: 'threshold', faces: 'the_way_in', seen: seen('My boots, and one of them is over a sill. There is a draught.'), thinks: 'I was on my way in.' },
    // (the hold to wipe off the sign stands open. He may walk away, and nothing is said of it, ever)
    { stage: 4, spot: 'door', faces: 'the_door', seen: seen('My boots, on a doorstep. A lamp, a sign in chalk, and a wet rag in my hand.'), thinks: 'I had wrung it out first.' },
  ] satisfies Sleepwalk[]),
];
