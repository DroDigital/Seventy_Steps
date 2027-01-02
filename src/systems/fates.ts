/**
 * What the last page tells, and of whom (2026-12-29; docs/OUTSIDENESS.md 9.6): of everybody met, eight at most, the weightiest first, and of each
 * kind there is (helped, left, wronged) at least one. What was done to somebody and not put right weighs more than anything done for them, and
 * whoever was neither helped nor wronged comes last. Two who are one man are told of once. Asked once, as the card opens. Pure: no Three.js.
 */

import { DEEDS } from '../data/deeds';
import type { EndingId } from '../data/endings';
import { FATES_TOLD, fateOf, fatesOf, type CareFate } from '../data/epilogues';
import { npcDef, NPCS } from '../data/npcs';
import { WEIGHT } from '../data/outside';
import { PLACE_PEOPLE } from '../data/placePeople';
import { QUESTS } from '../data/quests';
import { SHUT_INS } from '../data/shutIns';
import { careFate } from './careLedger';
import type { Game } from './components';
import { isDone, stageOf, UNSTARTED } from './quests';
import { favoursOf, namesStoodBy, voiceOf, wrongsTo } from './roads';

export type FateKind = 'helped' | 'left' | 'wronged';
export interface ToldFate {
  who: string;
  line: string; // English: `story()` finds the player's
  kind: FateKind;
  weight: number;
}

/** What each of the kinds begins with: whatever was done to somebody is above whatever was done for them, and that above whatever was let lie. */
const FROM: Readonly<Record<FateKind, number>> = { wronged: 100, helped: 10, left: 0 };

/** How somebody's time in the investigator's care counts. (Lost, and told truly since: they are gone, but nothing is hidden. It is told of before anybody whose favour was only left undone.) */
const CARED: Readonly<Record<CareFate, readonly [FateKind, number]>> = {
  kept: ['helped', 6],
  lost: ['wronged', WEIGHT.wrong],
  gave: ['wronged', WEIGHT.betrayal],
  told: ['left', 9],
};

/** Their favour as the last page takes it: the quest their line names, or the one they ask of one. */
const theirQuest = (who: string): string | undefined => fatesOf(who)?.quest ?? npcDef(who)?.topics.find((t) => t.starts)?.starts ?? favoursOf(who)[0];

function fate(g: Game, who: string, ending: EndingId, stood: ReadonlySet<string>): ToldFate | null {
  const f = fatesOf(who);
  if (!f) return null;
  const quest = theirQuest(who);
  const open = !!quest && !!QUESTS[quest] && !isDone(g, quest);
  const care = careFate(g, who) ?? undefined;
  const usual = fateOf(who, ending, !open, care);
  if (!usual) return null;
  const tell = (kind: FateKind, weight: number, line = usual): ToldFate => ({ who, line, kind, weight: FROM[kind] + weight });
  if (care && f.care?.[care]) return tell(...CARED[care]);
  const wrongs = wrongsTo(g, who);
  if (wrongs.length) return tell('wronged', Math.max(...wrongs.map((id) => DEEDS[id]?.weight ?? 0)), f.wronged ?? f.care?.gave ?? usual);
  const done = favoursOf(who).filter((id) => isDone(g, id)).length;
  if (open || (!done && !stood.has(voiceOf(who)))) return tell('left', open ? (stageOf(g, quest) > UNSTARTED ? 2 : 1) : 0);
  const how = f.by?.find(([key]) => g.overworld!.told.has(key))?.[1];
  return tell('helped', done + (stood.has(voiceOf(who)) ? 2 : 0) + (how ? 1 : 0), how ?? usual);
}

/** The people the last page tells of under `ending`, the weightiest first, each with their line. */
export function toldFates(g: Game, ending: EndingId): ToldFate[] {
  const w = g.overworld;
  if (!w) return [];
  const stood = new Set(namesStoodBy(g).map(voiceOf));
  const people = [...NPCS, ...SHUT_INS, ...PLACE_PEOPLE].map((p) => p.id);
  // (Derby at his door in Innsmouth and Derby at the end of a telephone wire are one man: he is told of where more was done)
  const each = new Map<string, ToldFate>();
  for (const who of people) {
    if (!w.met.has(who) && !careFate(g, who)) continue;
    const told = fate(g, who, ending, stood);
    if (!told) continue;
    const before = each.get(voiceOf(who));
    if (!before || told.weight > before.weight) each.set(voiceOf(who), told);
  }
  const all = [...each.values()].sort((a, b) => b.weight - a.weight); // (a stable sort: those of one weight stay in the order in which they stand in the lands)
  const first = (['wronged', 'helped', 'left'] as const).flatMap((kind) => all.find((t) => t.kind === kind) ?? []);
  const told = new Set([...first, ...all.filter((t) => !first.includes(t))].slice(0, FATES_TOLD));
  return all.filter((t) => told.has(t));
}
