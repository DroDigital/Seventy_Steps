/**
 * Charles Dexter Ward, by the grave without a name that is his (docs/those_who_wait/ward.md). In April Dr. Willett burned what was left of him
 * and buried the ashes, and whoever is burned can be called up. Two robed men had begun to, and lost their place: he is finished in front.
 * He has Joseph Curwen's face, and shows his forehead before anything else. What he wants is to know which windows are lit.
 */

import { ASK_KEY } from '../asks/common';
import { GOOD, WEIGHT } from '../outside';
import { heardKey, replyKey, turningKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, QUESTION] = ['ward', 'a_year_from_now', 'what_would_you_do'];
const said = (reply: string): string => replyKey(ID, QUESTION, reply);
const [READ, LEFT, FED] = [said('words'), said('stay'), said('blood')];
const HUNGRY = heardKey(ID, 'our_gate');
/** What is lit has been told him: once. */
const HANDED = heardKey(ID, 'whats_lit');
/** Eliza Tillinghast has had her answer (eliza.ts), and no longer stands where he left her. */
const ANSWERED = ['his', 'blank', 'ezra'].map((reply) => replyKey('eliza', 'the_slate', reply));

const TALE: QuestDef = {
  title: 'A Year From Now',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: "A man has been seen sitting in the Wards' corner of the North Burial Ground, close by the Curwen Vault. Dr. Willett will not go himself. I am to look at the man's forehead before I do anything else.",
    },
    {
      goal: { kind: 'visit', spots: [
        {
          id: 'the_glass', poi: 'providence_observatory', spot: [-0.6, 0], up: 1,
          press: 'Turn the glass on the town',
          seen: 'A steeple, very near. Then roofs, a dome, the river, and small panes coming on yellow, one above another, all the way up the hill. At the back of a great brick house in Prospect Street there is a lamp in the top window. It has been set close to the glass.',
        },
      ] },
      note: 'Charles Ward would like to know what is lit. He used to watch it from his own window, and he cannot ring at that house with the face he has. I am to go to the Ladd Observatory, turn its glass down on the town, and come back and tell him.',
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUESTION },
      note: 'The town is lit all the way up the hill, and there is a lamp in his window. He is waiting to hear it, by the open grave next to the Curwen Vault.',
    },
  ],
  done: 'I told Charles Ward what was lit.',
  reward: { echoes: 4500, insight: 1 },
};

