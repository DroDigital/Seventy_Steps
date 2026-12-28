/**
 * Whether a condition of the story's data holds now (data/asks/types.ts `Cond`): of what somebody says, of what can be asked and answered,
 * of where somebody stands, of where a thing can be set down (2026-12-28). One place for all of them. Pure: no Three.js.
 */

import type { Cond, Ids } from '../data/asks/types';
import type { When } from '../data/npcs';
import { QUESTS } from '../data/quests';
import type { Game } from './components';
import { firstMeeting, sameMeeting } from './meetings';
import { claimed, outsideStage } from './outsideness';
import { stageOf, UNSTARTED } from './quests';

const list = (ids: Ids | undefined): readonly string[] => (ids === undefined ? [] : typeof ids === 'string' ? [ids] : ids);

/** Whether a quest stands as a condition says. */
export function holds(g: Game, w: When): boolean {
  const s = stageOf(g, w.quest);
  const n = QUESTS[w.quest]?.stages.length ?? 0;
  return w.at === 'unstarted' ? s === UNSTARTED : w.at === 'done' ? s >= n : s === w.at;
}

/** Whether all of it holds. `who`: whose it is, for what goes by the meeting with them (`again`, `just`); without them those never hold. */
export function stands(g: Game, c: Cond, who?: string): boolean {
  const ow = g.overworld;
  const down = (id: string): boolean => !!ow?.slain.has(`boss:${id}`);
  const told = (key: string): boolean => !!ow?.told.has(key);
  const met = (id: string): boolean => !!ow?.met.has(id);
  if (!(c.when ?? []).every((w) => holds(g, w))) return false;
  if (!list(c.slain).every(down) || list(c.alive).some(down)) return false;
  if (!list(c.told).every(told) || list(c.untold).some(told)) return false;
  if (!list(c.met).every(met) || list(c.unmet).some(met)) return false;
  if (c.again && (who === undefined || firstMeeting(g, who))) return false;
  if (c.just !== undefined && (who === undefined || c.just !== sameMeeting(g, who))) return false;
  if (c.has === 'laudanum' && g.player.laudanum <= 0) return false;
  if (c.claimed !== undefined && c.claimed !== claimed(g)) return false;
  if (c.from === undefined && c.upto === undefined) return true;
  const stage = outsideStage(g);
  return stage >= (c.from ?? 0) && stage <= (c.upto ?? 5);
}
