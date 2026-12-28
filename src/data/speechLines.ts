/**
 * Every line said aloud, gathered (the voices): what the people of the realms say (data/npcs.ts and,
 * from behind their doors, shutIns.ts, each found in its performed form in speechNpcs.ts, speechFar.ts
 * and speechShutIns*.ts by its words) and what the
 * horrors that speak say (speechBosses.ts). The game looks a line up by `clipOf`; the tests, and
 * whoever makes the recordings, read them from here. Data and pure helpers.
 */

import { endingLines } from './endingNarration';
import { INTRO, introText, NARRATOR } from './intro';
import { linesOf } from './npcs';
import { SHUT_IN_SAID } from './shutIns';
import { SPEAKERS } from './speakers';
import { plain, shown, wordsOf, type Line } from './speech';
import { BOSS_SAY } from './speechBosses';
import { CAST } from './speechCast';
import { FAR_SAID } from './speechFar';
import { NPC_SAID } from './speechNpcs';
import { DEMO_OWN } from './speechShutIns';

export type Moment = 'arrive' | 'fall';

const SAID: Readonly<Record<string, readonly string[]>> = { ...NPC_SAID, ...FAR_SAID, ...SHUT_IN_SAID };

/** How a person's line is performed: the entry with its words, or none. */
export const performed = (npc: string, text: string): string | undefined => SAID[npc]?.find((s) => wordsOf(s) === wordsOf(text));

/** Every line the people say, each once, in the order they say them; one without a performance is given its own words. */
export function npcLines(): Line[] {
  return SPEAKERS.flatMap((n) => [...new Set(linesOf(n))].map((text): Line => ({ speaker: `npc:${n.id}`, text, say: performed(n.id, text) ?? text })));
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

/** What the narrator reads at a new game's opening. */
export const introLines = (): Line[] => INTRO.map((c): Line => ({ speaker: NARRATOR, text: introText(c), say: c.say }));

/** All of them. */
export const speechLines = (): Line[] => [...npcLines(), ...bossLines(), ...introLines(), ...endingLines()];

/** About how many seconds a line takes to say (the recordings run 12 to 15 letters and marks a second, with their pauses; a lowered voice takes longer): a caption is held that long. */
export const spokenFor = (speaker: string, text: string): number => (0.8 + plain(text).length / 13) / (CAST[speaker]?.rate ?? 1);
