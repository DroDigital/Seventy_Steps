/**
 * Father Iwanicki of St. Stanislaus', who blessed a nickel cross for a student in the Witch House and has never been told what it did
 * (docs/those_who_wait/iwanicki.md). His English is from a book of letters for merchants. He is laying bricks, at night, in the church nobody
 * would finish, and he asks what he is to bless from now on. In the demo as in the whole game: nothing here is of another land.
 */

import { GOOD } from '../outside';
import { askedKey, BLESSED, BLESSED_FIRED, heardKey, replyKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, CROSS] = ['iwanicki', 'what_did_they_do', 'nickel_cross'];
/** Spoken with while the witch was still up there. */
const BEFORE = heardKey(ID, 'before');
/** The cross has been handed over, and how she fell has been told: once. */
const HANDED = heardKey(ID, 'handed_over');
const [BULLETS, WALL] = [replyKey(ID, 'what_to_bless', 'bullets'), replyKey(ID, 'what_to_bless', 'the_wall')];

const TALE: QuestDef = {
  title: 'What Did They Do with It',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: "There was a cross in that garret, and its chain was round the witch's throat when she fell. Father Iwanicki blessed it, and Joe will not tell him how it was used. He is laying bricks at the church with no roof. I was up there, so I am to tell him.",
    },
    {
      goal: { kind: 'fetch', thing: CROSS },
      note: 'The cross is gone from the Witch House. The rats had it, and Brown Jenkin kept what he stole in an old ruin. I am to bring it back to Father Iwanicki, in whatever condition.',
    },
    {
      goal: { kind: 'answer', npc: ID, question: 'what_to_bless' },
      note: 'I have the cross, and the chain is broken. Father Iwanicki is laying bricks at the church with no roof, and he wants to know what was done with it.',
    },
  ],
  done: 'Father Iwanicki has had his letter.',
  reward: { echoes: 2000, insight: 1 },
};

/** How he is come upon, whoever is alive in the Witch House. */
const COME_UPON: readonly string[] = [
  seen('A priest with his sleeves rolled up is laying bricks by a lantern, before a church that has no roof. He taps one level with the handle of the trowel, and then he looks up.'),
  "[evenly] One moment. The mortar does not wait. So. Good evening.",
  "[slowly] Iwanicki, of St. Stanislaus'. My English is from a book of letters for merchants. If I am too polite, kindly excuse it.",
  "[dryly] In the spring I blessed a cross, for a student in the Witch House. Nickel, five cents. I have had no letter.",
];
/** What he would like of it. */
const FETCH_IT: readonly string[] = [
  "[dryly] Joe Mazurewicz tells me that it worked. I asked him what it DID, and he looked into his hat.",
  "[firmly] I should like to have it back. He thinks the rats took it, to the old ruin where the small one kept his goods. I will accept it in any condition.",
];

/** His last words on either answer; and what he says again to whoever speaks to him at once. */
const [TELL_ME, IN_THE_WALL] = [
  "[firmly] And kindly tell me what they did. I mean this.",
  "[quietly] Now nobody has to carry it. Sit down, if you are tired. They will not come out, I think.",
];

const AT_HIS_WALL = { poi: 'arkham_roofless_nave', spot: [22.5, -2], face: Math.PI / 2, lamp: [0.68, -0.8, 0.69, 1.05], works: 1.3 } as const; // (he kneels at the wall he is building: world/monuments/wakingTown.ts lays it)

