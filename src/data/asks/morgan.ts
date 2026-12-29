/**
 * Dr. Francis Morgan, of "The Dunwich Horror": medicine and comparative anatomy, the "lean, youngish" one of the three who saw what lay on the
 * library floor, and who stood on Sentinel Hill and said the words. He wants to be of use, and to have it exactly. Only he can tell what was under
 * Wilbur Whateley's coat, and so only he knows, from the second stage on, what he is looking at when the investigator does up his own. He grows
 * quieter as it grows serious. He is met at the lamps of the whole world: nothing here says where he stands. Data only.
 */

import { GOOD } from '../outside';
import { askedKey, CONFIDED, deedKey, replyKey } from '../outsideKeys';
import { seen } from '../speech';
import { ask } from '../topics';
import { ASK_SKY, TAKE_BACK_NOTHING } from './common';
import type { Asks, Inquiry } from './types';

const ID = 'morgan';

/** Dr. Armitage's word, which is heard once: of the twins by whoever has put the Horror down, or of oneself. ("It beat him because it had a greater share of the _outsideness_ in it.") */
const A_WORD = __DEMO__ ? '' : "[quietly] Armitage had one, for Wilbur and the brother. Outsideness. They were BORN with theirs. [pause] [lower] I never asked him what he'd call it in somebody who had let it in.";

/** Of Dunwich, which the demo has not. */
const DUNWICH: readonly Inquiry[] = __DEMO__ ? [] : [
  { ...ask('sentinel', 'Did you ever see a thing sent back by words?', "[quietly] Three of us stood on Sentinel Hill with our arms up and said the words. It called its father by that same name, and most of it went back to him. [pause] So yes. I have seen a thing sent back like that. It took all three of us."), first: true, told: askedKey('willett', 'formula') },
  { ...ask('the_twins', 'Is there a word for what was up on that hill?', A_WORD), slain: 'dunwich_horror', upto: 1 },
  { ...ask('outsideness', 'Is there a word for what I have?', A_WORD), first: true, from: 2, untold: askedKey(ID, 'the_twins') },
  ask(
    'the_coat', 'What did you see, with Armitage and Rice?',
    "[quietly] Wilbur Whateley, on the floor of our own library. He was fifteen. The watchdog had had the coat off him. [pause] The hands were a man's, and the head. Lower down it was hide, and black fur.",
    "[lower] And a score of long arms, with mouths on them. They coloured when he breathed. [pause] The coat had been let out along the seams, several times. He must have sat down and done that himself, each time he found...",
    seen('He does not go on. He puts the box in order, which was in order.'),
  ),
];

export const MORGAN: Asks = {
  inquiries: [
    { id: 'pale_back', say: TAKE_BACK_NOTHING, turn: 'nothing_seen', told: replyKey(ID, 'pale', 'nothing'), keeps: CONFIDED, stood: true, then: ["[quietly] I have you down as tired. I'll strike that out. How many hours?"] },
    { id: 'rat_back', say: 'It was not a rat.', turn: 'a_rat', told: replyKey(ID, 'wrist', 'rat'), stood: true, then: ["[quietly] No. A rat doesn't space them so evenly. Give it here, I've kept the lamp turned up."] },
    // (true of the game: a horror takes a third of a shot (`BOSS.shot`), and one fired from close by while it draws back breaks the blow (`Move.interrupt`); the walking dead and what is wet are `weak` to fire (data/entities). The rifle is the tale's: he relied on it "despite his colleague's warnings")
    {
      ...ask(
        'what_hurts', 'What hurts a horror?',
        "[dryly] I took a big-game rifle up into the hills, against advice, and I took it down again. The big ones hardly feel a bullet. [pause] They do flinch. Stand close, fire as it draws BACK, and the blow doesn't come.",
        "[matter of fact] For the walking dead, and for the wet ones, oil. They burn very well.",
      ),
      first: true,
    },
    ...DUNWICH,
    { ...ask('sky', ASK_SKY, "[quietly] I took its pulse. One has to do something. Seventy-two, and very regular. Then I took my own, and they were together.", "[lower] The lamp was dry when I put my watch away. I'd filled it that evening."), claimed: true },
    ask('echoes', 'What do you do with the Echoes?', "[wryly] I did say not to ask. [pause] I hold them to my ear, one by one. Most of them only want to tell somebody which street they lived in.", "[quietly] I write it down. I'm on the second book."),
    ask('paperweight', 'What is at the bottom of your box?', "[dryly] Forceps, iodine, and a thing from the Exhibition Hall that I took for a paperweight. It has grown, and I've had to move the forceps."),
  ],

  questions: [
    {
      id: 'pale', claimed: true, again: true, untold: [deedKey('nothing_seen'), CONFIDED],
      asks: ["[quietly] Hold still. One of your pupils minds the lamp, and the other doesn't. [pause] Did you look at something, out there?"],
      replies: [
        { id: 'nothing', say: 'Nothing that a night of rest will not mend.', deed: 'nothing_seen', then: ["[satisfied] Then you're tired. I'll put that down. Something hot, and no reading."] },
        { id: 'told', good: GOOD.silence, say: 'I saw something. There are hours that I cannot find.', keeps: CONFIDED, stood: true, then: ['[quietly] How many?', seen('I say that I do not know. He writes that down, and turns the lamp up.'), "[gently] Sit there till your hands are warm."] },
      ],
    },
    {
      id: 'wrist', from: 3, upto: 4, // (at the last he keeps his distance)
      asks: ['[quietly] Let me see that wrist. [pause] Two of them, and very neat. What bit you?'],
      replies: [
        { id: 'rat', say: 'A rat, I suppose. I was asleep.', deed: 'a_rat', then: ['[doubtfully] They do bite, in the old houses. Put iodine on it.'] },
        { id: 'signed', good: GOOD.silence, say: 'I signed something.', stood: true, then: ['[very quietly] Did you read it first?', seen('I do not say anything.'), '[pause] No. [gently] Come here, under the lamp.'] },
      ],
    },
  ],

  remarks: [
    { id: 'salve', told: CONFIDED, just: false, token: true, lines: ["[quietly] About those hours you've mislaid. This is my own salve. Rub it in at the temples when you rest, and whatever comes for your mind next gets HALF of what it came for."] },
    { id: 'let_out', from: 3, upto: 3, lines: ['[casually] That coat wants letting out, at the left shoulder. [quietly] I have a needle somewhere.'] },
    { id: 'it_colours', from: 4, upto: 4, lines: ['[very quietly] It colours when you breathe. Did you know that?'] },
    { id: 'stand_back', from: 5, lines: ["[from farther off] Put the Echoes down there, and stand back. Then I'll put the things down, and stand back."] },
  ],
};
