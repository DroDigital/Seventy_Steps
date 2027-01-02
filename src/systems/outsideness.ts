/**
 * How much of what does not belong here is in the investigator (2026-12-28; docs/OUTSIDENESS.md 3): the weights of the deeds done
 * (data/deeds.ts) and of the steps taken, less those turned, and less what was well done since (2026-12-29; data/good.ts). It is reckoned in the
 * order in which it was done: something good takes the weight out of the last lines written before it, from the newest up, until it is used up or
 * they are; so the page never holds less than nothing, and nobody is good on account. And it never holds more than it has room for (2027-01-02):
 * the oldest lines fade, so that the way back is as long as the way there, and no longer. The stage is the step taken; the sum fills the page, holds
 * the step that was asked on it (`letGo`), and past the last step opens the herald's ending. The names read at the foot of the throne weigh nothing: they are the last thing one has (9.4). A hand with
 * none of the three steps on it is a free one, and it is also what the two other roads want (roads.ts). Everything is kept in what has been told (data/outsideKeys.ts), so a save holds it as it is, and is written here and
 * nowhere else. Of somebody lost out of the investigator's care, or given up, there is one deed and never both (docs/IN_YOUR_CARE.md 3.1), and
 * the key by which they are gone goes with it. It is asked for in every step of the simulation and every frame of the picture, so it is worked out once and kept until
 * something of it changes. Whether a step is due is asked in steps.ts, and what there is to do now in offers.ts. Pure: no Three.js.
 */

import type { Stage } from '../data/asks/types';
import { careOfDeed, DEEDS, gaveDeed, isChalk, lostDeed, NAMES } from '../data/deeds';
import { goodOf } from '../data/good';
import { OUTSIDE, STAGE_ROWS, type StageRow } from '../data/outside';
import { byHandKey, CLAIM, CONFIDED, deedKey, gaveKey, HIS_COPY, keptKey, LOOKED_AWAY, lostKey, slippedKey, stepStruck, stepTaken, stoodKey, turnedKey } from '../data/outsideKeys';
import type { Game } from './components';
import { lostHow } from './careKept';
import { courtOpen, ended } from './endings';

type Told = Pick<Game, 'overworld'>;
export type Step = 1 | 2 | 3;

/** One line of the page, as it stands there now. */
export interface Line {
  deed?: string; // what was done (data/deeds.ts); or
  step?: Step; // the step that was taken
  weight: number; // what it weighed when it was written: nothing, for a door past those that count
  left: number; // and what is left of it: less than that, and the ink has gone pale
  struck: boolean; // put right; or, of a step, undone
  by?: readonly string[]; // the good things that took something out of it, and what was put right, by the keys they are kept by
  old?: true; // some of it went by itself: it was among the oldest when the page was full
}

interface Measure {
  size: number; // of the set it was read from
  sum: number;
  stage: Stage;
  lines: readonly Line[]; // in the order in which they were written
  stood: readonly string[]; // whom the investigator stood by, in the order in which it was done
}

const NOTHING: Measure = { size: 0, sum: 0, stage: 0, lines: [], stood: [] };
const measured = new WeakMap<ReadonlySet<string>, Measure>();

/** So many of his steps there are here. (A save of the full game goes on in the demo as far as the demo goes.) */
const STEPS: readonly Step[] = __DEMO__ ? [1] : [1, 2, 3];

/**
 * The page, line by line, in the order in which it was done. It holds so much and no more (`OUTSIDE.page`): what a new line brings above that, the
 * oldest lines give up, for the ink on them is old. So the newest always weigh what they say, and from the fullest page every good thing is felt at
 * once. What is put right takes off what it weighed wherever that stands by now: what is left in its own line, and the rest as a good thing does.
 * Where the tall man's fair copy counts (`HIS_COPY`: systems/fairCopy.ts), nothing that was put right or well done before it was said has been
 * written into it; what comes after is reckoned like anything else.
 */
