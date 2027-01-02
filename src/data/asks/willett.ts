/**
 * Dr. Marinus Willett, of "The Case of Charles Dexter Ward": the family's doctor, who delivered Charles, and in April spoke a formula at what had
 * put on Charles's face, and swept it up. He wrote to the father that the boy was mad and had escaped, to spare him. He would do both again, and he
 * sleeps badly. Only he has said the words, so only he can say what they do, as a doctor would; and he has known one person by the hand and by the
 * marks on the skin, so he looks at the investigator's. Charles himself and Mrs. Curwen are in placePeople/ward.ts and eliza.ts. Data only.
 */

import { GOOD } from '../outside';
import { askedKey, replyKey, turnedKey } from '../outsideKeys';
import { seen } from '../speech';
import { ask, at } from '../topics';
import { ASK_HORROR, ASK_SKY } from './common';
import type { Asks } from './types';

const [ID, CURWEN, LIE] = ['willett', 'joseph_curwen', 'no_word_of_it'];
const [NOTHING, DUST] = [replyKey(ID, 'grave', 'nothing'), replyKey(ID, 'grave', 'a_grave')];

export const WILLETT: Asks = {
  inquiries: [
    {
      id: 'grave_back', say: 'Curwen did say something, at the last.', turn: LIE, told: NOTHING, stood: true,
      then: [
        "[quietly] I thought that he might have. I told one very like it to Theodore Ward, and I know how one stands while one's telling it.",
        seen('I tell him: that he was dust before I was born.'),
        '[slowly] Then it was only HIM in there. [pause] Thank you.',
      ],
    },
    // (data/bossMovesMiddle.ts: curwen_invocation, a chant that takes the mind while it lasts, and he can be struck when it ends; only in his last fifth, data/entities/named.ts. The prayer and Mr. Eliot are what the doctor held on to in the dark, in the tale)
    { ...ask('horror', ASK_HORROR, "[quietly] When Curwen is nearly done for, he'll put back his head and chant, and it's your mind that he's after. Hold on to something. I got by on the Lord's Prayer and some Mr. Eliot. Then hit him, when he stops for breath."), first: true, alive: CURWEN },
    // (orne_thrust: "straight and far". Tried from 2.2 to 3.4 m: he turns with whoever walks aside, and a roll clears it to any side)
    ...([1, 2] as const).map((stage) => ({
      ...ask(`orne_${stage}`, 'What should I know of Simon Orne?', "[dryly] He boasts of his fencing, in the letters. He thrusts dead straight, and a good deal farther than you'd think. Don't try to walk round the point. JUMP."),
      first: true as const, alive: 'simon_orne', when: [at('correspondents', stage)],
    })),
    // (hutchinson_bolt: "Two bolts, one on the heels of the other". The second is aimed anew: whoever steps aside once and stands is hit by it, and whoever walks on is not)
    { ...ask('hutchinson', 'What should I know of Edward Hutchinson?', "[dryly] He sends everything twice. Get out of the way of the first, and KEEP going, because the second is meant for wherever you've stopped."), first: true, alive: 'edward_hutchinson', when: [at('correspondents', 3)] },
    {
      ...ask(
        'formula', 'What would the formula do to a gate?',
        "[thinking] I've wondered. It has the same name in it, both ways up, and they say that name IS the gate. It puts down what was called up. If one stood in the gate and said it, I can't tell you what became of one.",
        "[firmly] But I'll say this as a doctor. I never put anybody under without somebody by the bed, who'd notice if he didn't come round. You'd want several.",
      ),
      first: true, when: [at('curwen', 'done')],
    },
    { ...ask('which_half', 'Which way does one say it?', "[firmly] Backwards. There are two halves on the page. The one brings them up and the other puts them down. You want the one under the dragon's tail. I've marked it for you."), told: askedKey(ID, 'formula') },
    { ...ask('sky', ASK_SKY, "[quietly] I took it for a lighted window, up on the hill. I was going to remark that somebody was sitting up late. [pause] Then I saw where the hill stopped."), claimed: true },
    ask(
      'not_charles', 'How did you know that it was not Charles?',
      "[exactly] He was born with an olive mark on the hip. It was gone. There was a pit over one eye that I had never treated. [pause] And he couldn't sign a cheque. He'd got the face on, and he had never thought of the hand.",
      seen('He is looking at mine, while he says it.'),
    ),
    { ...ask('again', 'Would you do it again?', "[after a moment] Yes. [quietly] I shut my eyes, for the end of it. I'd known that face since it was an hour old. I would try to keep them open."), when: [at('curwen', 'done')] },
    { ...ask('carter', 'Do you know Randolph Carter?', "[amused] Very well. He drew me a sign once, on the back of a menu, and told me what it means to people asleep. It quite put me off the fish. I've seen it since, cut over a door, under Pawtuxet."), met: 'carter' },
    ask('charles', 'What was he like, as a boy?', "[warmly] I had his tonsils out when he was seven. He told me that the chair was older than the country. [ruefully] I'd been using it to stand on."),
  ],

  questions: [
    {
      id: 'grave', again: true, when: [at('curwen', 'done')],
      asks: ["[quietly] Did he say anything, at the last? I didn't let him finish, in April. [pause] He had Charles's mouth, you see. I've wondered since who it was that I interrupted."],
      replies: [
        { id: 'nothing', say: 'He had nothing to say.', deed: LIE, then: ["[after a moment] No. I don't suppose that he would. [quietly] It was good of you to tell me."] },
        // (his own last words, in data/speechBosses.ts. The design had him name a grave, and he names none: whoever was there would know better)
        { id: 'a_grave', good: GOOD.silence, say: 'He said that he was dust before I was born.', stood: true, then: ["[letting out a breath] Dust. [pause] Then it was only Curwen. There was nobody else in there with him. [unsteadily] Excuse me. I believe that I'll sit down."] },
        { id: 'finish', asking: true, say: 'Was it not you who told me not to let him finish?', then: ["[dryly] So I did. It's very sound advice. One lies awake over it afterwards."] },
      ],
    },
  ],

  remarks: [
    { id: 'not_a_name', told: NOTHING, untold: turnedKey(LIE), just: false, lines: ["[casually] Not a name, even? [pause] No. You did tell me."] },
    { id: 'six_hours', told: DUST, just: false, lines: ["[surprised] I slept, after that. Six hours. [dryly] I've been prescribing it for forty years, and I'd no idea."] },
    { id: 'the_hand', from: 2, upto: 2, lines: ["[lightly] You signed for a bromide in October, and again last week. I have the two of them side by side. [pause] I expect that you were tired."] },
    { id: 'the_knuckle', from: 3, upto: 3, lines: ["[slowly] You had a small white scar, across that knuckle. [pause] No, no. It's healed very well."] },
    { id: 'gone_south', from: 4, upto: 4, lines: ["[gently] If your people should write to me, I'll say that you've gone South for your health. [pause] I know how to put it."] },
    { id: 'the_page', from: 5, lines: ["[from farther off] I know that page by heart. I said it once to a face that I was fond of. [pause] Was there something you wanted?"] },
  ],
};
