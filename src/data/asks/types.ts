/**
 * What can be asked of whom, and what can be answered (2026-12-28; docs/OUTSIDENESS.md 5, docs/THOSE_WHO_WAIT.md): when somebody has finished
 * what they say (their topics: data/npcs.ts, npcsFar.ts, shutIns.ts, placePeople/), the investigator's own words stand below their last line
 * as a short list. A question is tapped and asked as often as one likes; an answer, to something they have asked, is held, and kept.
 *
 * One file a person in this folder (those who stand at a place keep theirs in placePeople/). The conditions are data and not code, so that a
 * test can walk every one of them, and the free demo can leave out what names somebody it does not have. The investigator has no voice:
 * his words are read. Theirs are written as they are performed, with [tags] for the voice, and shown without them (data/speech.ts `shown`).
 * Data only.
 */

import type { CareId } from '../careFolk/types';
import type { EndingId } from '../endings';
import type { QuestGift } from '../quests';
import type { Topic, When } from '../npcs';

/** How far along the Tall Man's path (data/outside.ts): 0 before the thing in the night sky, then the Claim, the Shadow, the Mark, the Secret Name, the Transfiguration. */
export type Stage = 0 | 1 | 2 | 3 | 4 | 5;

/** One, or each of several. */
export type Ids = string | readonly string[];

/** When something is said, asked or there: every field that stands must hold. */
export interface Cond {
  when?: readonly When[]; // the states of quests, every one
  slain?: Ids; // horrors (their roster ids) already put down
  alive?: Ids; // horrors still up
  told?: Ids; // what has been done or chosen: keys of data/outsideKeys.ts
  untold?: Ids; // none of these
  undone?: Ids; // deeds (their ids: data/deeds.ts) of which none stands: never done, or taken back since
  met?: Ids; // people spoken with before
  unmet?: Ids; // not one of these yet
  again?: true; // (of what somebody says, asks or can be asked) not at the meeting at which one first met them (systems/meetings.ts)
  just?: boolean; // (likewise) only while it is still the meeting at which something was last decided, handed over or told between the two (true), or at any other (false): what somebody says at once of a thing that was only now done, and what there has to have been time for
  claimed?: boolean; // the thing in the night sky has been seen (true), or not yet (false)
  in?: string; // the land one stands in (data/regions.ts): for the tall man, who is one man in many places
  from?: Stage; // this far along at least
  upto?: Stage; // and no farther than this
  has?: 'laudanum'; // the investigator carries some
  helped?: true; // (of what somebody says or can be asked) only to one who has been of use to them: a favour of theirs is done, or they were stood by, and nothing that was done to them still stands (docs/OUTSIDENESS.md 9.2)
  free?: boolean; // no step on the tall man's path stands (true), or one does (false)
  carries?: string; // a thing somebody left has been taken up (data/errands.ts): what one has to have in hand to speak of it
  copy?: 'due' | 'his'; // the tall man's fair copy of the page is wanted for his road (`due`), or is what counts (`his`) (systems/fairCopy.ts)
  whole?: boolean; // one of the three ways out of the dream has all it wants (true), or none has yet (false) (docs/OUTSIDENESS.md 9.5)
}

/** What somebody hands over instead of speaking: it opens like any page of the game, and lies in the journal afterwards. */
export interface HandedPage {
  title: string;
  text: readonly string[]; // paragraphs, in their own hand
}

/** Something to ask them, freely; or, with `turn`, something to tell them of one's own accord. */
export interface Inquiry extends Cond {
  id: string; // within this person
  say: string; // the investigator's words: one short sentence
  then: readonly string[]; // what they answer
  inTurn?: true; // not all of `then`, but one line of it at a time: the next each time it is asked, and from the last on that one
  page?: HandedPage; // and what they hand over
  once?: true; // gone once asked (else it stays, dimmed, at the foot of the list)
  first?: true; // stands at the head of the list
  held?: true; // held like an answer, for it is one: what is told of somebody who was lost (data/asks/careBack.ts)
  starts?: string; // asking it begins this quest
  marks?: string; // the place of interest it puts on the map
  keeps?: string; // a key kept with it (data/outsideKeys.ts), beside its own
  turn?: string; // it takes back this deed (data/deeds.ts), done to them or before their eyes: "I told you there was nothing. That was not true." It stands on the list while the deed stands, above everything else, is held like an answer, and is gone afterwards
  stood?: true; // (of one that turns) they were stood by, all the same
  gives?: QuestGift; // (of one that turns) and this is had for it: what was withheld when the thing they waited for was kept
  reopens?: string; // (the tall man's alone) one of the three steps that was refused, by the question that asked for it: he never asks twice, so the investigator says of his own accord that he has thought about it, and its answers stand on the list at once
  good?: number; // it was a good thing to do, and takes so much off (data/outside.ts `GOOD`): where telling somebody of his own accord ends their waiting, and nothing done stands to be turned by it
  book?: 'his' | 'mine'; // (the tall man's alone) from now on his fair copy counts, or the page as it is
  tells?: 'ways'; // after `then`: what is still wanting for the way out one is on (Carter's sentences: data/roads.ts)
}

