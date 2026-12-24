/**
 * The game's words in the player's language (round 46). Every line of the interface is a key of the English table
 * (data/lang/en.ts), which is the source: `t('menu.settings')` reads the line in the language chosen, and where a
 * language has not the line, the English one. A line may carry `{name}` places that `vars` fill. The other tables are
 * typed to hold every key the English one does (so a line added there cannot be forgotten here, by the compiler), and
 * a test keeps their `{places}` the same. Pure: the language is chosen by `setLocale` (the Language setting).
 */

import { LANGS, type LangId } from '../data/lang';
import type { Key } from '../data/lang/en';
import { STORY } from '../data/lang/story';

let current = 0;

/** The language in use, as its place in LANGS (what the Language setting holds). */
export const locale = (): number => current;
export const localeId = (): LangId => LANGS[current].id;
const formats = new Map<string, Intl.NumberFormat>();
/** A figure as the language chosen prints it: its thousands parted (128,450) and its decimals, `places` of them where that is said. */
export function grouped(n: number, places?: number): string {
  const key = `${localeId()}${places ?? ''}`;
  if (!formats.has(key)) formats.set(key, new Intl.NumberFormat(localeId(), places === undefined ? undefined : { minimumFractionDigits: places, maximumFractionDigits: places }));
  return formats.get(key)!.format(n);
}

/** The percent sign as the language chosen sets it after a figure: 15% in English, 15 % in the others (a space that never breaks). */
export const percentSign = (): string => (localeId() === 'en' ? '%' : '\u00A0%');

export function setLocale(i: number): void {
  current = Number.isInteger(i) && i >= 0 && i < LANGS.length ? i : 0;
}

/** The language a browser asks for, as its place in LANGS (English where it is none of them). */
export function detectLocale(preferred: readonly string[]): number {
  for (const p of preferred) {
    const i = LANGS.findIndex((l) => l.id === p.toLowerCase().split('-')[0]);
    if (i >= 0) return i;
  }
  return 0;
}

export function t(key: Key, vars?: Readonly<Record<string, string | number>>): string {
  const text = LANGS[current].table[key] ?? LANGS[0].table[key] ?? key;
  return vars ? text.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m)) : text;
}

/**
 * A line of the story (what a person says, a page, a place's or a creature's name, a scene's words) in the language chosen,
 * found by its English: the English where the language has none (data/lang/story, 1.5.0). Only for what is shown: a spoken
 * line's recording is found by its English words, so the English goes to the voice and this to the eye.
 */
export function story(text: string): string {
  return current === 0 ? text : (STORY[LANGS[current].id]?.get(text) ?? text);
}
