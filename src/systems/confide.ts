/**
 * The one thing that he has not told anybody (2027-01-02; docs/OUTSIDENESS.md 8.1): what he saw in the night sky. The road that is counted in people
 * begins with it, and whoever said that it was nothing can go back to them and say that it was not so, for as long as the game lasts (data/asks/:
 * their row `pale_back`). Here is with whom that stands open, and the lead to them, which is followed from the page *Those I stood by* as a way out
 * of the dream is from its own (roads.ts `followRoad`): the map leads there until it is said, or something else is followed. Pure: no Three.js.
 */

import { story, t } from '../core/i18n';
import { asksOf } from '../data/asks';
import { askedKey, CONFIDED, pickedKey, replyKey } from '../data/outsideKeys';
import { speakerDef, SPEAKERS } from '../data/speakers';
import type { Game } from './components';
import { stands } from './conditions';
import { ended } from './endings';
import { npcAt, type Lead } from './lead';
import { wayTo } from './leadWay';
import { remeasure } from './outsideness';
import { placeOf } from './roadLead';
import { followedRoad, leaveRoad, picked } from './roads';

/** Whether somebody has been told the truth of that night. */
export const confided = (g: Game): boolean => !!g.overworld?.told.has(CONFIDED);

/** Who was told it: whoever asked and had the answer, or whoever he went back to. */
export const confidant = (g: Game): string | null =>
  SPEAKERS.find(({ id }) => {
    const asks = asksOf(id);
    const told = (key: string): boolean => !!g.overworld?.told.has(key);
    return !!asks && (asks.inquiries.some((q) => q.keeps === CONFIDED && told(askedKey(id, q.id))) || asks.questions.some((q) => q.replies.some((r) => r.keeps === CONFIDED && told(replyKey(id, q.id, r.id)))));
  })?.id ?? null;

/** Whom he told that it was nothing, and who would still hear him; null where he told nobody so, or has put it right. */
export function toldNothing(g: Game): { who: string; name: string; place: string } | null {
  if (!g.overworld || confided(g) || ended(g)) return null;
  const who = SPEAKERS.find(({ id }) => asksOf(id)?.inquiries.some((q) => q.keeps === CONFIDED && stands(g, q, id)))?.id;
  return who ? { who, name: story(speakerDef(who)?.name ?? who), place: placeOf(who, g) } : null;
}

/** Whether that is what the map leads to. */
export const followsUntold = (g: Game): boolean => picked(g) === CONFIDED && !followedRoad(g);

/** Follows it, or lets go of it again: in place of a favour, or of a way out. */
export function followUntold(g: Game): void {
  const ow = g.overworld;
  if (!ow) return;
  const led = followsUntold(g);
  leaveRoad(g); // (one thing is followed at a time)
  if (led || !toldNothing(g)) return;
  ow.tracked = null;
  ow.told.add(pickedKey(CONFIDED));
  remeasure(g);
}

/** The lead to them while it is followed. */
export function untoldLead(g: Game): Lead | null {
  const to = followsUntold(g) ? toldNothing(g) : null;
  if (!to) return null;
  const at = npcAt(to.who, g);
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  return { text: t('stood.toldNothing', { name: to.name, place: to.place }), at: at && wayTo(g, me, at), title: t('stood.title'), goal: { kind: 'talk', npc: to.who } };
}