function readPage(told: ReadonlySet<string>): Line[] {
  const lines: Line[] = [];
  const keys = [...told];
  const copied = keys.indexOf(HIS_COPY); // (-1: the page is his own)
  const doors = (): number => lines.filter((l) => l.deed && isChalk(l.deed) && l.weight && !l.struck).length; // wiped clean, and not drawn again
  const write = (id: string): void => {
    const weight = isChalk(id) && doors() >= OUTSIDE.chalks ? 0 : DEEDS[id]!.weight;
    lines.push({ deed: id, weight, left: weight, struck: false });
    let over = lines.reduce((all, l) => all + l.left, 0) - OUTSIDE.page; // (a step has nothing `left` here: what it weighs is its own, and is seen to below)
    for (const line of lines) {
      const off = Math.min(Math.max(0, over), line.left);
      if (!off) continue;
      line.old = true;
      line.left -= off;
      over -= off;
    }
  };
  /** Takes so much out of the last lines, from the newest up. (What he signed is not made paler by anything: it holds, or it lets go.) */
  const pale = (much: number, key: string): void => {
    for (let k = lines.length - 1; much > 0 && k >= 0; k--) {
      const line = lines[k]!;
      const off = line.deed ? Math.min(much, line.left) : 0;
      if (off) line.by = [...(line.by ?? []), key];
      line.left -= off;
      much -= off;
    }
  };
  keys.forEach((key, i) => {
    if (key.startsWith(DEED)) {
      const id = key.slice(DEED.length);
      if (Object.hasOwn(DEEDS, id)) write(id);
      return;
    }
    const step = STEPS.find((n) => key === stepTaken(n) || key === stepStruck(n));
    if (step) {
      const weight = OUTSIDE.weighs[step - 1]!;
      lines.push({ step, weight, left: 0, struck: key === stepStruck(step) }); // (what it weighs while it stands is seen to below: they stand in their order)
      return;
    }
    if (i <= copied) return;
    const line = key.startsWith(TURNED) && lines.find((l) => l.deed === key.slice(TURNED.length));
    if (!line) return pale(goodOf(key), key);
    const elsewhere = line.weight - line.left;
    line.left = 0;
    line.struck = true;
    pale(elsewhere, key);
  });
  return lines;
}
const DEED = deedKey('');
const TURNED = turnedKey('');
const STOOD = stoodKey('');

/** Reads the deeds and the steps again: only when what has been told has grown, or after a step was undone. Before the thing in the sky has been seen it is stage 0, whatever was said to anybody. */
function measure(g: Told): Measure {
  const told = g.overworld?.told;
  if (!told) return NOTHING;
  const kept = measured.get(told);
  if (kept && kept.size === told.size) return kept;
  const { lines, steps, sum } = weigh(told);
  const stage = (steps ? steps + 2 : !told.has(CLAIM) ? 0 : sum >= OUTSIDE.shadow ? 2 : 1) as Stage;
  const now: Measure = { size: told.size, sum, stage, lines, stood: [...told].filter((k) => k.startsWith(STOOD)).map((k) => k.slice(STOOD.length)) };
  measured.set(told, now);
  return now;
}

/** The page, how many of his steps stand on it, and what it all weighs. */
function weigh(told: ReadonlySet<string>): { lines: Line[]; steps: number; sum: number } {
  const lines = readPage(told);
  let steps = 0;
  for (const n of STEPS) {
    if (!told.has(stepTaken(n))) break; // (they are taken in their order, and undone from the last)
    steps = n;
    const line = lines.find((l) => l.step === n && !l.struck);
    if (line) line.left = line.weight;
  }
  return { lines, steps, sum: lines.reduce((all, l) => all + l.left, 0) };
}

/** What the page would weigh if the tall man's fair copy were made of it now (fairCopy.ts). */
export const byHisCopy = (g: Told): number => weigh(new Set([...(g.overworld?.told ?? [])].filter((k) => k !== HIS_COPY).concat(HIS_COPY))).sum;

/** Something was taken out of what has been told, and not by what is below: it is read again. (What is only added is seen by itself.) */
export function remeasure(g: Told): void {
  if (g.overworld) measured.delete(g.overworld.told);
}

/** Another object as soon as anything of what has been told has changed: for whoever keeps what was worked out from it (roads.ts). */
export const toldNow = (g: Told): object => measure(g);

export const outsideness = (g: Told): number => measure(g).sum;
export const outsideStage = (g: Told): Stage => measure(g).stage;
/** The page itself, as it counts now, in the order in which it was written. */
export const pageLines = (g: Told): readonly Line[] => measure(g).lines;

/** The page as it would stand without these keys of what has been told: as it stood before they came (book.ts `changed`). */
export const pageWithout = (g: Told, keys: ReadonlySet<string>): readonly Line[] => weigh(new Set([...(g.overworld?.told ?? [])].filter((k) => !keys.has(k)))).lines;

/** The thing in the night sky has been seen. */
export const claimed = (g: Told): boolean => !!g.overworld?.told.has(CLAIM);

/** It has been seen, once: from here on what is written in the book counts. `away`: he looked away from it, which is remembered and weighs nothing. False if it had been seen before. */
export function claim(g: Game, away = false): boolean {
  const ow = g.overworld;
  if (!ow || ow.told.has(CLAIM)) return false;
  ow.told.add(CLAIM);
  if (away) ow.told.add(LOOKED_AWAY);
  remeasure(g);
  g.events.emit('Claimed', { away });
  return true;
}

