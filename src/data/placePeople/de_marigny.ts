/**
 * Etienne-Laurent de Marigny, of "Through the Gates of the Silver Key" (docs/those_who_wait/de_marigny.md): Randolph Carter's friend from the
 * Legion, "slim, dark, handsome, moustached, and still young", who at the tale's end "often sits listening with vague sensations to the abnormal
 * rhythm of that hieroglyphed, coffin-shaped clock". He sat down to it at home, and is sitting there still. The parchment that Carter left behind
 * has come to him, and he cannot read it: three rubbings of the same letters give him one line. Then he asks whose it is to be. None of the three
 * answers is a deed, and none of them has a say in how the dream ends: the key and the nine turnings are all that the gate asks for.
 */

import { ASK_HORROR, ASK_KEY, ASK_SONG } from '../asks/common';
import { GOOD } from '../outside';
import { askedKey, heardKey, replyKey, turningKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, QUESTION] = ['de_marigny', 'letters_that_hang', 'the_parchment'];
const [CLOCK, ARCH, SPIRES, ROAD] = ['beyond_coffin_clock', 'beyond_titan_arch', 'beyond_kythanil_spires', 'beyond_marchers'];
const [CARTERS, KEPT, INSIDE] = [replyKey(ID, QUESTION, 'to_carter'), replyKey(ID, QUESTION, 'keep_it'), replyKey(ID, QUESTION, 'the_clock')];
/** What the three rubbings say has been read out: once. */
const HANDED = heardKey(ID, 'one_line');

const TALE: QuestDef = {
  title: 'Letters That Hang',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'Randolph Carter has a friend in this country, Etienne de Marigny, who was in the Legion with him. He will be sitting by his clock, which has four hands. Carter would rather that I did not say how he looks.',
    },
    {
      goal: {
        kind: 'visit',
        spots: [
          {
            id: 'arch', poi: ARCH, spot: [3.4, 9.6], up: 1.2,
            press: 'Take a rubbing',
            seen: 'High over me a stone hand is reaching for something. Down here on the pier there is one short word, and its letters hang from a bar. They come up white in the black wax.',
          },
          {
            id: 'spires', poi: SPIRES, spot: [14.6, 5], up: 1.2,
            press: 'Take a rubbing',
            seen: 'It is cut into the tower beside the door, where we should put the number of a house. One short word, hanging from its bar, and worn shallow by a great many sleeves.',
          },
          {
            id: 'signboard', poi: ROAD, spot: [6.4, -5.6], up: 1.4,
            press: 'Take a rubbing',
            seen: 'The word on the signboard is painted, coat over coat, so thick that the wax takes it. The last coat is still wet. All the footprints go the way it points.',
          },
        ],
      },
      note: "De Marigny has the parchment that Carter left behind, and cannot read it. Its letters hang down from a bar. He wants rubbings of three words that are written so: at the Titan Arch, at the Spires of Kythanil, and on the signboard by the Marchers' Road.",
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUESTION },
      note: 'I have the three rubbings, and wax up to the elbows. De Marigny is waiting for them beside his clock.',
    },
  ],
  done: "One line of the parchment has been read. De Marigny asked me what should become of it, and I told him.",
  reward: { echoes: 14000, insight: 1 },
};

