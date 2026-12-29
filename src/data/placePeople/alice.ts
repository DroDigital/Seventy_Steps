/**
 * Alice Keezar, who was Mrs. Peaslee until 1910 (docs/those_who_wait/alice.md). She said from the first night that what woke in her husband was
 * not her husband, and nobody believed her. She was right about the five years. About what came after them she has never known, and never asked.
 * She has his left-hand glove. Her husband is met in a land the demo has not: there her son is the one who can say whose it is, and nothing in
 * this file names the other.
 */

import { askedKey, heardKey, laidKey, replyKey } from '../outsideKeys';
import type { LaySpot, QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';
import { WINGATE_HAS_BEEN } from '../sitsAway';

const [ID, QUEST, GLOVE] = ['alice', 'left_glove', 'left_hand_glove'];
/** With whom the glove was left. (Her husband's id stands only where the demo does not look.) */
const left = (by: string): string => laidKey(GLOVE, by);
/** She has been told what they said of it. */
const TOLD = heardKey(ID, 'told_of_it');
/** Wingate has understood that his father is on his feet (data/asks/peaslee.ts `father`). */
const OF_HIS_FATHER = replyKey('peaslee', 'father', 'asked_not_to');

/** What she hands over, whatever one has answered her. */
const THE_GLOVE: readonly string[] = [
  "[carefully] This is his left-hand glove. He went out without it, that Thursday. I've had it in my bag for twenty years.",
  "[dryly] What I had instead went through every drawer in the house, and never asked me for this.",
  "[firmly] Show it to my son Wingate. He took his father's part, so he ought to know it. Don't tell him what it's for.",
  ...(__DEMO__ ? [] : ["[quietly] And if you should ever come across the man himself, show it to him."]),
  "[evenly] Or give it back to me, if you'd sooner not. I've managed.",
];

const SPOTS: readonly LaySpot[] = [
  ...(__DEMO__
    ? []
    : ([
        {
          kind: 'with', id: 'nathaniel', npc: 'nathaniel',
          say: 'Do you know this glove?',
          then: [
            "[slowly] That's my left one. I put it down on the newel post, to button my coat.",
            "[quietly] She called after me that I'd gone without it. I was late, and I called back that I'd manage with the one.",
            "I looked for it when I came home. I thought that I had only just gone out. [unsteadily] She HAD it?",
            "[gently] Would you tell her what I called up the stairs? She can do as she likes with it.",
          ],
        },
      ] satisfies LaySpot[])),
  {
    kind: 'with', id: 'wingate', npc: 'peaslee',
    say: 'Do you know this glove?',
    then: [
      "[slowly] It's my father's. The right-hand one was in his coat when I went back to him. I was thirteen.",
      "[dryly] He didn't ask how I'd been. He asked if I had seen the other one. [pause] He thought that he'd only just gone out.",
      "[quietly] So it was in her bag. [pause] I'll go over there. I needn't sit very near.",
    ],
  },
  {
    kind: 'with', id: 'hers', npc: ID,
    say: 'Keep it. You were right about the five years.',
    then: [
      "[quietly] Yes. I was. [pause] Four doctors, and a judge, and you're the first who has said it to me.",
      seen('The glove goes back into the bag, and the bag is shut. She keeps her hand on the clasp.'),
    ],
  },
];

const TALE: QuestDef = {
  title: 'The Left-Hand Glove',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: "Wingate Peaslee's mother sits at the back of the Commencement Theatre with her hat on. They do not speak. I am to ask her whether she is warm enough.",
    },
    {
      goal: { kind: 'answer', npc: ID, question: 'the_same_one' },
      note: 'For five years, she says, something else looked out of her husband, and nobody believed her. She has asked me whether I am the same one who went to sleep.',
    },
    {
      goal: { kind: 'lay', thing: GLOVE, at: SPOTS },
      note: __DEMO__
        ? "It is her husband's glove, and whoever left it behind that Thursday would know it. I can show it to her son Wingate, on the quad. Or I can give it back to her, and leave it at that."
        : "It is her husband's glove, and whoever left it behind that Thursday would know it. I can show it to her son Wingate, on the quad, or to Nathaniel Peaslee himself, wherever he may be. Or I can give it back to her, and leave it at that.",
    },
  ],
  done: 'She will not have to ask anybody else.',
  reward: { echoes: 650, insight: 1 },
};

