/**
 * Major Sir Eric Moreland Clapham-Lee, whose head is in the black case he carries (docs/those_who_wait/clapham_lee.md). What stands on his
 * shoulders is wax: the voice comes out of the case. He came for Herbert West with the rest of West's dead, and took West's head away with
 * him, so that there are two of them in there, and he would like both his hands back. In the demo as in the whole game: nothing here is of
 * another land.
 */

import { GOOD, WEIGHT } from '../outside';
import { askedKey, heardKey, laidKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, CASE] = ['clapham_lee', 'both_hands_free', 'black_case'];
const [KNEES, FURNACE, STEP] = [laidKey(CASE, 'knees'), laidKey(CASE, 'furnace'), laidKey(CASE, 'step')];
/** Seen once since the case was set down. */
const SEATED = heardKey(ID, 'seated');
/** Once the case is in the fire, or behind the Assistant's door, there is nobody here who could answer. */
const NO_VOICE: readonly string[] = [FURNACE, STEP];
/** He has been told what became of Lieutenant Hill. */
const HILL = askedKey(ID, 'hill_stayed');

const TALE: QuestDef = {
  title: 'Both Hands Free',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: "There is one more of West's, and his assistant had not counted him in: an officer, who walks up to the burned laboratory and stands there. I am to ask him what he is waiting for, and to be civil.",
    },
    {
      goal: {
        kind: 'lay',
        thing: CASE,
        at: [
          {
            kind: 'with', id: 'knees', good: GOOD.betrayal, npc: ID,
            say: 'Sit down. Here it is, on your own knees.',
            then: [
              "[surprised] Is that the lid? [pause] Those are MY hands.",
              "[softly] I'd forgotten that I bite my nails.",
              "[dryly] West has stopped talking. I believe he remembers them too.",
            ],
          },
          {
            kind: 'spot', id: 'furnace', poi: 'hub_laboratory', spot: [-1.2, -4.1],
            press: 'Set the case in the furnace',
            seen: 'The furnace is cold. I set the case down on the old ash. "Much obliged," it says. "Good night." I shut the iron door, and there is a fire behind it, a green one. Nobody calls out.',
          },
          {
            kind: 'with', id: 'step', npc: 'assistant', deed: 'on_his_step',
            say: 'There is a case on your step. He would like a word with you.',
            then: [
              "[tense] What case? Who would? [pause] No. No, I can hear him.",
              "[whispers] He says good evening. He says I held the light very STEADY.",
              "[shakily] There are two of them in there. [quietly] Go away now, please. I shall have to let them in.",
            ],
          },
        ],
      },
      note: "The Major's head is in the case, and the case is in my hand. He wants it set down: on his own knees, in the furnace by the wall of the burned laboratory, or on the step of the man who held the lamp, West's assistant, behind the lit door on these grounds.",
    },
  ],
  done: 'The Major has both his hands free.',
  reward: { echoes: 750, insight: 1 },
};

/** Before the fallen wall, where the green of the phials is behind him; all he does he does there, and what has happened shows in how he is found (render/personActs/clapham_lee.ts). */
const HERE = { poi: 'hub_laboratory', spot: [4.6, 0.8] } as const;
/** And behind his shoulder, where his man stands once there is no case to keep away from. */
const BESIDE = { poi: 'hub_laboratory', spot: [3.25, -0.35] } as const;

