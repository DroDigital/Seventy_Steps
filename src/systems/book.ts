/**
 * What the page does by itself (2026-12-29; docs/OUTSIDENESS.md 3.1, 3.4). A step holds for as long as the page it was asked on is full. When it
 * is not any more, because of what was put right or well done since, the step lets go at the next rest: one at a rest, the last one first, and it
 * is not he who strikes it out. He is told beforehand, at the moment at which the page stops holding it: a sign's own page is seen only once he
 * has rested there. And the first time a line goes pale he sees it. Pure: no Three.js.
 */

import { t } from '../core/i18n';
import { NAME_HURTS, NORTH, PALED } from '../data/outsideKeys';
import type { Game } from './components';
import { applyLevels } from './levels';
import { heldBy, lastStep, letGo, remeasure, type Step } from './outsideness';

/** The step that he has been told will let go, or that let go at this rest: said once of each. */
const told = new WeakMap<Game, Step | null>();
const slipped = new WeakMap<Game, Step | null>();

/** The step that let go at the last rest, for the page of the sign he rests at (ui/signMenu.ts); null where none did. */
export const letGoNow = (g: Game): Step | null => slipped.get(g) ?? null;

/** Says that the page does not hold the last step any more, once. */
function warn(g: Game): void {
  const n = lastStep(g);
  const loose = n !== null && !g.overworld?.ending && heldBy(g)! < 0;
  if (!loose) return void told.set(g, null);
  if (told.get(g) === n) return;
  told.set(g, n);
  g.events.emit('Notice', { text: t(`book.loose${n}`), must: true });
}

/** A line has gone pale, for the first time in this journey. False if one had before. */
export function firstPaled(g: Game): boolean {
  const keys = g.overworld?.told;
  if (!keys || keys.has(PALED)) return false;
  keys.add(PALED);
  remeasure(g);
  return true;
}

export function registerBook(g: Game): void {
  g.events.on('Rested', () => {
    if (g.overworld?.told.delete(NORTH)) remeasure(g);
    const n = letGo(g);
    slipped.set(g, n);
    told.set(g, n && lastStep(g) && heldBy(g)! < 0 ? lastStep(g) : null); // (the sign's page says of the next one that it will)
  });
  g.events.on('Eased', ({ talk }) => {
    if (!talk && firstPaled(g)) g.events.emit('Notice', { text: t('talk.paled'), must: true }); // (in a talk it stands with what was said: ui/dialogue.ts)
    warn(g);
  });
  for (const e of ['Turned', 'Copied', 'Signed', 'Unsigned', 'HandOpened'] as const) g.events.on(e, () => warn(g));
  g.events.on('Vanquished', () => {
    if (!g.overworld?.told.delete(NAME_HURTS)) return;
    remeasure(g);
    applyLevels(g);
  });
}
