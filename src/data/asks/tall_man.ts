/**
 * The tall man on Meadow Hill (2026-12-28; docs/OUTSIDENESS.md 5.4, docs/THE_TALL_MAN.md): by the white stone where the book lies, at any hour, from
 * the first word with him on. "The Dreams in the Witch House" has him silent there, and pointing; the Dream-Quest has him speak, and what he tells
 * Carter is all true; Akeley's visitors say that to him "must all things be told". So he answers whatever he is asked, briefly, and it is so. He never
 * offers an errand: whoever asks for one is given one. He asks once for each of the three steps (tallManSteps.ts). What he leaves out
 * stands beside the line.
 *
 * What he says first when nothing else is to be said (a word on the evening) is in data/tallMan.ts; his errands, in data/questsTallMan.ts.
 */

import { courtesyDeed } from '../deeds';
import { CARE_IDS } from '../careFolk/types';
import { byHandKey, deedKey, gaveKey, heardKey, lostKey, slippedKey, stepTaken, turnedKey } from '../outsideKeys';
import { CHALK, HIS_WORK, INSTRUMENT, LETTER_PAGE, REST } from '../questsTallMan';
import { ask, at, during } from '../topics';
import { ASK_KEY } from './common';
import { THE_NAME, THE_OATH, THE_THRONE, refused } from './tallManSteps';
import type { Asks, Inquiry, Question, Remark } from './types';

/** The one row by which one comes by an errand of his. One at a meeting (`just`), and none waits for the one before it to be done. */
const WORK = 'Is there something I can do?';
const ERRAND_CHALK: Inquiry = {
  ...ask('work_chalk', WORK,
    '[pleasantly] There is a sign on a door. It has run a little, in the wet. Would you wipe it off?', // (the Elder Sign, in chalk. Left out: what it is for)
    '[pleasantly] Any door will do, where they know your step. Three would be plenty.',
  ),
  when: [at(CHALK, 'unstarted')], starts: CHALK,
};
const ERRAND_LETTER: Inquiry = {
  ...ask('work_letter', WORK,
    '[pleasantly] There is a letter to go to the telephone exchange. She has been up for a very long time.', // (forty hours and more)
    '[pleasantly] It is your hand. I do not say that you wrote it.', // (left out: who did)
  ),
  when: [at(REST, 'unstarted')], just: false, starts: REST, page: LETTER_PAGE,
};
const ERRAND_GLASS: readonly Inquiry[] = __DEMO__ ? [] : [{
  ...ask('work_glass', WORK,
    '[pleasantly] I bought a thing in Providence, and it was never sent on. It will be at the old church on Federal Hill. They used to take things in for me there.', // (the Starry Wisdom's. Left out: that a thing of his is still there, in the steeple)
    '[pleasantly] It is only glass, and a little metal. There is a window-sill in Pickman Street that would do for it.', // (left out: that nobody in that street will sleep)
  ),
  when: [at(INSTRUMENT, 'unstarted')], just: false, starts: INSTRUMENT,
}];
const NOTHING_LEFT: Inquiry = ask('work_none', WORK, '[kindly] Not tonight. Sit down for a little, if you like. It is quite dry, just there.');

/** Each of these while `quest` has been taken up, whether it is done or not. */
const begun = (quest: string, last: number, row: Inquiry): Inquiry[] => [...Array.from({ length: last + 1 }, (_, i) => i), 'done' as const].flatMap((s) => during(quest, s, { ...row, id: `${row.id}_${s}` }));

/** All three, also before they can be had. */
export const ALL_HIS_ERRANDS: readonly Inquiry[] = [
  ERRAND_CHALK,
  ...begun(CHALK, 0, ERRAND_LETTER),
  ...(__DEMO__ ? begun(REST, 0, NOTHING_LEFT) : [...ERRAND_GLASS.flatMap((row) => begun(REST, 0, row)), ...begun(INSTRUMENT, 1, NOTHING_LEFT)]),
];
const ERRANDS_OF_HIS: readonly Inquiry[] = HIS_WORK.errands ? ALL_HIS_ERRANDS : [NOTHING_LEFT];
/** What he says of them, which is recorded. */
export const HIS_ERRANDS_SAID: readonly string[] = ALL_HIS_ERRANDS.flatMap((i) => i.then);