/** The names of those who stood by the investigator were read at the foot of the throne (steps.ts `readNames`): nobody would call any more. */
export const namesRead = (g: Told): boolean => !!g.overworld?.told.has(deedKey(NAMES));

/** One of the three steps is taken, and stands. */
export const signed = (g: Told, n: Step): boolean => !!g.overworld?.told.has(stepTaken(n));

/** The hand is one's own: no step of the path stands. The key wants it so, and so does the Guide (roads.ts). */
export const freeHand = (g: Told): boolean => !signed(g, 1) && !signed(g, 2) && !signed(g, 3);

/** The herald's ending: the last step taken, and the threshold passed. */
export const heraldOpen = (g: Told): boolean => outsideStage(g) === 5 && outsideness(g) >= OUTSIDE.herald;

/** What the stage gives or takes of one kind (data/outside.ts); and a sign mends the mind whole again for whoever has told somebody the truth of that night. */
export const taint = <K extends keyof StageRow>(g: Told, k: K): StageRow[K] => STAGE_ROWS[k === 'rest' && g.overworld?.told.has(CONFIDED) ? 0 : outsideStage(g)][k];

export const isDone = (g: Told, id: string): boolean => !!g.overworld?.told.has(deedKey(id));
export const isTurned = (g: Told, id: string): boolean => !!g.overworld?.told.has(turnedKey(id));

/** Whom the investigator stood by, each once and in the order in which it was done. Kept with the page: it can be asked for in every frame. */
export const stoodBy = (g: Told): readonly string[] => measure(g).stood;

/** Writes one into the book. The weight it is told of with is its own (on a full page an older line gives up as much): nothing, for a door past those that count. */
function write(g: Game, id: string): void {
  const before = measure(g);
  g.overworld!.told.add(deedKey(id));
  remeasure(g);
  const now = measure(g);
  g.events.emit('Deed', { id, weight: now.lines.find((l) => l.deed === id)?.weight ?? 0, stage: now.stage, before: before.stage });
}

/** The key by which somebody is gone once this deed is done, if it is such a one; null where it cannot be: whoever was brought through, or is gone the other way already, is neither lost nor given up. */
function goneBy(g: Game, id: string): string | null | undefined {
  const care = careOfDeed(id);
  if (!care) return undefined;
  const told = g.overworld!.told;
  const other = care.how === 'lost' ? gaveDeed(care.id) : lostDeed(care.id);
  const never = [keptKey(care.id), care.how === 'lost' ? gaveKey(care.id) : lostKey(care.id), ...(other ? [deedKey(other)] : [])];
  if (never.some((k) => told.has(k))) return null;
  return care.how === 'lost' ? lostKey(care.id) : gaveKey(care.id);
}

/** What stands in the book of a deed: of a loss, one of three lines, by what one did in their last minute. */
export function lineOf(g: Told, id: string): string {
  const d = DEEDS[id];
  const care = d?.lines && careOfDeed(id);
  const how = care && lostHow(g as Game, care.id);
  return (how ? d?.lines?.[how] : undefined) ?? d?.line ?? '';
}

/** Does a deed: false if it was done already, or once an ending has been told. (The names are read, and not done: steps.ts.) */
export function deed(g: Game, id: string): boolean {
  const ow = g.overworld;
  if (!ow || !Object.hasOwn(DEEDS, id) || id === NAMES || ow.ending || ow.told.has(deedKey(id))) return false;
  const gone = goneBy(g, id);
  if (gone === null) return false;
  if (gone) ow.told.add(gone);
  write(g, id);
  return true;
}

/** Whether a deed can be turned now: at any stage, but not once an ending has been told, and never what was not done. */
export const canTurn = (g: Game, id: string): boolean => !!g.overworld && !g.overworld.ending && id !== NAMES && isDone(g, id) && !isTurned(g, id); // (the names are had back with the throne, and not put right)

/** Turns one: it stays in the book, struck through, and what it weighed is off the page, wherever that stands by now (`readPage`). */
export function turn(g: Game, id: string): boolean {
  if (!canTurn(g, id)) return false;
  const before = outsideStage(g);
  g.overworld!.told.add(turnedKey(id));
  remeasure(g);
  g.events.emit('Turned', { id, stage: outsideStage(g), before });
  return true;
}

