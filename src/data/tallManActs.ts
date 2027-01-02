/**
 * What the tall man does as he says a thing (2027-01-02; docs/THE_TALL_MAN.md "How he stands and moves", docs/OUTSIDENESS.md 3.1, 5.4): by the line that is up, as the talks have it
 * (data/asks/, data/tallMan.ts). How each looks is in render/personActs/tallMan.ts; who tells it which it is, in render/tallManShown.ts. Data only.
 *
 *   offers     his open hand, palm up, as high as the other's hand, and no nearer. It stays there until it is answered
 *   thanks     he bows, and folds his hands again
 *   declined   he bows, by an inch, and puts the hand back
 *   points     with the whole arm, from the shoulder, and it stays
 *   ear        he bends down to one's ear
 *   chain      he looks at his chain, and there is no watch on it
 */

import { THE_NAME, THE_OATH, THE_THRONE } from './asks/tallManSteps';
import { TALL_MAN } from './asks/tall_man';
import { COURTESIES, QUITE_RIGHT } from './tallMan';

export type HisAct = 'offers' | 'thanks' | 'declined' | 'points' | 'ear' | 'chain';

const acts = new Map<string, HisAct>();
const does = (act: HisAct, ...lines: readonly (string | undefined)[]): void => lines.forEach((l) => l && acts.set(l, act));

for (const c of Object.values(COURTESIES)) {
  does('offers', c.wants);
  does('thanks', c.said);
  does('declined', c.no?.then);
}
does('declined', ...QUITE_RIGHT);
for (const q of __DEMO__ ? [THE_OATH] : [THE_OATH, THE_NAME, THE_THRONE]) {
  does('offers', q.asks.at(-1));
  for (const r of q.replies) if (r.step === undefined) does('declined', ...r.then);
}
/** The three steps: what one does oneself is said first, and then he says his word. */
const signs = (q: typeof THE_OATH, first: HisAct): void => {
  const then = q.replies.find((r) => r.step !== undefined)!.then;
  does(first, then[0]);
  does('thanks', then.at(-1));
};
signs(THE_OATH, 'points');
if (!__DEMO__) {
  signs(THE_NAME, 'ear');
  signs(THE_THRONE, 'offers');
}
for (const q of TALL_MAN.questions) if (q.id === 'time') does('chain', q.asks[0]);
for (const i of TALL_MAN.inquiries) if (i.id === 'silver_key') does('chain', ...i.lines);

/** What he does with this line; nothing, with most of them. */
export const hisActOf = (line: string): HisAct | null => acts.get(line) ?? null;
/** What is not done any more as soon as he has been answered; the others are done to their end. */
export const WAITS: readonly HisAct[] = ['offers', 'points'];
