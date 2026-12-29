/**
 * What the tall man says of his own accord (2026-12-28; docs/OUTSIDENESS.md 5.4, docs/THE_TALL_MAN.md): his thanks where the first horror of a land
 * has fallen, the small thing he would like to know there, what he offers for it, who he is, a word on the evening, and what he says when he is
 * struck. What can be asked of him, and what he asks for, is in data/asks/tall_man*.ts; what comes back of what he was told, in tallManEchoes.ts.
 *
 * For whoever adds a line: he is a courteous gentleman who has all evening, and nobody can say what is wrong with him. Short whole sentences,
 * about a door, a coat, a dog, the rain. What he says is so; what he leaves out stands beside the line. He praises skill and blames nobody. He does
 * not threaten, plead, hurry, laugh or raise his voice, and he says nothing clever about himself: a line that could be any other game's devil goes.
 * Every line is written as it is performed, with [tags] (data/speech.ts), and all of them are one voice (`npc:tall_man`). Data only.
 */

import type { Cond } from './asks/types';
import { heardKey, HE_SPOKE, stepTaken } from './outsideKeys';
import { mannerOf, seen } from './speech';

/**
 * What passes between them where the first horror of a land has fallen. It is not the same talk eighteen times: in the mountains he does not say a
 * word, in Akeley's house he asks nothing, and on the summit he is looking at something else.
 */
export interface Courtesy {
  thanks: string; // what he says first; or, where he does not speak, what is seen of him
  wants: string; // the one small thing he would like to know, said after what he offers
  tells: string; // the investigator's answer: it is the yes, and the deed (data/deeds.ts `courtesyDeed`)
  said: string; // what he says to it
  of?: string; // whom the investigator has the answer from. Until they have been met the question does not stand, and he does not come: he comes where the next horror of that land falls
  no?: { say: string; then: string }; // the no, and what he says to it; where it is left out, `WOULD_RATHER_NOT` and `QUITE_RIGHT`
  silent?: true; // he does not speak at all there, neither `KINDNESSES` nor `FIRST_WORD` nor `WHERE_HE_IS`: what is wanting is seen to without a word, and he cannot be asked who he is
}

/** By the land (data/regions.ts). There is none for the Court: there he stands beside the throne. */
const NEAR: Readonly<Record<string, Courtesy>> = {
  hub: {
    thanks: '[warmly] Thank you. That one had been up far too long.', // (Muñoz eighteen years dead, Charles six hundred years old, the Outsider older than its clothes. Left out: that he is thanking for a lock being tried)
    wants: '[pleasantly] I should like to know one thing. Who was it that asked you to come?',
    tells: 'Dr. Armitage, at the library.',
    said: '[kindly] Dr. Armitage. I do hope that he is sitting up with you.', // (left out: that eleven others had somebody sitting up with them)
  },
  arkham: {
    thanks: '[listening] Thank you. [pause] How quiet it is.', // (left out: that the frogs leave off for him, and not for what fell)
    wants: '[pleasantly] One likes to see a lamp left on. Which of the doors in the town have one by them? I know of one.', // (Elwood's: "There was a tall man under the lamp every night this week". Left out: that there is a sign chalked on each of them)
    tells: 'There is one by the Witch House.', // (there are two, Mazurewicz's and Elwood's, and the first is always lit)
    said: '[warmly] Thank you. I shall not knock.', // (he does not: tallManEchoes.ts)
    no: { say: 'I would rather not say.', then: '[pleasantly] Then I shall go by the one that I know of.' },
  },
};

