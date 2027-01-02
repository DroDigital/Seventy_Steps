/**
 * The voice (2027-01-02; docs/OUTSIDENESS.md 6.1, docs/THE_VOICE.md; the words: data/whispers.ts). Somebody has been speaking to the investigator
 * since the night of the thing in the sky: seldom, one line at a time, and only what is so when it is said. Here it is chosen: when he may speak
 * again (data/influenceTuning.ts `VOICE`), which of his lines stand now (moments.ts), and one time in three none at all. A line is heard once in a journey.
 * A line of a stage is said there or at the next, and everything asks for the stage as it is now, so the pronoun goes back with him; for whoever
 * is counted in those he stood by he comes half as often, and from that road's fourth step not at all. Draws nothing from the game's chance. Pure: no Three.js.
 */

import { hash2 } from '../core/rng';
import { STILL, VOICE } from '../data/influenceTuning';
import { whisperKey } from '../data/outsideKeys';
import { OPENING, WHISPERS, type Whisper } from '../data/whispers';
import { atPeace, chosen, longSince, SPEAKS } from './atPeace';
import type { Game } from './components';
import { stands } from './conditions';
import { came, frames, hush, influenceOf, now, seconds } from './influenceState';
import { LINES_WAIT, momentStands, spent, WAITS } from './moments';
import { outsideStage } from './outsideness';
import { standingAt } from './standing';

/** How many of his lines have been heard. */
export const heardOf = (g: Game): number => WHISPERS.filter((w) => g.overworld!.told.has(whisperKey(w.id))).length;
const isHeard = (g: Game, id: string): boolean => g.overworld!.told.has(whisperKey(id));

/** What lies between two of them at this hour of the journey, and how many there may have been by its end. */
const spanOf = (g: Game): (typeof VOICE.spans)[number] => {
  const since = seconds(now(g) - influenceOf(g).saw);
  return VOICE.spans.find((s) => since < s.until)!;
};
/** A chance of this journey's own, never the game's: what he says must not change what the world rolls next. */
const chance = (g: Game, salt: number): number => hash2(influenceOf(g).saw + now(g), heardOf(g), salt);

/** How many times as long it is between two: by the setting, and by the other road. Infinity: he says nothing any more. */
export function slower(g: Game): number {
  const good = standingAt(g);
  if (good >= VOICE.goodEnds) return Infinity;
  return (chosen.speaks === SPEAKS.seldom ? VOICE.seldom : 1) * (good >= VOICE.goodFrom ? VOICE.good : 1);
}

/** Whether this is the time in which he says only what anybody might think. */
const opening = (g: Game): boolean => OPENING.filter((id) => isHeard(g, id)).length < VOICE.opening.heard && seconds(now(g) - influenceOf(g).saw) < VOICE.opening.minutes * 60;

/** Whether a line could be said at this stage, in this hour: whatever its moment does. */
function fits(g: Game, w: Whisper, stage: number): boolean {
  if (isHeard(g, w.id) || w.when in WAITS || w.id in LINES_WAIT) return false;
  if (stage < w.stage || (!w.ever && stage > w.stage + 1)) return false;
  if (chosen.speaks === SPEAKS.must && !w.must) return false;
  if (opening(g) && !OPENING.includes(w.id)) return false;
  return !w.cond || stands(g, w.cond, typeof w.of === 'string' ? w.of : undefined);
}

/** All that would be so if he said it now: those that go before the others, if there are any; else of the stage he is at, if there are any. */
export function wouldSay(g: Game): Whisper[] {
  const stage = outsideStage(g);
  if (!stage) return [];
  const all = WHISPERS.filter((w) => fits(g, w, stage) && momentStands(g, w.when, w.of));
  const first = all.filter((w) => w.first);
  if (first.length) return first;
  const own = all.filter((w) => w.stage === stage);
  return own.length ? own : all;
}

/** He says it. A line in the margin is there when the notebook is opened next, on the page it stands on from then on (ui/journal.ts). */
export function say(g: Game, w: Whisper): void {
  const i = influenceOf(g);
  const span = spanOf(g);
  g.overworld!.told.add(whisperKey(w.id));
  i.due = now(g) + frames(span.least * (1 + span.more * chance(g, 3)) * Math.min(slower(g), 100));
  spent(g, w.when);
  came(g);
  if (w.band === 'margin') i.margins.push({ id: w.id, page: newest(g) });
  g.events.emit('Whispered', { id: w.id, text: w.say, where: w.band });
}

/** The page of the notebook that was written on last: the quest whose stage changed last. */
const pages = new WeakMap<Game, string>();
export const newest = (g: Game): string => pages.get(g) ?? [...(g.overworld?.quests.keys() ?? [])].at(-1) ?? '';

/** Every step, once the thing in the sky has been seen: a few times a second it is asked whether he would say anything. */
export function voiceSystem(g: Game): void {
  const i = influenceOf(g);
  if (g.frame % VOICE.look || now(g) < i.due || heardOf(g) >= spanOf(g).most || slower(g) === Infinity) return;
  if (!longSince(g) || !atPeace(g)) return;
  const all = wouldSay(g);
  if (!all.length) return;
  const w = all[Math.floor(chance(g, 1) * all.length)]!;
  if (!w.first && !w.must && chance(g, 2) < VOICE.nothing) {
    i.due = now(g) + frames(spanOf(g).least * VOICE.skips * slower(g)); // it would have been so, and he says nothing
    return;
  }
  say(g, w);
}

export function registerVoice(g: Game): void {
  g.events.on('QuestChanged', ({ id }) => void pages.set(g, id));
  g.events.on('Courtesy', ({ taken }) => {
    if (!taken && g.overworld?.influence) hush(g, STILL.no);
  });
  g.events.on('Signed', ({ n }) => {
    if (n === 2) hush(g, STILL.name);
  });
}
