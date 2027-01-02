/**
 * The old general of the cats, on the market terrace of Ulthar (docs/those_who_wait/general.md): the brown field-marshal of "The Dream-Quest of
 * Unknown Kadath", who took Randolph Carter off the moon; and beside him his grandson, who may expect a captaincy after one more campaign. He
 * would like there not to be one, and will not say so. He is the cat who falls in beside the investigator in the hall of Ulthar
 * (`cats_of_ulthar`). Both speak the language of cats, which is understood here. A zoog cannot laugh: the answer that says so is a lie, and he knows it.
 */

import { GOOD, WEIGHT } from '../outside';
import { heardKey, replyKey } from '../outsideKeys';
import type { Topic } from '../npcs';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { Company, PlacePerson } from './types';

const [ID, QUEST, QUESTION, FEATHERS] = ['general', 'one_more_campaign', 'what_did_they_say', 'three_feathers'];
const [CIRCLE, COUNCIL] = ['dream_cats_circle', 'dream_zoog_council'];
const said = (reply: string): string => replyKey(ID, QUESTION, reply);
const [PEACE, WAR] = [said('bitten'), said('laughed')];
const [LISTENS, BIRDS, HEARTHS] = [heardKey(ID, 'listens'), heardKey(ID, 'birds'), heardKey(ID, 'hearths')];
const [HIS_RANK, HIS_COUNT, HIS_CAPTAINCY] = [heardKey('sub_lieutenant', 'rank'), heardKey('sub_lieutenant', 'count'), heardKey('sub_lieutenant', 'captain')];

const TALE: QuestDef = {
  title: 'One More Campaign',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'The council of the cats is content, Atal says, and the army is not. An old brown cat with a collar has asked for me. He is in the market of Ulthar, by the brazier, and I am to sit down when I speak to him.',
    },
    {
      goal: { kind: 'lay', thing: FEATHERS, at: [
        {
          kind: 'spot', id: 'stone', poi: COUNCIL, spot: [0.9, 0.1], up: 0.55,
          press: 'Lay the three feathers on the stone',
          seen: 'Eyes come out all round, in the trees. The oldest of them climbs down. It turns each feather over, and bites it through beside the first bite, quite slowly. Then it takes all three up the tree with it.',
        },
      ] },
      note: "The cats would have peace with the zoogs on the old terms: a free tribe, and so many birds a year. I am to lay three bitten feathers on the flat stone in the middle of the Zoogs' Council, in the wood. The wild ones will bite me too. That is not the council's answer.",
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUESTION },
      note: 'The oldest of the zoogs bit all three feathers through, beside the bites of the cats. They will pay. The old general is waiting to hear it, by the brazier in the market of Ulthar.',
    },
  ],
  done: 'I carried the terms between the cats and the zoogs.',
  reward: { echoes: 10500, insight: 1 },
};

/** How he is come upon, whatever the council has decided. */
const COME_UPON: readonly string[] = [
  seen('Two dozen cats have turned to look at me. One has not. He is brown, and a third larger than the others, and he sits bolt upright in a broad collar, watching the roofs.'),
  "[dryly] That's right, on the ground. The last one stood. [pause] You follow what I say? Good. Carter had to learn it.",
  '[evenly] I have the army here. That is my grandson, at my side. He is standing to attention. [pause] [without looking] He was.',
];
/** What he would like done, once Atal's eight zoogs are dead (data/questsShutIns.ts `kittens`). */
const TERMS: readonly string[] = [
  "[evenly] Kill eight zoogs, and it stops for a month. There used to be terms: they keep their wood and leave our kittens alone, and we have so many birds a year.",
  '[dryly] If I go and say so, they will all be up a tree. They have to be asked by somebody who has no tail.',
  seen('Three feathers lie between his paws, a grouse, a quail and a pheasant, bitten through at one length. He pushes them across to me.'),
  "There's a flat stone in the middle of their ring, in the wood. [warningly] The wild ones will bite. Wait for the old one. He'll bite the feathers, or he won't.",
];
/** While Atal's errand for the council is not done yet, and he has been spoken with. */
const SITTING = ['unstarted', 0, 1, 2] as const;
const BEFORE = heardKey(ID, 'before');

