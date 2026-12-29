/**
 * Somebody who can be in the investigator's care (2026-12-29, asked: "escorting, saving or defending quests, where you have to make sure the NPC
 * doesn't die, otherwise it contributes to your corruption", and that nobody may be lost "somewhere in the background just because you activated
 * their script while walking close"; docs/IN_YOUR_CARE.md). One file a person in this folder, with what their minutes need: the halts, their
 * trouble, what comes for them, what they say on the way, and what is left of them if it goes wrong. Who they are, where they stand, who sends one
 * and what they ask stands where it does for everybody else (data/npcs.ts, data/asks/, data/placePeople/): it begins with a held answer there
 * (data/asks/types.ts `Reply.cares`), and with nothing else.
 *
 * Nobody in care has any health. What can befall them is their own trouble, and it lives only while the investigator is there (systems/care.ts).
 * Data only.
 */

import type { Asks, HandedPage } from '../asks/types';
import type { VoiceBrief } from '../placePeople/types';

export type CareId = 'surveyor' | 'ward_father' | 'zadok' | 'casey' | 'nathaniel' | 'b67' | 'zann';
/** All seven by name, for whatever is said of any of them (the demo has the first). */
export const CARE_IDS: readonly CareId[] = __DEMO__ ? ['surveyor'] : ['surveyor', 'ward_father', 'zadok', 'casey', 'nathaniel', 'b67', 'zann'];

/** What one did in their last minute: held out a hand, and came too late; was somewhere else in the place; stood near. Which of a loss's three lines stands in the book depends on it. */
export type LostHow = 'tried' | 'away' | 'near';

/** A spot on the way: in a place of interest's own frame (world/sceneKit.ts), from an Elder Sign, or from the middle of a room under the ground. */
export type CareSpot =
  | { poi: string; spot: readonly [out: number, left: number] }
  | { sign: string; off: readonly [x: number, z: number] }
  | { room: string; off: readonly [x: number, z: number] };

/** What is said to whoever had sent one, of what became of them, and what follows it. */
export interface CareTold {
  say: string; // the investigator's words
  then: readonly string[]; // theirs, as performed
}

/** Where they sit down for a moment, and all is well again. */
export interface CareHalt {
  id: string; // within this person
  at: CareSpot;
  rise: CareSpot; // where the investigator gets up, if he fell on the stretch after it
  candle?: true; // a small light burns there from then on: a light, and no more
  lead?: string; // the tracker's line for the stretch after it: to what light, and what for
}

/** What is the matter with them, in steps that are seen and heard. */
export interface CareTrouble {
  steps: 2 | 3;
  signs: readonly string[]; // what is said or seen at each, the first of them first (keys of `says` or `reads`)
  minute: { half: string; late: string }; // and in the minute: half way through, and near its end
  hand: string; // the words of the press: 'Take his arm' (a key of `reads`)
  eases: number; // seconds in which a step goes again, once the right thing is done
}

/** What comes for them, and from where it is seen to come. */
export interface CareWave {
  id: string;
  from: readonly CareSpot[];
  who: readonly string[]; // creatures (data/roster.ts), one to each spot in turn
  wants: 0 | 1; // how many of them want whoever is in care, at a time. All the others want the investigator
}

/** Somebody else who has a voice in it: what they say there unasked, and what one can ask or answer them, by the list below a line as with anybody (data/asks/types.ts). */
export interface CareOther {
  who: string; // whose voice (data/speechCast.ts)
  name: string; // what stands over their words: nobody has told him who they are
  lines: readonly string[];
  asks?: Asks;
  design?: VoiceBrief; // how their voice is made, as with those who wait at the places
}

export interface Care {
  id: CareId;
  who: string; // whose name, voice and body (data/speakers.ts)
  sender: string | null; // whoever sent one, and is told of it; null: nobody did, and it is said aloud where they stood
  quest: string; // the quest that has it for its goal (data/quests.ts, the goal `care`)
  mode: 'follows' | 'leads' | 'stays' | 'carried';
  halts: readonly [CareHalt, ...CareHalt[]]; // the first is where it begins
  end: CareSpot;
  way?: readonly CareSpot[]; // one who leads: the points of his way, in order, each to be walked to straight from the one before; without it he goes from halt to halt
  trouble: CareTrouble;
  waves?: readonly CareWave[];
  hush?: readonly string[]; // the land's own posts that are kept away while it is open
  calls: { says?: string; sound: string }; // how they call one back (a key of `says`), and the sound it has without a word
  lost: {
    deed: string;
    leaves: string;
    seen: string;
    at?: CareSpot; // where that thing lies; and where it is said aloud, if nobody had sent one, or whoever did is gone too (systems/sayAloud.ts). Without it: where they stood
    back?: { true: CareTold; kind?: CareTold; late?: CareTold }; // to the sender, with the thing in hand: how it was, which strikes the line through; or a kinder thing that is not so, which strikes nothing; and how it was after all, once the kinder thing was said (without it: as at first). They are laid into the sender's list by data/asks/careBack.ts. Where nobody had sent one there is the true one alone: it is said aloud where they stood, by one press, with the first line of its `then` for what is seen after it (systems/sayAloud.ts)
  }; // the deed (data/deeds.ts), the thing of theirs that can be taken up there (data/errands.ts), and what is seen and heard as it ends (a key of `reads`)
  gave?: {
    deed: string;
    seen: string;
    lets?: readonly string[]; // whoever had asked for them (roster ids) lets one pass in that land until the next rest (systems/careLedger.ts `letsPass`)
    back?: CareTold; // how it was, to whoever had sent one: there is nothing to bring
  }; // the three who can be given up, by an answer
  stages?: Partial<Record<3 | 4 | 5, string>>; // one line to whoever has gone so far with the tall man (keys of `says`)
  waits?: readonly string[]; // what they say, instead of asking, while somebody else is in the investigator's care
  pays?: { page: HandedPage; more?: { told: string; page: HandedPage } }; // a page of theirs, put into one's hand at the end; and another in its place for whoever has done the harder thing on the way (`told`: the key's second half, data/outsideKeys.ts `careKey`)
  again?: string; // the one thing that is otherwise in another journey (a key of `reads`)
  says: Readonly<Record<string, readonly string[]>>; // all they say in it, by what it is said at: as performed, with [tags] (data/speech.ts)
  others?: Readonly<Record<string, CareOther>>; // and those others who have a voice in it
  reads: Readonly<Record<string, string>>; // what is read and not heard: what the investigator sees, the words of a press, a line of the tracker's
}
