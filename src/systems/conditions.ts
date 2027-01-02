/**
 * Whether a condition of the story's data holds now (data/asks/types.ts `Cond`): of what somebody says, of what can be asked and answered,
 * of where somebody stands, of where a thing can be set down (2026-12-28). One place for all of them. Pure: no Three.js.
 */

import type { Cond, Ids } from '../data/asks/types';
import { errandName } from '../data/errands';
import type { When } from '../data/npcs';
import { deedKey, gaveKey, lostKey, turnedKey } from '../data/outsideKeys';
import { QUESTS } from '../data/quests';
import { isGone } from './careKept';
import type { Game } from './components';
import { ended } from './endings';
import { firstMeeting, sameMeeting } from './meetings';
import { byHis, copyDue } from './fairCopy';
import { claimed, freeHand, outsideStage } from './outsideness';
import { stageOf, UNSTARTED } from './quests';
import { isVoice, openEndings } from './roads';

const list = (ids: Ids | undefined): readonly string[] => (ids === undefined ? [] : typeof ids === 'string' ? [ids] : ids);

/** Whether a quest stands as a condition says. */
export function holds(g: Game, w: When): boolean {
  const s = stageOf(g, w.quest);
  const n = QUESTS[w.quest]?.stages.length ?? 0;
  return w.at === 'unstarted' ? s === UNSTARTED : w.at === 'done' ? s >= n : s === w.at;
}

/** Whether something was written for the time after somebody was lost, or given up: it asks for the very key by which they are gone. */
export const ofTheGone = (c: Cond, who: string): boolean => list(c.told).some((k) => k === gaveKey(who) || k === lostKey(who) || k.startsWith(`${lostKey(who)}.`));

/**
 * Whether all of it holds. Of somebody who was lost out of the investigator's care, or given up, nothing holds any more but what was written for
 * exactly that: so whatever they would say, ask, be asked or send one to is gone with them, in this one place (docs/IN_YOUR_CARE.md 6.3).
 * `who`: whose it is, for what goes by the meeting with them (`again`, `just`) or by what one has done for them (`helped`); without them those never hold.
 */
export function stands(g: Game, c: Cond, who?: string): boolean {
  const ow = g.overworld;
  const down = (id: string): boolean => !!ow?.slain.has(`boss:${id}`);
  const told = (key: string): boolean => !!ow?.told.has(key);
  const met = (id: string): boolean => !!ow?.met.has(id);
  if (who !== undefined && isGone(g, who) && !ofTheGone(c, who)) return false;
  if (!(c.when ?? []).every((w) => holds(g, w))) return false;
  if (!list(c.slain).every(down) || list(c.alive).some(down)) return false;
  if (!list(c.told).every(told) || list(c.untold).some(told)) return false;
  if (list(c.undone).some((id) => told(deedKey(id)) && !told(turnedKey(id)))) return false;
  if (!list(c.met).every(met) || list(c.unmet).some(met)) return false;
  if (c.again && (who === undefined || firstMeeting(g, who))) return false;
  if (c.just !== undefined && (who === undefined || c.just !== sameMeeting(g, who))) return false;
  if (c.carries !== undefined && !ow?.read.has(errandName(c.carries))) return false;
  if (c.has === 'laudanum' && g.player.laudanum <= 0) return false;
  if (c.in !== undefined && c.in !== ow?.region) return false;
  if (c.claimed !== undefined && c.claimed !== claimed(g)) return false;
  if (c.helped && (who === undefined || !isVoice(g, who))) return false;
  if (c.free !== undefined && c.free !== freeHand(g)) return false;
  if (c.copy !== undefined && !(c.copy === 'his' ? byHis(g) : copyDue(g))) return false;
  if (c.whole !== undefined && c.whole !== (ended(g) || openEndings(g).length > 0)) return false; // (once an ending has been told there is nothing to be gone and got any more)
  if (c.from === undefined && c.upto === undefined) return true;
  const stage = outsideStage(g);
  return stage >= (c.from ?? 0) && stage <= (c.upto ?? 5);
}