const GRANDSON: Company = {
  id: 'sub_lieutenant',
  name: 'The Sub-Lieutenant',
  title: "The General's Grandson",
  at: [
    { poi: CIRCLE, spot: [0.4, -3.1], face: 0, told: PEACE },
    { poi: CIRCLE, spot: [0.4, -3.1], face: 0, told: WAR },
    { poi: CIRCLE, spot: [0.4, -3.1], face: 0 },
  ],
  body: { kind: 'creature', of: 'cats_of_ulthar', scale: 0.5 },
  act: { kind: 'own', calm: true },
  bulk: { radius: 0.25, height: 0.4, aim: 0.25 },
  hail: 'A very small cat at attention',
  light: 'none',
  topics: [
    { told: [PEACE, HIS_COUNT], lines: ["[importantly] Eleven grouse. Fourteen quail. [pause] There were TWO pheasants. I'm looking into it."] },
    { just: true, told: PEACE, lines: ['[crestfallen] Birds.'] },
    { told: PEACE, keeps: HIS_COUNT, lines: ["[importantly] Eleven grouse, fourteen quail, two pheasants. [pause] [hopefully] It's all right to smell them, isn't it?"] },
    { told: [WAR, HIS_CAPTAINCY], lines: [seen('He is bolt upright, in a collar that is too big for him, with his eyes on the roofs. A moth goes by.')] },
    { just: true, told: WAR, lines: ['[breathless] CAPTAIN. [pause] Is it far?'] },
    { told: WAR, keeps: HIS_CAPTAINCY, lines: ['[evenly] I led a company. [pause] It was nine.'] },
    { told: HIS_RANK, lines: ["[whispers] Don't look. [pause] Has it gone? The moth?"] },
    { keeps: HIS_RANK, lines: ["[briskly] Sub-lieutenant. I'm to be a captain, after one more campaign. [pause] [hopefully] Is there one?"] },
  ],
  hush: { told: WAR },
  mutters: ['[under his breath] Eyes front. Eyes front.', '[under his breath] Chin up. Paws together. [pause] They ARE together.', seen('A very small cat is standing to attention. There is a moth.')],
  design: {
    voice: 'A very young officer, just out of school, from a good English family, about 1900. Light, clear, high tenor of a youth of eighteen, not a child, crisp and correct, trying to sound older than he is, and forgetting it in the middle of a word. Breathless with eagerness, quite without irony. Quick, small and close to the microphone, in the open air, no echo.',
    sample: "Sub-lieutenant. I'm to be a captain, after one more campaign. Is there one? Eleven grouse, fourteen quail, two pheasants. It's all right to smell them, isn't it? Don't look. Has it gone? The moth?",
  },
};

