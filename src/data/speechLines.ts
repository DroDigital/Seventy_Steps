/**
 * Every line said aloud, gathered (the voices): what the people of the realms say (data/npcs.ts and,
 * from behind their doors, shutIns.ts, each found in its performed form in speechNpcs.ts, speechFar.ts
 * and speechShutIns*.ts by its words) and what the
 * horrors that speak say (speechBosses.ts). The game looks a line up by `clipOf`; the tests, and
 * whoever makes the recordings, read them from here. Data and pure helpers.
 */

import { ASKS } from './asks';
import { TALL_MAN } from './asks/tall_man';
import { TALL_MAN_CORNER } from './asks/tall_man_corner';
import { TALL_MAN_COURT } from './asks/tall_man_court';
import { TALL_MAN_HERE } from './asks/tall_man_here';
import { ID as GUIDE, TO_THE_TURNINGS } from './asks/umr_at_tawil';
import type { Asks } from './asks/types';
import { CARES } from './careFolk';
import { endingLines } from './endingNarration';
import { CLAIM_ENTRY } from './claimPage';
import { INTRO, introText, NARRATOR } from './intro';
import { linesOf } from './npcs';
import { SHUT_IN_SAID } from './shutIns';
import { isPlaceFolk, PLACE_COMPANY, PLACE_PEOPLE } from './placePeople';
import { CARTER, CARTER_SAYS } from './roads';
import { SPEAKERS } from './speakers';
import { STRANGERS } from './strangers';
import { mannerOf, plain, shown, spokenAs, wordsOf, type Line } from './speech';
import { BOSS_SAY } from './speechBosses';
import { CAST } from './speechCast';
import { FAR_SAID } from './speechFar';
import { nearLines } from './speechNear';
import { NPC_SAID } from './speechNpcs';
import { DEMO_OWN } from './speechShutIns';
import { HIS_WORDS } from './tallMan';
import { HIS_ERRANDS_SAID } from './asks/tall_man';

export type Moment = 'arrive' | 'fall';

/** How a person's line is performed: the entry with its words, or none. (Asked one list after another, and never laid together in one: a list made as the module is read goes with the demo, whoever's lines are in it.) */
export const performed = (npc: string, text: string): string | undefined => (SHUT_IN_SAID[npc] ?? FAR_SAID[npc] ?? NPC_SAID[npc])?.find((s) => wordsOf(s) === wordsOf(text));

/** Every line the people say, each once, in the order they say them; one without a performance is given its own words. */
export function npcLines(): Line[] {
  return SPEAKERS.filter((n) => !isPlaceFolk(n.id)).flatMap((n) => [...new Set(linesOf(n))].map((text): Line => ({ speaker: `npc:${n.id}`, text, say: performed(n.id, text) ?? text })));
}

/** The words somebody says to what can be asked of them, before what they ask, of their own accord, and instead of what they always say. */
const saidOf = (a: Asks): string[] => [
  ...a.inquiries.flatMap((q) => q.then),
  ...a.questions.flatMap((q) => [...q.asks, ...q.replies.flatMap((r) => r.then)]),
  ...(a.remarks ?? []).flatMap((r) => r.lines),
  ...(a.instead ?? []).flatMap((t) => t.lines),
];

/** What can be asked of the tall man, by where he stands: four speakers and one voice (docs/THE_TALL_MAN.md). The demo has him on his hill alone (data/demoContent.ts). */
const HIS_ASKS: readonly Asks[] = __DEMO__ ? [TALL_MAN] : [TALL_MAN, TALL_MAN_HERE, TALL_MAN_CORNER, TALL_MAN_COURT];

/**
 * Every line said aloud to what the investigator asks and answers (data/asks/), by those who wait at the places, and by whoever sends one to them
 * (data/placePeople/; 2026-12-28): written as performed, each once. What is only seen, or stands on a sheet held up, is nobody's voice.
 */
export function askLines(): Line[] {
  const by = new Map<string, string[]>();
  const add = (who: string, ls: readonly string[]): void => void (by.get(who) ?? by.set(who, []).get(who)!).push(...ls);
  for (const [who, a] of Object.entries(ASKS)) add(who, saidOf(a));
  for (const p of PLACE_PEOPLE) {
    add(p.id, [...linesOf(p), ...saidOf(p.asks)]);
    for (const l of p.leads) add(l.by, [...l.asks.flatMap((q) => q.then), ...l.after.flatMap((x) => x.lines)]);
    for (const s of p.tale.stages) if (s.goal.kind === 'lay') for (const at of s.goal.at) if (at.kind === 'with') add(at.npc, at.then);
  }
  for (const c of PLACE_COMPANY) add(c.id, linesOf(c));
  for (const c of CARES) { // (whoever is in the investigator's care, on the way; whoever else has a voice in it; and whoever is told how it went: docs/IN_YOUR_CARE.md)
    add(c.who, [...Object.values(c.says).flat(), ...(c.waits ?? [])]);
    for (const o of Object.values(c.others ?? {})) add(o.who, [...o.lines, ...(o.asks ? saidOf(o.asks) : [])]);
    if (c.sender) add(c.sender, [c.lost.back?.true, c.lost.back?.kind, c.lost.back?.late, c.gave?.back].flatMap((x) => x?.then ?? []));
  }
  for (const s of Object.values(STRANGERS)) add(s.id, linesOf(s));
  if (!__DEMO__) add(GUIDE, TO_THE_TURNINGS); // (and what the Guide says to however many turnings he is shown: systems/guide.ts)
  add('tall_man', [...HIS_WORDS, ...HIS_ERRANDS_SAID, ...HIS_ASKS.flatMap(saidOf)]);
  if (!__DEMO__) add(CARTER, Object.values(CARTER_SAYS)); // (what is wanting for a way out, after whatever he is asked of it: systems/roads.ts `carterSays`)
  return [...by].flatMap(([who, ls]) => [...new Set(ls.filter((l) => mannerOf(l) === 'said'))].map((say): Line => ({ speaker: spokenAs(who, STRANGERS[who]?.voice), text: shown(say), say })));
}

/** The lines only the demo says (speechShutIns.ts `DEMO_OWN`): recorded beside the full game's, which never says them. */
export const demoLines = (): Line[] => Object.entries(DEMO_OWN).flatMap(([id, said]) => said.map((say): Line => ({ speaker: `npc:${id}`, text: shown(say), say })));

/** A horror's line as it arrives or falls, if it says one. */
export function bossLine(id: string, moment: Moment): Line | undefined {
  const say = BOSS_SAY[id]?.[moment];
  return say === undefined ? undefined : { speaker: `boss:${id}`, text: shown(say), say };
}

/** Every line the horrors say. */
export const bossLines = (): Line[] => Object.keys(BOSS_SAY).flatMap((id) => (['arrive', 'fall'] as const).map((m) => bossLine(id, m)).filter((l): l is Line => !!l));

/** What the narrator reads out of the notebook: at a new game's opening, and once more after the night of the thing in the sky. */
export const introLines = (): Line[] => [...INTRO, CLAIM_ENTRY].map((c): Line => ({ speaker: NARRATOR, text: introText(c), say: c.say }));

/** All of them. */
export const speechLines = (): Line[] => [...npcLines(), ...askLines(), ...bossLines(), ...introLines(), ...endingLines(), ...nearLines()];

/** About how many seconds a line takes to say (the recordings run 12 to 15 letters and marks a second, with their pauses; a lowered voice takes longer): a caption is held that long. */
export const spokenFor = (speaker: string, text: string): number => (0.8 + plain(text).length / 13) / (CAST[speaker]?.rate ?? 1);
