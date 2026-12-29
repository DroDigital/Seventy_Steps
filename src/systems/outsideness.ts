/**
 * How much of what does not belong here is in the investigator (2026-12-28; docs/OUTSIDENESS.md 3): the weights of the deeds done
 * (data/deeds.ts) and of the steps taken, less those turned. The stage is the step taken; the sum only fills the page, and past the last
 * step it opens the herald's ending. The names read at the foot of the throne weigh nothing: they are the last thing one has (9.4). A hand with
 * none of the three steps on it is a free one, and it is also what the two other roads want (roads.ts). Everything is kept in what has been told (data/outsideKeys.ts), so a save holds it as it is, and is written here and
 * nowhere else. Of somebody lost out of the investigator's care, or given up, there is one deed and never both (docs/IN_YOUR_CARE.md 3.1), and
 * the key by which they are gone goes with it. It is asked for in every step of the simulation and every frame of the picture, so it is worked out once and kept until
 * something of it changes. Whether a step is due is asked in steps.ts, and what there is to do now in offers.ts. Pure: no Three.js.
 */

import type { Stage } from '../data/asks/types';
import { careOfDeed, DEEDS, gaveDeed, isChalk, lostDeed, NAMES } from '../data/deeds';
import { OUTSIDE, STAGE_ROWS, type StageRow } from '../data/outside';
import { CLAIM, CONFIDED, deedKey, gaveKey, keptKey, LOOKED_AWAY, lostKey, stepStruck, stepTaken, stoodKey, turnedKey } from '../data/outsideKeys';
import type { Game } from './components';
import { lostHow } from './careKept';
import { courtOpen, ended } from './endings';

type Told = Pick<Game, 'overworld'>;
export type Step = 1 | 2 | 3;

interface Measure {
  size: number; // of the set it was read from
  sum: number;
  stage: Stage;
}

const NOTHING: Measure = { size: 0, sum: 0, stage: 0 };
const measured = new WeakMap<ReadonlySet<string>, Measure>();

/** Reads the deeds and the steps again: only when what has been told has grown, or after a step was undone. Before the thing in the sky has been seen it is stage 0, whatever was said to anybody. */
function measure(g: Told): Measure {
  const told = g.overworld?.told;
  if (!told) return NOTHING;
  const kept = measured.get(told);
  if (kept && kept.size === told.size) return kept;
  let sum = 0;
  let doors = 0; // wiped clean, and not drawn again
  for (const [id, d] of Object.entries(DEEDS)) {
    if (!told.has(deedKey(id)) || told.has(turnedKey(id))) continue;
    if (isChalk(id) && ++doors > OUTSIDE.chalks) continue;
    sum += d.weight;
  }
  let steps = 0;
  for (const n of __DEMO__ ? [1] : [1, 2, 3]) { // (a save of the full game goes on in the demo as far as the demo goes)
    if (!told.has(stepTaken(n))) break; // (they are taken in their order, and undone from the last)
    steps = n;
    sum += OUTSIDE.weighs[n - 1]!;
  }
  const stage = (steps ? steps + 2 : !told.has(CLAIM) ? 0 : sum >= OUTSIDE.shadow ? 2 : 1) as Stage;
  const now: Measure = { size: told.size, sum, stage };
  measured.set(told, now);
  return now;
}

/** Something was taken out of what has been told, and not by what is below: it is read again. (What is only added is seen by itself.) */
export function remeasure(g: Told): void {
  if (g.overworld) measured.delete(g.overworld.told);
}

/** Another object as soon as anything of what has been told has changed: for whoever keeps what was worked out from it (roads.ts). */
export const toldNow = (g: Told): object => measure(g);

export const outsideness = (g: Told): number => measure(g).sum;
export const outsideStage = (g: Told): Stage => measure(g).stage;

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

/** Whom the investigator stood by, in the order it was done. */
export const stoodBy = (g: Told): string[] => [...(g.overworld?.told ?? [])].filter((k) => k.startsWith(stoodKey(''))).map((k) => k.slice(stoodKey('').length));

/** Writes one into the book. The weight it is told of with is what it has added: nothing, for a door past those that count. */
function write(g: Game, id: string): void {
  const before = measure(g);
  g.overworld!.told.add(deedKey(id));
  remeasure(g);
  const now = measure(g);
  g.events.emit('Deed', { id, weight: now.sum - before.sum, stage: now.stage, before: before.stage });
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

/** Whether a deed can be turned now: not at the last stage, nor once an ending has been told, and never what was not done. */
export const canTurn = (g: Game, id: string): boolean => !!g.overworld && !g.overworld.ending && outsideStage(g) !== 5 && isDone(g, id) && !isTurned(g, id);

/** Turns one: it stays in the book, struck through, and weighs nothing. */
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
  ow.told.delete(stepStruck(n));
  ow.told.add(stepTaken(n));
  remeasure(g);
  g.events.emit('Signed', { n, stage: outsideStage(g), before });
  return true;
}

/** Undoes the last step taken; the third is not undone but at the throne (`openHand`), and nothing is once an ending has been told. */
export function undoStep(g: Game): Step | null {
  const ow = g.overworld;
  const n = signed(g, 3) ? 0 : signed(g, 2) ? 2 : signed(g, 1) ? 1 : 0;
  if (!ow || ow.ending || !n) return null;
  const before = outsideStage(g);
  ow.told.delete(stepTaken(n));
  ow.told.add(stepStruck(n));
  remeasure(g);
  g.events.emit('Unsigned', { n, stage: outsideStage(g), before });
  return n;
}

/** The names are read aloud, once. They weigh nothing and take no step. Whether they can be is asked in systems/steps.ts (`readNames`), which is where it is called from. */
export function takeNames(g: Game): boolean {
  if (!g.overworld || ended(g) || !Object.hasOwn(DEEDS, NAMES) || namesRead(g)) return false;
  write(g, NAMES);
  return true;
}

/**
 * The hand is opened at the foot of the throne (docs/OUTSIDENESS.md 9.4): the last stage is undone there, and only there. All three steps are
 * struck and the names had back, if they were read; what was done stays in the book, and can be put right from now on. The path is open as it
 * was the first time. False anywhere else.
 */
export function openHand(g: Game): boolean {
  if (!courtOpen(g) || ended(g) || outsideStage(g) !== 5) return false;
  const told = g.overworld!.told;
  for (const n of [1, 2, 3] as const) {
    told.delete(stepTaken(n));
    told.add(stepStruck(n));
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
  g.events.emit('StoodBy', { who });
  return true;
}