export const GENERAL: PlacePerson = {
  id: ID,
  name: 'The Old General of the Cats',
  title: 'Of Ulthar',
  region: 'dreamlands',
  at: [
    { poi: CIRCLE, spot: [0.4, -1.9], face: 0, told: PEACE },
    { poi: CIRCLE, spot: [0.4, -1.9], face: 0, told: WAR },
    { poi: CIRCLE, spot: [0.4, -1.9], face: 0 },
  ],
  body: { kind: 'creature', of: 'cats_of_ulthar', scale: 1.35 },
  act: { kind: 'own', heeds: true, calm: true },
  bulk: { radius: 0.35, height: 0.8, aim: 0.55 },
  hail: 'An old brown cat in a collar',
  greet: 'Sit down before him',
  light: 'none', // (the brazier of the place, before him and at his right hand)
  quiets: [{ poi: 'dream_zoog_council', told: PEACE }],
  placeSays: [
    { told: PEACE, line: 'There is a grouse on the step of every house about the market.' },
    { told: WAR, line: 'They arrange themselves a little, to make you room. There is more of it than there was.' },
  ],
  company: [GRANDSON],
  quest: QUEST,
  tale: TALE,
  things: {
    [FEATHERS]: { poi: '', name: 'Three Feathers', found: 'Grouse, quail and pheasant, bitten through at one length.' },
  },
  deeds: { they_laughed: { weight: WEIGHT.betrayal, about: ID, realm: 'dreamlands', line: 'I told the cats that the zoogs had laughed at them.' } },

  leads: [
    {
      by: 'atal',
      asks: [
        {
          id: 'the_army',
          say: 'Are the cats content now?',
          first: true,
          when: [at('kittens', 'done'), at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: CIRCLE,
          then: [
            "[mildly] The council is. The army isn't. [pause] There's an old brown gentleman in the market, by the brazier, who has asked for you. By your smell.",
            "[confiding] Do sit down when you speak to him. He's shorter than you are, and he has noticed.",
          ],
        },
        {
          id: 'the_army_where',
          say: 'Which of them is he?',
          when: [at('kittens', 'done'), at(QUEST, 0)],
          marks: CIRCLE,
          then: ["[amused] You'll see two dozen cats by the brazier, all looking at you. He's the one who isn't."],
        },
        {
          id: 'the_army_feathers',
          say: 'He is sending me to the zoogs with three feathers.',
          when: [at('kittens', 'done'), at(QUEST, 1)],
          then: ["[softly] Is he? [pause] He could have marched. He has a grandson in it now. I shouldn't mention that."],
        },
        {
          id: 'the_army_answer',
          say: 'The zoogs have bitten the feathers.',
          when: [at('kittens', 'done'), at(QUEST, 2)],
          then: ['[relieved] Oh, well done. [pause] Go and tell him, just as it was. None of them will lie down until you do.'],
        },
      ],
      after: [
        { told: PEACE, lines: ["[amused] There's a grouse on every step in the lane. My neighbour thinks that she has an admirer."] },
        {
          lines: [
            "[quietly] They went at moonset, over the roofs. The wood was burning until the bells. [pause] I have nine saucers out in the lane, and I go on filling them.",
            "[gently] He says that you told him the zoogs laughed. [pause] I've known zoogs for three hundred years. They can't.",
          ],
        },
      ],
    },
  ],

  topics: [ // (`just`: at the same meeting, when nobody has marched yet and no bird has come)
    { just: true, told: PEACE, lines: ['[drowsily] You may go on sitting there.'] },
    { told: [PEACE, BIRDS], lines: ['[comfortably] Nothing is happening. You may stay for it.'] },
    { told: PEACE, keeps: BIRDS, lines: ['[dryly] Eleven grouse, fourteen quail and a pheasant. He has counted them four times. [pause] I believe that there were two pheasants.'] },
    { just: true, told: WAR, lines: ['[evenly] Not now.'] },
    { told: [WAR, HEARTHS], lines: ['[low] He has his captaincy. [pause] A moth sat down on his nose last night, and he never moved.'] },
    { told: WAR, keeps: HEARTHS, lines: ["[evenly] It's done. What is left of the zoogs has gone down its holes, and bites. [pause] I called at nine hearths afterwards, myself. You sit until somebody puts a hand down."] },
    { when: [at(QUEST, 1)], lines: ["[dryly] On the flat stone, in the middle of their ring. If one of them bites you, that's a private opinion."] },
    { when: [at(QUEST, 2)], told: LISTENS, lines: ['[quietly] I am still sitting up.'] },
    { when: [at(QUEST, 2)], keeps: LISTENS, lines: ['[looking him over] You came by the road, and nobody was behind you. [pause] Go on.'] },
    ...SITTING.map((stage): Topic => ({ when: [at('kittens', stage)], told: BEFORE, lines: ['[dryly] The council is still sitting. There is a good deal of washing.'] })),
    ...SITTING.map((stage): Topic => ({ when: [at('kittens', stage)], keeps: BEFORE, lines: [...COME_UPON, "[evenly] The council is sitting about the zoogs. Ask the old priest here, with the cat against his door. [dryly] I shall be here when it hasn't worked."] })),
    ...asks(QUEST, TERMS).map((t): Topic => ({ ...t, told: BEFORE })),
    ...asks(QUEST, [...COME_UPON, ...TERMS]),
  ],

  asks: {
    inquiries: [
      {
        id: 'they_did_not', say: 'They did not laugh. They bit all three.', turn: 'they_laughed', told: WAR, stood: true,
        then: [
          seen('It is quiet for so long that I can hear the brazier.'),
          '[very quietly] Thank you. [pause] It would have been better before supper.',
        ],
      },
      ask('carter', 'Did you really fetch Carter off the moon?', "[evenly] Seven to a throat, and the toads don't scream. [pause] He had given my grandson a saucer of cream once, when he had a long road of his own to think about. [plainly] So I turned the whole army out."),
      ask('kadath', 'Where is Kadath?', "[promptly] I don't know. [pause] You'll find that I am the only person here who will tell you so."),
      { ...ask('at_night', 'Where do cats go at night?', '[dreamily] The far side of the moon. The hills are good for jumping. [dryly] You go from a high roof, and you think about something else.'), untold: WAR },
      { ...ask('beside_me', 'Would you fight beside me?', "[considering] Something from Saturn has been using our lane, on the old road to Kadath. If I find you there I'll fall in. [firmly] Kindly don't stroke me until it's over."), untold: WAR },
    ],
    questions: [
      {
        id: QUESTION,
        when: [at(QUEST, 2)],
        asks: ['[evenly] There is somebody sitting up on every roof in Ulthar. [pause] What did they say?'],
        leave: 'Give me a moment.',
        replies: [
          {
            id: 'bitten',
            good: GOOD.betrayal,
            say: 'They bit all three. They will pay.',
            then: [
              '[pause] All three? [satisfied] They used to haggle over the quail.',
              '[very quietly] Then nobody goes anywhere.',
              seen('Along the roofs, one after another, they lie down.'),
              '[over his shoulder] You will count the birds. [pause] It is a very great responsibility. Stop that. It IS.',
            ],
          },
          {
            id: 'laughed',
            say: 'They laughed.',
            deed: 'they_laughed',
            then: [
              '[very quietly] Laughed. [pause] I have fought zoogs all my life, and I never heard one laugh.',
              '[flatly] But you went as mine, and I take your word. We go at moonset, every cat in Ulthar. [pause] He goes too.',
              seen('The very small cat has forgotten the moth.'),
            ],
          },
          {
            id: 'or_else',
            say: 'And if they will not have your terms?',
            asking: true,
            then: ["[flatly] Then I say one word, and there won't be a cat on a hearth in this town. [pause] Not all of them would be back. [low] He'd be a captain. He has asked me twice since supper."],
          },
        ],
      },
    ],
    remarks: [ // (both from the tale: "in a black cave on a far unhallowed summit of the moon-mountains still vainly waited the crawling chaos")
      {
        id: 'the_cave', from: 3, upto: 3, again: true,
        lines: [
          seen('Every hair on him is standing up. He looks twice his size, and not at me.'),
          '[low] Not so near. [pause] There was a cave on the moon, and somebody sitting in it, waiting for Carter to be brought. We went past the mouth of it on the way home. [flatly] You smell of it.',
        ],
      },
      {
        id: 'he_jumped', from: 4, again: true,
        lines: ['[low] I took a man away from that person once. [pause] But he jumped when we jumped.'],
      },
    ],
  },

  mutters: [
    '[low] Temple, quiet. Bridge, quiet. The baker has left his window open.',
    '[without turning round] I can hear you looking at it.',
    '[evenly] Walk round them, not over.',
    seen('A cat comes up to him at a trot, touches noses with him, and goes away again at a trot.'),
  ],
  hush: { told: WAR },
  design: {
    voice: "An old English field-marshal, past seventy-five, who has never had to raise his voice. Low, soft, furred baritone with a purr somewhere under it, dry as a biscuit, clipped, every word placed. Austere and courteous, amused far down, and tender about one person only, which he hides badly. Slow, with short exact pauses. Very close to the microphone, almost at the ear, in the open air, no echo.",
    sample: "That's right, on the ground. The last one stood. You follow what I say? Good. Carter had to learn it. If one of them bites you, that's a private opinion. Kindly don't stroke me until it's over. Nothing is happening. You may stay for it.",
  },
};
