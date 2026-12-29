/**
 * The gentleman in cylinder B-67, of The Whisperer in Darkness (docs/those_who_wait/b67.md): a brain in a shining tin with a machine to see by, one
 * to hear by and one to speak by, in the Vault of Cylinders on Yuggoth. He has been to thirty-seven celestial bodies and is as pleasant as a man on
 * a cruise. He invites one to come along: an hour in a cylinder of one's own, which stands ready at the Roost (his one deed), or not, or Mr. Akeley
 * is let off instead. Whichever it was, he then asks for something himself: he would like, once, to be taken somewhere by somebody who walks.
 *
 * His is a travelling cylinder: it does not open with the others when Rhan-Tegoth falls. That he is carried to the sign at the rivers of pitch is
 * a quest of its own (docs/IN_YOUR_CARE.md 4.6: careFolk/, `cares: 'b67'`). Until that is hung in at `some_way`, below, they put him off, as they have
 * since 1902, and what he and Akeley say is as true.
 */

import { ASK_HORROR } from '../asks/common';
import { GOOD, WEIGHT } from '../outside';
import { gaveKey, heardKey, keptKey, lostKey, replyKey, turnedKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, QUESTION, ROAD] = ['b67', 'all_painless', 'an_hour', 'some_way'];
const [VAULT, ROOST, HALL] = ['yuggoth_cylinder_vault', 'yuggoth_roost', 'rhan_tegoth'];
const [HOUR, WALKS, STRUCK] = [replyKey(ID, QUESTION, 'hour'), replyKey(ID, QUESTION, 'on_foot'), replyKey(ID, QUESTION, 'strike_out')];
const OFFERED = replyKey(ID, ROAD, 'carry');
/** What stands at the Roost has been told him: once. */
const HANDED = heardKey(ID, 'polished');

const TALE: QuestDef = {
  title: 'All Transitions Are Painless',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'There is a gentleman in the Vault of Cylinders whom Henry Akeley can talk to. It says B-67 on his label. He has been told that his body is resting. I am to call on him.',
    },
    {
      goal: {
        kind: 'visit',
        spots: [
          {
            id: 'put_by', poi: ROOST, spot: [6.9, -1.2], up: 0.6,
            press: 'Look into the cylinder',
            seen: 'It stands apart from the rest, with its lid off. Inside it is polished like a spoon, and a little warm. The label is on already, and the paste is wet. It has my name on it.',
          },
        ],
      },
      note: "The gentleman in B-67 goes out again on Thursday, and hopes most heartily that I will come. A cylinder has been put by for me at the Winged Ones' Roost. I am to look it over.",
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUESTION },
      note: 'I have seen the cylinder with my name on it. The gentleman in B-67 is waiting to hear what I think of it, in the Vault of Cylinders.',
    },
  ],
  done: 'The gentleman in B-67 has had my answer. He was very nice about it.',
  reward: { echoes: 9800, insight: 1 },
};

/** The same introduction, but for the room: the cylinders on the racks are shut, or they stand open. */
const meets = (room: string): readonly string[] => [
  seen('Two glass lenses on a thin stand turn round and find me. Behind the bars of a box the valves come on, one after the other. Then there is a voice.'),
  '[evenly] Good evening. I hope I do not startle you. [pause] B-67. It is on the label.',
  room,
  '[evenly] I am off again on Thursday, and I hope most heartily that you will come. The transitions are quite painless. They are most civil, and nothing is ever cold.',
  "[evenly] They have put a cylinder by for you, at the Winged Ones' Roost. Do go and look it over. [pause] You would have to walk, I am afraid.",
];