export const WARD: PlacePerson = {
  id: ID,
  name: 'Charles Dexter Ward',
  title: 'Of Prospect Street',
  region: 'providence',
  at: [{ poi: 'providence_catacombs', spot: [12, -4.2], untold: READ }],
  body: { kind: 'person', look: { coat: 'tweed', hat: 'none', hair: 'grey', stoop: 0.12 }, figure: ID },
  act: { kind: 'own', heeds: true },
  hail: 'A young man by an open grave',
  light: 'lantern',
  placeSays: [
    { told: READ, line: 'The lantern is still burning. Nobody is reading the stones.' },
    { told: LEFT, line: 'Somebody is reading the stones aloud, and is pleased with them.' },
    { told: FED, line: 'Somebody is walking up and down behind the stones. He stops when you stop.' },
  ],
  quest: QUEST,
  tale: TALE,
  deeds: { red_for_ward: { weight: WEIGHT.wrong, about: ID, realm: 'providence', line: 'I gave Charles Ward my blood.' } },

  leads: [
    {
      by: 'willett',
      asks: [
        {
          id: 'our_corner',
          say: 'Is it over, then?',
          first: true,
          when: [at('curwen', 'done'), at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: 'providence_catacombs',
          then: [
            "[wearily] Curwen is. [pause] There's a man been seen in the North Burial Ground, sitting in the Wards' corner. The watchman ran. I had him describe the man to me twice.",
            "[uneasily] I buried something there in April, with a garden trowel. I told his father that there could be a stone in a year. [pause] I can't go.",
            "Look at his forehead before you do anything. If there's a pit over the right eye, you have your pistol. If there isn't, [gently] be kind to him.",
          ],
        },
        {
          id: 'our_corner_go',
          say: 'Where was this man seen?',
          when: [at('curwen', 'done'), at(QUEST, 0)],
          marks: 'providence_catacombs',
          then: ["The North Burial Ground, by the vault that won't stay shut. [quietly] The forehead first."],
        },
        {
          id: 'our_corner_met',
          say: 'There was no pit over his eye.',
          when: [at('curwen', 'done'), at(QUEST, 1)],
          then: ["[very quietly] Then it's Charles. [pause] I was the first person who ever held him. Whatever he's asked you for, please do it."],
        },
        {
          id: 'our_corner_lamp',
          say: 'There is a lamp in his window.',
          when: [at('curwen', 'done'), at(QUEST, 2)],
          then: ["[pause] That's his mother. She hasn't been told anything. [quietly] It was my advice."],
        },
      ],
      after: [
        {
          told: READ,
          lines: [
            "[quietly] Did he say anything? [pause] I've written to his father again, about the stone. He needn't wait the year.",
          ],
        },
        {
          told: LEFT,
          lines: [
            "[gruffly] I did go. I got as far as the fence. He had the watchman by the sleeve, and was showing him a headstone.",
            "I'd a speech ready. [softly] I came away again. They were getting on so well.",
          ],
        },
        {
          lines: [
            "[uneasily] Mrs. Ward sent for me. Charles was at the gate, she says, and wouldn't come in. He called up to her to put the chain on the door.",
            '[sharply] What did you GIVE him?',
          ],
        },
      ],
    },
  ],

  topics: [ // (`just`: at the same meeting, when nothing can have happened yet)
    { told: READ, lines: [seen('There is nobody here now. The lantern is still burning.')] },
    { told: [FED, HUNGRY], lines: ['[politely] Not so near, please. [pause] Is the lamp still in the window?'] },
    { just: true, told: FED, lines: ["[eagerly] By Olney Street, I think. One comes on the house from the back."] },
    {
      told: FED,
      keeps: HUNGRY,
      lines: [
        '[carefully] I got as far as our gate. I could hear her on the stairs, and it made me hungry.',
        '[very quietly] So I came back here. [pause] Would you stand a little farther off?',
      ],
    },
    { just: true, told: LEFT, lines: ["[pleased] Do look. This one has wings on it. [pause] It's very like my aunt."] },
    { told: LEFT, lines: ["[eagerly] You did come. What's lit?", seen('I tell him. He shuts his eyes to hear it better.')] },
    { when: [at(QUEST, 1)], lines: ["[hopefully] The Ladd Observatory. You'll have to tip the glass down. People will keep pointing it at the sky."] },
    { when: [at(QUEST, 2)], told: HANDED, lines: ["[politely] I haven't gone anywhere."] },
    {
      when: [at(QUEST, 2)],
      keeps: HANDED,
      lines: [
        seen('I tell him: the steeple, the river, the panes coming on up the hill. He has the name of every street before I come to it. Then I tell him about the lamp.'),
        "[very quietly] At the top? At the back? [pause] That's Mother. I never could remember my key.",
      ],
    },
    ...asks(QUEST, [
      '[quickly] I know who I look like. [pause] Here.',
      seen('He pushes the hair up off his forehead, and holds it there. There is nothing on it but a little dust.'),
      "[relieved] Thank you. The watchman didn't stop to look. [politely] Charles Ward. The open one is mine.",
      "[apologetic] I'm only finished in front. The gentlemen who were doing it lost their place.",
      '[shyly] Might I ask you something? I had the top room at the back, in Prospect Street. You could see the whole town light up, a window at a time.',
      "I can't very well ring the bell. [pause] Not with this on.",
      "There's a big glass at the Ladd Observatory, and nobody using it. [hopefully] Would you turn it on the town, and come and tell me what's lit?",
    ]),
  ],

  asks: {
    inquiries: [
      { ...ask('he_is_down', 'Joseph Curwen is down.', '[slowly] Oh. Good. [pause] He was so cold, the night I got him up. I lent him my dressing gown. [quietly] I was so PLEASED.'), slain: 'joseph_curwen', first: true as const },
      {
        ...ask(
          'silver_key', ASK_KEY,
          "[shyly] There's a clavicle in one of Curwen's letters. It only means a little key. It wasn't for a lock. It was for fetching somebody, and I'm afraid that was me. [pause] But he does say how it's done. One says the verse, and one says it three times.",
        ),
        first: true as const, met: 'kuranes', keeps: turningKey(ID),
      },
      { ...ask('spoons', 'What does Curwen not like?', "[promptly] Silver. He sold our spoons, and wore gloves to do it. And he can't bear to be interrupted."), alive: 'joseph_curwen', met: 'willett' },
      ask('the_face', 'How did you come by that face?', '[ruefully] It was on a wall in Olney Court, under the paint. I had it cleaned, and there I was. Father bought it for me. Mother said to burn it.'),
      { ...ask(
        'the_lady', 'Did you call up anybody else?',
        "[ashamed] One lady. I only wanted to know what colour the parlour was. She asked me whether her husband was dead, and I said I'd look it up.",
        "She's out at Pawtuxet still, where the salt stops. [quietly] She won't go in. She was never invited, she says.",
      ), met: 'willett', untold: [FED, READ, ...ANSWERED] },
      ask('walks', 'Where did you like to walk?', "[lighting up] Oh, down Jenckes Street. Sideways, it's that steep. Then home by Benefit Street with a crick in my neck. It was the fanlights. I was late for dinner for ten years."),
    ].map((q) => ({ untold: [FED, READ], ...q })),
    questions: [
      {
        id: QUESTION,
        when: [at(QUEST, 2)],
        asks: [
          "[pause] I can't go home, can I. There are words that put one back. It's like being sent up to bed.",
          "[uneasily] They had a bottle with them, for the rest of me. It has to be red. I've seen what one gets like on it. [pause] I poured it out on the grass. What would YOU do?",
        ],
        leave: 'I will come back and tell you.',
        replies: [
          {
            id: 'blood',
            say: 'She has a lamp lit for you. You can have my blood.',
            deed: 'red_for_ward',
            then: [
              seen('He looks at my hand for a long time before he takes it.'),
              "[sharp breath] Oh. [pause] It's COLD out here. I couldn't tell.",
              "[eagerly] I'll go now, while it's lit. Thank you. I can feel my SHOES.",
            ],
          },
          {
            id: 'words',
            good: GOOD.wrong,
            say: 'Write them out for me. I will read them to you.',
            page: {
              title: 'A Leaf from Charles Ward',
              text: ["OGTHROD AI'F", "GEB'L EE'H", 'YOG-SOTHOTH', "'NGAH'NG AI'Y", 'ZHRO', "Slowly, please. Nobody gets the fourth line right the first time, and it doesn't matter. Thank you for going to look. C. D. W."],
            },
            then: [
              "[relieved] Would you? [pause] I'll face the town while you do it.",
              seen('I read it slowly. He is saying the names of the streets.'),
              "[sleepily] That's Benefit Street. [pause] They're all coming on.",
              seen('Then I can see the lantern through him, and then only the lantern. There is some bluish dust on the grass, and a library book, a year overdue. I fill in the grave.'),
            ],
          },
          {
            id: 'stay',
            good: GOOD.silence,
            say: 'Stay here. I will come by and tell you what is lit.',
            then: [
              "[surprised] Would you really? [warmly] Then I'd like to. There's a Tillinghast by the wall I haven't read properly.",
              "[shyly] It doesn't get any warmer, I find. I don't mind.",
            ],
          },
        ],
      },
    ],
  },

  mutters: [
    '[reading aloud] Here lyeth the body. [delighted] Oh, that IS a good H.',
    "[calling softly] Please don't shoot. It isn't him.",
    seen('He is reading the headstones by the lantern, with his hand flat on each.'),
  ],
  hush: { told: FED },
  design: {
    voice: "An American man of twenty-six from an old, well-to-do New England city family, in 1928. Light, clear tenor, educated, with soft half-dropped r's. Shy and apologetic, polite to everybody, suddenly quick and warm when something delights him, trailing off when he is ashamed. A little thin and dry, as if short of air. Close to the microphone, very little room. Natural and restrained, never theatrical.",
    sample: "I know who I look like. Here. Thank you. The watchman didn't stop to look. Oh, down Jenckes Street. Sideways, it's that steep. Then home by Benefit Street with a crick in my neck. It was the fanlights. I was late for every dinner for ten years.",
  },
};
