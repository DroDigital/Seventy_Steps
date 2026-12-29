/**
 * What is a little wrong (2026-12-28; docs/OUTSIDENESS.md 6.2, docs/THE_VOICE.md): from the night of the thing in the sky on, now and then, a thing is
 * not as it is. A paper says something else the second time; there is a line in the notebook that is not in his hand; a letter comes from nobody; there
 * is a row among what he could ask that is not his, and he says it, and they look at him. systems/influence.ts chooses one, seldom, and writes it down;
 * `asSeen()` only looks it up. These are the words of them, the true ones beside the false, and for the marks and the window where they may be.
 *
 * Nothing false may lead to a death, close a quest, or take what cannot be had again, and what somebody says is never false, nor its caption. It does not
 * hold beside an Elder Sign, for some minutes after Laudanum, or at a second look. The wrong things frighten nobody by a word in them: they are as
 * flat as what they stand beside, and one of them is true of somewhere else. A little over what a journey can hold is written, since not everybody
 * reads a paper twice or has met everybody. Data only.
 */

import type { Cond, Reply, Stage } from './asks/types';
import { keepKey } from './keepsakes';
import { askedKey } from './outsideKeys';

export type WrongChannel = 'page' | 'journal' | 'mark' | 'window' | 'rumor' | 'reply';

interface Wrong {
  id: string; // kept as `wrongKey(id)` once it was shown, and as `seenThroughKey(id)` once it was seen through
  from: Exclude<Stage, 0 | 5>; // not before this stage of the path; and none at the last, where he sees rightly
  cond?: Cond;
}

/** How many of each a journey has at most, and at which stage; and for whoever has said no to the tall man each time. */
export const WRONG_AT_MOST: Readonly<Record<WrongChannel, number>> = { page: 2, journal: 3, mark: 6, window: 1, rumor: 4, reply: 5 };
export const WRONG_BY_STAGE: Readonly<Record<Exclude<Stage, 0>, number>> = { 1: 3, 2: 6, 3: 7, 4: 5, 5: 0 };
export const WRONG_FOR_A_REFUSER = 12; // and the last of them is `A_FRIENDS_LINE`

// --- a paper that he has read before (data/documents.ts), opened again from the notebook or where it lies: one sentence of it is another. True the third time.
export interface WrongPage extends Wrong {
  paper: string; // its title
  is: string; // the sentence as it stands, word for word
  seems: string; // and as it is read, once
}
export const WRONG_PAGES: readonly WrongPage[] = __DEMO__ ? [] : [
  // (of the reading room, where Armitage does sit beside a bench, and somebody is asleep on it)
  {
    id: 'franks_letter', from: 1, paper: "Frank's Letter Home",
    is: 'Last night I walked past at midnight and saw him standing at the window, looking out at the quad as if he was waiting for somebody.',
    seems: 'Last night I walked past at midnight and saw him through the window, sitting beside a bench with somebody asleep on it.',
  },
  {
    id: 'rileys_report', from: 2, paper: "Officer Riley's Report",
    is: 'Found the upper floor empty.',
    seems: 'Found one person on the upper floor, asleep.',
  },
  {
    id: 'akeleys_letter', from: 2, paper: "Akeley's Last Letter",
    is: 'there are more tracks than ever, all of them pointing toward my house.',
    seems: 'there are more tracks than ever, all of them pointing toward your house.',
  },
  {
    id: 'the_labels', from: 3, paper: 'Cylinder Labels',
    is: 'The last label has been left blank, and a mark in the same metal beside it says, in English, that it is not to be opened until it asks.',
    seems: 'The last label has my name on it, and a mark in the same metal beside it says, in English, that it is not to be opened until it asks.',
  },
];

// --- a line in the notebook, under the newest note, in a hand that is nearly his. At the next opening it is gone, and nothing says that it was there.
export interface WrongLine extends Wrong { seems: string }
export const WRONG_LINES: readonly WrongLine[] = [
  { id: 'not_asleep', from: 1, seems: 'I have not been asleep.' },
  { id: 'an_hour', from: 2, seems: 'I put the lamp out, and read for an hour.' }, // (it does not go out)
  // The most frightening sentence in the game. He is lying on a bench in the reading room. If this is so, somebody else got up from it. (Peaslee: "Breakfast. I was eight, and somebody came down to it with my father's face on.")
  { id: 'breakfast', from: 4, seems: 'I woke a little before eight, and had breakfast with Dr. Armitage.' },
];

/**
 * For whoever has said no each time, in place of the last wrong thing: a line in the notebook that is not in his hand, and is true. It is Peaslee's, who
 * holds a spoon of everybody's in his mind, and once wrote in a margin what he had not meant to ("It's my hand. It isn't my opinion."). It
 * is not gone at the next opening. It holds beside a sign, and it is the one line of another hand that stays.
 */
export const A_FRIENDS_LINE: Readonly<{ id: string; who: string; cond: Cond; says: string }> = {
  id: 'my_opinion', who: 'peaslee', cond: { met: 'peaslee', free: true },
  says: 'I have watched you with that lamp. You are the one Armitage sent. This is my hand, and it is my opinion. W. P.',
};