/** Takes a step: the next one, in its order. Whether it is due is asked in systems/steps.ts. */
export function takeStep(g: Game, n: Step): boolean {
  const ow = g.overworld;
  if (!ow || ow.ending || signed(g, n) || (n > 1 && !signed(g, (n - 1) as Step))) return false;
  const before = outsideStage(g);
  for (const key of [stepStruck(n), byHandKey(n), slippedKey(n)]) ow.told.delete(key);
  ow.told.add(stepTaken(n));
  remeasure(g);
  g.events.emit('Signed', { n, stage: outsideStage(g), before });
  return true;
}

/** Something was said or done that may be a good thing (data/good.ts), and is kept by `key`: whoever keeps it does it here (`talk`: it was said to somebody, and the talk says what comes of it). How much it took off the page: nothing, if it stood there before. */
export function keepGood(g: Game, key: string, talk = false): number {
  const told = g.overworld?.told;
  if (!told || told.has(key)) return 0;
  const before = measure(g);
  told.add(key);
  remeasure(g);
  const now = measure(g);
  if (goodOf(key) && now.sum < before.sum) g.events.emit('Eased', { key, by: before.sum - now.sum, stage: now.stage, before: before.stage, ...(talk && { talk }) });
  return Math.max(0, before.sum - now.sum);
}

/** Writes over a key where it stands: a line that is struck through stays in its place on the page. */
function putFor(told: Set<string>, was: string, is: string): void {
  const all = [...told].map((k) => (k === was ? is : k));
  told.clear();
  for (const k of all) told.add(k);
}

/** The last step that is taken, and stands. */
export const lastStep = (g: Told): Step | null => (signed(g, 3) ? 3 : signed(g, 2) ? 2 : signed(g, 1) ? 1 : null);

/** Strikes the last step out. */
function strike(g: Game, n: Step, how: 'hand' | 'slipped'): void {
  const { told } = g.overworld!;
  const before = outsideStage(g);
  putFor(told, stepTaken(n), stepStruck(n));
  told.add(how === 'hand' ? byHandKey(n) : slippedKey(n));
  if (n === 3) told.delete(deedKey(NAMES)); // (they are had back with it, as they are where the hand is opened)
  remeasure(g);
  g.events.emit('Unsigned', { n, stage: outsideStage(g), before, ...(how === 'slipped' && { slipped: true }) });
}

/** Undoes the last step taken, with one's own hand (byHand.ts); the third is not undone so, but at the throne (`openHand`) or by what one does (`letGo`), and nothing is once an ending has been told. */
export function undoStep(g: Game): Step | null {
  const n = lastStep(g);
  if (!g.overworld || g.overworld.ending || !n || n === 3) return null;
  strike(g, n, 'hand');
  return n;
}

/** By how much the page still holds the last step taken: what it weighs over what it was asked on. Under nothing, it lets go at the next rest. Null where none is taken. */
export function heldBy(g: Told): number | null {
  const n = lastStep(g);
  return n && outsideness(g) - OUTSIDE.asks[n - 1]!;
}

/** The step the page does not hold any more lets go: the last one, and only that, for there is one at a rest (book.ts). It is not he who strikes it out. */
export function letGo(g: Game): Step | null {
  const n = lastStep(g);
  if (!n || g.overworld!.ending || heldBy(g)! >= 0) return null;
  strike(g, n, 'slipped');
  return n;
}

/** The names are read aloud, once. They weigh nothing and take no step. Whether they can be is asked in systems/steps.ts (`readNames`), which is where it is called from. */
export function takeNames(g: Game): boolean {
  if (!g.overworld || ended(g) || !Object.hasOwn(DEEDS, NAMES) || namesRead(g)) return false;
  write(g, NAMES);
  return true;
}

/**
 * The hand is opened at the foot of the throne (docs/OUTSIDENESS.md 9.4): the last stage is undone at a word there, and nowhere else. All three steps are
 * struck and the names had back, if they were read; what was done stays in the book, and can be put right from now on. The path is open as it
 * was the first time. False anywhere else.
 */
export function openHand(g: Game): boolean {
  if (!courtOpen(g) || ended(g) || outsideStage(g) !== 5) return false;
  const told = g.overworld!.told;
  for (const n of [1, 2, 3] as const) {
    putFor(told, stepTaken(n), stepStruck(n));
  }
  told.delete(deedKey(NAMES));
  remeasure(g);
  g.events.emit('HandOpened', { stage: outsideStage(g) });
  return true;
}

/** Stands by somebody: false if it was done before. */
export function standBy(g: Game, who: string): boolean {
  const told = g.overworld?.told;
  if (!told || told.has(stoodKey(who))) return false;
  told.add(stoodKey(who));
  remeasure(g);
  g.events.emit('StoodBy', { who });
  return true;
}
