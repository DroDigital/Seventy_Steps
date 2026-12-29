/**
 * The three roads out of the dream (2026-12-28; docs/OUTSIDENESS.md 9): nobody chooses an ending, each is come to by what was done on the way.
 * One is made of those the investigator stood by (seven voices, and Dr. Willett's words), one of those he listened to (nine turnings of the
 * silver key), and one of those he gave away (the book of the tall man). Here stand their numbers, what an errand on them counts, the quests
 * that carry them in the journal, and what Randolph Carter says is wanting. What is wanting is worked out in systems/roads.ts, where the
 * nearest of it lies in systems/roadLead.ts, and how it is written down in the notebook in systems/roadWords.ts. Data only.
 */

import { ENDING_IDS, type EndingId } from './endings';

/** `voices`: people who would notice if one did not wake; `lastVoices`: so many of them may still be wanting when the words go before them; `turnings`: of the key, that others know (the ninth is Carter's); `held`: seconds for which each of the three ends is held, with what its road was made of; `names`: how many of them the key is shown (docs/OUTSIDENESS.md 9.2). */
export const ROADS = { voices: 7, lastVoices: 2, turnings: 8, held: 3, names: 7 } as const;

/** What can be wanting for one of them: Dr. Willett's words; voices; turnings; Carter's own; a free hand; the thing in the sky; a step on his path, with its lines and its lands; the names. */
export type NeedKind = 'words' | 'voices' | 'turnings' | 'ninth' | 'hand' | 'sky' | 'step' | 'names';

/** The three, in the order in which one goes before another where nothing else decides. (None in the demo: its realms have no way out.) */
export const ROAD_IDS: readonly EndingId[] = __DEMO__ ? [] : ENDING_IDS;

/** The quest that carries a road in the journal (data/quests.ts). The third is nobody's to ask, and has none. */
export const ROAD_QUEST: Readonly<Partial<Record<EndingId, string>>> = __DEMO__ ? {} : { seal: 'somebody_to_wake_for', silver_key: 'ninth_turning' };

/** Whose question begins the two of them, whichever way it is answered: he names both in what he says to it (data/asks/kuranes.ts). `late`: the quest with which they begin by themselves, for whoever was past him before he asked it. */
export const ROADS_ASKED = __DEMO__ ? { who: '', question: '', late: '' } : { who: 'kuranes', question: 'wake', late: 'kadath' };

/** What a way counts, in errands, so that roads made of different things can be told apart by length: a word with somebody; a favour, and one whose horror has fallen already; the last step undone; a step of his path, a line in his book, a land in which something has to fall, and the sky. */
export const ERRANDS_OF = { talk: 1, favour: 3, fallen: 1, undo: 2, step: 2, line: 1, land: 3, sky: 2 } as const;

/** The one quest of the main road that is somebody's favour all the same: Keziah had Walter Gilman, and whoever put her down did that for him. */
export const MAIN_FAVOUR: Readonly<Record<string, string>> = { gilman: 'witch_house' };

/** Whose the words are that shut a gate, which favour of his they come with, and the answer to which the same half is given on a leaf (data/placePeople/ward.ts). */
export const THE_WORDS: { who: string; quest: string; leaf: readonly [who: string, question: string, reply: string] } = __DEMO__ ? { who: '', quest: '', leaf: ['', '', ''] } : { who: 'willett', quest: 'curwen', leaf: ['ward', 'what_would_you_do', 'words'] };

/** One man, one voice: he who left in January and he who speaks behind the door are the same. */
export const SAME_VOICE: Readonly<Record<string, string>> = __DEMO__ ? {} : { ed: 'derby' };

/** Who are two under one name, for the sentences they stand in. */
export const TWO_IN_ONE: readonly string[] = __DEMO__ ? [] : ['nasht'];

/** What was bought and not done to anybody: whoever sold it tells what he knows of the key all the same. (Deeds: data/deeds.ts.) */
export const SOLD: readonly string[] = __DEMO__ ? [] : ['chant_learned'];

/** Who says what is wanting, and what he says of each kind of it, as performed: he never counts for one. `third`: for the tall man's way, whatever it is. */
export const CARTER = __DEMO__ ? '' : 'carter';
export const CARTER_SAYS = {
  words: "[plainly] To shut it you want words, and I haven't them. Marinus Willett has. He's a doctor in Providence, and he put one of those things back into dust with nothing else. [dryly] He won't like being asked.",
  voices: "[plainly] You have the words. You want more people who'd notice if you didn't wake.",
  turnings: "[plainly] To go through you want eight of the turns, and those are other people's. The last is mine.",
  ninth: '[plainly] You have what the others know. The last is mine, and I only want a plain answer for it.',
  hand: '[plainly] Neither will have you while that hand is his.',
  third: "[dryly] For his way you want nothing of mine. He'll have told you what's owing.",
  whole: "[quietly] You have what you need for that. [pause] Then it's only whether you want to.",
  after: '[quietly] Go and get it first. The Court will keep.',
} as const;