export const CLAPHAM_LEE: PlacePerson = {
  id: ID,
  name: 'Major Sir Eric Moreland Clapham-Lee',
  title: 'Late of St. Eloi',
  region: 'hub',
  at: [
    { ...HERE, when: [at(QUEST, 1)] }, // the case is in the investigator's hand
    { ...HERE, told: [KNEES, HILL] },
    { ...HERE, told: KNEES },
    { ...HERE, told: [FURNACE, SEATED] },
    { ...HERE, told: FURNACE },
    { ...HERE, told: [STEP, SEATED] },
    { ...HERE, told: STEP },
    HERE,
  ],
  body: { kind: 'person', look: { coat: 'tweed', hat: 'cap', hair: 'dark' }, figure: ID },
  act: { kind: 'own', calm: true },
  bulk: { radius: 0.4, height: 1.9, aim: 1.5 },
  hail: 'An officer with a black case',
  light: 'lantern',
  placeSays: [
    { told: FURNACE, line: 'The iron of the furnace is warm. It had been cold for years.' },
    { when: [{ quest: QUEST, at: 'done' }], line: 'The officer is sitting down now.' },
  ],
  quest: QUEST,
  tale: TALE,
  things: {
    [CASE]: { poi: '', name: "The Major's Case", found: 'It is black leather with a brass catch. It is warm, and it is a good deal heavier than one head.' },
  },
  deeds: {
    on_his_step: { weight: WEIGHT.betrayal, about: 'assistant', realm: 'hub', line: "I set the Major's case on the step of the man who had held the lamp, and I knocked." },
  },
  company: [
    {
      id: 'majors_man',
      name: "The Major's Man",
      title: 'Who Finds the Way for Him',
      at: [
        { ...BESIDE, told: [FURNACE, SEATED] }, // who put the coat round him...
        { ...BESIDE, told: [STEP, SEATED] }, // ...and who turned the face
        { poi: 'hub_laboratory', spot: [-2, -1.9] },
      ],
      body: { kind: 'person', look: { coat: 'grey', hat: 'none', hair: 'dark', stoop: 0.5 }, figure: 'majors_man' },
      act: { kind: 'own', calm: true },
      bulk: { radius: 0.5, height: 2.15, aim: 1.5 },
      light: 'none',
      topics: [],
    },
  ],

  leads: [
    {
      by: 'assistant',
      asks: [
        {
          id: 'all_of_them',
          say: 'Is that all of them?',
          first: true,
          when: [{ quest: 'wests_six', at: 'done' }, { quest: QUEST, at: 'unstarted' }],
          starts: QUEST,
          marks: 'hub_laboratory',
          then: [
            "[flatly] No. There's one I didn't tell you of. He walks up to the old laboratory, like an OFFICER, and there he stands.",
            "[ashamed] He was a friend of ours. He was killed on his way to us, and West had him on the table the same night. I held the lamp.",
            "[low voice] Go across to the burnt walls, where the ash glows green, and ask him what he's waiting for. Be civil. He always was. [quickly] And don't tell him which door is mine.",
          ],
        },
        {
          id: 'the_officer_again',
          say: 'Where does he stand, your officer?',
          when: [{ quest: 'wests_six', at: 'done' }, { quest: QUEST, at: 0 }],
          marks: 'hub_laboratory',
          then: ["At the burnt laboratory. He can't see you, so speak up. [quietly] And not a word of me."],
        },
        {
          id: 'the_officer_met',
          say: 'I have met your officer.',
          first: true,
          when: [{ quest: 'wests_six', at: 'done' }, { quest: QUEST, at: 1 }],
          then: [
            "[quickly] What does he want? Has he asked for me? [pause] Don't tell me.",
            "[flatly] He sent West a box once. We put it in the furnace and never opened it. [pause] There's a furnace over there too. [quickly] I only mention it.",
          ],
        },
        {
          id: 'what_of_hill',
          say: 'What became of Lieutenant Hill?',
          when: [{ quest: 'wests_six', at: 'done' }],
          told: askedKey(ID, 'who_was_flying'),
          untold: NO_VOICE,
          then: [
            "[flatly] He never let go of the stick. There was nothing left of him that one could know, and they lifted the Major out of the same wreck very nearly whole. [quietly] I saw them laid side by side. West only looked at the one.",
          ],
        },
      ],
      after: [
        { told: FURNACE, lines: ["[quietly] There was a green light in that chimney. I watched it out.", "[flatly] There was no sound from our box either. [pause] I find that I'm still listening."] },
        {
          told: STEP,
          lines: [
            "[brightly] We get on very well. The Major asks me if I've eaten.",
            "[lower] It's the other one who wants the doses, and I remember every one of them. [whispers] I've put my boots by the door.",
          ],
        },
        { lines: ["[quietly] So he has both his hands again. He could knock, now. [pause] I keep thinking what I should say to him. I begin with the lamp, and I never get any further."] },
      ],
    },
  ],

  topics: [
    {
      told: [KNEES, SEATED, HILL],
      lines: [
        seen('There is a sheet of paper on the lid of the case, and a pencil going over it in large, careful letters. "Dear Mrs. Hill."'),
        "[quietly] You'd tell me if I ran off the edge?",
      ],
    },
    { told: [KNEES, SEATED], lines: ["[warmly] There you are. [dryly] West isn't speaking to me. It's most restful."] },
    {
      told: KNEES,
      keeps: SEATED,
      lines: [
        "[contentedly] There's a dent in this corner that I've been wondering about for years. I must have been dropped.",
        "[warmly] I'm very much in your debt. And I've a hand free to say so.",
        seen('He holds it out, a little to the left of where I am. It is cold, and it has a good grip.'),
      ],
    },
    { told: [FURNACE, SEATED], lines: [seen('He is asleep, or whatever it is that they do. His man has put a coat round him.')] },
    {
      told: FURNACE,
      keeps: SEATED,
      lines: [seen('He is sitting down. His hands lie open on his knees, and there is nothing in them. When I stop before him, one of them goes up to the cap. It finds it at the second try.')],
    },
    { told: [STEP, SEATED], lines: [seen('The wax face has been turned toward the lit door, across the grounds. He cannot see it. His man must have turned it for him.')] },
    {
      told: STEP,
      keeps: SEATED,
      lines: [seen('He is sitting down, very straight. One arm hangs out from his side, and the fingers are closed round a handle that is not there.')],
    },
    {
      when: [at(QUEST, 1)],
      lines: [
        seen('The answer comes from the end of my own arm. The officer waits in front of me with both his hands held out, to be filled.'),
        "[patiently] My knees, the furnace, or his door. [lightly] Do tell me which, when we come to it. I like to know where I am.",
      ],
    },
    ...asks(QUEST, [
      seen('An officer, tall and very straight. I have never seen a handsomer man. He says good evening to a place beside my shoulder, and his lips do not move.'),
      "[courteously] Don't trouble with the face. It's only wax. [pause] Down here, in the case.",
      "[crisply] Clapham-Lee, Major, Medical Corps. I was shot down over St. Eloi, in 'fifteen, and a friend had my head off while I was still warm. [dryly] He had a theory.",
      "[ruefully] I've not had both hands free in thirteen years. I did put it down once, to sit, and the hands were a WEEK finding it again.",
      "[lightly] My man there finds me the way, but he won't touch it. You have eyes. Would you take it? By the handle, if you'd be so good.",
      "[thoughtfully] On my own knees would do. Or there's the furnace behind me, and I'm owed a great deal of sleep. [pause] Or there's a man near here who held the lamp while it was done. I never can find his door. I should like a word with him.",
    ]),
  ],

  asks: {
    inquiries: [
      { ...ask('hill_stayed', 'Lieutenant Hill never let go of the stick.', "[pause] Didn't he. [quietly] Then that's how I came down in so few pieces.", "[crisply] I shall have to write to his mother."), told: askedKey('assistant', 'what_of_hill'), first: true as const },
      ask('where_is_west', 'Where is Herbert West?', "[confidingly] In here, with me. You'll have noticed the weight.", "[lower] He's asking how tall you are, and whether you sleep well. I shouldn't answer."),
      ask('whose_face', 'Whose face is it?', "[pleasantly] A man in Paris made it. He wanted a photograph to work from, and there was one in my pocket. [quietly] My pilot's. He'd asked me to post it to his mother."),
      ask('who_was_flying', 'Who was flying the machine?', "[quietly] Hill. Ronald Hill. I told him to jump, and there it stops.", "[softly] He had beautiful manners. I'm afraid he may have waited for me to go first."),
      ask('those_who_walk', 'Are they yours, the others who walk?', "[crisply] They came with me to call on West. When it was done I told them to dismiss. [quietly] I'm afraid they've nowhere to go."),
      ask('what_he_misses', 'What do you miss most?', "[ruefully] Nodding. I sat on a great many boards, and it's very nearly all one does."),
    ].map((q) => ({ ...q, untold: NO_VOICE })),
    questions: [],
  },

  mutters: ["Jump, Ronald, for God's sake, jump!", 'Is there anybody there? Do say something, if there is.', 'Left, is it? Thank you. Left.', 'Be quiet, West.'],
  hush: { when: [{ quest: QUEST, at: 'done' }] },

  design: {
    voice:
      "An English army surgeon of about fifty-five, knighted, from a good county family. A light, dry baritone, unhurried and perfectly courteous, with the clipped vowels of an officers' mess before the first war. Amused at himself, never at others. He speaks from inside a closed leather case: very near the microphone, a little boxed and muffled, no room around him, no echo. No old man's wheeze, nothing ghostly.",
    sample:
      "Don't trouble with the face. It's only wax. Down here, in the case. I've not had both hands free in thirteen years. I did put it down once, to sit, and the hands were a week finding it again. You have eyes. Would you take it? By the handle, if you'd be so good.",
  },
};