export const DE_MARIGNY: PlacePerson = {
  id: ID,
  name: 'Etienne-Laurent de Marigny',
  title: 'Of New Orleans',
  region: 'beyond',
  at: [{ poi: CLOCK, spot: [16.5, 6], face: 205 }],
  body: { kind: 'person', look: { coat: 'black', hat: 'none', hair: 'dark' }, figure: 'de_marigny' },
  act: { kind: 'own', heeds: true },
  hail: 'A gentleman listening to a clock',
  placeSays: [
    { told: INSIDE, line: 'The small door in the foot of the clock is shut. It is striking, and it does not leave off at twelve.' },
  ],
  quest: QUEST,
  tale: TALE,

  leads: [
    {
      by: 'carter',
      asks: [
        {
          id: 'a_friend',
          say: 'Have you a friend anywhere near?',
          first: true,
          when: [at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: CLOCK,
          then: [
            "[quietly] Etienne de Marigny. We were in the Legion together. He has the key to my house. [pause] I can hear his clock from here. It has four hands, and he'll be sitting by it.",
            "[wryly] He'd be glad of a visit. [pause] I'd rather you didn't tell him how I look.",
          ],
        },
        {
          id: 'a_friend_go',
          say: 'How shall I know his clock?',
          when: [at(QUEST, 0)],
          marks: CLOCK,
          then: ["[dryly] It's as tall as a steeple. It stood in a niche, in New Orleans."],
        },
        ...([1, 2] as const).map((stage) => ({
          id: `a_friend_met_${stage}`,
          say: 'I have found your friend, by his clock.',
          when: [at(QUEST, stage)],
          then: ["[warmly] In evening clothes, I suppose. [pause] I've seen him put on a tie to be shelled."],
        })),
      ],
      after: [
        {
          told: CARTERS,
          lines: [
            seen('I give him the parchment. For some time he holds it upside down.'),
            "[quietly] He buttoned it into your coat himself, didn't he? He used to do up mine. [pause] One line. [dryly] And I took it for the wrapping.",
          ],
        },
        { told: KEPT, lines: ["[dryly] Etienne has it? Then it's in a box, and the box is in a cabinet, and nobody's allowed to dust. [pause] I needn't have worried."] },
        { told: INSIDE, lines: ["[slowly] In the clock? [pause] Then it has gone wherever that goes. [dryly] I may run across it."] },
      ],
    },
  ],

  topics: [
    { told: CARTERS, lines: ["[warmly] If you're going by the Threshold, don't say that I asked. [pause] But have a good look at him, would you?"] },
    { told: KEPT, lines: ["[softly] I haven't opened the box. [pause] I do know how the second line begins."] },
    { just: true, told: INSIDE, lines: ["[listening] It has missed a beat. [pause] There. Now it's going on."] },
    { told: INSIDE, lines: ["[in a low voice] It struck, after you'd gone. It has never done that. [pause] I counted forty-one."] },
    { when: [at(QUEST, 2)], told: HANDED, lines: ["[softly] As one went. [pause] I can't get it out of my head."] },
    {
      when: [at(QUEST, 2)],
      keeps: HANDED,
      lines: [
        seen('He lays the three sheets on his knee, about the parchment, and forgets to beat time.'),
        "[eagerly] It's one word, and it changes its ending. On the spires it says HERE. On the signboard, GO. And on the arch, under that hand: COME BACK.",
        "[slowly] Then this first line is... [pause] 'To come back as one went.' There are forty more. [quietly] And he left it in the car.",
      ],
    },
    { when: [at(QUEST, 1)], lines: ["[beating time] The arch, the spires, the signboard. [sighs] There. It has got away from me again."] },
    ...asks(QUEST, [
      seen('He lifts one hand, and goes on listening. The other is beating time on the arm of his chair. It loses the place, and stops.'),
      "[pleasantly] Forgive me. I had it for nearly a minute. [pause] Etienne de Marigny, of New Orleans. This is my clock.",
      "[softly] I sat down at home to listen to it, and I believe that I'm sitting there still. Twice I've tried to get up. Then I'm in my own room, and my cigarette has gone out.",
      "[earnestly] A friend of mine went off without his parchment, and it has come to me. The letters hang from a bar, like washing. I can't read a word.",
      "[quickly] There are words in this country that hang like that. On the great arch, on the spires, and on a signboard by the road. Would you take me a rubbing of each? I have the wax here.",
    ]),
  ],

  asks: {
    inquiries: [
      {
        id: 'silver_key', say: ASK_KEY, first: true, met: 'kuranes', helped: true, keeps: turningKey(ID),
        then: [
          '[warmly] Carter sent me a photograph of it. Its arabesques were not letters, and I could make nothing of them. [pause] But hear this clock. It keeps no time that we have. I believe the turning goes to that. Listen a moment, and you will have it.',
        ],
      },
      // (data/bossMovesLast.ts: umr_arch, "The beam sweeps from its right. Roll through it toward where it began"; umr_step is Carter's to tell)
      { ...ask('horror', ASK_HORROR, "[lowering his voice] The Guide. I've a page on him, by a man who stood there. A light comes out of his sphere, and swings across from his right hand. [pause] Don't run ahead of it. ROLL through, to where it began."), first: true, alive: 'umr_at_tawil' },
      ask('legion', 'What was Carter like, in the Legion?', "[amused] He marched very well, and he was never there. [pause] [softly] I took him down under Bayonne, on a furlough, to see something. He took his cap off to it."),
      ask('the_clock', 'Who made your clock?', "[warmly] It came in a crate, from a man who had been to Yian-Ho. Nobody else ever has, so I've had nobody to ask. [pause] There's a small door in the foot of it. I lose things in there."),
      { ...ask('song', ASK_SONG, "[listening] I had it from the clock. [pause] It has never kept time, in all the years that I've had it. [softly] Hear it now.", seen('Long and short, long and short, and the seventh held.')), claimed: true },
    ],
    questions: [
      {
        id: 'how_he_looks',
        when: [at(QUEST, 1)],
        met: 'carter',
        asks: ["[after a while] I heard him laugh once, up at the Threshold. [pause] You'll have come by there. How does he look?"],
        leave: 'I must be going.',
        replies: [
          { id: 'tired', good: GOOD.silence, say: 'Tired. He talks as if there were somebody with him.', then: ['[quietly] He always did, a little. [pause] Thank you.'] }, // (so before Zkauba has fallen, and after: "I keep leaving him room", asks/carter.ts)
          { id: 'told_not_to', say: 'He asked me not to tell you.', told: askedKey('carter', 'a_friend'), then: ['[laughing softly] He would. [pause] Then he looks dreadful.'] },
          { id: 'well', say: 'He looks well.', then: ["[politely] You're kind. [pause] That's what one says to the family."] },
        ],
      },
      {
        id: QUESTION,
        when: [at(QUEST, 2)],
        asks: ["[softly] I took it for a curiosity. It's a thing that he is short of. [pause] And I can't get up, and bring it to him. What shall I do with it?"],
        leave: 'I should like to think about that.',
        replies: [
          {
            id: 'to_carter',
            say: 'It is his. I will take it to him.',
            then: [
              seen('He folds it along the old folds, puts it inside my coat, and does up the buttons himself, to the top.'),
              "[warmly] Tell him that I've read one line. [pause] He'll be unbearable about the other forty.",
            ],
          },
          {
            id: 'keep_it',
            say: 'Keep it, and do not read any further.',
            then: [
              "[quietly] No. [pause] I would have, you know. I'd have sat here and gone on.",
              seen('He lays it in a carved box beside his chair, and shuts the lid. There is a smell of old, sweet wood.'),
              '[softly] And if somebody comes to the house who can read it? [pause] I should have to ask him in.',
            ],
          },
          {
            id: 'the_clock',
            say: 'Put it in the clock.',
            then: [
              "[after a while] I've put an umbrella in there, and a very good pair of gloves. [pause] I never saw them again.",
              seen('There is a small door in the foot of the clock. I set the parchment inside, and shut it, and open it again. There is nothing in there but the works.'),
              '[softly] Then nobody can come and ask me for it.',
            ],
          },
        ],
      },
    ],
  },

  mutters: [
    "[beating time] One, and two, and... [pause] no. There's a five in it.",
    "[softly] Don't get up. [pause] If I get up, I'm at home.",
    '[pleasantly] Do come nearer. Only not on the beat.',
    seen('He holds up one finger to a small clock on his left, as one does to somebody who talks in a concert.'),
  ],
  design: {
    voice: 'A gentleman of New Orleans, about thirty-five, in 1928. A light, warm, dark-coloured baritone, soft and unhurried, with the ease of an old French-speaking family of the South: an educated American voice, a trace of French in the r and in the melody, never a stage Frenchman. Learned, amused, attentive; he lowers his voice where others raise it, and breaks off to listen. An evening voice in a quiet room. Every word clear. Perfect audio quality, a close and dry studio recording.',
    sample: "Forgive me. I had it for nearly a minute. This is my clock. I sat down at home to listen to it, and I believe that I'm sitting there still. Twice I've tried to get up. Do come nearer. Only not on the beat.",
  },
};
