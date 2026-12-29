/**
 * Pth'thya-l'yi, who was Captain Obed Marsh's second wife for thirty-two years, off Zadok's old slip with her arms folded on its last plank, as
 * one leans on a garden wall (docs/those_who_wait/pth_thya.md). One of hers came to Innsmouth on the motor-bus, saw everybody, and climbed out
 * of a window. She would like to call on him, and nobody thought to ask his name. His name is never told here either: the tale keeps it back.
 */

import { GOOD } from '../outside';
import { gaveKey, heardKey, keptKey, laidKey, lostKey, replyKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, QUESTION, LEAF, SLIP] = ['pth_thya', 'the_second_wife', 'a_name', 'hotel_leaf', 'innsmouth_slip'];
const said = (reply: string): string => replyKey(ID, QUESTION, reply);
const [GIVEN, TORN] = [said('leaf'), said('torn')];
const CALLED = heardKey(ID, 'called_on_him');

const TALE: QuestDef = {
  title: "The Captain's Second Wife",
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'Captain Obed Marsh took a second wife in 1846, and nobody in Innsmouth ever saw her. Zadok Allen has. She puts her head up off his old slip, nights, with a crown on, and he would like somebody to go and ask her what she wants.',
    },
    {
      goal: { kind: 'fetch', thing: LEAF },
      note: "She was Mrs. Marsh for thirty-two years. One of her family came to Innsmouth on the motor-bus, in July of 1927, and ran away in the night. Nobody had asked him his name. But he signed the book at the Gilman House, and she would like the leaf.",
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUESTION },
      note: "I have the leaf, with his name on it, and Toledo, Ohio. He left by the window. She is waiting off Zadok's slip to hear who he is, and says that she would only like to call on him.",
    },
  ],
  done: 'She asked me who had signed the book at the Gilman House.',
  reward: { echoes: 9000, insight: 1 },
};

