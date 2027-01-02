/**
 * What stays of the thing in the night sky in the investigator's own notebook (2027-01-02; docs/OUTSIDENESS.md 4.6): the entry he makes at the first
 * rest after it, when he has tried to wake, which the narrator reads aloud as he read the five of the opening (data/intro.ts; its recording is the piece
 * `page` of data/claimSound.ts); and what he goes about with from then on until the Court. He has lost count of the days by then, and his heading says so.
 * The words of what is sung are data/claimSong.ts's. Data only.
 */

import type { IntroCard } from './intro';

/** The entry. Its words are the recording's, performance and all: change none of them without it. */
export const CLAIM_ENTRY: IntroCard = {
  heading: 'The same night, or the one after',
  say: "[thoughtfully] There is a tune in my head that was not there yesterday. [pause] [calmly] I tried to wake. [pause] I have had the trick of it since I was a boy: one holds one's breath, and opens one's eyes. [long pause] I opened them. [pause] [heavily] It was all still there. [long pause] [solemnly] Eleven, Armitage said. [pause] I make it TWELVE.",
};

/** What he wants to find out. It is a question, and leads nowhere on the map. */
export const CLAIM_LEAD = {
  title: 'Between Hydra and Argo Navis',
  asks: 'who sings, and how one makes them stop',
} as const;

/** What can make a noise through the second line of a couplet, so that he never hears it (systems/claimSung.ts; docs/OUTSIDENESS.md 8.5). */
export const DROWNED_BY = ['kitten', 'prayer', 'hymn', 'street'] as const;
export type DrownedBy = (typeof DROWNED_BY)[number];