// --- a letter without a sender: it opens like a rumour after somebody's talk (data/rumors.ts), who has not said that they had one. Whatever it says is so, and there is something to be had there.
export interface WrongLetter extends Wrong {
  place: string; // the place of interest it is about: it comes only where that land has been walked in, and what lies there has not been taken
  seems: string;
}
export const WRONG_LETTERS: readonly WrongLetter[] = [
  { id: 'the_belt', from: 1, place: 'arkham_ghoul_warren', cond: { untold: keepKey('sextonBelt') }, seems: 'There is a belt on the stair under Hill Street, with loops in it for six rounds more. It would fit you.' },
  ...(__DEMO__ ? [] : [
    { id: 'the_north_stone', from: 1, place: 'dunwich_old_plot', cond: { untold: keepKey('oldGold') }, seems: 'One stone in the old plot at Dunwich faces north. Old Whateley paid for his cattle out of that ground, and did not spend it all.' },
    { id: 'the_field_glass', from: 2, place: 'vermont_cache', cond: { untold: keepKey('fieldGlass') }, seems: "Mr. Akeley's field glass is in the hollow on Round Hill. One sees a good way with it." },
    { id: 'the_flask_case', from: 2, place: 'innsmouth_refinery', cond: { untold: keepKey('flaskCase') }, seems: 'They made a padded case at the refinery, for carrying what must not be dropped. It is still there. It would take two more flasks of oil.' },
    { id: 'the_chain', from: 3, place: 'dream_leng_edge', cond: { untold: keepKey('silverChain') }, seems: 'There is a chain at the edge of Leng that a silver key used to hang on. Whoever has it can wear one thing more.' },
  ] satisfies WrongLetter[]),
];

// --- a row that is not his, among what may be asked: never in a question's own list, never the first row or the last. He says it, they look at him, and one line is said. Then it is gone, taken or not.
export interface WrongReply extends Wrong {
  who: string; // whom it is said to
  reply: Pick<Reply, 'id' | 'say' | 'then'>; // (and so it can carry no deed, no price, no gift and no mending)
}
export const WRONG_REPLIES: readonly WrongReply[] = [
  // (the tall man asked it of every one of the sleepers, and "we all looked, and told him")
  { id: 'the_time', from: 1, who: 'peaslee', cond: { again: true, told: askedKey('peaslee', 'tall_man') }, reply: { id: 'the_time', say: 'Have you the time?', then: ["[very still] What did you say? [pause] No. Don't say it again."] } },
  // (he has told of the thing with the little hands: "it comes UP, for the heart")
  { id: 'which_side', from: 2, who: 'gilman', cond: { again: true, alive: 'brown_jenkin' }, reply: { id: 'which_side', say: 'On which side do you sleep?', then: ["[slowly] On my back. [pause] Why d'you ask?"] } },
  // (he holds the Echoes of the dead to his ear, and writes down which street each of them lived in)
  { id: 'my_street', from: 2, who: 'morgan', cond: { again: true, told: askedKey('morgan', 'echoes') }, reply: { id: 'my_street', say: 'Have you my street in your book?', then: ["[absently] Not yet. [pause] [quietly] I don't know why I said that."] } },
  ...(__DEMO__ ? [] : [
    // (Obed Marsh "always asked after your mother, first")
    { id: 'your_mother', from: 2, who: 'zadok', cond: { again: true }, reply: { id: 'your_mother', say: 'Is your mother living?', then: ["[very low] I'm ninety-six. [pause] Who's askin'?"] } },
    // (whoever sat in the chair wanted them all brought back, and nobody told)
    { id: 'anybody_else', from: 3, who: 'wilmarth', cond: { again: true }, reply: { id: 'anybody_else', say: "Has anybody else read Mr. Akeley's letters?", then: ["[startled] No. Nobody. [pause] [quietly] I wish I hadn't told you that."] } },
    // (he put Joseph Curwen in the ground in April)
    { id: 'how_deep', from: 3, who: 'willett', cond: { again: true }, reply: { id: 'how_deep', say: 'How deep did you put him?', then: ['[stiffly] Deep enough. [pause] [lower] You asked as if you were going to measure it.'] } },
  ] satisfies WrongReply[]),
];

/**
 * A mark on the map where nothing is charted, in his own ink. For the builder: it is set within four hundred metres of where he stands, in a land he
 * has walked in, and never without something there: whoever goes is never a fool. In this order, the first that there is: a hidden place not yet
 * found; a hoard or a flask not yet taken; a herb that grows; a view (a monument, or high ground over water). Never where more than one foe
 * of a grade above him stands within thirty metres. It is gone from the map when he has stood there, or at the second opening beside a sign.
 */
export const WRONG_MARK = 'I do not remember marking this.'; // what the map says of it when it is pointed at

/**
 * One window lit, once, that was dark a moment ago. For the builder: in a house that is there (a town of the waking world, an upper floor, thirty to
 * sixty metres off, before him as he comes round a corner), one light in `worldLights`, of a lamp's colour. No lamp by the door, no chalk, no
 * knocking, no mark. From twelve metres it is dark, and stays so. Never in a house of somebody whose lamp has been put out (that one is dark for a reason),
 * nor where somebody waits. Nobody says anything of it.
 */
export const WRONG_WINDOW: Readonly<{ from: Stage; lands: readonly string[] }> = { from: 1, lands: __DEMO__ ? ['arkham'] : ['arkham', 'innsmouth', 'providence', 'dunwich'] };

/** The first time that one is seen through, and never again: the one quiet line, low on the screen, by what it was. (A letter and a row cannot be: the one is so, and the other was said.) */
export const SEEN_THROUGH: Readonly<Partial<Record<WrongChannel, string>>> = {
  page: 'That is not what it said. I had better read things twice.',
  journal: 'There was a line here. I do not think that I wrote it.',
  mark: 'The mark has gone. There is something here, all the same.',
  window: 'It was lit. I saw it from back there.',
};