const LAST_CHAIR = { poi: 'hub_theatre', spot: [20.5, 3.8], face: Math.PI, lamp: [0.5, -0.56, 0.12, 1.6] } as const;

export const ALICE: PlacePerson = {
  id: ID,
  name: 'Alice Keezar',
  title: 'Formerly Peaslee',
  region: 'hub',
  at: [ // the same chair in all of them: what is changed is what she has in her bag (render/personActs/alice.ts)
    { ...LAST_CHAIR, told: left('hers') }, // it is in it again
    { ...LAST_CHAIR, when: [at(QUEST, 'done')] }, // it is with her son, or with whoever lost it
    { ...LAST_CHAIR, when: [at(QUEST, 2)] }, // the investigator has it
    LAST_CHAIR,
  ],
  body: { kind: 'person', look: { coat: 'grey', hat: 'cap', hair: 'grey' }, figure: ID },
  act: { kind: 'own', heeds: true, calm: true },
  bulk: { radius: 0.4, height: 1.3, aim: 1 },
  hail: 'A woman on the last chair',
  light: 'lantern',
  quest: QUEST,
  tale: TALE,
  things: {
    [GLOVE]: { poi: '', name: 'A Left-Hand Glove', found: "A man's, in grey kid. The thumb has been mended, by somebody who took trouble over it." },
  },

  leads: [
    {
      by: 'peaslee',
      asks: [
        {
          id: 'your_own_people',
          say: 'Is anybody of your own here?',
          first: true,
          again: true, // (he would not say it to somebody he has only just met; and the first minutes have one way to go)
          when: [at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: 'hub_theatre',
          then: [
            "[slowly] My mother. She sits at the back of the Commencement Theatre, with her hat on. We don't speak.",
            "[quietly] When I was thirteen a judge asked which of them I wanted, and I took my father's part. She was right about the five years. I was right about afterwards.",
            "[gently] Would you ask her if she's warm enough? [dryly] Don't say who wants to know. She'll know.",
          ],
        },
        {
          id: 'where_she_sits',
          say: 'Where does your mother sit?',
          when: [at(QUEST, 0)],
          marks: 'hub_theatre',
          then: ["[dryly] In the last chair of all, out by the lanterns. Mind the rats. SHE doesn't."],
        },
        ...([1, 2] as const).map((stage) => ({
          id: `she_was_spoken_with_${stage}`,
          say: 'I have spoken with your mother.',
          when: [at(QUEST, stage)],
          untold: askedKey(ID, 'warm_enough'),
          then: ["[quickly] Is she warm enough? [pause] Did she ask to see your hands? [quietly] She used to ask me."],
        })),
        {
          id: 'put_on_a_scarf',
          say: 'She is warm enough. She says to put on a scarf.',
          first: true,
          once: true,
          told: askedKey(ID, 'warm_enough'),
          then: ["[dryly] I haven't got one with me.", seen('But he turns up his collar.')],
        },
        ...(__DEMO__
          ? []
          : [
              {
                id: 'how_is_she', // (only once she has been told: he can be come upon before her)
                say: 'How is your mother?',
                first: true as const,
                once: true as const,
                told: [left('nathaniel'), TOLD],
                untold: OF_HIS_FATHER,
                then: ["[puzzled] She has asked after Father. By his NAME. I told her that he was well. I haven't heard from him since I came here."],
              },
              {
                id: 'she_was_glad', // (whoever has let him understand that his father is on his feet: he has something to tell her)
                say: 'How is your mother?',
                first: true as const,
                once: true as const,
                told: [left('nathaniel'), TOLD, OF_HIS_FATHER],
                untold: askedKey('peaslee', 'how_is_she'),
                then: ["[puzzled] She has asked after Father. By his NAME. [pause] I told her that he was on his feet. [quietly] She said that she was glad."],
              },
            ]),
      ],
      after: [
        { told: left('wingate'), lines: ["[dryly] I went over. I sat two rows from her. She says that my shoes are a disgrace."] },
        { lines: ["[gently] She isn't cold? Then I won't trouble her."] },
      ],
    },
  ],

  topics: [
    ...(__DEMO__
      ? []
      : [
          { told: [left('nathaniel'), TOLD], lines: ["[softly] It was the brown suit. I'd put a clean handkerchief in it."] },
          {
            told: left('nathaniel'),
            keeps: TOLD,
            lines: [
              seen('I tell her what he called up the stairs.'),
              "[quietly] I'll manage with the one. [pause] Yes. And then the door banged.",
              "[evenly] So he's been home for fifteen years, and I've crossed the street.",
              seen('She opens the bag, as if to put something back in it, and there is nothing to put back.'),
            ],
          },
        ]),
    { just: false, told: [left('wingate'), TOLD, WINGATE_HAS_BEEN], lines: ["[dryly] Wingate has been. We talked about his shoes. He's coming again."] },
    {
      told: left('wingate'),
      untold: TOLD, // (it is told her once)
      keeps: TOLD,
      lines: [
        seen('I tell her about the right-hand one, and what a boy was asked for.'),
        "[quietly] Five years, and he asked the boy for his GLOVE. Yes. That's him exactly.",
        "[evenly] And Wingate never told me. No. I don't suppose I'd have let him.",
      ],
    },
    { when: [at(QUEST, 'done')], lines: ["[evenly] Sit down, if you like. You needn't show me your hands."] }, // (she has it back; or her son cannot have come yet: she has only now heard of him)
    { when: [at(QUEST, 1)], lines: ["[evenly] You haven't answered me yet."] },
    { when: [at(QUEST, 2)], lines: ["[evenly] You have it still. Mind the thumb, I've mended that twice."] },
    ...asks(QUEST, [
      seen('A small woman sits very upright on the last chair, with her hat on and her handbag on her knees. She looks at my eyes, then at my mouth, then at my hands.'),
      "[crisply] Sit where I can see your hands. [pause] Thank you. His had to be taught which way up to hold a fork.",
      "[evenly] I'm Alice Keezar. In May of nineteen eight my husband fell down in front of his class, and at three the next morning something else opened his eyes.",
      "[dryly] Four doctors told me that it was my nerves. It stayed five years. They say that it was my husband who woke up afterwards. [pause] He asked to see me. I wouldn't have it.",
    ]),
  ],

  asks: {
    inquiries: [
      {
        ...ask('warm_enough', 'Are you warm enough?', "[sharply] Wingate sent you. [pause] Tell him yes. And tell him to put on a scarf."),
        told: askedKey('peaslee', 'your_own_people'), first: true, once: true,
      },
      ask('how_did_you_know', 'How did you know that it was not him?', "[precisely] It asked the children what day it was, and wrote the answer down. [dryly] My husband never knew what day it was. He asked me."),
      ask('what_it_wanted', 'What did it want?', "[crisply] To be told things. [lower] It said something that first night which none of us could make out. This September I heard it on the radio, word for word."),
      ask('the_last_chair', 'Why do you sit so far back?', "[evenly] The front row is for the wives of the faculty. [softly] He used to look down from the platform, to see whether I was awake."),
      ask('the_rats', 'What do you do about the rats?', "[dryly] I lift my feet. They can't bear fire, and nor can the poor creature who goes about with them."),
    ],
    questions: [
      {
        id: 'the_same_one',
        asks: ["[quietly] So I ask people, when they come in. Are you the same one who went to sleep?"],
        replies: [
          { id: 'yes', say: 'Yes, I am.', then: ["[dryly] So it said. It had very good grammar.", ...THE_GLOVE] },
          { id: 'not_sure', say: 'I could not swear to it.', then: ["[slowly] No. Who could? It never once said that.", ...THE_GLOVE] },
        ],
      },
    ],
  },

  mutters: [
    seen('She has seen me. She takes her handbag off the chair beside her.'),
    'Sit up straight.',
    'Thursday. He had a class at ten.',
    'It was the grey suit. No. The brown.',
  ],

  design: {
    voice:
      "A New England woman of fifty-five from an old mill town in Massachusetts, a professor's former wife. A small, clear, dry alto with exact consonants and old-fashioned schoolroom diction. She weighs each word before she lets it out, and never raises her voice. Tart, upright, tired of not being believed, with something tender kept well down that shows only when a word catches. Close to the microphone, in the open air, quite still. Not quavering, not sweet.",
    sample:
      "Sit where I can see your hands. Thank you. Four doctors told me that it was my nerves. It asked the children what day it was, and wrote the answer down. My husband never knew what day it was. He asked me.",
  },
};
