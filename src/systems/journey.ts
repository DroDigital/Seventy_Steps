/**
 * The journey's parts as they are played (2026-11-28; data/journey.ts): which part the main line is in, said once as it begins
 * (`PartBegun`, kept in the save's `told` as `part:<id>`), and what is said when the investigator is out of their depth: on first
 * coming into a realm whose horrors are beyond them (`deep:<region>`, once for a save), and on rising after a fall to a horror that
 * is (at the first such fall to it, and every `THREAT.again` after). Both say where to look: the journal's Journey page. Pure: no Three.js.
 */

import { story, t } from '../core/i18n';
import { PARTS, type PartDef } from '../data/journey';
import { QUESTS } from '../data/quests';
import { getEntity } from '../data/registry';
import { SIM, THREAT } from '../data/tuning';
import { engagedFights } from './bossFight';
import type { Game } from './components';
import { ended } from './endings';
import { mainSteps } from './lead';
import { UNSTARTED } from './quests';
import { horrorGrade, landGrade } from './threat';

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

/** Twice a second: the part the main line has come into is told, once. */
export function journeySystem(g: Game): void {
  const ow = g.overworld;
  if (!ow || g.frame % (SIM.hz / 2) !== 0) return;
  const k = partIndex(g);
  const p = PARTS[k];
  if (!p || ow.told.has(`part:${p.id}`)) return;
  ow.told.add(`part:${p.id}`);
  g.events.emit('PartBegun', { id: p.id, n: k + 1 });
}

const falls = new WeakMap<Game, Map<string, number>>(); // falls to each horror beyond them, this session
const felled = new WeakMap<Game, string>(); // the horror beyond them that the last fall was to

/** What is said to an investigator out of their depth: a realm come into, a horror fallen to. */
export function registerJourney(g: Game): void {
  g.events.on('RegionEntered', (e) => {
    const ow = g.overworld;
    if (!ow || ow.told.has(`deep:${e.region}`) || landGrade(g, e.region) !== 'beyond') return;
    ow.told.add(`deep:${e.region}`);
    g.events.emit('Notice', { text: t('threat.notice.land') });
  });
  g.events.on('Died', (e) => {
    if (e.entity !== g.player.id || !g.overworld) return;
    const over = engagedFights(g).map(([, f]) => f.id).find((id) => horrorGrade(g, id) === 'beyond');
    if (over) felled.set(g, over);
  });
  g.events.on('Respawned', () => {
    const over = felled.get(g);
    felled.delete(g);
    if (!over) return;
    const count = falls.get(g) ?? new Map<string, number>();
    falls.set(g, count);
    const n = count.get(over) ?? 0;
    count.set(over, n + 1);
    if (n % THREAT.again === 0) g.events.emit('Notice', { text: t('threat.notice.horror', { name: story(getEntity(over)?.name ?? over) }) });
  });
}