export const B67: PlacePerson = {
  id: ID,
  name: 'The Gentleman in B-67',
  title: 'Of Thirty-Seven Celestial Bodies',
  region: 'yuggoth',
  at: [{ poi: VAULT, spot: [0.2, 0], untold: [keptKey(ID), lostKey(ID), gaveKey(ID)] }],
  body: { kind: 'none' },
  act: { kind: 'own', heeds: true, calm: true },
  hail: 'A metal cylinder, with a label',
  light: 'own',
  placeSays: [
    { told: keptKey(ID), line: 'There is a clean ring on the stand, where something stood for a long time. The lenses are gone too.' },
    { told: lostKey(ID), line: 'Two glass lenses stand on the shelf, side by side. They have turned round to see who it is.' },
    { told: gaveKey(ID), line: 'Two glass lenses stand on the shelf, side by side. They have turned round to see who it is.' },
  ],
  quest: QUEST,
  tale: TALE,
  deeds: { lent_out: { weight: WEIGHT.wrong, about: ID, realm: 'yuggoth', line: 'I let them have the use of me for an hour.' } },

  leads: [
    {
      by: 'akeley',
      asks: [
        {
          id: 'anybody',
          say: 'Is there anybody here for you to talk to?',
          when: [at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: VAULT,
          then: [
            '[flatly] There is one. B-67, by the label. He has been out thirty-seven times, and he is very good company.',
            '[flatly] He asked them about his body. They said that it is resting. He told me that as if it were good news. [pause] Then he stopped for a second and a half.',
            "[flatly] None of us can colour a word, with these. I go by how long they wait. [pause] He's in the Vault of Cylinders. Would you call on him?",
          ],
        },
        {
          id: 'anybody_go',
          say: 'Which of the cylinders is he?',
          when: [at(QUEST, 0)],
          marks: VAULT,
          then: ["[flatly] The Vault of Cylinders. [dryly] You won't have to ask. He'll have said good evening before you're through the door."],
        },
        ...([1, 2] as const).map((stage) => ({
          id: `anybody_met_${stage}`,
          say: 'He has asked me along on Thursday.',
          when: [at(QUEST, stage)],
          then: ["[flatly] He has me down for it as well. [pause] I said that I'd think it over. It's all one can say to him."],
        })),
        { ...ask('company', 'Is he good company?', "[flatly] He's telling me the thirty-seven, in their order. We are at the ninth. [pause] I find that I'd like to know how it comes out."), told: keptKey(ID) },
      ],
      after: [
        { told: HOUR, lines: ["[flatly] You came by here, while you were in there with him. I said good evening to you. [pause] You walk better when it isn't you."] },
        { told: STRUCK, lines: ["[flatly] They've read me the list for Thursday, and I'm not on it. [pause] He told them that I was shy. [long pause] Thank you."] },
        { told: WALKS, lines: ["[flatly] He tells me that you would sooner walk. [pause] He stopped for so long, after that, that I thought they had switched one of us off."] },
      ],
    },
  ],

  topics: [
    { told: keptKey(ID), lines: ['[evenly] Good evening. [long pause] Do not mind us. Mr. Akeley and I were not saying anything.'] }, // (at Akeley's side, once he has been carried there)
    { told: OFFERED, lines: ['[evenly] Good evening. [pause] You did say that you would. I have told Mr. Akeley. I have told him twice.'] },
    { told: HOUR, untold: turnedKey('lent_out'), lines: ['[evenly] Good evening. [pause] They have asked after your boots.'] },
    { told: STRUCK, lines: ['[evenly] I have sent Mr. Akeley a line, to say that there is no ill feeling. [pause] Somebody else had to hold the pen.'] },
    { when: [at(QUEST, 'done')], lines: ['[evenly] I heard you coming for quite five minutes. [pause] Gravel. It is a very good sound.'] },
    { when: [at(QUEST, 1)], lines: ['[evenly] The Roost. You will know it by the hole in the roof. That is the way out.'] },
    { when: [at(QUEST, 2)], told: HANDED, lines: ['[evenly] There is no hurry whatever. [pause] There is Thursday.'] },
    {
      when: [at(QUEST, 2)],
      keeps: HANDED,
      lines: [
        seen('I tell him that it had my name on it. The lenses nod.'),
        '[evenly] They do that part by hand. [pause] They asked me how tall you were. I said that I was no longer any judge.',
      ],
    },
    ...asks(QUEST, meets('[evenly] You must excuse the state of the room. They have all gone. Mine is a travelling cylinder, and does not open. [pause] Nobody said good night.')).map((t) => ({ ...t, slain: HALL })),
    ...asks(QUEST, meets('[evenly] We are all very comfortable here. You will have heard us hum. [pause] Did you come on foot? All that way?')),
  ],

  asks: {
    inquiries: [
      {
        id: 'name_off', say: 'I should not have lent myself. Take my name off the label.', turn: 'lent_out',
        then: [
          seen('The lenses go past me, and come back. Behind the racks somebody scrapes at a label with a claw.'),
          '[evenly] It is off. [long pause] They asked me why. I said that you were fond of walking.',
        ],
      },
      ask('where_been', 'Where have you been?', '[evenly] Thirty-seven celestial bodies, and eight of them outside the galaxy. [pause] I have not once been asked to wipe my feet.'),
      { ...ask('horror', ASK_HORROR, '[evenly] Rhan-Tegoth. We were introduced. When it stamps, a ring runs out along the floor, and one of my lens machines tried to outrun it. [pause] Go through the ring. This is the new machine.'), first: true, alive: HALL },
      ask('no_harm', 'Has it done you no harm?', '[evenly] Not in the least. When the plugs are out I drop off, and have the most vivid dreams. [pause] Of late I dream that I am going upstairs.'),
      { ...ask('of_akeley', 'What do you make of Mr. Akeley?', '[evenly] A delightful man. He has answered everything I ever asked him. [pause] I do not know one thing about him.'), met: 'akeley' },
    ],
    questions: [
      {
        id: QUESTION,
        when: [at(QUEST, 2)],
        asks: ['[evenly] You need not decide on the whole of it. Come in for an hour. They look after the rest of you in the meantime. [pause] I believe that they make some use of it.'],
        leave: 'Let me think it over.',
        replies: [
          {
            id: 'hour',
            say: 'For an hour, then. They can have the use of the rest.',
            deed: 'lent_out',
            then: [
              seen('Somebody behind me takes my hat off, very carefully.'),
              seen('Then it is black. Then there are two round windows, close together, and a purple country in them. I can hear. I cannot find my hands. We talk for some time about soup.'),
              '[evenly] There you are again. [pause] Four hours. I am afraid that they were rather taken with you.',
              seen('My hands have been folded in my lap. My boots are laced the wrong way round, and there is mud on them that I do not know.'),
            ],
          },
          {
            id: 'on_foot',
            good: GOOD.silence,
            say: 'No, thank you. I came on foot, and I will go home on foot.',
            then: [
              '[evenly] Of course. [long pause] On foot.',
              '[evenly] There was a stone in my shoe, the night they called for me. [pause] I remember that I was quite cross about it.',
            ],
          },
          {
            id: 'strike_out',
            good: GOOD.wrong,
            say: 'Strike Mr. Akeley off your list. He does not want to go.',
            alive: HALL,
            met: 'akeley',
            then: [
              '[evenly] He told me that he was thinking it over. [long pause] I took him for shy.',
              seen('The lenses go down to a card on the shelf, and stay there. Then something with a pencil reaches past me from behind, and draws a line.'),
              '[evenly] So. That is done. [pause] It will be a very small party.',
            ],
          },
        ],
      },
      { // THE ROAD BEGINS HERE (docs/IN_YOUR_CARE.md 4.6): `carry` gets `cares: ID`, and his words as the plugs come out for `then`; `OFFERED` goes then. And *Not before Thursday* becomes the leaving row, in place of *Not now*: kept as an answer it would shut the road for good
        id: ROAD,
        when: [at(QUEST, 'done')],
        asks: [
          '[evenly] I wonder whether I might ask you something. I did want to look in at Round Hill before I go. I have asked since 1902. [pause] It is always the next time.',
          '[evenly] And I should like, just once, to be taken by somebody who walks. Only as far as the sign at the rivers of pitch.',
          '[evenly] They will not be angry. [pause] They will simply want me back, and then I should be gone for rather a long time.',
        ],
        leave: 'Not now.',
        replies: [
          {
            id: 'carry',
            say: 'I will carry you. Hold on.',
            then: [
              seen('The lenses go past me, to somebody at the end of the racks with folded wings. There is a short buzzing.'),
              '[evenly] They ask whether it might be the next time. [long pause] They were very nice about it.',
              '[evenly] But you did say it. I heard you quite distinctly.',
            ],
          },
          { id: 'thursday', say: 'Not before Thursday.', then: ['[evenly] No. Quite. [long pause] On Thursday I shall be out.'] },
        ],
      },
    ],
  },

  mutters: [
    '[evenly] Do come in. There is nothing whatever to be afraid of.',
    seen('The lenses are turned away, to a gap between the racks. The sun is in it. It is no larger than the other stars.'),
    '[evenly] I make it Tuesday.',
  ],
  design: {
    voice: 'A machine that speaks for a well-bred man of about sixty: loud, metallic, flat and lifeless, every syllable of the same height and the same length, scraping a little, with a deadly precision. No breath, no warmth, no rise at a question. Under it one can tell the clubman by the words alone: courteous, sociable, at his ease. The silences are long and exact. A sound out of a box with vacuum valves and a sounding-board, near and dry, never a robot of the films, never sinister. Every word clear. Perfect audio quality, a close and dry studio recording.',
    sample: 'Good evening. I hope I do not startle you. I have been out many times, and it has not harmed me in the least. They are most civil, and nothing is ever cold. Do come in. There is nothing whatever to be afraid of.',
  },
};