const FAR: Readonly<Record<string, Courtesy>> = {
  dunwich: {
    thanks: '[pleasantly] They never had many callers, that family. Thank you.', // ("The few callers at the house"; and Riverside had none for years, so it is so of whichever of the three it was. Left out: that he was one)
    wants: '[pleasantly] I shall be calling at one or two of the farms. Which of them keep dogs?', // (left out: what for)
    tells: 'There is one in the village. It does not bark much.', // (Mamie Bishop's: "That dog hasn't barked in an hour")
    said: '[pleasantly] I get on with dogs. It is only that one likes to know.', // ("wild beasts followed him and licked his hands")
    no: { say: 'You had better ask them.', then: '[pleasantly] No, no. I dare say that I shall hear them.' },
  },
  innsmouth: {
    thanks: '[pleasantly] Thank you. That one took up a great deal of room.', // (Dagon and Hydra; the thing at Martin's Beach; and Ephraim, whose room was other people's)
    wants: '[pleasantly] So many of the houses here are boarded up. Which of them have somebody in?',
    tells: 'The ones with a lamp by the door.', // (Derby's and the widow's)
    said: '[with interest] So few. [pause] I wonder whether they know about each other.', // (they do not. Left out: that it would be a help to them)
  },
  providence: {
    thanks: '[pleasantly] I should have come sooner, but somebody was a long time over his name. Thank you.', // (left out: that it was being written, and in what)
    wants: '[pleasantly] The people on Federal Hill stood out in the rain with candles. Have they many left, do you know?',
    of: 'merluzzo',
    tells: 'Not many. The priest had one, in his window.', // (so it is also when he has been told that the great one had burnt down, and sits in the dark)
    said: '[gently] One. [pause] And it was such a wet night.', // (left out: what the candles were for)
    no: { say: 'I did not count them.', then: '[gently] It does not matter. They burn down by themselves.' },
  },
  vermont: {
    // (he asks nothing. "To Nyarlathotep, Mighty Messenger, must all things be told" was said in these hills, and somebody has done it)
    thanks: '[pleasantly] Thank you. Somebody can have that chair, now.', // (left out: who)
    wants: '[pleasantly] I need not ask you anything, in this house. They always told me everything, here.', // (left out: that they told him who was coming, and by which train)
    tells: 'Thank you.', // (for what he offers)
    said: '[warmly] Not at all.',
    no: { say: 'I would rather you did not.', then: '[evenly] No? Then I shall not.' },
  },
  mountains: {
    // (he says nothing: he had got quite used to that "bizarre musical piping over a wide range")
    silent: true,
    thanks: seen('He does not turn round. He has his head a little on one side, and is listening. The piping has stopped.'),
    wants: seen('He makes a little room beside him.'),
    tells: '(I stand there with him.)',
    said: seen('We stand there for some time. Then he nods, as if somebody had come to the end of it, and I find that I had been listening too.'),
    no: { say: '(I stay where I am.)', then: seen('He inclines his head. He goes on listening.') },
  },
  pnakotus: {
    thanks: '[pleasantly] There. They will be able to get on with their work now.', // (left out: that the work is digging, and what is under it)
    wants: '[kindly] They have worked very hard, those men with the spades. Where do they sleep?',
    tells: 'In the tents, when they can.',
    said: '[kindly] Under canvas, in this wind. I hope that somebody looks at the ropes.', // (somebody does)
    no: { say: 'I would let them sleep.', then: '[kindly] Then I shall not disturb them.' }, // (he does not: nothing comes back of it)
  },
  kn_yan: {
    thanks: '[regretfully] People here have been very careful of that one, for a long time. [pause] Thank you.', // (they prayed to three of the four, and swept before the door of the other)
    wants: '[politely] One hears that everybody in this country is quite content. Is that so?',
    of: 'zamacona',
    tells: 'There is a man who wants to go home.',
    said: '[gently] After all this while. [pause] I wonder whether he has told them.', // (left out: what is done in Tsath with those who try to leave it)
    no: { say: 'I would rather not say.', then: '[politely] No. It is not a country where one does.' },
  },
  dreamlands: {
    thanks: '[warmly] That was very handsomely done.',
    wants: '[gently] When you cannot sleep, is there a street that you think of?', // (he knew Carter's whole city, street by street. Left out: that a street one thinks of can be built here, and lived in, and not left)
    tells: 'One in Boston, with elms. I was small.', // (the investigator came by the Boston train)
    said: '[softly] With elms. Yes. [pause] I know that one.',
    no: { say: 'There is. I would rather keep it.', then: '[warmly] Keep it, then. It is a good thing to have.' },
  },
  rlyeh: {
    thanks: '[pleasantly] Thank you. It will be quiet for a time.', // (left out: for how long. It dreams again already)
    wants: '[pleasantly] Some sailors came ashore here, not long ago. Did any of them get home?',
    of: 'johansen',
    tells: 'One did. He was the second mate.', // (March of 1925)
    said: '[warmly] I am so glad. To Oslo, that would be. There is a wife, I believe.', // (left out: how long he had of it)
  },
  yuggoth: {
    thanks: '[pleasantly] Thank you. You came a very long way to do that.',
    wants: '[gently] Is there anything that you are afraid of? One may say it, out here.',
    tells: 'That I shall not wake up.',
    said: '[kindly] I looked in on you. [pause] You were breathing quite regularly.', // (left out: that so do the other eleven)
    no: { say: 'I would rather not, even out here.', then: '[kindly] No. One feels foolish, saying it.' },
  },
  beyond: {
    thanks: '[pleasantly] I was quite sure that you would find the way.', // ("certain that you would yourself find the way")
    wants: '[pleasantly] Mr. Carter came through here. How did he look to you?',
    of: 'carter',
    tells: 'He looked tired.',
    said: '[regretfully] He would go on, you know. I did advise him to keep to the things that he was fond of.', // (he did, and the advice was good. Left out: what he had saddled for him)
    no: { say: 'That is for him to say.', then: '[pleasantly] Quite so. He would not have told me, either.' },
  },
  cloud_summit: {
    // (he is looking down over the edge, and it is a moment before he turns round. It is Atal's lamp: he went up a mountain of this kind once, with his teacher, and came down alone)
    thanks: '[looking down over the edge] There is a light on, in Ulthar. He does sit up late. [pause] Forgive me. Thank you.', // (left out: how one sees that from here)
    wants: '[pleasantly] There is one small thing. I would be obliged if you did not mention me.',
    tells: 'I will not mention you to anybody.',
    said: '[pleasantly] That is very good of you. It only makes people uneasy.',
    no: { say: 'I cannot promise that.', then: '[pleasantly] No, I see that. It is good of you to say so.' },
  },
  black_wood: {
    thanks: '[pleasantly] Thank you. One could hear her all over the wood.',
    wants: '[gently] Is there anybody whom you would like to see again?',
    tells: 'My mother. It has been a long time.',
    said: '[gently] Of course you would. I will see what can be done.', // (he will. Left out: that nobody asked for that)
    no: { say: 'I would rather not think of it.', then: '[gently] No. It is better so, as a rule.' }, // (left out: what the exceptions are)
  },
  pale_lattice: {
    thanks: '[considering] They nodded at everything. One never knew whether they had heard.', // (the Ancient Ones nod on their pedestals)
    wants: '[pleasantly] What did you have for supper, on the night you lay down?',
    tells: 'Soup, and some bad coffee.', // (as Peaslee is told it: data/asks/peaslee.ts)
    said: '[concerned] I hope that it was hot. [pause] No. I remember that it was not.', // (left out: at which table he sat)
    no: { say: 'I do not see why you ask.', then: '[pleasantly] It does not matter. I believe that it was soup.' }, // (it was)
  },
  piping_dark: {
    thanks: '[listening] Thank you. I think that we can manage without them, for a little.', // (two pipers out of a great many. Left out: what for a little means, and what the piping is for)
    wants: '[quietly] You had a tune in your head as you came in. What was it?',
    tells: 'A hymn. I have forgotten the words.',
    said: '[listening] Yes. I thought that it went very well with the rest.',
    no: { say: 'I was not listening.', then: '[listening] No? I dare say that it will come back to me.' },
  },
  spheres: {
    thanks: '[pleasantly] There was always such a draught from that door. Thank you.', // (the gate, and the key, and the guardian of the gate)
    wants: '[pleasantly] On what day were you born?',
    tells: 'The third of November. It rained, I am told.',
    said: '[pleasantly] It did. [pause] It cleared up towards evening.', // (left out: how he comes to know)
    no: { say: 'I would rather keep that to myself.', then: '[pleasantly] Of course. I can look it up.' }, // (left out: in what)
  },
};