export const PTH_THYA: PlacePerson = {
  id: ID,
  name: "Pth'thya-l'yi",
  title: 'The Second Mrs. Obed Marsh',
  region: 'innsmouth',
  at: [{ poi: SLIP, spot: [-1.2, -3.2], face: 0.3, up: -0.9, untold: TORN }],
  body: { kind: 'creature', of: 'deep_one', scale: 1.25 },
  act: { kind: 'own', heeds: true, calm: true },
  bulk: { radius: 0.5, height: 2.2, aim: 1.8 },
  hail: 'A crown on the water',
  light: 'own',
  placeSays: [
    { told: TORN, line: 'The water lies black off the end of the slip. Nobody has her arms on the last plank.' },
    { told: GIVEN, line: 'A hornpipe is being hummed, close in, under the water.' },
  ],
  quest: QUEST,
  tale: TALE,
  things: {
    [LEAF]: { poi: 'innsmouth_gilman', name: 'A Leaf from the Hotel Book', found: 'July 15, 1927. One name, in a neat young hand, and Toledo, Ohio. The clerk has added: Room 428, paid. Left by the window. Curtains owing.' },
  },

  leads: [
    {
      by: 'zadok',
      asks: [
        {
          id: 'second_wife',
          say: 'What do you keep looking at, out there?',
          first: true,
          when: [at('zadok', 'done'), at('still_in_his_clothes', 'done'), at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: SLIP,
          then: [
            "[low] Cap'n Obed took a second wife in 'forty-six, that nobody in this town ever seen. [whispers] I seen her. She puts her head up off my old slip, nights, with a crown on.",
            "She ain't never hurt me. I hollered at her once, and she went off like I'd slapped her face. [grudgingly] I'd as soon somebody asked her what she wants.",
          ],
        },
        {
          id: 'second_wife_go',
          say: 'Where is this slip of yours?',
          when: [at('zadok', 'done'), at(QUEST, 0)],
          marks: SLIP,
          then: ["Along the shore, past the last house, where the boards go down under the weed. My keg's still there. [low] Don't holler. She don't care for it."],
        },
        {
          id: 'second_wife_met',
          say: 'I have spoken with her.',
          when: [at('zadok', 'done'), at(QUEST, 1)],
          then: ["[eagerly] What'd she say? [pause] Did she say anything about ME?"],
        },
        {
          id: 'second_wife_leaf',
          say: 'She wants to know who signed the hotel book.',
          when: [at('zadok', 'done'), at(QUEST, 2)],
          then: ["[quietly] That young feller. He bought me a quart of whiskey, and he set and listened. [pause] I told him to run, and he run. I'd leave it at that."],
        },
      ],
      after: [
        { told: TORN, lines: ["[low] She's gone from my slip. I set there a whole night with the bottle, and never a ripple. [pause] I'd got used to her."] },
        { lines: ["[uneasily] She's hummin' a hornpipe, off my slip, nights. [pause] I never heard her so pleased, and I don't like it."] },
      ],
    },
  ],

  topics: [ // (`just`: at the same meeting, before she can have called on anybody)
    { told: TORN, lines: ['[graciously] Good night. Do keep your feet dry. I believe that your people take cold.'] },
    { told: [GIVEN, CALLED], lines: ['[contentedly] He has asked to see the garden.'] },
    { just: true, told: GIVEN, lines: ['[considering] The smaller crown, I think. One does not want to alarm him.'] },
    { told: GIVEN, keeps: CALLED, lines: ["[pleased] I called on him. He was asleep, and he screamed the house down. [fondly] Those are the Captain's lungs."] },
    { when: [at(QUEST, 1)], lines: ["[confidingly] The book is on the night clerk's desk. He is a Gilman. They never had any neck."] },
    { when: [at(QUEST, 2)], lines: ['[eagerly] You have been in the Gilman House. I can smell the carpet.'] },
    ...asks(QUEST, [
      seen('A crown comes up out of the black water, very tall, pale gold, and then what wears it. It folds two long arms on the last plank of the slip, as one leans on a garden wall.'),
      '[graciously] Good evening. You may sit on the keg. The last person to sit there SHRIEKED at me, and I had only put my head up to be civil.',
      "[grandly] Pth'thya-l'yi. Captain Marsh practised it for a year, with his pipe out, and then he called me Polly.",
      'I kept his house on Washington Street for thirty-two years, with the shutters closed. [lightly] I am eighty thousand years old. I have been eighty thousand for some time.',
      "One of mine was in this town, nine hundred tides ago. He came on a motor-bus, with the Captain's eyes in his head, looked at everybody, and climbed out of a window. [reproachfully] Nobody had asked his name.",
      'He slept at the Gilman House, and they keep a book. [graciously] You might bring me the leaf that he signed.',
    ]),
  ],

  asks: {
    inquiries: [
      ask('captain', 'Were you fond of the Captain?', '[considering] He wished for fish, and we wished for a house in town. It was very suitable. [softly] He used to read me the shipping news.'),
      ask('garden', 'What is it like, where you live?', "[grandly] Terraces. The light is excellent. [crossly] Your people dropped torpedoes in my garden last winter, when the corals had only just taken."),
      { ...ask('in_his_hat', 'Has Barnabas Marsh come down to you?', '[fondly] In his HAT. [pause] Nobody has liked to say anything.'), told: [laidKey('marsh_note', 'home'), heardKey('barnabas', 'farewell')] },
      { ...ask('hydra', 'Do you know Mother Hydra?', '[coolly] Socially. She gives dinners. One goes once.'), alive: 'mother_hydra' },
      ask('rise', 'Will your people rise against us?', '[vaguely] Oh, one of these days. [pause] I forget who was to remind us.'),
      ask('stones', 'Is there anything you are afraid of?', '[stiffly] Stones with a certain sign on them. You have been sitting down beside one. [politely] Would you stand a little farther along?'),
    ],
    questions: [
      {
        id: QUESTION,
        when: [at(QUEST, 2)],
        asks: ['[graciously] I should only like to call on him. Was there a name?'],
        leave: 'I should like to think about it.',
        replies: [
          {
            id: 'leaf',
            say: 'Here it is. He wrote it himself.',
            then: [
              seen('She holds it off at the end of one long arm, and then, when that does not serve, at the end of the other.'),
              "[reading] Toledo. [puzzled] Is that DEEP? [fondly] He makes his T like the Captain's.",
              '[briskly] I shall call at night, and only for a little, at first. There was some unpleasantness about the torpedoes. He shall weed the garden for it, and it will never be mentioned again.',
            ],
          },
          {
            id: 'torn',
            good: GOOD.silence,
            say: 'The page was torn out.',
            then: [
              '[amused] Was it? There is a corner of it sticking out of your coat.',
              '[warmly] No, keep it. The Captain had just that face on when he told me that the shutters were for the sun.',
              'He will find his own way down. They do. [lightly] I can wait for one young man to finish his schooling.',
            ],
          },
        ],
      },
    ],
    remarks: [ // (of Zadok Allen, whom she could see from here; docs/IN_YOUR_CARE.md 4.3)
      ...[lostKey('zadok'), gaveKey('zadok')].map((how, i) => ({ id: `old_allen_${i}`, told: how, just: false, lines: ['[a little put out] They have sent old Allen down to us, in his boots, and nobody had said a word to ME. [pause] I had got used to him on that keg.'] })),
      { id: 'old_allen_asleep', told: keptKey('zadok'), just: false, lines: ['[curiously] Old Allen was ASLEEP, on the wharf, with his mouth open. [fondly] I went by twice, to look.'] },
    ],
  },

  mutters: ['[graciously] You may come as far as the keg.', '[to herself] They have let the Waite house go.', seen('She looks along the houses of the town, one after another, as one does in a street where one used to live.')],
  design: {
    voice: 'An immensely old great lady of the sea, not human, who learned her English from a Yankee sea-captain in 1846. Deep croaking contralto with a wet, resonant chest and a faint bay in the long vowels, yet every word finished and gracious, like a dowager receiving callers. Dry, grand, amused, never in a hurry, never menacing, never sad. Old New England vowels. Close to the microphone, in the open air by the water.',
    sample: 'Good evening. You may sit on the keg. The last person to sit there shrieked at me, and I had only put my head up to be civil. I am eighty thousand years old. I have been eighty thousand for some time.',
  },
};
