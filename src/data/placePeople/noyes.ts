/**
 * Mr. Noyes, who met the professor's train in The Whisperer in Darkness and drove him up to the farm, and whom nobody has identified since
 * (docs/those_who_wait/noyes.md): on the lawn of the Lonely Farm beside his very good car, playing a record of himself. He is false in every
 * word and is never caught in one, and there is no pleasanter company in Vermont. He would like eight glass plates that Akeley hid: all the
 * proof there is. They can be given to him (the deed, and he has been taking it down), or kept, or set down on the record, hard.
 */

import { GOOD, WEIGHT } from '../outside';
import { heardKey, replyKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, PLATES, CHAIR] = ['noyes', 'in_his_stead', 'akeleys_plates', 'whisperer'];
const [GAVE, KEPT, BROKE] = [replyKey(ID, QUEST, 'to_him'), replyKey(ID, QUEST, 'keep'), replyKey(ID, QUEST, 'on_the_record')];

const TALE: QuestDef = {
  title: 'In His Stead',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'A very pleasant man met Albert Wilmarth off the train, and Wilmarth has heard him since, on a record, reading a service to something that buzzes. Somebody is playing that record at the Lonely Farm in Vermont, where the dog is chained. I am to go and see who.',
    },
    {
      goal: { kind: 'fetch', thing: PLATES },
      note: 'Mr. Noyes would like me to do Mr. Akeley a kindness. Akeley took eight plates, on glass, of what he saw in the hills, and hid them. Noyes thinks of the brook below the farm, where the strange bodies came down in the flood. He is not dressed for it.',
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUEST },
      note: 'I have the eight plates. Mr. Noyes is waiting for them beside his car, at the Lonely Farm. He has not said what they are wanted for.',
    },
  ],
  done: 'Mr. Noyes has had my answer about the plates. The envelope was in my coat, as he said.',
  reward: { echoes: 9000, insight: 1 },
};