export const COURTESIES: Readonly<Record<string, Courtesy>> = __DEMO__ ? NEAR : { ...NEAR, ...FAR };

/** The first thing he ever says, before the thanks, in whichever land that is. */
export const FIRST_WORD = '[pleasantly] Good evening. I did not like to interrupt.'; // (left out: how long he had been there)

/** The last thing at the first meeting, whatever was answered, and also to whoever goes without an answer: nobody else tells one of the hill. */
export const WHERE_HE_IS = '[pleasantly] You will find me on Meadow Hill, as a rule. I like the air. [pause] Good night.';

/** What he offers, by what is wanting (docs/OUTSIDENESS.md 5.4): said after the thanks, and done at once when he has been answered. Three wordings each, taken in turn. */
export type Kindness = 'wounds' | 'doses' | 'echoes' | 'place' | 'more';
export const KINDNESSES: Readonly<Record<Kindness, readonly string[]>> = {
  // under seven tenths of one's life: the wounds of the fight are closed
  wounds: [
    '[kindly] You have been hurt. I can see to that, if you like.',
    '[kindly] That wants looking at. It will not take a moment.',
    '[kindly] You are cut about. I could put that right, before you go on.',
  ],
  // the Reagent is made up again
  doses: [
    '[pleasantly] You are short of a dose or two, I think. I can make them up.',
    '[pleasantly] There is an empty bottle in that bag. I could have it filled for you.',
    '[kindly] There is no need to be sparing with the Reagent. I have some by me.',
  ],
  // what lies where one died is fetched
  echoes: [
    '[pleasantly] You left something behind, where you fell. I can fetch it for you.',
    '[kindly] Your Echoes are lying there still. I could bring them in.',
    '[pleasantly] Nobody has touched what you dropped. Would you care to have it back?',
  ],
  // a hidden place of the land is marked on the map
  place: [
    '[pleasantly] You have missed a place, not far off. I could put it on your map.',
    '[pleasantly] There is something about here that nobody has come back for. Shall I mark it for you?',
    '[pleasantly] I see a gap in your map. I know what goes there, if you would like it in.',
  ],
  // and where nothing is wanting
  more: [
    '[pleasantly] I have some Echoes about me that I shall not be needing. You may as well have them.',
    '[pleasantly] They tell me that it is usual to give something. Would Echoes do?',
    '[kindly] You want for nothing, I see. You might take these all the same, for the road.',
  ],
};

