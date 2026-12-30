/**
 * The tall man's fair copy of the page (2026-12-29; docs/OUTSIDENESS.md 3.5): "it has only what you wrote, and none of what has been said since."
 * What can be done for him is used up, and what is well done takes away; so there can come a night from which his road could not be gone to its
 * end any more. From that night on, and not before, he says on Meadow Hill that he has kept a copy, and one can go by that: nothing that was put
 * right or well done up to then counts any more, for the weight of the page alone. Whoever was told the truth has been told it, and is a voice.
 * What is well done afterwards counts again. And one can go by one's own again, any night.
 *
 * So the third way out can be come to from wherever one stands (tests/good.test.ts). Pure: no Three.js.
 */

import { chalkDeed, courtesyDeed, DEEDS, HIS_ERRANDS, isChalk, stoneDeed } from '../data/deeds';
import { OUTSIDE } from '../data/outside';
import { declinedKey, deedKey, HIS_COPY, turnedKey } from '../data/outsideKeys';
import { SHUT_INS } from '../data/shutIns';
import type { Game } from './components';
import { ended } from './endings';
import { byHisCopy, claimed, outsideness, remeasure, signed, toldNow } from './outsideness';
import { offered } from './offers';
import { isDone as questDone } from './quests';

/** Whether the page he goes by is the tall man's. */
export const byHis = (g: Pick<Game, 'overworld'>): boolean => !!g.overworld?.told.has(HIS_COPY);

/**
 * What is certain to be had on his road still, whatever people have yet to ask: his courtesies in every land, now or when a horror has fallen
 * there, but those turned down; his errands; the stones; the doors that have a sign now, as many as still count; what somebody has asked by now and waits to hear;
 * and the steps that are not taken.
 */
export function stillToBeHad(g: Game): number {
  const { told } = g.overworld!;
  const undone = (id: string): boolean => Object.hasOwn(DEEDS, id) && !told.has(deedKey(id));
  const weight = (ids: Iterable<string>): number => [...new Set(ids)].filter(undone).reduce((sum, id) => sum + DEEDS[id]!.weight, 0);
  const all = Object.keys(DEEDS);
  const courtesies = Object.entries(DEEDS).flatMap(([id, d]) => (d.realm && id === courtesyDeed(d.realm) && !told.has(declinedKey(d.realm)) ? [id] : []));
  const doors = all.filter(isChalk);
  const count = doors.filter((id) => told.has(deedKey(id)) && (byHisCopyStands(g, id) || !told.has(turnedKey(id)))).length;
  const left = Math.min(Math.max(0, OUTSIDE.chalks - count), SHUT_INS.filter((s) => questDone(g, s.quest) && undone(chalkDeed(s.id))).length) * (DEEDS[doors[0]!]?.weight ?? 0);
  const now = offered(g).flatMap((o) => (o.kind === 'answer' || o.kind === 'lay' ? [o.id] : []));
  const steps = ([1, 2, 3] as const).reduce((sum, n) => sum + (signed(g, n) ? 0 : OUTSIDE.weighs[n - 1]!), 0);
  return weight([...courtesies, ...HIS_ERRANDS, ...all.filter((id) => id.startsWith(stoneDeed(''))), ...now.filter((id) => !isChalk(id))]) + left + steps;
}

/** Whether a deed that was put right stands in his copy all the same, because it was put right before the copy was gone by. */
function byHisCopyStands(g: Game, id: string): boolean {
  const keys = [...g.overworld!.told];
  const copied = keys.indexOf(HIS_COPY);
  return copied >= 0 && keys.indexOf(turnedKey(id)) < copied;
}

const EVERY = 60; // steps after which it is asked again, for what goes by the meeting with somebody
const kept = new WeakMap<object, { at: number; due: boolean }>();

/** Whether his road could not be gone to its end any more by the page as it is, and could by a fair copy of it. */
export function copyDue(g: Game): boolean {
  if (__DEMO__ || g.demo || !g.overworld || !claimed(g) || ended(g)) return false;
  const now = toldNow(g);
  const was = kept.get(now);
  if (was && g.frame >= was.at && g.frame - was.at < EVERY) return was.due;
  const sum = outsideness(g);
  const due = sum < OUTSIDE.herald && byHisCopy(g) > sum && sum + stillToBeHad(g) < OUTSIDE.herald;
  kept.set(now, { at: g.frame, due });
  return due;
}

/** From now on his copy counts, as of this night (said again, as of the later one); or the page as it is. */
export function goBy(g: Game, whose: 'his' | 'mine'): boolean {
  const told = g.overworld?.told;
  if (!told || ended(g) || (whose === 'mine' && !byHis(g))) return false;
  told.delete(HIS_COPY);
  if (whose === 'his') told.add(HIS_COPY);
  remeasure(g);
  g.events.emit('Copied', { whose });
  return true;
}
