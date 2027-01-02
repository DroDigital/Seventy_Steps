/**
 * Wingate Peaslee, of "The Shadow out of Time": he was eight when something else woke in his father, and thirteen when it gave him back, and of
 * the three children he alone stayed. It is why he took up psychology. He wants everybody who was sent down here to come up again as whoever they
 * were, and only he knows from outside what it looks like when somebody else looks out of a person's eyes; he does not know that he is watching
 * for it. What killed him on these grounds he tells as he would tell a lapse of his own. (His mother's rows are with her: placePeople/alice.ts.)
 * The demo has neither his father nor any word of him by name. Data only.
 */

import { GOOD } from '../outside';
import { CONFIDED, deedKey, replyKey } from '../outsideKeys';
import { seen } from '../speech';
import { ask } from '../topics';
import { ASK_HORROR, ASK_SKY, ASK_SONG, TAKE_BACK_NOTHING } from './common';
import type { Asks, Question, Remark } from './types';

const ID = 'peaslee';
const TOLD_HIM = replyKey(ID, 'pale', 'told');

/** Of his father, once the investigator has met him and been asked to say nothing. */
const FATHER: readonly Question[] = __DEMO__ ? [] : [
  {
    id: 'father',
    met: 'nathaniel',
    again: true,
    upto: 4,
    asks: ["[casually] You've been farther down than I have. [pause] You haven't met anybody that I'd know?"],
    replies: [
      { id: 'asked_not_to', good: GOOD.silence, say: 'Yes. I was asked not to say whom.', then: ["[exhales] Then he's on his feet. Had he shaved? He can't bear a looking-glass. He always went to the barber for it."] },
      { id: 'nobody', say: 'Nobody.', then: ["[pause] No. [gently] He'd have asked you to say so."] },
    ],
  },
];

const OF_FATHER: readonly Remark[] = __DEMO__ ? [] : [
  { id: 'a_razor', told: replyKey(ID, 'father', 'asked_not_to'), just: false, upto: 3, lines: ["[dryly] I've borrowed a razor from Morgan, in case anybody should come up from there."] },
  { id: 'nobody_again', told: replyKey(ID, 'father', 'nobody'), just: false, upto: 3, lines: ["[dryly] If you should meet nobody again, you might tell him that I'm eating properly."] },
];

export const PEASLEE: Asks = {
  inquiries: [
    { id: 'pale_back', say: TAKE_BACK_NOTHING, turn: 'nothing_seen', told: replyKey(ID, 'pale', 'nothing'), keeps: CONFIDED, stood: true, then: ["[quietly] I left a line for it, in my notes. [gently] Sit down. Begin with what you had for supper."] },
    // (each of the three killed him: data/bossMovesFirst.ts munoz_clasp, charles_vials, outsider_topple)
    { ...ask('horror_munoz', ASK_HORROR, "[dryly] Dr. Muñoz, past the theatre. He put out his hand, and I was brought up to take it. It doesn't let go. I'd step BACK from it. I tried going round."), first: true, alive: 'dr_munoz' },
    { ...ask('horror_charles', ASK_HORROR, "[dryly] The one in the castle cellars throws bottles, so one keeps moving. Hurt him, and he throws three, to come down where you're going. Step BACK, between them. [pause] I went on."), first: true, slain: 'dr_munoz', alive: 'charles_le_sorcier' },
    { ...ask('horror_outsider', ASK_HORROR, "[slowly] The one in the crypt sways. I thought that it felt faint, and stepped in to catch it. Move as it comes DOWN. Go any sooner, and it turns with you."), first: true, slain: ['dr_munoz', 'charles_le_sorcier'], alive: 'the_outsider' },
    {
      ...ask(
        'sky', ASK_SKY,
        "[slowly] Our house in Crane Street, with the lamp lit upstairs. I used to stand across the road, to see who'd come to the window.",
        "[uneasily] When I looked down, I'd written in the margin. It's my hand. [pause] It isn't my opinion.",
      ),
      claimed: true,
    },
    { ...ask('song', ASK_SONG, "[dryly] I've put that to everybody on the grounds. They all say no. [pause] [slowly] And then every one of them has asked me what the words were."), claimed: true },
    {
      ...ask(
        'breakfast', 'What made you a psychologist?',
        "[dryly] Breakfast. [pause] I was eight, and somebody came down to it with my father's face on. It was five years before he did.",
        "[slowly] He watched how I held my spoon. If I laughed, he laughed, a moment after. [quietly] I said good night to him every night that we were in that house. In case my father could hear.",
      ),
      again: true, // (not to somebody he has only just met: as with his mother)
    },
    ask('tall_man', 'What did the tall man want of you all?', "[slowly] The time. He asked every one of us, and we all looked, and told him. [low voice] He wears a watch chain. There isn't a watch on it."),
    ask('reading', 'What are you reading?', "[dryly] The same page. They say that in a dream one can't read a line twice and find it the same. [pause] I've read this one a good many times. It hasn't moved a comma."),
  ],

  questions: [
    {
      id: 'pale', claimed: true, again: true, untold: [deedKey('nothing_seen'), CONFIDED],
      asks: ["[quietly] One moment. You're looking at me as if you couldn't quite place me. Did you see something, out there?"],
      replies: [
        { id: 'nothing', say: 'Nothing worth your worrying over.', deed: 'nothing_seen', then: ["[relieved] Good. Then I'll leave off staring. It's a habit of the profession."] },
        {
          id: 'told', good: GOOD.silence, say: 'I saw something. I have lost the time between.', keeps: CONFIDED, stood: true,
          then: [
            "[quietly] Sit down. Tell me what you had for supper, the night you lay down. Leave nothing out.",
            seen('I tell him about the soup, and the bad coffee. He listens as if it mattered a great deal.'),
            "[gently] Yes. That's the one Armitage sent.",
          ],
        },
      ],
    },
    ...FATHER,
  ],

  remarks: [
    ...OF_FATHER,
    { id: 'both_sides', from: 2, upto: 3, lines: ["[slowly] You looked that lamp over, both sides, before you took hold of it. [pause] I'm sorry. I used to see it done with a spoon."] },
    { id: 'same_words', from: 3, upto: 4, told: TOLD_HIM, just: false, lines: ["[casually] What was it you said you'd had for supper?", seen('I tell him. The soup, and the bad coffee.'), "[pleasantly] Yes. [pause] In those very words."] },
    { id: 'a_cough', from: 3, upto: 4, untold: TOLD_HIM, lines: ["[casually] Has Armitage still got that cough?", seen('I say that I suppose he has. He looks at me a little longer than the answer is worth.'), "[pleasantly] Yes. I expect so."] },
    { id: 'practice', from: 4, upto: 4, lines: ["[gently] Sit down, if you like. I've had practice."] },
    { id: 'good_night', from: 5, lines: ["[from farther off] I'll say good night now, if you don't mind. [pause] In case anybody can hear."] },
  ],
};
