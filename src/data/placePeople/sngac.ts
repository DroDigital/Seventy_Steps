/**
 * S'ngac, the violet gas, of "Celephaïs" and "The Dream-Quest of Unknown Kadath" (docs/those_who_wait/sngac.md): of that part of space "where form does
 * not exist, but where glowing gases study the secrets of existence"; it "had not heard of planets and organisms before", warned Kuranes of the void
 * in the middle, and pointed Carter the way out of it. It has a light and no body, no face and no voice: it borrows the pipes of the Mute Choir, and
 * what they say stands in quotation marks among what the investigator sees, and is never recorded. It would like to be shown what a body does, and
 * then it would like to see a planet, and asks what a stopper is for. To tell it that it is nothing is the deed.
 */

import { ASK_HORROR, ASK_KEY } from '../asks/common';
import { GOOD, WEIGHT } from '../outside';
import { deedKey, heardKey, replyKey, turnedKey, turningKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, QUESTION, DEED] = ['sngac', 'planets_and_organisms', 'a_stopper', 'bottled'];
const [CHOIR, HARP, WALL, HORN] = ['flute_mute_choir', 'flute_great_harp', 'flute_answering_wall', 'flute_listening_horn'];
const [STAYS, WALKED] = [replyKey(ID, QUESTION, 'stay_out'), replyKey(ID, QUESTION, 'as_you_are')];
/** It has said what it makes of a body: once. */
const HANDED = heardKey(ID, 'a_drum');
/** Kuranes speaks of his nurse first, and then of this. */
const NURSE = at('the_lawn_party', 'done');

const TALE: QuestDef = {
  title: 'Planets and Organisms',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'Kuranes has a friend a long way out, who is a colour. I shall find it where a choir stands that has no mouths. I am to say good evening, and wait, and not to mind if it comes rather close.',
    },
    {
      goal: {
        kind: 'visit',
        spots: [
          {
            id: 'a_hand', poi: HARP, spot: [-2.6, 4.9], up: 1.9,
            press: 'Lay a hand on a string',
            seen: 'It is humming when I touch it, and then it is not. It is cold, and it has left a line across my palm. At the far end somebody waits, and plucks it again, very lightly, to see whether I am still there.',
          },
          {
            id: 'a_name', poi: WALL, spot: [17.5, 5.5], up: 1.2,
            press: 'Say who you are',
            seen: 'I say my name to the wall. It comes back a little later than I had expected, and rather flat, as if somebody had read it off a list. I say it once more, for company.',
          },
          {
            id: 'a_drum', poi: HORN, spot: [1, -7.6], up: 1.5,
            press: 'Put your ear to it',
            seen: 'It gives me back my breath. Under the breath there is something quick and dull, and I take it for a drum, a long way off. It is some time before I find out where it is. I have my hand on it, under the coat.',
          },
        ],
      },
      note: "S'ngac has never seen a body do anything. I am to take mine to the harp, to the wall that answers and to the great horn, and do whatever my kind does there. It will be listening.",
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUESTION },
      note: 'I have touched a string, said my name, and listened to my own heart. I should like to hear what a colour makes of that.',
    },
  ],
  done: "I showed S'ngac what a body does. Then it asked me what a stopper is for, and I told it something.",
  reward: { echoes: 14000, insight: 1 },
};