/**
 * To whoever would rather not, in the three lands that have no words of their own for it (`Courtesy.no`): how it is put, and what he says, by turns, so that nobody
 * hears one of them twice. He leaves the horror's Echoes a tenth heavier, and does not mention it.
 */
export const WOULD_RATHER_NOT: readonly string[] = ['I do not think that I will tell you.', 'No. Good night.'];
export const QUITE_RIGHT: readonly string[] = [
  '[pleasantly] Quite right. One ought to be careful.',
  '[with interest] There was a gentleman who used to say that, in very much that voice.', // (Mr. Carter, of the key. Left out: that he had it of him in the end)
  '[kindly] No, of course. Do button your coat.',
];

/**
 * Who are you? He is asked again and again through the journey, and never answers twice alike; each answer is so, and each lets one in by a door
 * more: from the road to the house, and who is kept in it. One a meeting, whoever asks on: seven at a time would be a list, and the last of them is
 * for somebody who has kept on asking. When all seven are said the row is gone.
 */
export const WHO_ARE_YOU: readonly string[] = [
  '[pleasantly] Somebody who saw your lamp.', // (left out: from how far)
  '[pleasantly] I carry messages, for a large family. None of them writes.', // ("soul and messenger" of what is "blind, voiceless, tenebrous, mindless")
  '[reminiscently] I was in Egypt for some time. The country people would kneel, and could not say why. I used to help them up.', // ("The fellahin knelt when they saw him, yet could not say why." He helps whoever kneels at the end to his feet as well: data/endings.ts)
  '[pleasantly] After that I went about with some instruments, and gave talks. The room was always full.', // (left out: how it emptied)
  '[pleasantly] I keep a book. It is mostly names.', // (left out: what the ink is)
  '[considering] Just now? [pause] I took some trouble over the coat. I thought that you would like it.', // (it is the investigator's own)
  '[quietly] I am the one of us who can go out. [pause] The others have to be sung to.', // (the flutes at the centre. Left out: what happens when they stop)
];

/** On Meadow Hill, when nothing else is to be said first: a word on the evening, by turns and in this order, never the same twice running. The bench and the coat stand early, so that nobody comes to the Oath without having heard them. */
export const EVENING: readonly string[] = [
  '[pleasantly] Good evening. The frogs were very good, a little while ago. [pause] They have left off.', // (they do, wherever he stands)
  '[kindly] It was a hard bench to lie down on. I would have asked for a cushion.', // (left out: where he stood)
  '[pleasantly] That is a good coat. I have been meaning to say so since the library.', // (he wears its fellow)
  '[comfortably] I have been reading. One grows quite fond of the handwriting.', // (left out: whose, and what in)
  '[pleasantly] Do come round to this side. The smoke follows one about.', // (the fire on the hill)
  '[pleasantly] I was going to see how late it was. [pause] I never do remember that there is no watch on the chain.',
  '[warmly] There you are. I do like to hear somebody come up a hill.',
  '[pleasantly] There was a beetle on the stone. He went all the way round, and home.',
];

/** Struck: he goes, and nothing is lost by it but that meeting. The first time, and any other. */
export const STRUCK: readonly string[] = [
  '[mildly] Yes. I dare say I had that coming. Good night.',
  '[mildly] It is only the coat. Good night.', // (left out: what it goes round)
];

