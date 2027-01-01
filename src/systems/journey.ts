/**
 * The journey's parts as they are played (2026-11-28; data/journey.ts): which part the main line is in, said once as it begins
 * (`PartBegun`, kept in the save's `told` as `part:<id>`), and what is said when the investigator is out of their depth: on first
 * coming into a realm whose horrors are beyond them (`deep:<region>`, once for a save), and on rising after a fall to a horror that
 * is, or to anything else in a realm that asks more than they have (at the first such fall to it, or there, and every `THREAT.again` after).
 * What is nearer their strength is named after it (alone, as they come into a realm: that it is beyond them stands on its card), with
 * the way there, in a notice of its own (guidance.ts; 2026-12-27: only the journal's page was, before), and all are said `THREAT.after`
 * frames on, when the veil has lifted (`later`). Pure: no Three.js.
 */

import { story, t } from '../core/i18n';
import { PARTS, type PartDef } from '../data/journey';
import { QUESTS } from '../data/quests';
import { getEntity } from '../data/registry';
import { getRegion } from '../data/regions';
import { SIM, THREAT } from '../data/tuning';
import { realmAt } from '../world/worldMap';
import { engagedFights } from './bossFight';
import type { Game } from './components';
import { ended } from './endings';
import type { GameEvents } from './gameEvents';
import { fitWords, inTwo } from './guidance';
import { mainSteps } from './lead';
import { UNSTARTED } from './quests';
import { grave, horrorGrade, landGrade } from './threat';

export interface PartState {
  def: PartDef;
  n: number; // 1 for the first
  state: 'done' | 'now' | 'ahead';
}

const MAIN = Object.keys(QUESTS).filter((id) => QUESTS[id].main);

/** The index of the part the main line is in; `PARTS.length` once the dream has ended, or the line has nothing left to ask. */
export function partIndex(g: Game): number {
  const step = ended(g) ? undefined : mainSteps(g)[0];
  if (!step) return PARTS.length;
  const at = [MAIN.indexOf(step.id), step.stage === UNSTARTED ? 0 : step.stage] as const;
  let k = 0;
  PARTS.forEach((p, i) => {
    const q = MAIN.indexOf(p.quest);
    if (q >= 0 && (q < at[0] || (q === at[0] && p.stage <= at[1]))) k = i;
  });
  return k;
}

/** Every part, with whether it is behind, under way or ahead. */
export function parts(g: Game): PartState[] {
  const k = partIndex(g);
  return PARTS.map((def, i) => ({ def, n: i + 1, state: i < k ? 'done' : i === k ? 'now' : 'ahead' }));
}

const owed = new WeakMap<Game, { said: GameEvents['Notice']; at: number }[]>(); // notices to say, and the frame each is due

/**
 * Says a warning and what to turn to instead a little later, once the investigator stands in the world again, what is empty left out. Said at once they were lost: the
 * bus calls its listeners in the order they came, this one before the HUD's, so a notice sent from within `Respawned` reached a HUD still
 * showing the fall, which drops what is said then; and one sent as a gate is passed was said under the veil.
 */
function later(g: Game, warning: string, instead: string): void {
  const at = g.frame + THREAT.after;
  owed.set(g, [...(owed.get(g) ?? []), ...inTwo(warning, instead).map((said) => ({ said, at }))]);
}

/** Each step: what is owed is said when due, to one alive and free; twice a second, the part the main line has come into is told, once. */
export function journeySystem(g: Game): void {
  const ow = g.overworld;
  if (!ow) return;
  const waiting = owed.get(g);
  if (waiting?.length && !g.cutscene && (g.ecs.c.health.get(g.player.id)?.hp ?? 0) > 0) {
    const due = waiting.filter((n) => g.frame >= n.at);
    if (due.length) owed.set(g, waiting.filter((n) => g.frame < n.at));
    for (const n of due) g.events.emit('Notice', n.said);
  }
  if (g.frame % (SIM.hz / 2) !== 0) return;
  const k = partIndex(g);
  const p = PARTS[k];
  if (!p || ow.told.has(`part:${p.id}`)) return;
  ow.told.add(`part:${p.id}`);
  g.events.emit('PartBegun', { id: p.id, n: k + 1 });
}

const falls = new WeakMap<Game, Map<string, number>>(); // falls to each horror beyond them, and in each realm that asks more than they have, this session
const felled = new WeakMap<Game, { horror: string } | { realm: string }>(); // what the last fall was to, where it was past their strength

/** Whether a fall to `key` is one to speak of: the first, and every `THREAT.again` after. */
function worthSaying(g: Game, key: string): boolean {
  const count = falls.get(g) ?? new Map<string, number>();
  falls.set(g, count);
  const n = count.get(key) ?? 0;
  count.set(key, n + 1);
  return n % THREAT.again === 0;
}

/** Where to look when nothing nearer their strength can be named: the journal's page of the realms as they deepen. */
const journeyPage = (): string => t('threat.notice.journey');

/** What is said to an investigator out of their depth: a realm come into, a horror fallen to, a fall in a realm that asks more than they have. */
export function registerJourney(g: Game): void {
  g.events.on('RegionEntered', (e) => {
    const ow = g.overworld;
    if (!ow || ow.told.has(`deep:${e.region}`) || landGrade(g, e.region) !== 'beyond') return;
    ow.told.add(`deep:${e.region}`);
    later(g, '', fitWords(g, e.region) || journeyPage()); // (that its horrors are beyond them stands under its name as they come in, ui/realmCards.ts: until 2026-12-29 it was read out once more a moment later)
  });
  g.events.on('Died', (e) => {
    if (e.entity !== g.player.id || !g.overworld) return;
    const fights = engagedFights(g);
    const over = fights.map(([, f]) => f.id).find((id) => horrorGrade(g, id) === 'beyond');
    const realm = realmAt(e.at.x, e.at.z)?.id;
    if (over) felled.set(g, { horror: over });
    else if (!fights.length && realm && grave(landGrade(g, realm))) felled.set(g, { realm });
  });
  g.events.on('Respawned', () => {
    const to = felled.get(g);
    felled.delete(g);
    if (!to) return;
    if ('horror' in to) {
      if (worthSaying(g, to.horror)) later(g, t('threat.notice.horror', { name: story(getEntity(to.horror)?.name ?? to.horror) }), fitWords(g) || journeyPage()); // (2026-12-28: and what to turn to instead)
    } else if (worthSaying(g, `in:${to.realm}`)) later(g, t('threat.notice.fall', { realm: story(getRegion(to.realm)?.name ?? to.realm) }), fitWords(g, to.realm));
  });
}