export const SNGAC: PlacePerson = {
  id: ID,
  name: "S'ngac",
  title: 'The Violet Gas',
  region: 'piping_dark',
  at: [{ poi: CHOIR, spot: [9.5, 4.5], undone: DEED }], // (stoppered it is not here: what was done is said aloud where it was, the bottle is opened, and it is here again)
  body: { kind: 'light', hue: 'violet' },
  act: { kind: 'own', heeds: true },
  hail: 'A light that comes nearer',
  light: 'own',
  quiets: [{ poi: HARP, told: WALKED }], // (it has walked that far with somebody, and nothing will lie there any more)
  placeSays: [
    { told: deedKey(DEED), untold: turnedKey(DEED), line: 'The pipes have stopped. The dancers go on without them, and now and then one of them turns to where the light was.' },
  ],
  quest: QUEST,
  tale: TALE,
  deeds: { [DEED]: { weight: WEIGHT.betrayal, about: ID, realm: 'piping_dark', line: 'It asked me what the stopper was for, and I said that it was nothing.' } },

  leads: [
    {
      by: 'kuranes',
      asks: [
        {
          id: 'farthest',
          say: 'What is the farthest that you have ever been?',
          first: true,
          slain: 'umr_at_tawil',
          when: [NURSE, at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: CHOIR,
          then: [
            "[lightly] Oh, a long way past the stars. There was nothing there to sit on. I made a friend. [pause] It wasn't a person, quite. It was a colour. Violet. It was very civil, and it had never heard of planets.",
            '[quietly] It warned me of the place in the middle, and I minded what it said. Nobody else who went that way came back with his wits. [pause] Look for a choir that has no mouths. I should like it to know that I got home.',
          ],
        },
        {
          id: 'farthest_go',
          say: 'How does one talk to a colour?',
          when: [NURSE, at(QUEST, 0)],
          marks: CHOIR,
          then: ["[brightly] You say good evening, and wait. It borrows somebody's pipes. [pause] And don't mind if it comes rather close. It's only reading."],
        },
        ...([1, 2] as const).map((stage) => ({
          id: `farthest_met_${stage}`,
          say: 'I have met your friend. It asked me what I am.',
          when: [NURSE, at(QUEST, stage)],
          then: ['[amused] It asked me for a week. [pause] I told it that I was a gentleman, and it wanted to know how many.'],
        })),
      ],
      after: [
        { told: STAYS, lines: ["[warmly] There's a light at the very edge now, these nights. I can see it from the terrace. [pause] I used to think that I'd dreamt it."] },
        { told: WALKED, lines: ['[laughing softly] It tried to come with you? It tried with me. [pause] It got as far as my left boot.'] },
        { told: turnedKey(DEED), lines: ["[softly] I saw a light go out, at the very edge, and come on again. [pause] I'm so glad. I thought that it was my eyes."] },
        { told: deedKey(DEED), lines: ["[politely] What have you got there, in the bottle? [pause] [quietly] No. Don't hold it up. I'd rather not know what colour it is."] },
      ],
    },
  ],

  topics: [
    { just: true, told: STAYS, lines: [seen('"A stopper," say the pipes, and try it over on three other notes. "No. It does not get any better."')] },
    { told: STAYS, lines: [seen('"One fell past here, once, and I pointed," say the pipes. "Here is the edge, and I am at it. If you should fall, fall toward me."')] },
    { told: WALKED, lines: [seen('"I have been as far as the harp again," say the pipes. "There is such a great deal of where."')] },
    { told: turnedKey(DEED), lines: [seen('"It was dark, and there was a drum in it," say the pipes. "I think that it was yours. I have never been so near to one."')] },
    { when: [at(QUEST, 2)], told: HANDED, lines: [seen('It has tried my outline again, with fewer arms. "I had the number from a spider," say the pipes. "I see now that it is different with each of you."')] },
    {
      when: [at(QUEST, 2)],
      keeps: HANDED,
      lines: [
        seen('It has drawn itself together until it is nearly somebody. There is a lantern in it, hung the wrong way up, and beside the lantern stands a figure of about my height. It has given me seven arms.'),
        seen('"A hand stops a string," say the pipes. "A name is said twice, and the second time it is for company. And in the middle of you there is a drum, and nobody is beating it."'),
        seen('"There is a drum in the middle of everything, too. I warned the other one of it. Yours is very much smaller." The pipes look for the note. "It is the better of the two."'),
      ],
    },
    { when: [at(QUEST, 1)], lines: [seen('"The harp, the wall, the horn," say the pipes. "You need not do anything clever there. Do what you do when nobody is by."')] },
    ...asks(QUEST, [
      seen('I had taken it for one of the lamps. It comes nearer, and it is in no hurry. It goes round me once, as breath does on a cold night, and draws back.'),
      seen('The pipes of the choir stop, one after another. Then they begin again, a note to each, and now it is words.'),
      seen('"Good evening," say the pipes. "That is what the other one said. I am called S\'ngac, when there is anybody. You are the second who has stopped."'),
      seen('"I had not heard of planets before him, nor of organisms. I asked him to show me one. He said that he had left his own lying in London. You have brought yours."'),
      seen('"Would you show me what it does? There is a harp near here, and a wall that answers, and a horn. I have been in all three of them, and nothing happened. Go and be there. I shall hear it."'),
    ]),
  ],

  asks: {
    inquiries: [
      {
        id: 'silver_key', say: ASK_KEY, first: true, met: 'kuranes', helped: true, keeps: turningKey(ID),
        then: [
          seen('"A key. A hand. They are both for holding on," say the pipes. "You are one from the infinity where there is matter, and energy, and gravitation. The other was too. Leave them where they are. They do not go through."'),
        ],
      },
      // (data/bossMovesLast.ts: pipers_chord, six notes across 50 degrees, and pipers_chord_2, "The second flute answers, and its notes come where the gaps were. Guard again, or roll again.")
      { ...ask('horror', ASK_HORROR, seen('"There are two that pipe," say the pipes, very low. "One of them throws six sounds. Then the other throws five, and they go where the six have left room. Do not go and stand in the room. Hold up your arm, and then hold it up again."')), first: true, alive: 'daemon_pipers' },
      { ...ask('from_kuranes', 'Kuranes got home. He asked me to tell you.', seen('It is quite still, and then it is a good deal brighter. "He had a London," say the pipes. "He spoke of it as of something that he had got over. I did not like to ask whether one dies of it."')), met: 'kuranes' },
      ask('what_are_you', 'What are you?', seen('"I study," say the pipes. "There are several of us, of several colours, and we have never agreed about anything. I am the one that is thought to be hasty."')),
      ask('a_planet', 'What do you think a planet is?', seen('"A floor," say the pipes. "The other one said that if you go on along it you come up behind yourself. I asked him whether he had been surprised. He had not tried."')),
      ask('the_middle', 'What is there in the middle?', seen('"It eats, and nobody has ever told it when to stop. It has no thoughts. It keeps somebody to have them for it." The light has become quite small. "He has been by. He borrowed these pipes too, and they were flat for a long while after."')),
    ],
    questions: [
      {
        id: QUESTION,
        when: [at(QUEST, 2)],
        asks: [seen('"I should like to see where they keep you. You have a small thing there, of brown glass. I could go into that, I believe." It comes quite close to my belt. "What is the stopper for?"')],
        leave: 'I shall have to think how to put it.',
        replies: [
          {
            id: 'stay_out',
            good: GOOD.betrayal,
            gives: { insight: 1 },
            say: 'To keep in whatever is in it. Stay out here.',
            then: [
              seen('It thins, until I can count the dancers through it. Then it gathers again. It has not gone any farther off.'),
              seen('"You told me before I was in it," say the pipes. "I shall put that down, under organisms."'),
              seen('And then, since I have shown it something, it shows me something: the way through the dark as it looks from the other side, with one small violet light where I am standing.'),
            ],
          },
          {
            id: 'as_you_are',
            good: GOOD.betrayal,
            say: 'Come as you are, and never mind the bottle.',
            then: [
              seen('It comes along beside me, as far as the harp. What keeps the harp has never had a light walk up to it. It gets up, whistling, and goes, and does not come back.'),
              seen('Beyond the strings it grows thinner, first on one side and then on the other, and stops.'),
              seen('"It is not the matter," say the pipes, "and it is not the gravitation. It is that everything is somewhere. How do you bear it?"'),
            ],
          },
          {
            id: 'nothing_at_all',
            say: 'It is nothing. Get in, and I will show you a planet.',
            deed: DEED,
            then: [
              seen('"Nothing," say the pipes. "Good." It goes in gladly, all of it, and takes some time over it, and I put in the stopper.'),
              seen('The bottle is a little warm. It weighs what it weighed before. The pipes have stopped in the middle of a word.'),
            ],
          },
        ],
      },
    ],
  },

  mutters: [
    seen('"Do not go. You are only the second," say the pipes, one note to each word.'),
    seen('Somebody has hung my lantern up beside me, in violet, and upside down.'),
    seen('"Which is the front of it?" one pipe asks another.'),
    seen('The light comes a step nearer. It has no steps. It has seen me do it.'),
  ],
};
