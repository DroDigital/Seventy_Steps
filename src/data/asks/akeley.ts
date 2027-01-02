/**
 * Henry Wentworth Akeley, of "The Whisperer in Darkness", as the Outer Ones keep him: he held out for a year with his dogs, and then a letter went out
 * over his name that he had not written. He hears and sees when they put the wires in. He speaks as drily as he used to write, and does not
 * complain; he wants his boy kept out of that house, and then he would like to stop. Only he can tell how agreeable people are who have been
 * emptied, for he has read their letter. The gentleman in cylinder B-67 does not know him, nor he the gentleman. Data only.
 */

import { GOOD } from '../outside';
import { heardKey, replyKey, turnedKey, turningKey } from '../outsideKeys';
import { ask } from '../topics';
import { ASK_HORROR, ASK_KEY, ASK_SKY } from './common';
import type { Asks } from './types';

const [ID, WELL] = ['akeley', 'george'];
const TOLD_WELL = replyKey(ID, 'george', 'he_is_well');

export const AKELEY: Asks = {
  inquiries: [
    // (once they have read him the boy's answer: before that nobody knows what came of it)
    {
      id: 'george_back', say: 'I told George that you were well. I will write again.', turn: WELL, told: [TOLD_WELL, heardKey(ID, 'george_glad')], stood: true,
      then: ["[after a moment] Thank you. [pause] [flatly] Say that I put the new window panes in myself, and they rattle. He always told me that I'd no hands for it."],
    },
    {
      id: 'silver_key', say: ASK_KEY, first: true, met: 'kuranes', helped: true, keeps: turningKey(ID),
      then: ["[flatly] I know nothing of a key. I was carried, like a record in a box, and I saw what they let me see. [pause] If this is a way one goes by one's own hand, then go on your own feet. [pause] Don't let anybody carry you."],
    },
    // (data/bossMovesDeep.ts: rhan_suckers, a grab at arm's length, 26 frames: no guard holds it and a step to the side is caught, a roll or walking back is clear)
    { ...ask('horror', ASK_HORROR, "[flatly] It feeds through its skin. When it opens ALL its claws at once, a guard's no good to you, and neither is stepping round it. Roll, or go straight back."), first: true, alive: 'rhan_tegoth' },
    // (bossMovesDeep.ts: hastur_sign and hastur_mask, "Break its sight": a stone between takes most of it at arm's length and all of it from afar. "I link them with Hastur and the Yellow Sign": the men who hunt the Outer Ones)
    { ...ask('horror_king', ASK_HORROR, "[flatly] There's another, and they're afraid of it. It shows you a yellow Sign. They won't look. When it comes out, they put a stone between."), first: true, slain: 'rhan_tegoth', alive: 'hastur' },
    ask('consent', 'Did you agree to go with them?', "[dryly] I said no. I said it out of the window, with a rifle. [pause] There's a letter that says I agreed, and it's better put than any of mine. [quietly] I'll own that I looked, on the way."),
    ask('dogs', 'What were your dogs called?', "[flatly] I left off naming them in August. I had twelve at one time. [pause] One would lie on my feet while I wrote to Wilmarth. They have a machine here for eyes, and one for ears."),
    { ...ask('talk', 'What do they talk of, among themselves?', "[flatly] What was said, and who said it. It's carried to a Messenger. They have me switched on for you now. I'd say something dull."), alive: 'rhan_tegoth' }, // (while they have him on the shelf: once it is down his cylinder stands open)
    { ...ask('sky', ASK_SKY, "[flatly] They wouldn't let me look up. [pause] Their heads change colour when they talk. They'd all gone the one colour, and then they turned my lens to the wall."), claimed: true },
    { ...ask('open', 'Your cylinder is open. What happens now?', "[quietly] Not a great deal. It's draughty. [pause] I go through the house, and put the lamps out. I've got as far as the back stairs."), slain: 'rhan_tegoth' },
  ],

  questions: [
    {
      id: 'george', again: true, upto: 4,
      asks: ["[flatly] I've a boy in San Diego. George. He means to come up and see to the house. [pause] I asked Wilmarth to write to him, and he won't have known what to say. Would you?"],
      replies: [
        { id: 'he_is_well', say: 'I will tell him that you are well, and that he need not come.', deed: WELL, then: ["[flatly] That's kind. [long pause] That's very like the letter they wrote for me."] },
        {
          id: 'not_him', good: GOOD.wrong, say: 'I will tell him that it is not you in the chair.', stood: true,
          then: ["[flatly] He'll think you're mad, and then he'll think I was. [pause] Put in the dog that got up on the roof, off the low ell. I'd written him about that one."],
        },
        { id: 'what_was_he_like', asking: true, say: 'What is he like?', then: ["[flatly] Sensible. He wanted me to sell up, and come out to him. [pause] I didn't like to sell that house to anybody, by then."] },
      ],
    },
  ],

  remarks: [
    { id: 'george_glad', told: TOLD_WELL, untold: turnedKey(WELL), just: false, lines: ["[flatly] They've read me George's answer to you. He's so glad, and he won't trouble to come. They read it to me twice."] },
    { id: 'george_asks', told: replyKey(ID, 'george', 'not_him'), just: false, upto: 4, lines: ["[flatly] They've read me George's answer to you. He says you ought to be locked up. [pause] And at the foot of it he asks what became of the dogs. They left that in."] },
    { id: 'agreed', from: 2, upto: 2, lines: ["[flatly] You agreed with everything I said, the last time. I've gone over it since. Some of it was wrong."] },
    { id: 'look_well', from: 3, upto: 3, lines: ["[flatly] They asked me what I thought of you. They never ask. They think you look very well."] },
    { id: 'the_lens', from: 4, upto: 4, lines: ["[flatly] I can't get you sharp. I asked them for another lens. [pause] They say there's nothing the matter with the lens."] },
    { id: 'two_rows', from: 5, lines: ["[from farther off] They've left off work. They're standing in two rows. [pause] It isn't for me."] },
  ],
};
