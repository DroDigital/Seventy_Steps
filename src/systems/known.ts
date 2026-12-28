/**
 * What somebody is called before one knows them (2026-12-28; docs/THOSE_WHO_WAIT.md 7: "No name is shown before it has been told"). One who
 * waits at a place of interest is what anybody passing by would call them (their `hail`: a figure on the step) until one has spoken with them,
 * or whoever sent one has said their name, or it stands in one's own journal. The fifteen and those behind the lit doors have ways of their own (ui/questBrief.ts, ui/mapMarks.ts).
 * Pure: no Three.js.
 */

import { localeId, story } from '../core/i18n';
import { askedKey } from '../data/outsideKeys';
import { waiting } from '../data/placeFolk';
import { placePerson } from '../data/placePeople';
import { QUESTS } from '../data/quests';
import type { Game } from './components';

/** What may stand before a family name without making it another person's: Curtis Whateley is not old Whateley. */
const STYLES = ['Old', 'Young', 'Father', 'Major', 'Captain', 'Judge', 'Doctor', 'Miss', 'Mister', 'And', 'But', 'That', 'Is', 'Was'];

/** The names somebody may be told by: the whole of it, and the last part where that is no common word and no forename of somebody else's goes before it. */
const NAMES = new Map<string, RegExp>();
function namesOf(name: string): RegExp {
  const made = NAMES.get(name) ?? spelt(name);
  NAMES.set(name, made);
  return made;
}

function spelt(name: string): RegExp {
  const plain = (p: string): string => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const last = name.split(' ').pop()!;
  const family = last.length >= 5 && last !== name ? `|(?<!\\b(?!(?:${STYLES.join('|')}) )[A-Z][a-z]+ )${plain(last)}` : '';
  return new RegExp(`\\b(?:${plain(name)}${family})\\b`);
}

/** Whether `name` stands in what the journal says of the quests under way or over, as far as each has come. */
export function noted(g: Game, name: string): boolean {
  const told = namesOf(name);
  return [...(g.overworld?.quests ?? [])].some(([id, stage]) => QUESTS[id]?.stages.some((s, i) => i <= stage && told.test(s.note)));
}

/** Whether `id`'s name has been told: by themselves, in what somebody who sends one there has answered, or in one's own journal. */
export function named(g: Game, id: string): boolean {
  const ow = g.overworld;
  const who = waiting(id);
  if (!ow || !who || ow.met.has(id)) return true;
  if (noted(g, who.name)) return true;
  const name = namesOf(who.name);
  return (placePerson(id)?.leads ?? []).some((l) => l.asks.some((q) => ow.told.has(askedKey(l.by, q.id)) && [q.say, ...q.then].some((line) => name.test(line))));
}

/** What `id` is called now, in the language chosen: their name once it has been told, else what one sees. Undefined for whoever does not wait at a place. */
export function calledNow(g: Game, id: string): string | undefined {
  const who = waiting(id);
  return who && story(named(g, id) ? who.name : who.hail ?? who.name);
}

/** The same within a line, after other words: in English "a figure on the step" stands small there. (The other languages set it after a colon, as it is.) */
export function calledWithin(g: Game, id: string): string | undefined {
  const name = calledNow(g, id);
  return name && !named(g, id) && localeId() === 'en' ? name.replace(/^(A|An|The|Some\w*|Two|Three) /, (m) => m.toLowerCase()) : name;
}
