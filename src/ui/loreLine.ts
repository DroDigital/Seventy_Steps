/**
 * The line said under the veil (round 24): a lesson for what the investigator has met and not yet been
 * told of it, else Lovecraft's; what has been said is kept in this browser with the hints (ui/hints.ts).
 */

import { story, t } from '../core/i18n';
import { pickLore } from '../data/loreLines';
import { epigraphKey } from '../data/regionEpigraphs';

export const HINTS_KEY = 'lovecraft-souls-like/hints';
const SHOWN_KEY = 'lovecraft-souls-like/lore-shown';

function read(key: string): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(key) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

/** The next line to say (and it is remembered as said). */
export function nextLore(): string {
  const shown = read(SHOWN_KEY);
  const line = pickLore(read(HINTS_KEY), shown);
  try {
    localStorage.setItem(SHOWN_KEY, JSON.stringify([...shown, line]));
  } catch {
    // No storage: the lessons come round again.
  }
  return story(line); // remembered by its English, shown in the language chosen (1.5.0)
}

const said = new Set<string>(); // the realms whose epigraph the veil has said this session: their title card does not say it again (ui/realmCards.ts)

/**
 * Round 80: the first journey to a realm says its epigraph under the veil, once in this browser (kept with the lines said) and never in a
 * realm this save has been in; else nothing, and the usual line follows. Without storage to remember it by, nothing: it would be said at every journey there.
 */
export function firstEpigraph(region: string | undefined, met = false): string | undefined {
  const key = epigraphKey(region);
  if (!key || !region || met) return undefined; // (`met`: the save has been in this realm already, its card said what it had to)
  const shown = read(SHOWN_KEY);
  const mark = `epigraph:${region}`;
  if (shown.has(mark)) return undefined;
  try {
    localStorage.setItem(SHOWN_KEY, JSON.stringify([...shown, mark]));
  } catch {
    return undefined;
  }
  said.add(region);
  return t(key);
}

let named = ''; // the place's name that was last seen under the veil
export const nameUnderVeil = (name: string): void => void (named = name);
/** Whether that was this one, and is not to be said again as one arrives (and forgets it). */
export const namedUnderVeil = (name: string): boolean => {
  const was = named;
  named = '';
  return !!name && was === name;
};

/** Whether the veil has just said this realm's epigraph (and forgets it: the next time the card may say it). */
export const saidUnderVeil = (region: string): boolean => said.delete(region);