/** A step is due, and he has come to where a horror fell to say so: it is asked for on the hill, and nowhere else (the second at the corner too). */
export const SENT_FOR: Readonly<Record<1 | 2 | 3, string>> = {
  1: '[pleasantly] There is a page of yours in the book, up on the hill. Whenever you are passing.',
  2: '[pleasantly] There is something small to be done about your name. It would be pleasanter up on the hill.',
  3: '[quietly] There is one thing more. I would sooner ask it on the hill, where one can sit down.',
};

/** At the corner, the investigator having stepped in: he is a pace behind. By turns. */
export const AT_THE_CORNER: readonly string[] = [
  '[pleasantly] Do go on. I was only walking behind you.', // (left out: since when)
  '[pleasantly] There is one more line in that wall than there was. Keziah had a very neat hand.', // (it is drawn as she drew. Left out: where it leads)
  '[comfortably] It saves the hill, this way.',
];

/**
 * What is seen at the steps, and at the undoing of them (docs/OUTSIDENESS.md 3.1 and 3.3), in the investigator's words: read, never spoken, one line at
 * a time as it happens. Prompts begin with what is asked of the hand.
 */
export const STEP_SEEN = {
  oath: [
    'Something small runs down the inside of my left sleeve.', // ("down his left arm")
    'It bites, just under the cuff, and the quill has a colour.',
    'I write it out in full.',
    'My cuff moves.',
  ],
  name: ['In the book the old name has gone brown.'],
} as const;
export const UNDOING = {
  leaf: {
    about: 'A leaf of paper goes round and round in the smoke. The name on it is mine.',
    press: 'Hold: put the leaf in the fire',
    seen: ['It burns green, and shuts like a hand.', 'My sleeve hangs as it used to.'],
  },
  name: {
    press: 'Hold: say your own name, three times',
    seen: ['I say my name. It sounds like somebody I was at school with.', 'I say it again. A dog barks, a long way off.', 'I have to look for it, the third time. Then I say it.'],
  },
} as const;

/** Beside the throne, to whoever is not far enough along to go up. What is wanting, a line or a step, stands on the screen, and not in his mouth. */
export const STILL_HUMAN = __DEMO__ ? '' : '[pleasantly] You are still very nearly human. Nothing so nearly human goes up to that throne. [pause] There is something wanting yet. I am on the hill. There is no hurry whatever.';

/**
 * The Black Man of the island, who is he in another coat, to whoever has signed: he has nothing to ask any more, and in the tale he never said a word. It
 * stands instead of what he says else as he comes and as he falls (data/speechBosses.ts), and of his line under HORROR VANQUISHED (data/epitaphs.ts).
 */
export const BLACK_MAN_SIGNED = {
  told: stepTaken(1),
  arrive: seen('He says nothing. He looks to see whether my wrist has healed.'),
  fall: seen('He says nothing. He shuts the book.'),
  epitaph: 'The book is signed. He had nothing more to ask.',
} as const;

/** What the investigator writes beside three of the bestiary's old notes (data/bestiaryNotes.ts, which stay as they are) once he knows better. */
export const NOTED_SINCE: Readonly<Record<string, Cond & { line: string }>> = {
  black_man: { told: heardKey('tall_man', 'fell_black_man'), line: 'The tall man on Meadow Hill says that it was very well done, and hopes that I kept my feet dry.' }, // (so it is, whether he was there or not)
  ...(__DEMO__ ? {} : {
    haunter_of_the_dark: { told: heardKey('tall_man', 'fell_haunter'), line: 'It was a coat, he says. He had others.' },
    nyarlathotep: { told: HE_SPOKE, line: 'I have not once heard him laugh.' },
  }),
};

/** All that he says from this page, for whoever gathers what is spoken (data/speechLines.ts). */
export const HIS_WORDS: readonly string[] = [
  FIRST_WORD,
  ...Object.values(COURTESIES).flatMap((c) => [c.thanks, c.wants, c.said, ...(c.no ? [c.no.then] : [])]).filter((l) => mannerOf(l) === 'said'),
  ...Object.values(KINDNESSES).flat(),
  ...QUITE_RIGHT,
  ...WHO_ARE_YOU,
  WHERE_HE_IS,
  ...EVENING,
  ...STRUCK,
  ...(__DEMO__ ? [SENT_FOR[1]] : [...Object.values(SENT_FOR), ...AT_THE_CORNER, STILL_HUMAN]), // (the demo has the first step, no corner and no throne)
];
