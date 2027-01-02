/**
 * The second end of a favour (2027-01-02; docs/OUTSIDENESS.md 6.3). Three things that somebody waits for behind a lit door are of use in the hand as
 * well: the leaf from the black book, the great candle, the jade. While one of them is in the bag the tracker says where it is wanted, and from
 * the second stage on a smaller line stands under that: that it could be kept. What comes of keeping it is the deed's own and is said at the door; the line
 * says neither that the one is worth more nor that it is worth less. Whoever is as far as four steps with those he stands by does not read it.
 */

import { KEEP_IT, VOICE } from '../data/influenceTuning';
import { QUESTS } from '../data/quests';
import type { Game } from './components';
import { hasErrand } from './errands';
import { outsideStage } from './outsideness';
import { stageOf } from './quests';
import { standingAt } from './standing';

/** Whether the favour that is followed has come to where such a thing is to be given, and the line stands under it. */
export function mayKeep(g: Game, quest: string | undefined): boolean {
  if (!quest || g.coop || outsideStage(g) < KEEP_IT.from || standingAt(g) >= VOICE.goodEnds) return false;
  const [stages, at] = [QUESTS[quest]?.stages, stageOf(g, quest)];
  const [before, goal] = [stages?.[at - 1]?.goal, stages?.[at]?.goal];
  return goal?.kind === 'talk' && before?.kind === 'fetch' && KEEP_IT.things.includes(before.thing) && hasErrand(g, before.thing);
}
