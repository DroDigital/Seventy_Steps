/**
 * What the page does by itself (2026-12-29; docs/OUTSIDENESS.md 3.1, 3.4). A step holds for as long as the page it was asked on is full. When it
 * is not any more, because of what was put right or well done since, the step lets go at the next rest: one at a rest, the last one first, and it
 * is not he who strikes it out. He is told beforehand, at the moment at which the page stops holding it: a sign's own page is seen only once he
 * has rested there. And the first time a line goes pale he sees it. What has changed on the page since he last held it open is kept (`changed`), so
 * that it happens before his eyes when he does: the ink goes, the stroke is drawn (ui/bookPage.ts). Pure: no Three.js.
 */

import { t } from '../core/i18n';
import { NAME_HURTS, NORTH, PALED, slippedKey, turnedKey } from '../data/outsideKeys';
import type { Game } from './components';
import { applyLevels } from './levels';
import { heldBy, lastStep, letGo, pageLines, pageWithout, remeasure, type Line, type Step } from './outsideness';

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

/** What was done since he last held the page open, by the keys it is kept by. Not saved: whoever comes back to a journey finds the page as it is. */
const since = new WeakMap<Game, Set<string>>();
const note = (g: Game, key: string): void => void (since.get(g) ?? since.set(g, new Set()).get(g)!).add(key);

/** The page as it stood when he last held it open, where it has changed since; null where it has not. */
export function changed(g: Game): readonly Line[] | null {
  const told = g.overworld?.told;
  const keys = new Set([...(since.get(g) ?? [])].filter((k) => told?.has(k)));
  return keys.size ? pageWithout(g, keys).map((l) => (l.step && keys.has(slippedKey(l.step)) ? { ...l, struck: false } : l)) : null;
}
/** The good thing that was done last, by its key. */
const last = new WeakMap<Game, string>();
/** The newest line that the last good thing took something out of, and what was left of it before; null where there is none. */
export function lastPaled(g: Game): { line: Line; before: number } | null {
  const key = last.get(g);
  const line = key ? pageLines(g).filter((l) => l.by?.includes(key)).at(-1) : undefined;
  if (!key || !line) return null;
  return { line, before: pageWithout(g, new Set([key])).find((l) => l.deed === line.deed)?.left ?? line.weight };
}
/** He has seen it. */
export const pageSeen = (g: Game): void => void since.delete(g);

export function registerBook(g: Game): void {
  g.events.on('Rested', () => {
    if (g.overworld?.told.delete(NORTH)) remeasure(g);
    const n = letGo(g);
    slipped.set(g, n);
    told.set(g, n && lastStep(g) && heldBy(g)! < 0 ? lastStep(g) : null); // (the sign's page says of the next one that it will)
  });
  g.events.on('Turned', ({ id }) => note(g, turnedKey(id)));
  g.events.on('Unsigned', ({ n, slipped: gone }) => void (gone && note(g, slippedKey(n))));
  g.events.on('Eased', ({ key, talk }) => {
    note(g, key);
    last.set(g, key);
    if (!talk) { // (in a talk it stands with what was said: ui/dialogue.ts)
      firstPaled(g);
      g.events.emit('Notice', { text: t('talk.paled'), must: true });
    }
    warn(g);
  });
  for (const e of ['Turned', 'Copied', 'Signed', 'Unsigned', 'HandOpened'] as const) g.events.on(e, () => warn(g));
  g.events.on('Vanquished', () => {
    if (!g.overworld?.told.delete(NAME_HURTS)) return;
    remeasure(g);
    applyLevels(g);
  });
}
