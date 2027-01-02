/**
 * The page *Those I stood by* in words (2027-01-02; docs/OUTSIDENESS.md 8.1): everybody he stood by, each once and in the order in which it was done,
 * with a line of what it was (data/stoodWords.ts); and at its foot how far that has brought him, in the tale's words, what it gives him and what it
 * takes, as he would put it. Whoever he has wronged since stays to be read, struck through, and nothing is said of it; put right, they stand again.
 * Nothing on it is counted and nobody is told that it is a road. How it is drawn is ui/stoodPage.ts's.
 *
 * The first time there is such a page a short line says so, as the book's own does (book.ts), and so does the first morning of each step
 * (standing.ts). Pure: no Three.js.
 */

import { story, t } from '../core/i18n';
import { DEEDS } from '../data/deeds';
import { STOOD_TOLD, stoodKey, turnedKey } from '../data/outsideKeys';
import { speakerDef } from '../data/speakers';
import { mostAt, STANDING } from '../data/standing';
import { stoodWords, type StoodMark } from '../data/stoodWords';
import type { Game } from './components';
import { confidant, confided, followsUntold, toldNothing } from './confide';
import { ended } from './endings';
import { claimed, outsideStage, remeasure, stoodBy } from './outsideness';
import { namesStoodBy, voiceOf } from './roads';
import { standingAt } from './standing';
import { landsFallen } from './steps';

/** Somebody on it. */
export interface StoodLine {
  who: string;
  name: string;
  mark: StoodMark;
  text: readonly string[]; // what it was; and, where he had wronged them and went back, that
  struck: boolean; // he has wronged them since
}

export interface StoodPage {
  title: string;
  lines: readonly StoodLine[];
  step?: string; // the step he stands on, in the tale's words
  foot: readonly string[]; // sentences
  untold?: { text: string; led: boolean }; // whom he told that it was nothing, and who would still hear him, with their name between two of `NAMED`: it can be followed (confide.ts)
}

/** It stands before and after a name that can be followed, and is never shown. */
export const NAMED = '\u0001';

const TURNED = turnedKey('');

/** What is written of somebody: what he did for them that weighs most, and the last wrong that he has put right with them. */
function wordsOf(g: Game, who: string): string[] {
  const { told } = g.overworld!;
  const { did = [], right = {} } = stoodWords(who);
  const done = did.find(([key]) => told.has(key))?.[1];
  const [last] = [...told].reverse().flatMap((k) => (k.startsWith(TURNED) ? right[k.slice(TURNED.length)] ?? [] : []));
  return [done, last].flatMap((l) => (l ? [story(l)] : []));
}

/** Everybody who has ever had a place on it, in the order in which they came to it. */
function everybody(g: Game): { who: string; struck: boolean }[] {
  const standing = new Set(namesStoodBy(g).map(voiceOf));
  const stood = new Set(stoodBy(g).map(voiceOf));
  const seen = new Set<string>();
  return [...g.overworld!.told].flatMap((key) => {
    const who = key.startsWith(stoodKey('')) ? key.slice(stoodKey('').length) : key.startsWith(TURNED) ? DEEDS[key.slice(TURNED.length)]?.about : undefined;
    const voice = who && voiceOf(who);
    if (!voice || seen.has(voice) || !(standing.has(voice) || stood.has(voice))) return [];
    seen.add(voice);
    return [{ who: stood.has(who) ? who : voice, struck: !standing.has(voice) }];
  });
}

/** Whether the other road holds him back on this one: the names are there for a further step and so are the lands, and he is not let on to it. */
function heldBack(g: Game): boolean {
  const [names, lands] = [namesStoodBy(g).length, landsFallen(g).length];
  const next = mostAt(outsideStage(g)) + 1;
  return confided(g) && next < STANDING.names.length && names >= STANDING.names[next]! && lands >= STANDING.lands[next]!;
}

/** The page as it stands. Null before there is anybody on it. */
export function stoodPage(g: Game): StoodPage | null {
  if (!g.overworld) return null;
  const all = everybody(g);
  if (!all.length) return null;
  const step = standingAt(g);
  const lines = all.map(({ who, struck }): StoodLine => ({ who, struck, name: story(speakerDef(who)?.name ?? who), mark: stoodWords(who).mark, text: wordsOf(g, who) }));
  const untold = claimed(g) && !confided(g) && !ended(g);
  const to = untold ? toldNothing(g) : null;
  return {
    title: t('stood.title'),
    lines,
    ...(step && { step: t(`stood.step${step}`) }),
    foot: [
      ...(step ? [t(`stood.gives${step}`), t(`stood.takes${step}`)] : []),
      ...(heldBack(g) ? [t('stood.held')] : []),
      ...(untold ? [t('stood.untold')] : []),
    ],
    ...(to && { untold: { text: t('stood.toldNothing', { name: `${NAMED}${to.name}${NAMED}`, place: to.place }), led: followsUntold(g) } }),
  };
}

/** A short line, once: that there is such a page now; and on the first morning of each step what it was that he woke to. */
export function registerStoodPage(g: Game): void {
  const tells = (text: string): void => void g.events.emit('Notice', { text, must: true });
  const named = (): void => {
    const told = g.overworld?.told;
    if (!told || told.has(STOOD_TOLD) || !namesStoodBy(g).length) return;
    const first = namesStoodBy(g).length === 1; // (a journey from before there was such a page has its names already: nothing is said of them)
    told.add(STOOD_TOLD);
    remeasure(g);
    if (first) tells(t('stood.first'));
  };
  g.events.on('StoodBy', named);
  g.events.on('Turned', named);
  g.events.on('Stands', ({ step, first }) => {
    if (!first || !step) return;
    const who = confidant(g);
    tells(step === 1 ? (who ? t('stood.morning1', { name: story(speakerDef(who)?.name ?? '') }) : t('stood.morning1some')) : t(`stood.morning${step}`));
  });
}