/** Who has signed before. He speaks well of them all. */
const KEZIAH: readonly Inquiry[] = [
  { ...ask('before', 'Who signed before me?', '[pleasantly] Keziah did, before they had her in Salem gaol. She has hardly needed a door since.'), alive: 'keziah_mason' }, // (left out: what she needed, and what she paid it with)
  { ...ask('before_her', 'Who signed before me?', '[regretfully] Keziah did. She had more than two hundred and thirty-five years of it, [pause] and I believe that she was meaning to go on.'), slain: 'keziah_mason' },
];
const WALTER: readonly Inquiry[] = [
  ...(['unstarted', 0, 1] as const).flatMap((s) => during('black_book', s, { ...ask(`walter_${s}`, 'Is Walter Gilman in your book?', '[pleasantly] He was, until the wind had the page. He does not remember it, and I have not liked to bring it up.'), met: 'gilman' })), // (Elwood: "He doesn't know he did." Left out: that the page is going round behind one's back)
  ...during('black_book', 2, { ...ask('walter_2', 'Is Walter Gilman in your book?', '[pleasantly] He was. You have the page, I believe. Do keep it dry.'), met: 'gilman' }),
  { ...ask('walter_kept', 'Is Walter Gilman in your book?', '[pleasantly] He was. You have the page still, I believe. Do keep it dry.'), met: 'gilman', told: deedKey('kept_leaf') },
  ...([3, 'done'] as const).flatMap((s) => during('black_book', s, { ...ask(`walter_burnt_${s}`, 'Is Walter Gilman in your book?', '[pleasantly] He was. The page blew away, and somebody burnt it. These things happen, in a wind.'), met: 'gilman', untold: deedKey('kept_leaf') })), // (left out: that he will be asked again)
];

/**
 * Of somebody who was in the investigator's care (data/careFolk/; docs/IN_YOUR_CARE.md 3.5), once, whoever it was, and never again of another. He
 * makes no offer over it: he is only the one person in the game who says so. And of somebody who was given up to those who asked for them.
 */
const ofWhom = (id: string, key: (who: string) => string, who: readonly string[], line: string): Remark[] =>
  who.map((c) => ({ id: `${id}_${c}`, told: key(c), untold: who.filter((x) => x !== c).map((x) => heardKey('tall_man', `${id}_${x}`)), lines: [line] }));
const IN_YOUR_CARE: readonly Remark[] = [
  ...ofWhom('no_more', lostKey, CARE_IDS, '[kindly] Nobody could have been expected to do more.'), // (left out: that somebody had asked for it)
  ...(__DEMO__ ? [] : ofWhom('considerate', gaveKey, ['zadok', 'ward_father', 'b67'], '[warmly] That was considerate.')), // (left out: of whom)
];

const TAKE_BACK = 'Can one take it back?';
const GO_BY_HIS = 'Go by yours.';
const GO_BY_MINE = 'Go by mine.';