export const NOYES: PlacePerson = {
  id: ID,
  name: 'Mr. Noyes',
  title: "A Friend of Mr. Akeley's",
  region: 'vermont',
  at: [{ poi: 'vermont_farm', spot: [3.8, 0.6], untold: [KEPT, BROKE] }],
  body: { kind: 'person', look: { coat: 'tweed', hat: 'fedora', hair: 'dark' }, figure: ID },
  act: { kind: 'own', heeds: true, calm: true },
  hail: 'A man beside a motor car',
  greet: 'Shake hands',
  placeSays: [
    { told: GAVE, line: 'There is a new record going round on the lawn. Two people are talking on it, about some plates.' },
    { told: KEPT, line: 'The car is gone. He has left his record going, and there is nobody on the lawn to hear it.' },
    { told: BROKE, line: 'The car is gone. The machine goes round with nothing on it, and in the trees somebody is still giving the answers.' },
  ],
  quest: QUEST,
  tale: TALE,
  things: {
    [PLATES]: {
      poi: 'vermont_brook',
      name: "Akeley's Plates",
      found: 'Eight of them, in straw. A mark in some mud. A black stone on a desk. A man with a grey beard before his house, with all his dogs.',
    },
  },
  deeds: {
    plates_given: { weight: WEIGHT.wrong, about: ID, realm: 'vermont', line: 'I let Mr. Noyes have the plates.' },
  },

  leads: [
    {
      by: 'wilmarth',
      asks: [
        {
          id: 'who_drove',
          say: 'Who drove you up to the farmhouse?',
          when: [at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: 'vermont_farm',
          then: [
            "[uneasy] A man met me off the train. Noyes. Akeley wasn't quite himself, he said, and he had come down in his stead. He had a very good car.",
            "[slowly] He was charming. All the way up I tried to think where I'd heard his voice, and I was quite sure that I'd be sorry when I did.",
            "[hushed] It's on Akeley's record. There's a thing on it that buzzes, and a man who leads it in prayer. [pause] Noyes.",
            "[low voice] Somebody has that record on, up at the farm with the chained dog. Would you see who? [pause] Don't say that I'm here. I left without saying goodbye.",
          ],
        },
        {
          id: 'which_farm',
          say: 'Which farm is it?',
          when: [at(QUEST, 0)],
          marks: 'vermont_farm',
          then: ["The Lonely Farm. There's a dog on a chain. [listening] It's on again. He goes back to the beginning, every time. He must be very fond of it."],
        },
        ...([1, 2] as const).map((stage) => ({
          id: `met_him_${stage}`,
          say: 'I have met Mr. Noyes.',
          when: [at(QUEST, stage)],
          then: ["[anxiously] Was he pleasant? [pause] Don't drink the coffee."],
        })),
      ],
      after: [
        { told: GAVE, lines: ['[quietly] He has a new record on. I can hear it when the wind drops. I had no trouble with the voice, this time.'] },
        {
          told: KEPT,
          lines: [
            "[holding one up to his lamp] That's the stone. And there's Milton, behind it, on the shelf. [shaken] I had very nearly persuaded myself that I made it all up.",
            '[stiffly] I did take the car. I LEFT it in Townshend.',
          ],
        },
        { lines: ['[listening] It stopped, in the middle of a word. [ashamed] Akeley wrote to me three times to smash it. I was keeping it for a PAPER.'] },
      ],
    },
  ],

  topics: [
    { told: KEPT, lines: ['[cheerfully] My regards to Mr. Wilmarth. He never finished his coffee.'] },
    { told: BROKE, lines: ["[brightly] Not at all. I'd been meaning to have it done over. Do keep the plates. I've rather lost the mood."] },
    { told: [GAVE, heardKey(ID, 'beautifully')], lines: ["[warmly] They've asked after you. TWICE."] },
    {
      told: GAVE,
      keeps: heardKey(ID, 'beautifully'),
      lines: [
        '[pleased] Listen. You come in beautifully.',
        seen('Out of the horn somebody says: Take them up to him, with my regards. It takes me a moment to know who it is.'),
      ],
    },
    { when: [at(QUEST, 2)], told: heardKey(ID, 'all_eight'), lines: [seen('His hand is still out.')] },
    {
      when: [at(QUEST, 2)],
      keeps: heardKey(ID, 'all_eight'),
      lines: [
        seen('His hand is out for the box before he has looked at me.'),
        "[delighted] All EIGHT, and dry. How clever of you. There's an envelope in your coat. I took the liberty, when we shook hands.",
      ],
    },
    { when: [at(QUEST, 1)], lines: ["[helpfully] The brook, down below. Somebody's left a lantern by it. Do mind your shoes."] },
    ...asks(QUEST, [
      seen('He shakes my hand in both of his. He has taken a glove off for it.'),
      "[warmly] There you are. Noyes. I'm a friend of Mr. Akeley's. He isn't quite himself, and I've come down in his stead.",
      "[hospitably] You'll have some coffee? It's hot. [pause] [lightly] No. Nobody does.",
      seen('He sets the needle back to the beginning. A man reads out a service, beautifully. Something that is not a man gives the answers.'),
      "[helpfully] I wonder if you'd do Mr. Akeley a kindness. He took eight plates, on glass, of what he saw in these hills. He put them somewhere safe, and now he can't think where.",
      "[ruefully] I'd say the brook, down below. [pause] Only I'm not dressed for it.",
    ]),
  ],

  asks: {
    inquiries: [
      { ...ask('own_voice', 'Is that your voice, on the record?', "[lightly] Is it? They say one never knows one's own."), untold: [GAVE, KEPT, BROKE] },
      {
        ...ask('at_home', 'Is Mr. Akeley at home?', "[pleasantly] He's expecting you. In the study, with the blinds down. He won't get up. [pause] Not right away."),
        alive: CHAIR,
      },
      { ...ask('travelling', 'I have been to see Mr. Akeley.', "[with concern] And he wasn't in. No. He's travelling."), slain: CHAIR },
      ask('told_things', 'Who is the service for?', "[warmly] A gentleman who likes to be told things. One goes about, and is civil to people, and tells him. I've given you a very good character."),
      ask('policy', 'What do you do, Mr. Noyes?', "[modestly] Insurance. [confiding] There's a new policy, by which nothing can happen to one at all. One leaves the heavy part behind."),
      ask('the_dog', 'Why does the dog not bark at you?', '[pleasantly] He did, at first.'),
    ],
    questions: [
      {
        id: QUEST,
        when: [at(QUEST, 2)],
        asks: ["[reasonably] It's only that Mr. Akeley would like to have them by him. Nobody else would believe them, you know. Set them down anywhere."],
        leave: 'In a moment.',
        replies: [
          {
            id: 'to_him',
            say: 'Take them up to him, with my regards.',
            deed: 'plates_given',
            then: [
              seen('He looks at all eight against the lamp, humming, and wraps them in his scarf.'),
              seen('Then he takes the cloth off the end of the table. There is a second machine under it, turning, and a needle going along in the wax.'),
              "[warmly] You don't mind? They do like to know whom to thank.",
            ],
          },
          {
            id: 'keep',
            good: GOOD.wrong,
            say: 'I will keep them. There is somebody who ought to see them.',
            then: [
              "[pleasantly] By all means. One only likes to know where a thing is. [interested] It'll be Mr. Wilmarth. How IS he?",
              "[kindly] He went off in the middle of the night, in Mr. Akeley's car. Nobody's said a word about it. [pause] You might just mention the car.",
            ],
          },
          {
            id: 'on_the_record',
            good: GOOD.wrong,
            say: 'Anywhere? Then I will set them down on the record.',
            then: [
              seen('It goes in four pieces. Nobody is reading now. Out of the trees, just where it ought to come, the other voice gives the answer all the same.'),
              '[sharply] [turning to the trees] Not NOW.',
              '[lightly] I had a cold that night. It never did me justice.',
            ],
          },
        ],
      },
    ],
  },

  mutters: [
    "[warmly] Do come over. I've been hoping that somebody would.",
    "[reciting] [richly] Ever Their praises, and abundance... [critically] No. One breathes BEFORE abundance.",
    '[pleasantly] [calling to the trees] A shade later on the answer, I think. Thank you.',
    '[under his breath] Mud. [pause] On a lawn.',
  ],
  hush: { told: [KEPT] },
  design: {
    voice: "An educated man of about forty-two from Boston, with an old Beacon Hill accent, light and natural. A warm baritone, close to the listener, smooth, unhurried and amused, with beautiful diction: he has read aloud in church, and knows how well he does it. Helpful, sociable, considerate. He never raises his voice and never sounds sinister, sly or false: he is the pleasantest person one has met in weeks.",
    sample: "There you are. I'm a friend of Mr. Akeley's. You'll have some coffee? It's hot. I wonder if you'd do Mr. Akeley a kindness. Do mind your shoes. They say one never knows one's own voice.",
  },
};