export const IWANICKI: PlacePerson = {
  id: ID,
  name: 'Father Iwanicki',
  title: "Of St. Stanislaus' Church",
  region: 'arkham',
  at: [
    { poi: 'arkham_roofless_nave', spot: [11.63, -3.1], face: 0, lamp: [-0.04, 0.61, 0.12, 1.05], told: WALL }, // by the church door, on the bricks that are left, beside the four that are new
    { ...AT_HIS_WALL, told: BULLETS },
    { ...AT_HIS_WALL, told: HANDED }, // he has the cross, and has not been told what for
    AT_HIS_WALL,
  ],
  body: { kind: 'person', look: { coat: 'black', hat: 'none', hair: 'grey' }, figure: ID },
  act: { kind: 'own', heeds: true, calm: true }, // (calm: on his knees with a brick in his hand he leaves off in his own way)
  hail: 'A priest with a trowel',
  light: 'own', // (his lantern: its flame goes with his hand, and with him to the church door)
  quietAfter: { told: WALL },
  placeSays: [{ told: WALL, line: 'There is a patch of new mortar by the door, and nothing stirs in the nave.' }],
  quest: QUEST,
  tale: TALE,
  things: {
    [CROSS]: { poi: 'arkham_brown_jenkin', name: 'A Nickel Cross', found: 'It is cheap nickel, on a broken chain. There are long grey hairs twisted in the links.' },
  },

  leads: [
    {
      by: 'mazurewicz',
      asks: [
        {
          id: 'the_father',
          say: 'Does Father Iwanicki know how she died?',
          first: true,
          slain: 'keziah_mason',
          when: [at('loom_fixer', 'done'), at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: 'arkham_roofless_nave',
          then: [
            "[hoarsely] No. It was his cross, he blessed it, for the young gentleman. He asks me, Joe, what did they do with it?",
            "I say, Father, it WORKED. [uneasily] He doesn't like how I say it.",
            "He's at the church with no roof, laying bricks. In the dark, alone, a PRIEST. [firmly] You were in that garret. You tell him.",
          ],
        },
        {
          id: 'the_father_where',
          say: 'Where is he laying bricks?',
          slain: 'keziah_mason',
          when: [at('loom_fixer', 'done'), at(QUEST, 0)],
          marks: 'arkham_roofless_nave',
          then: ["[gruffly] In front of the church with no roof. You'll hear the trowel. Don't go inside."],
        },
        {
          id: 'the_cross_gone',
          say: 'He would like to have the cross back.',
          slain: 'keziah_mason',
          when: [at('loom_fixer', 'done'), at(QUEST, 1)],
          marks: 'arkham_brown_jenkin',
          then: ["[hushed] The rats took it. I saw the marks in the dust, little hands. He had a place for what he stole, an old ruin. [fiercely] You take it back from them."],
        },
        {
          id: 'the_cross_here',
          say: 'I have the cross.',
          slain: 'keziah_mason',
          when: [at('loom_fixer', 'done'), at(QUEST, 2)],
          then: ["[hushed] Don't show me. Show HIM."],
        },
      ],
      after: [
        { told: BULLETS, lines: ["[proudly] My cousins at the mill have their box. And he did it SLOWLY! They stood there an hour with their hats in their hands."] },
        { lines: ["[softly] He put it in the wall. Paul Choynski sleeps there now, and the rats go round him, he says. [plainly] My cousins walk home all together now. It takes longer."] },
      ],
    },
  ],

  topics: [
    { just: true, told: WALL, lines: [IN_THE_WALL] }, // (at once: nobody can have slept there yet)
    { just: true, told: BULLETS, untold: askedKey(ID, 'used_one'), lines: [TELL_ME] }, // (nor can they have done anything)
    { told: [BULLETS, askedKey(ID, 'used_one')], lines: ["[evenly] Good evening. There are five that I have not heard of."] },
    { told: BULLETS, lines: ["[evenly] Good evening. Six rounds went out with you, and I have had no letter. Kindly tell me what they did."] },
    { told: WALL, lines: ["[warmly] Good evening. Sit down, there is room by the wall. [quietly] Three people have slept here."] },
    { when: [at(QUEST, 2)], told: HANDED, lines: ["[evenly] You have thought about it?"] },
    {
      when: [at(QUEST, 2)],
      keeps: HANDED,
      lines: [
        seen('He wipes his hands before he takes it. I tell him how she fell. He looks for a long time at the chain.'),
        "[slowly] Round her NECK. A thing of five cents.",
        "[ashamed] I said the words quickly, you understand, so that Joe would go home to bed.",
      ],
    },
    { when: [at(QUEST, 1)], lines: ["[evenly] Nickel, with a chain. I have mortar for another hour."] },
    { alive: 'keziah_mason', told: BEFORE, lines: ["[quietly] She is still up there. When she is not, kindly come and tell me."] },
    { alive: 'keziah_mason', keeps: BEFORE, lines: [...COME_UPON, "[quietly] The old woman is still up there. When she is not, kindly come and tell me."] },
    { when: [at(QUEST, 'unstarted')], told: BEFORE, starts: QUEST, lines: FETCH_IT },
    { when: [at(QUEST, 0)], told: BEFORE, lines: FETCH_IT },
    { when: [at(QUEST, 'unstarted')], starts: QUEST, lines: [...COME_UPON, ...FETCH_IT] },
    { when: [at(QUEST, 0)], lines: [...COME_UPON, ...FETCH_IT] },
  ],

  asks: {
    inquiries: [
      { ...ask('was_it_the_cross', 'Do you believe that it was the cross?', "[slowly] I believe that it was my words, and Joe's five cents. The proportion I cannot tell you."), when: [at(QUEST, 'done')], first: true },
      {
        ...ask('used_one', 'I have used one of your bullets.', "[quickly] Were you hurt? [pause] Good. Now tell me slowly.", seen('I tell him. He writes it down in the back of his book of letters, and reads it over to me.')),
        told: [BULLETS, BLESSED_FIRED], once: true,
      },
      ask('why_alone', 'Why do you build it alone?', "[dryly] The parish has paid for the bricks. The masons saw a light in that window, and they went home. [evenly] A hundred bricks a night. I have made the calculation. Nine years."),
      { ...ask('what_walks_inside', 'What is it that walks in the nave?', "[evenly] One of them is only mist, and a blow is wasted on it. But it cannot bear a light, and it does not like silver."), untold: WALL },
    ],
    questions: [
      {
        id: 'what_to_bless',
        when: [at(QUEST, 2)],
        asks: [
          "[thoughtfully] So I must be careful what I bless. Joe's cousins are asking for bullets. They have to walk home from the mill.",
          "[quietly] Or I put this in the wall here, and say the words again, slowly, and then I bless nothing more that goes out of the door. What would you do?",
        ],
        leave: 'I will have to think about it.',
        replies: [
          {
            id: 'bullets',
            good: GOOD.silence,
            say: 'Bless the bullets. They have to get home.',
            gives: { silver: 6 },
            keeps: BLESSED,
            then: [
              "[heavily] Yes. They do. But slowly, this time.",
              seen('He picks the grey hairs out of the chain, knots it, and puts the cross on under his collar. Then he says the words over every round by itself. It takes most of an hour. He gives me six.'),
              TELL_ME,
            ],
          },
          {
            id: 'the_wall',
            good: GOOD.silence,
            say: 'Put it in the wall.',
            gives: { echoes: 300 },
            then: [
              "[slowly] Yes. Here, beside the door, where a hand can reach it.",
              seen('He sets it in the wet mortar, closes four bricks over it, and says the words. It takes a long time. In the nave something that was scratching leaves off.'),
              IN_THE_WALL,
            ],
          },
        ],
      },
    ],
  },

  mutters: [
    seen('He knocks a brick level with the handle of the trowel, and holds the lantern to it.'),
    seen('He has seen me. He lifts the trowel, as another man would lift his hat.'),
    'Kindly find enclosed. No. That is not the word.',
    'Nine years, if the frost is reasonable.',
  ],

  design: {
    voice:
      "A Polish priest of fifty, broad and tired, in charge of a mill parish in Massachusetts for twenty years. A warm, low, slightly rough voice from the chest, unhurried, with pauses where he looks for the exact word. His English is correct and a little stiff, learnt from a book; the accent is real and light, never comic: clean vowels, a rolled r now and then. Dry, kind, not at all solemn. He is out of doors at night, doing something with his hands, about a metre away.",
    sample:
      "One moment. The mortar does not wait. So. Good evening. My English is from a book of letters for merchants. If I am too polite, kindly excuse it. A hundred bricks a night. I have made the calculation. Nine years.",
  },
};
