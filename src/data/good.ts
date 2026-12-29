/**
 * What was well done, and how much of what does not belong here it takes off again (the author, 2026-12-29: "making good decisions should also
 * lower the state of corruption accordingly"; docs/OUTSIDENESS.md 3). It is marked at the answer itself (`good`: data/asks/types.ts), so that
 * nobody can write a question and forget it (tests/good.test.ts), or at the place where a thing was rightly set down (data/quests.ts `LaySpot`); and two
 * things have their own that are neither: whoever was brought through, and the tall man's courtesy turned down.
 *
 * Read from what is kept of what was said and done (data/outsideKeys.ts), where a thing stands once and in the order in which it was done: so
 * nothing can be had twice by saying it twice, and a save made before any of this counts what was done in it. Data only.
 */

import { ASKS } from './asks';
import { CARE_IDS } from './careFolk/types';
import { DEEDS } from './deeds';
import { GOOD } from './outside';
import { askedKey, declinedKey, keptKey, laidKey, replyKey } from './outsideKeys';
import { PLACE_PEOPLE } from './placePeople';
import { QUESTS } from './quests';

/** By the key it is kept by. */
let all: ReadonlyMap<string, number> | null = null;

function gather(): ReadonlyMap<string, number> {
  const by = new Map<string, number>();
  const people = [...Object.entries(ASKS), ...PLACE_PEOPLE.map((p) => [p.id, p.asks] as const)];
  const replies = people.flatMap(([who, asks]) => asks.questions.flatMap((q) => q.replies.map((r) => ({ r, key: replyKey(who, q.id, r.id) }))));
  for (const [who, asks] of people) for (const q of asks.inquiries) if (q.good) by.set(askedKey(who, q.id), q.good);
  for (const { r, key } of replies) if (r.good) by.set(key, r.good);
  for (const { r, key } of replies) if (r.keeps && r.keeps !== key && by.has(r.keeps)) by.delete(key); // (one thing that is asked at two times, and kept as the same answer: it is good once)
  for (const { stages } of Object.values(QUESTS)) for (const { goal } of stages) if (goal.kind === 'lay') for (const l of goal.at) if (l.good) by.set(laidKey(goal.thing, l.id), l.good);
  for (const id of CARE_IDS) by.set(keptKey(id), GOOD.kept);
  for (const d of Object.values(DEEDS)) if (d.realm) by.set(declinedKey(d.realm), GOOD.declined);
  return by;
}

/** How much something that was said or done takes off: 0 for whatever is not one of these. */
export const goodOf = (key: string): number => (all ??= gather()).get(key) ?? 0;
