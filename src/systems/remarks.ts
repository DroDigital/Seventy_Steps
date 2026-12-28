/**
 * What people say of their own accord (2026-12-28; docs/OUTSIDENESS.md 5 and 8, data/asks/types.ts `Remark`): what they have noticed about the
 * investigator, what they have heard of his doings, what came of an answer he gave, or the giving of the one thing of theirs. Each is said once,
 * before what is on their mind (npcs.ts `talk`), one at a meeting, never the first time one meets them, and never of what was only just done
 * before their eyes: nobody has had time to think it over.
 *
 * A meeting lasts until one has rested, gone somewhere by a sign or a gate, or fallen, or until a while has passed since the last word that
 * mattered. It is not saved: a game that is loaded is another meeting. Pure: no Three.js.
 */

import { asksOf } from '../data/asks';
import type { Remark } from '../data/asks/types';
import { handedKey, heardKey, tokenKey } from '../data/outsideKeys';
import type { Game } from './components';
import { stands } from './conditions';
import { standBy } from './outsideness';

const WHILE = 90 * 60; // frames after a word that mattered in which it is still the same meeting

interface Words {
  partings: number; // how often one has rested, gone away by a sign or a gate, or fallen
  last: Map<string, { at: number; partings: number }>; // the last word that mattered, by whom it was had with: the frame, and how many partings there had been
}
const words = new WeakMap<Game, Words>();

function wordsOf(g: Game): Words {
  let w = words.get(g);
  if (!w) {
    const mine: Words = { partings: 0, last: new Map() };
    const part = (): void => void mine.partings++;
    g.events.on('Rested', part);
    g.events.on('Travelled', part);
    g.events.on('Respawned', part);
    words.set(g, (w = mine));
  }
  return w;
}

const now = (g: Game): number => g.overworld?.tally.frames ?? 0;

/** A word that matters is had with `who`: they are answered, given something, or have said something of their own accord. */
export function wordWith(g: Game, who: string): void {
  const w = wordsOf(g);
  w.last.set(who, { at: now(g), partings: w.partings });
}

/** Whether it is still the meeting at which the last word that mattered was had with `who`. */
export function sameMeeting(g: Game, who: string): boolean {
  const w = wordsOf(g);
  const last = w.last.get(who);
  return !!last && last.partings === w.partings && now(g) - last.at < WHILE;
}

/** What `who` says of their own accord now, if anything: it is said, and kept as said, with what they hand over. Call it once as a talk begins. */
export function remarkNow(g: Game, who: string): Remark | null {
  const ow = g.overworld;
  if (!ow?.met.has(who) || sameMeeting(g, who)) return null;
  const r = asksOf(who)?.remarks?.find((x) => !ow.told.has(heardKey(who, x.id)) && stands(g, x));
  if (!r) return null;
  ow.told.add(heardKey(who, r.id));
  if (r.page) ow.told.add(handedKey(who, r.page.title));
  if (r.token) {
    ow.told.add(tokenKey(who));
    standBy(g, who);
  }
  wordWith(g, who);
  return r;
}