export const TALL_MAN: Asks = {
  inquiries: [
    // --- his fair copy of the page, once he has spoken of it (systems/fairCopy.ts): by which of the two one goes
    ...(__DEMO__ ? [] : [
      { ...ask('by_yours', GO_BY_HIS, '[pleasantly] As of tonight, then.'), copy: 'due', held: true, book: 'his' },
      { ...ask('by_mine', GO_BY_MINE, '[pleasantly] As you like. It will keep.'), copy: 'his', held: true, book: 'mine' },
    ] satisfies Inquiry[]),

    // --- what he was refused, and does not ask again: the investigator has thought about it
    { ...ask('about_the_page', 'I have thought about the page.', '[pleasantly] Have you?'), told: refused(1), untold: stepTaken(1), reopens: THE_OATH.id, first: true },
    ...(__DEMO__ ? [] : [
      { ...ask('about_the_name', 'I have thought about the name.', '[pleasantly] Yes?'), told: refused(2), untold: stepTaken(2), reopens: THE_NAME.id, first: true },
      { ...ask('about_the_throne', 'I have thought about the throne.', '[quietly] Yes.'), told: refused(3), untold: stepTaken(3), reopens: THE_THRONE.id, first: true },
    ] satisfies Inquiry[]),

    ...ERRANDS_OF_HIS,

    // --- what can be asked of him
    { ...ask('take_back_yes', TAKE_BACK,
      '[pleasantly] Yes. Tell whoever it was, and give back what was theirs.',
      '[pleasantly] What you told me can be walked off. Mr. Gilman knows how that is done.', // (north, against it; he does)
    ), upto: 2 },
    { ...ask('take_back_page', TAKE_BACK, '[pleasantly] Yes. Your page is somewhere about on this hill, going round, and there is a fire. I would mind my fingers.'), from: 3, upto: 3 },
    ...(__DEMO__ ? [] : [
      { ...ask('take_back_name', TAKE_BACK, '[pleasantly] Yes. You say your own name, by one of those signs, three times. It will hurt a little.'), from: 4, upto: 4 },
      { ...ask('take_back_late', TAKE_BACK, '[gently] Not from here. Come up to the throne, and tell me so there.'), from: 5 }, // (there the hand can still be opened, and he says so. Left out: how long one has to hold it)
    ] satisfies Inquiry[]),
    ask('the_sky', 'What was that, in the sky?', '[with interest] What did it look like to you? No two of you have told me the same.'), // (left out: whose it was)
    ask('the_gate', 'Who let them through?', '[pleasantly] The gate stood open. I did not shut it. [pause] Did you want it shut?'),
    ask('what_he_wants', 'What do you want?', '[pleasantly] I like to be told things. It hardly matters what.'), // (left out: for whom)
    { ...ask('the_page', 'What is written on the page?', '[pleasantly] It writes itself, as one goes along. What there is so far has been read with interest.'), from: 2, untold: stepTaken(1) }, // (from the second stage on there is something in it for certain. Left out: by whom)
    { ...ask('my_page', 'What did I sign?', '[pleasantly] Your name. I never saw it more clearly written.'), told: stepTaken(1) },
    ...KEZIAH,
    ask('anybody_else', 'Is anybody else in the book?', '[pleasantly] One does not read out other people\'s pages. I am sure that you would not like it.'),
    ...WALTER,
    { ...ask('the_key', ASK_KEY, __DEMO__
      ? '[pleasantly] This one is borrowed. I asked the gentleman for it, and he said no. [pause] I have not returned it yet.'
      : '[pleasantly] This one is Mr. Carter\'s. I asked him for it, and he said no. [pause] I have not returned it yet.'), met: 'gilman' }, // (left out: that he came back when Carter was asleep. It is none of the nine turnings, and he does not say that he knows any)
    ...(__DEMO__ ? [] : [
      { ...ask('up_there', 'What is up there, at the Court?', '[quietly] Some music, and a good deal of room. Nobody will ask you to do anything.'), from: 4 }, // (left out: that nobody there could)
    ] satisfies Inquiry[]),
    ask('in_my_place', 'What would you do, in my place?', '[kindly] I should sleep. You have been lying down since eleven, and you have had no rest at all.'),
  ],

  questions: [
    THE_OATH,
    ...(__DEMO__ ? [] : [THE_NAME, THE_THRONE, {
      // Only when his road could not be gone to its end any more by the page as it is. (Left out: that whoever was told the truth has been told it, copy or no copy)
      id: 'copy', copy: 'due',
      asks: ['[pleasantly] I kept a fair copy of your page. [pause] It has only what you wrote, and none of what has been said since.'],
      leave: 'I shall have to think.',
      replies: [
        { id: 'his', say: GO_BY_HIS, book: 'his', then: ['[warmly] Thank you. It is a good deal easier to read.'] },
        { id: 'mine', say: GO_BY_MINE, then: ['[pleasantly] Certainly. It will keep.'] },
      ],
    } satisfies Question]),
    {
      // He asked all of the sleepers, and they all looked, and told him (Peaslee). Nothing comes of it, whatever is said.
      id: 'time', again: true,
      asks: ['[pleasantly] Have you the time?'],
      replies: [
        { id: 'eleven', say: 'A little after eleven.', then: ['[pleasantly] Still? [pause] Thank you.'] }, // (it struck as one lay down. Left out: that it is what the others said)
        { id: 'no_watch', say: 'There is no watch on your chain.', then: ['[pleasantly] No. I always have to ask.'] },
        { id: 'rather_not', say: 'I would rather not look.', then: ['[with interest] No? All the others did.'] },
      ],
    },
  ],

  remarks: [
    ...IN_YOUR_CARE,
    // --- what was undone. He is not put out
    { id: 'page_burnt', told: byHandKey(1), untold: stepTaken(1), lines: ['[pleasantly] I see that you found your page. It makes a very small fire.'] },
    ...(__DEMO__ ? [] : [
      { id: 'name_said', told: byHandKey(2), untold: stepTaken(2), lines: ['[pleasantly] I heard you, the third time. You have a good clear voice.'] },
      // ...and what let go by itself, for the page did not hold it any more
      { id: 'throne_let_go', told: slippedKey(3), untold: stepTaken(3), lines: ['[quietly] I had said that you were coming. [pause] There is no hurry.'] },
      { id: 'name_let_go', told: slippedKey(2), untold: stepTaken(2), lines: ['[pleasantly] You answer to the old one again. [pause] Well, it suits you.'] },
    ] satisfies Remark[]),
    { id: 'page_let_go', told: slippedKey(1), untold: stepTaken(1), lines: ['[pleasantly] Your name has come off the page, I see. [pause] It does that, if it is not kept up.'] },
    // --- how it went with an errand
    { id: 'three_doors', when: [at(CHALK, 'done')], lines: ['[warmly] Three doors. Thank you. I had been meaning to call.'] },
    { id: 'reassuring', told: deedKey('at_rest'), untold: turnedKey('at_rest'), lines: ['[pleasantly] I hear that she took it in. Yours is a very reassuring hand.'] },
    { id: 'you_told_her', told: turnedKey('at_rest'), lines: ['[pleasantly] So you told her. I thought that you might.'] },
    ...(__DEMO__ ? [] : ([
      { id: 'on_the_sill', told: deedKey('instrument'), untold: turnedKey('instrument'), lines: ['[pleasantly] I walked by, and it looks very well on that sill. The whole street is up.'] },
      { id: 'off_the_sill', told: turnedKey('instrument'), lines: ['[pleasantly] You took it in again. They will have gone back to bed, along there.'] },
      // --- he asks after somebody he was told of
      { id: 'has_she_found_you', told: deedKey(courtesyDeed('black_wood')), just: false, lines: ['[gently] Has she found you yet? I told her that you would be about.'] }, // (whom one would like to see again)
      { id: 'the_priest', from: 3, told: deedKey(courtesyDeed('providence')), untold: deedKey('candle_kept'), alive: 'haunter_of_the_dark', lines: ['[kindly] I thought of that priest again, up there with his candle. It looks like rain.'] }, // (for the builder: and then it does rain, as it does for the voice)
    ] satisfies Remark[])),
    { id: 'armitage', from: 3, told: deedKey(courtesyDeed('hub')), lines: ['[pleasantly] Is Dr. Armitage still sitting up with you? I must look in again.'] },

    // --- of what has fallen, where somebody loved it, or was kin to it, or it was his
    { id: 'fell_keziah', slain: 'keziah_mason', lines: ['[regretfully] Keziah kept a very good house. I shall miss being let in.'] },
    { id: 'fell_jenkin', slain: 'brown_jenkin', lines: ['[pleasantly] Jenkin used to carry my letters, and he never lost one.'] },
    { id: 'fell_black_man', slain: 'black_man', lines: ['[pleasantly] That was very well done, on the island. I hope that you kept your feet dry.'] }, // (it was he. Left out: that)
    { id: 'fell_munoz', slain: 'dr_munoz', lines: ['[pleasantly] The doctor was never late with his rent. She will not easily find another like him.'] },
    { id: 'fell_charles', slain: 'charles_le_sorcier', lines: ['[gently] Six hundred years in one cellar, and he did it for his father.'] },
    { id: 'fell_outsider', slain: 'the_outsider', lines: ['[gently] It only went up to see the lights. There was music, I believe.'] },
    ...(__DEMO__ ? [] : ([
      { id: 'fell_haunter', slain: 'haunter_of_the_dark', lines: ['[pleasantly] That was a coat of mine, in the steeple. [pause] I had others.'] },
      { id: 'fell_ephraim', slain: 'ephraim_waite', lines: ['[regretfully] Mr. Waite was very much afraid of growing old. I always thought that he made too much of it.'] }, // (left out: what he did about it)
      { id: 'fell_wilbur', slain: 'wilbur_whateley', lines: ['[gently] They would not lend that boy the book, you know, and he had come all that way.'] },
      { id: 'fell_brother', slain: 'dunwich_horror', lines: ['[quietly] I heard it call for its father. It had a good strong voice.'] }, // (left out: that nobody came)
      { id: 'fell_whisperer', slain: 'whisperer', lines: ['[pleasantly] Mr. Akeley was a great one for writing letters. [pause] He has had to give it up.'] }, // (left out: with what one writes)
      { id: 'fell_gorgon', slain: 'medusa_gorgon', lines: ['[pleasantly] She sat for her portrait, you know, and it was a very good likeness.'] },
    ] satisfies Remark[])),
  ],
};
