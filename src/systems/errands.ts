/**
 * The things the side quests send one to fetch, taken up (2026-12-27; data/errands.ts): each is kept among what has been taken for good (the
 * overworld's `read`, so in the save), whoever asked for it and whether or not anybody has yet, and the quest that wants it reads it there
 * (quests.ts). The card that opens (ui/findCard.ts) says what it is and whose door it goes to, once that has been asked. Pure: no Three.js.
 */

import { story, t } from '../core/i18n';
import { ERRANDS, errandName } from '../data/errands';
import { poiDef } from '../data/pois';
import { QUESTS } from '../data/quests';
import type { Game } from './components';

/** Whether the investigator has taken `id` up. */
export const hasErrand = (g: Pick<Game, 'overworld'>, id: string): boolean => !!g.overworld?.read.has(errandName(id));

/** Takes `id` up for good. False if it is none, or was taken before. */
export function takeErrand(g: Game, id: string): boolean {
  const e = ERRANDS[id];
  if (!e || !g.overworld || hasErrand(g, id)) return false;
  g.overworld.read.add(errandName(id));
  g.events.emit('Notice', { text: t('n.errand', { name: story(e.name) }), mark: 'hand' });
  g.events.emit('Found', { kind: 'errand', id, from: poiDef(e.poi)?.name });
  return true;
}

/** Whoever is waiting for `id`: the person a quest under way brings it back to (null: they have it, or nobody has asked for it, though the chain may have named their door). */
export function wantedBy(g: Pick<Game, 'overworld'>, id: string): string | null {
  for (const [quest, stage] of g.overworld?.quests ?? []) {
    const stages = QUESTS[quest]?.stages ?? [];
    const k = stages.findIndex((s) => s.goal.kind === 'fetch' && s.goal.thing === id);
    const back = stages[k + 1]?.goal;
    if (k >= 0 && stage > 0 && stage <= k + 1 && (back?.kind === 'talk' || back?.kind === 'answer')) return back.npc; // (a quest's first stage is the asking itself; what is to be laid somewhere goes back to nobody: 2026-12-28)
  }
  return null;
}
