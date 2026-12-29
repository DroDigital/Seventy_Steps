/**
 * Albert Wilmarth, of "The Whisperer in Darkness": he teaches literature and collects folklore, and wrote to a newspaper that there was nothing in the
 * Vermont hills. A stranger who knew better wrote to him all one summer, and was his friend, and then a kinder letter came and he believed it. He
 * wants to have been a careful reader. Only he can say what a false voice is like, because it was so agreeable to him; so he is the first to notice
 * that the investigator's has altered, and he is too well brought up to say more than that. Mr. Noyes, who drove him, is in placePeople/noyes.ts,
 * and so is the record, which was left behind in that house. Data only.
 */

import { GOOD } from '../outside';
import { askedKey, deedKey, replyKey, turnedKey } from '../outsideKeys';
import { seen } from '../speech';
import { ask, at } from '../topics';
import { ASK_HORROR, ASK_SKY } from './common';
import type { Asks } from './types';

const [ID, CHAIR, GAVE] = ['wilmarth', 'whisperer', 'proofs_returned'];

export const WILMARTH: Asks = {
  inquiries: [
    {
      id: 'proofs_back', say: 'I should never have taken those letters up there.', turn: GAVE, told: replyKey(ID, 'proofs', 'take_them'), stood: true,
      then: ["[after a moment] No. [warmly] But I read them so often, you see. I believe that I could write them out again. I'd begin with May. [pause] All the dogs are still alive, in May."],
    },
    // (data/bossMovesMiddle.ts: whisperer_needle runs out "where its hand points", and the hand follows whoever moves too soon; it keeps to its chair; under half its health the gown is torn off and it flies, whisperer_unfold and whisperer_stoop. That face and hands are a mask he has "never told anyone" before it is dead)
    {
      ...ask('horror', ASK_HORROR, "[low] It won't get up. It lifts one hand and points. Wait until the hand is still, and then don't BE there. [pause] I sat with it a whole evening. I don't believe it's sitting, under that gown. I believe it's folded. If you hurt it badly, look UP."),
      first: true, alive: CHAIR,
    },
    {
      ...ask(
        'letter', 'How did you know that the last letter was false?',
        "[ashamed] I told you that the handwriting was right. It was TYPED. The signature, too. I'd so wanted it to be from him that I had put the ink in myself.",
        "[carefully] He used to cross things out. He'd begin in a fright, and end by asking after my work. This one hadn't a blot on it, and it was pleased with everything.",
      ),
      first: true, slain: CHAIR,
    },
    // ("the waxen mask and the robe that hides, and come down from the world of Seven Suns to mock")
    { ...ask('record', 'What do they say, on the record?', "[uneasy] It's a service. He reads, and it answers. There's a messenger, who must be told things. He is to put on the semblance of a man, and a robe, and come down to mock. [pause] I took it for Swinburne."), told: askedKey(ID, 'who_drove') },
    { ...ask('sky', ASK_SKY, "[firmly] No. I looked at my boots. I've been offered the stars before. [low] There was a puddle, though."), claimed: true },
    ask('newspaper', 'How did you come to know Akeley?', "[stiffly] I wrote to the newspaper that there was nothing in these hills. It was a very witty letter. He read it up here, with the dogs barking, and wrote to me that I was wrong. He was so civil about it."),
    ask('folklore', 'What do the old stories say of them?', "[brightening] Oh, that they can't eat anything of ours. That they talk with their heads, which change colour. [ruefully] And that no dog will stand them. I gave that a footnote. I called it charming."),
  ],

  questions: [
    {
      id: 'proofs', again: true, alive: CHAIR, when: [at('akeley', 0)],
      asks: ["[uneasy] There's a note come down from the farmhouse. He's so sorry that I had to leave. He would like Akeley's letters back, and the prints. [ashamed] I've got as far as the string. Would you take them up?"],
      replies: [
        {
          id: 'take_them', say: 'They are his. I will take them up to him.', deed: GAVE,
          then: ["[relieved] Thank you. He did ask so nicely. [pause] Would you have him drop me a line, to say that they've come? He always did."],
        },
        {
          id: 'leave_them', good: GOOD.wrong, say: 'Keep them. Whoever wrote the note did not write those.', stood: true,
          then: [
            seen('He undoes the string, and holds the note against the uppermost letter, close to the lamp.'),
            "[quietly] They've spelled his name wrong. [shaken] I read it five times.",
          ],
        },
        {
          id: 'the_dogs', good: GOOD.silence, say: 'Write back, and ask him about his dogs.',
          then: ["[startled] I did. [reading] 'The dogs will have no further occupation.' [pause] [low] He used to sit up with them. I don't think I'll send it tonight."],
        },
      ],
    },
  ],

  remarks: [
    { id: 'no_letters', told: deedKey(GAVE), untold: turnedKey(GAVE), slain: CHAIR, just: false, lines: ["[quietly] I've been through the study. There wasn't a scrap of paper in it, only the string. I couldn't show anybody now that he ever wrote to me."] },
    { id: 'kept_letters', told: replyKey(ID, 'proofs', 'leave_them'), just: false, lines: ["[warmly] I've been reading them again. He used to drive to Brattleboro to post them, with two dogs in the car. I used to think that was funny."] },
    { id: 'no_hurry', from: 2, upto: 2, lines: ["[carefully] You told me the other night that there was no hurry whatever. It isn't how you talk. [apologetically] I teach literature, one notices."] },
    { id: 'agreeable', from: 3, upto: 3, lines: ["[uneasy] It's grown so pleasant, talking to you. It used to be quite hard work."] },
    { id: 'word_for_word', from: 4, upto: 4, lines: ["[very quietly] Would you tell me again how we met? [pause] Yes. That's just what you said before. Word for word."] },
    { id: 'the_lamp', from: 5, lines: ["[from farther off] Would you mind if I lit the lamp? [pause] Thank you. The last one minded."] },
  ],
};