/** One of the answers to what they have asked. */
export interface Reply extends Cond {
  id: string; // within the question
  say: string; // the investigator's words
  then: readonly string[]; // what they say, or what is seen of them (data/speech.ts `seen`)
  inTurn?: true; // not all of `then`, but one line of it at a time: the next each time it is given, to whichever of their questions it is, and after the last the first again
  asking?: true; // it asks something back, by a tap: `then` is said, nothing is decided or kept by it, and the question still stands open. The row is on the list once a meeting; and with `inTurn`, not at all any more when the last line has been said, so that nobody hears one of them twice
  page?: HandedPage;
  deed?: string; // it is a deed of the Tall Man's path (data/deeds.ts)
  good?: number; // it is the good one of them, and takes so much off what the page weighs, once (data/outside.ts `GOOD`). None on one that turns something: what is put right weighs nothing any more, and that is what it is worth
  turn?: string; // it turns one done before
  closes?: string; // the open stage of this quest, a word with them, is closed by it as by the word it waited for, and pays its gift: the thing they asked for is handed over
  passes?: string; // that stage is over without its gift: they were told that there is nothing to wait for, and the quest goes on
  keeps?: string; // a key kept with it (data/outsideKeys.ts), beside its own
  stood?: true; // they were stood by
  token?: true; // and they give with it the one thing they give (`Remark.token`, below)
  gives?: QuestGift; // and this is had for it
  costs?: { echoes?: number; laudanum?: number; doses?: number; mind?: number }; // or given
  starts?: string; // it begins this quest
  step?: 1 | 2 | 3; // one of the three steps of the path: the tall man's alone
  book?: 'his' | 'mine'; // (likewise) from now on his fair copy of the page counts, or the page as it is (systems/fairCopy.ts)
  cares?: CareId; // from now on whoever asked is in the investigator's care (data/careFolk/; docs/IN_YOUR_CARE.md): the only thing with which that ever begins
  yields?: CareId; // somebody in his care is given up, to whoever asked for them so politely (likewise; with its `deed`)
  held?: number; // it is held for so many seconds, whoever one is by then (else data/outside.ts `LEAN`)
  opens?: 'gate'; // (the Guide's alone) he hears the turnings of the key, and opens the Gate or says what is wanting (systems/guide.ts): his words stand after `then`, and with the Gate open the talk is over
  aside?: true; // (likewise) he stands aside, which is his fall, and the talk is over
  shows?: 'turnings' | 'voices' | 'names'; // and what its road was made of is seen and heard for as long as it is held (data/held.ts); `names`: those one stood by, going out
  ends?: EndingId; // the dream ends with it, and it can only be given while nothing is wanting for that end (systems/roads.ts `needs`)
  leads?: EndingId; // this is the way out one means to take: it is followed from now on, and after `then` stands what is still wanting for it (data/roads.ts). It binds nobody
}

/** Something they ask of the investigator. It stays open until it is answered: leaving is no answer. */
export interface Question extends Cond {
  id: string; // within this person
  asks: readonly string[]; // said after their topic's own lines (empty where the topic itself ends in the question)
  anew?: true; // it is put anew each time one comes to them, whatever was answered, and no answer to it is kept
  leave?: string; // the words of the leaving row while it stands open (else "I would rather not say.")
  replies: readonly Reply[]; // two or three
}

/**
 * Something they say of their own accord, once, before what is on their mind: what they have noticed about the investigator, what they have heard
 * of his doings, what came of an answer he gave; or, with `token`, the giving of a thing of theirs to whoever stood by them. One at a meeting,
 * the first that holds and has not been said; and never of something that was done at the same meeting.
 */
export interface Remark extends Cond {
  id: string; // within this person
  lines: readonly string[];
  page?: HandedPage;
  token?: true; // they hand over the one thing they give (docs/OUTSIDENESS.md 8: the salve, the bell, the chalk, the watch, the stub, the whistle); whoever is given it has stood by them
}

/** All that can be asked of one person, all they may ask, and what they say otherwise than they always have (their topics: data/npcs.ts, npcsFar.ts, shutIns.ts, placePeople/). */
export interface Asks {
  inquiries: readonly Inquiry[];
  questions: readonly Question[];
  remarks?: readonly Remark[];
  instead?: readonly Topic[]; // topics that go before their own while they hold: what is on their mind once something has been decided that their own words do not know of. Each says whatever a player still needs from the topic it takes the place of
}
