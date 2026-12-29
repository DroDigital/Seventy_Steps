/**
 * The surveyor, who has to be walked up to Ammi Pierce's lamp (docs/IN_YOUR_CARE.md 4.1; who he is, how he is found, and what he says in the dead
 * orchard, which is an ordinary talk: placePeople/surveyor.ts). There is nothing to fight. He is friendly, and he argues, and three times he turns
 * round, and each time it takes something else: an arm; an arm and a word; and the book out of his hand, which he comes after.
 *
 * The tale's: that whoever lives by the well stops wanting to leave it, that it turns things grey, and that Ammi once took six men out by the back,
 * because "they could not have gone the front way, by that well". Ours: that the teller of it came back, and that the grey comes and goes within
 * minutes. The demo has all of it. Data only.
 */

import type { HandedPage } from '../asks/types';
import type { Care, CareSpot } from './types';

const yard = (out: number, left: number): CareSpot => ({ poi: 'arkham_blasted_well', spot: [out, left] });

const PAGE = { title: 'A Leaf of a Field-Book' } as const;
const FIGURES: readonly string[] = [
  'Leaning tree to edge of grey: 160 ft. 3 in.',
  'Leaning tree to edge of grey: 160 ft. 3 in.',
  'Same. Same. Same.',
  'To be looked at when there is time, by somebody with a spade: a box, or the corner of one, at the foot of the farthest tree. And the hearth inside the chimney rings hollow.',
];

export const SURVEYOR_CARE: Care = {
  id: 'surveyor',
  who: 'surveyor',
  sender: 'ammi',
  quest: 'one_more_reading',
  mode: 'follows',
  halts: [
    { id: 'tripod', at: yard(-4.6, -3.6), rise: yard(-7.6, -0.6), lead: 'lead_wall' },
    { id: 'gap', at: yard(-6.8, 10.4), rise: yard(-8, 9), lead: 'lead_lamp' }, // (between the first wall and the first of the trees)
  ],
  end: yard(28.2, 28), // before Ammi's step, in the light of his lamp
  trouble: { steps: 3, signs: ['hem', 'waist', 'collar'], minute: { half: 'half', late: 'late' }, hand: 'arm', eases: 4 },
  calls: { says: 'calls', sound: 'whistle_teeth' },
  lost: {
    deed: 'lost_surveyor',
    leaves: 'surveyors_muffler',
    seen: 'lost',
    at: yard(1.2, 1.1),
    back: {
      true: {
        say: 'He was in my charge, and I did not bring him back.',
        then: ['[after a while] He come to see if I was all right.', "[quietly] Give it here. It's damp. I'll hang it by the stove."],
      },
      kind: { say: 'It was very quick. He never knew.', then: ['[slowly] Quick. [pause] Well. It was a year, with Nahum.'] },
      late: { say: 'It was not quick. I told you that it was.', then: ["[quietly] I know it. I've SEEN it. [pause] It was kindly meant."] },
    },
  },
  stages: { 3: 'upright', 4: 'level', 5: 'which_side' },
  waits: ["[politely] You've somebody waiting for you, I think. [brightly] I can wait. I've one more to do."],
  again: 'your_hand',

  says: { // (what goes by the name of a change of the event Care, systems/gameEvents.ts, is said at it: halt, waits, comes, behind, calls, wakes, fell, kept)
    // company
    way: ["[chattily] It's one in forty, just here. One wouldn't think it, to walk it."],
    way_wall: ["[chattily] All this goes under, you know. There'll be a good deal of sky in it. [pause] I don't believe that I shall drink it."],
    way_trees: ["[interested] There ought to be a wind, to move them like that. I haven't got one written down."],
    way_hill: ["[puffing] He'll want to give me his chair. One must on no account take it."],
    // (once, to whoever has gone so far)
    upright: ["[interested] You stand an inch out of the upright, did you know? One can't help seeing it."],
    level: ["[puzzled] I can't get you level. I've tried you against two of the trees."],
    which_side: ["[uneasily] I don't know that I ought to. [pause] Which side of you is the near one?"],
    // behind the first wall. The arm
    turns: ["[absently] Just a moment. I don't believe that I wrote it down."],
    second: ["[hopefully] Would you mind? Ten seconds. I'd have two, then, and one could take the mean."],
    second_done: ['[writing] The same. [pause] How very odd.'],
    comes: ['[pleasantly] Quite right. Where were we?', '[pleasantly] Yes, yes. I was only looking.'],
    // twenty steps from the lamp. Neither the arm nor a word; the book
    stays: ["[calmly] Do you know, I believe that I'd rather stay."],
    stays_still: ["[kindly] You've been very good company."],
    the_book: ["[offended] I SAY. That is the company's."],
    after_it: ["[out of breath] Do hold it the right way up, at least."],
    // by the straight way, at the curb
    curb: ['[softly] Oh. [pause] There it is.'],
    // on the curb, sitting down
    half: ["[mildly] It's all right."],
    late: ['[mildly] It is really quite all right.'],
    held: ['[blinking] Was I sitting down? How very rude.'],
    // to whoever has him wait, or runs ahead; to whoever goes off, comes back, or fell
    waits: ['[pleasantly] By all means. I have plenty to write up.'],
    behind: ['[calling] Coming, coming!'],
    calls: ['[calling] I say!', "[calling] I SAY! You've left me behind."],
    wakes: ['[pleasantly] There you are. I did one more, while I waited.'],
    fell: ['[concerned] You went down rather hard. Do sit a minute. [pause] I shan\'t be long.'],
    halt: ['[sitting down] One can see his lamp from here.'],
    // under the lamp
    kept: ["[quietly] I was going to stop there. [pause] I'd got quite comfortable.", "[recovering himself] You had better have this. I shan't be wanting it."],
  },

  reads: {
    lead_wall: "The surveyor has my arm. Round behind the first wall, and not past the well.",
    lead_lamp: "Up through the dead orchard, to Ammi Pierce's lamp.",
    arm: 'Take his arm',
    the_word: 'Say something to him',
    the_book_press: 'Take the book out of his hand',
    off_curb: 'Pull him on',
    minute_hand: 'Take his hand',
    hem: 'The brown is going out of his coat, from the hem up.',
    waist: 'He is grey to the waist. The trees are moving, and there is no wind.',
    collar: 'He is grey to the collar.',
    back_in: 'The brown comes back into the cloth.',
    your_hand: 'On the first page of his book there is one line in my hand. I do not remember writing it.', // in another journey, when the book is had out of his hand
    hands: 'He holds his hands under the lamp, and looks at both sides of them.',
    door: "Ammi's door opens by the breadth of a hand. There is a light, and nobody to be seen. He goes in sideways, and it shuts.",
    lost: 'A wind goes through him. There is some grey dust on the curb, and it moves off across the yard. Up on the slope the lamp has gone out.',
  },

  pays: {
    page: { ...PAGE, text: [...FIGURES, 'Look in on Mr. P.'] } satisfies HandedPage,
    more: { told: 'second', page: { ...PAGE, text: [...FIGURES, 'From behind the wall, second reading: 160 ft. 3 in. But something catches the light under the last post of the fence.', 'Look in on Mr. P.'] } satisfies HandedPage },
  },
};
