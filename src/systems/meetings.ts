/**
 * What is one meeting with somebody, and what is the next (2026-12-28; docs/OUTSIDENESS.md 5). A meeting lasts until one has rested, gone somewhere
 * by a sign or a gate, or fallen, or until a while has passed since the last word that mattered. It is not saved: a game that is loaded is another
 * meeting. Who is one person in several places (data/strangers.ts `oneOf`) is met once. What people say of their own accord goes by it (remarks.ts), and what they would not speak of to somebody they have only just met
 * (data/asks/types.ts `Cond.again`). Pure: no Three.js.
 */

import { oneOf } from '../data/strangers';
import type { Game } from './components';

const WHILE = 90 * 60; // frames after a word that mattered in which it is still the same meeting

interface Word {
  at: number; // the frame
  partings: number; // and how many partings there had been
}

interface Words {
  partings: number; // how often one has rested, gone away by a sign or a gate, or fallen
  last: Map<string, Word>; // the last word that mattered, by whom it was had with
  first: Map<string, Word>; // the meeting at which one first met them: the last time they were spoken with at it
  back: Map<string, Word>; // what they were asked back instead of being answered, and when
}
const words = new WeakMap<Game, Words>();

function wordsOf(g: Game): Words {
  let w = words.get(g);
  if (!w) {
    const mine: Words = { partings: 0, last: new Map(), first: new Map(), back: new Map() };
    const part = (): void => void mine.partings++;
    g.events.on('Rested', part);
    g.events.on('Travelled', part);
    g.events.on('Respawned', part);
    words.set(g, (w = mine));
  }
  return w;
}

const now = (g: Game): number => g.overworld?.tally.frames ?? 0;
const lasts = (g: Game, word: Word | undefined): boolean => !!word && word.partings === wordsOf(g).partings && now(g) - word.at < WHILE;
const word = (g: Game): Word => ({ at: now(g), partings: wordsOf(g).partings });

/** A word that matters is had with `who`: they are answered, given something, or have said something of their own accord. */
export const wordWith = (g: Game, who: string): void => void wordsOf(g).last.set(oneOf(who), word(g));

/** Whether it is still the meeting at which the last word that mattered was had with `who`. */
export const sameMeeting = (g: Game, who: string): boolean => lasts(g, wordsOf(g).last.get(oneOf(who)));

/** `row` was asked back of somebody, where they had asked something themselves (data/asks/types.ts `Reply.asking`). It is no word that matters: nothing was decided by it. */
export const askBack = (g: Game, row: string): void => void wordsOf(g).back.set(row, word(g));

/** Whether it is still the meeting at which it was. */
export const justAskedBack = (g: Game, row: string): boolean => lasts(g, wordsOf(g).back.get(row));

/** `who` is spoken with: call it as a talk begins, before they count as met. If it is the first time, or that meeting still goes on, it goes on from here. */
export function greet(g: Game, who: string): void {
  if (!g.overworld?.met.has(oneOf(who)) || firstMeeting(g, who)) wordsOf(g).first.set(oneOf(who), word(g));
}

/** Whether `who` has never been spoken with before, or this is still the meeting at which they first were. */
export const firstMeeting = (g: Game, who: string): boolean => !g.overworld?.met.has(oneOf(who)) || lasts(g, wordsOf(g).first.get(oneOf(who)));
