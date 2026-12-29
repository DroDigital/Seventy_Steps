/**
 * What is said and what is seen while somebody is in the investigator's care, outside of any talk (2026-12-29; docs/IN_YOUR_CARE.md 2.6; the words:
 * data/careFolk/). One line after the other, each as long as it takes to be said or read, the way people mutter near one (`Overheard`), with its
 * recording where there is one; what is only seen stands low on the screen (`CareSeen`). In a talk, a scene or a fall they wait. What cannot wait
 * (they have their hands on him) is said at once, and what was being said is not taken up again. Pure: no Three.js.
 */

import { CARE_WORDS } from '../data/careFoes';
import type { Care } from '../data/careFolk/types';
import { mannerOf, shown, spokenAs, unmarked } from '../data/speech';
import { speakerDef } from '../data/speakers';
import { SIM } from '../data/tuning';
import type { Game } from './components';

interface Due {
  who: string;
  name: string;
  line: string;
}

interface Tongue {
  due: Due[];
  free: number; // the frame from which on the next may be said
}

const tongues = new WeakMap<Game, Tongue>();
const tongueOf = (g: Game): Tongue => tongues.get(g) ?? tongues.set(g, { due: [], free: 0 }).get(g)!;

/** Seconds a line holds the ear, or the eye. */
export function lineTakes(line: string): number {
  const words = shown(unmarked(line)).split(/\s+/).length;
  return mannerOf(line) === 'said' ? Math.max(CARE_WORDS.least, words * CARE_WORDS.word) + CARE_WORDS.pause : CARE_WORDS.reads + words * CARE_WORDS.read;
}

/** Lines of somebody in the scene, by the key they are kept at (`Care.says`, else `Care.reads`, which nobody says). `now`: before everything else, which is dropped. */
export function tellCare(g: Game, def: Care, key: string, now = false): void {
  const said = def.says[key];
  const read = def.reads[key];
  const lines = said ?? (read === undefined ? [] : [`\uE000${read}`]);
  sayLines(g, def.who, speakerDef(def.who)?.name ?? def.who, lines, now);
}

/** ...and of anybody else who has a voice in it. */
export function sayLines(g: Game, who: string, name: string, lines: readonly string[], now = false): void {
  if (!lines.length) return;
  const tongue = tongueOf(g);
  if (now) [tongue.due, tongue.free] = [[], Math.min(tongue.free, g.frame)];
  for (const line of lines) tongue.due.push({ who, name, line });
}

/** Whether there is anything still to be said, or being said. */
export const stillSpeaking = (g: Game): boolean => {
  const tongue = tongues.get(g);
  return !!tongue && (tongue.due.length > 0 || g.frame < tongue.free);
};

/** What was to be said is not said any more. */
export const hushCare = (g: Game): void => void tongues.delete(g);

/** One step: the next line, when the last has been heard. */
export function careWordsStep(g: Game): void {
  const tongue = tongues.get(g);
  if (!tongue?.due.length) return;
  if (g.cutscene || g.sheltered || g.player.listening !== null || g.player.falling || (g.ecs.c.health.get(g.player.id)?.hp ?? 0) <= 0) {
    tongue.free = Math.max(tongue.free, g.frame + 30); // (and a breath after it)
    return;
  }
  if (g.frame < tongue.free) return;
  const { who, name, line } = tongue.due.shift()!;
  tongue.free = g.frame + Math.round(lineTakes(line) * SIM.hz);
  if (mannerOf(line) === 'said') {
    g.events.emit('Overheard', { name, text: shown(line) });
    g.events.emit('Said', { speaker: spokenAs(who, speakerDef(who)?.voice), text: line });
  } else g.events.emit('CareSeen', { words: unmarked(line) });
}
