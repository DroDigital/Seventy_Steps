/**
 * Who has something for the investigator (round 39): the people a quest begins with, and those a quest under way
 * waits on (a word with them, a gift they asked for). The HUD hangs a small sign over their heads (ui/questMarks.ts)
 * so a new investigator knows whom to seek out. Pure: no Three.js.
 */

import { asksOf } from '../data/asks';
import { QUESTS } from '../data/quests';
import { SPEAKERS } from '../data/speakers';
import { isGone } from './careKept';
import type { Game } from './components';
import { stands } from './conditions';
import { topicOf } from './npcs';
import { isDone, stageOf, UNSTARTED } from './quests';

/** `ask`: they will begin a quest; `answer`: a quest under way is waiting on a word with them. */
export type Mark = 'ask' | 'answer';

/** Whether `id` can be asked something that begins a quest, for they would send one to somebody (2026-12-28; data/asks/types.ts). */
const sends = (g: Game, id: string): boolean => !!asksOf(id)?.inquiries.some((q) => q.starts && stageOf(g, q.starts) === UNSTARTED && stands(g, q, id));

/** Each person with a mark, by id. */
export function questMarks(g: Game): Map<string, Mark> {
  const out = new Map<string, Mark>();
  if (!g.overworld) return out;
  for (const [id, stage] of g.overworld.quests) {
    const goal = QUESTS[id]?.stages[stage]?.goal;
    if ((goal?.kind === 'talk' || goal?.kind === 'give' || goal?.kind === 'answer') && !isDone(g, id)) out.set(goal.npc, 'answer');
  }
  for (const n of SPEAKERS) {
    if (out.has(n.id) || isGone(g, n.id)) continue;
    const q = topicOf(g, n).starts;
    const def = q ? QUESTS[q] : undefined;
    if (q && def && stageOf(g, q) === UNSTARTED && (!def.after || isDone(g, def.after))) out.set(n.id, 'ask');
    else if (sends(g, n.id)) out.set(n.id, 'ask');
  }
  return out;
}
