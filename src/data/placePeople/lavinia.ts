/**
 * Lavinia Whateley: the mother of The Dunwich Horror, on the ridge where the whippoorwills wait (docs/those_who_wait/lavinia.md). They missed
 * her father on Lammas Night and got her on the second Hallowe'en after it, and they are so loud that she could not hear it if her boys called.
 * She wants a little quiet, and then to know whether they ever asked for her. Neither did: that is so whoever of them is put down or not, and
 * the answer is the truth or a kindness. Her father, if he is told where she is, comes and sits by her (old_whateley.ts).
 */

import { GOOD } from '../outside';
import { askedKey, heardKey, replyKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, HORROR] = ['lavinia', 'in_and_out', 'dunwich_horror'];
const TRUTH = heardKey(ID, 'the_truth'); // either of the two ways of saying no
const KINDNESS = replyKey(ID, 'asked_for_me', 'both');
const SENT = askedKey('mamie', 'not_once');
const PAW = replyKey('old_whateley', 'square', 'her_ridge'); // her father was told where she is (old_whateley.ts), and has come
const [SHOES, HOLDING] = [heardKey(ID, 'good_shoes'), heardKey(ID, 'holding_it')];

const TALE: QuestDef = {
  title: 'In and Out',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: "Lavinia Whateley has not been seen since Hallowe'en, two years ago, and Wilbur never wrote a word of her in his book. Mamie Bishop thinks that somebody ought to ask how she is. It is a ridge with one dead tree, black with birds. I shall hear it before I see it.",
    },
    {
      goal: {
        kind: 'visit',
        spots: [
          {
            id: 'cross', poi: 'dunwich_whippoorwills', spot: [1.4, -1.3], hold: 6,
            seen: 'One leaves off, and then the one beside it, and it goes along the branches. I had not known how loud it was. She has turned her face to the hills, with her mouth a little open.',
          },
        ],
      },
      note: 'The birds keep time with whoever breathes near them, and Lavinia can hear nothing else. I am to stand by the cross under the dead tree, a few breaths long, and do nothing.',
    },
    {
      goal: { kind: 'answer', npc: ID, question: 'asked_for_me' },
      note: 'It is quiet on the ridge. Lavinia Whateley wants to know whether her boys ever asked for her.',
    },
  ],
  done: 'Lavinia Whateley wanted to know whether her boys ever asked for her, and I told her.',
  reward: { echoes: 7000, insight: 1 },
};

/** What both ways of telling her the truth end in. */
const ARMS: readonly string[] = [
  '[tiredly] [pause] I guess I c\'n put my arms daown.',
  seen('She looks at her hands as if she did not know where people keep them. In the end she sits, and puts them in her lap.'),
];

const RIDGE = { poi: 'dunwich_whippoorwills', spot: [6.3, 0], face: 2.6 } as const;

export const LAVINIA: PlacePerson = {
  id: ID,
  name: 'Lavinia Whateley',
  title: 'Mother of Two',
  region: 'dunwich',
  at: [ // the same spot in all of them: what is changed is she (render/personActs/lavinia.ts)
    { ...RIDGE, told: TRUTH }, // her arms have come down: she sits
    { ...RIDGE, told: KINDNESS }, // turned to the hills, and glad
    { ...RIDGE, when: [at(QUEST, 2)] }, // the birds have stopped, and so has she
    RIDGE,
  ],
  body: { kind: 'person', look: { coat: 'rust', hat: 'none', hair: 'white', stoop: 0.25 }, figure: ID },
  act: { kind: 'own', heeds: true, calm: true },
  bulk: { radius: 0.35, height: 1.55, aim: 1.3 },
  hail: 'A woman on the ridge',
  light: 'moon',
  placeSays: [
    { told: [PAW, KINDNESS], line: 'There are two of them on the ridge now, a little apart. When he holds his breath, the birds stop.' },
    { told: PAW, line: 'There are two of them on the ridge now, a little apart. Neither has said anything.' },
    { told: KINDNESS, line: 'The birds are calling in time with my breath. She is listening past them.' },
    { told: TRUTH, line: 'One bird is calling, a small one. The others have gone.' },
  ],
  quest: QUEST,
  tale: TALE,

  leads: [
    {
      by: 'mamie',
      asks: [
        {
          id: 'not_once',
          say: "Did you read the rest of Wilbur's book?",
          first: true,
          when: [at('cipher', 'done'), at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: 'dunwich_whippoorwills',
          then: [
            "[flatly] Twice. The dogs he shot. How he'd look when the rest of us were swept off.",
            '[grimly] He lived thirteen years in one house with his mother, and he never wrote her DOWN. Not once.',
            "[quietly] Lavinia. She went out on Hallowe'en, two years back, and I lay in bed and heard the birds laughing.",
            "[gruffly] There's a ridge they keep to, with one dead tree on it. You'll hear it before you see it. Somebody ought to ask how she is.",
          ],
        },
        {
          id: 'which_ridge',
          say: 'Where is this ridge?',
          when: [at('cipher', 'done'), at(QUEST, 0)],
          marks: 'dunwich_whippoorwills',
          then: ['[briskly] The one with the dead tree, black with birds. [quietly] And go civil. People never did, with her.'],
        },
        ...([1, 2] as const).map((stage) => ({
          id: `seen_her_${stage}`,
          say: 'I have met Lavinia Whateley.',
          when: [at('cipher', 'done'), at(QUEST, stage)],
          then: ["[sharply] You've SEEN her? [pause] [quietly] Was she warm enough? She never had a coat that was hers."],
        })),
      ],
      after: [
        {
          told: KINDNESS,
          lines: [
            "[quietly] They're at it still, up on that ridge. But in between I heard Lavinia, last night. SINGING. [gruffly] She hasn't sung since Wilbur was in skirts.",
          ],
        },
        {
          lines: [
            "[quietly] They've stopped, up on Lavinia's ridge. [gruffly] Two years I've slept with a pillow over my head. I took it off last night, and couldn't sleep for the quiet.",
          ],
        },
      ],
    },
  ],

  topics: [
    { told: [PAW, TRUTH, SHOES], lines: ["[peacefully] He ain't spoke yet. [confiding] I ain't goin' to be fust."] },
    { told: [PAW, TRUTH], keeps: SHOES, lines: ["[wonderingly] That's Paw. He come up an' set daown, an' he ain't said one word. He's brung my good SHOES."] },
    { told: [PAW, KINDNESS, HOLDING], lines: ["[whispers] Hush. [pause] He's holdin' it."] },
    { told: [PAW, KINDNESS], keeps: HOLDING, lines: ["[whispers] That's Paw. He's brung my good shoes. He holds his breath, an' they hush, so's I c'n listen. [wonderingly] Then he does it AGIN."] },
    { told: [TRUTH, heardKey(ID, 'sat_down')], lines: ["[drowsily] There's jest the one left. He's a little feller, he dun't know no better. Let him holler."] },
    { told: TRUTH, keeps: heardKey(ID, 'sat_down'), lines: ["[contentedly] Look at me, settin' daown. I ain't set daown since Wilbur l'arned to walk."] },
    { told: KINDNESS, lines: ["[happily] I thought I had 'em, a while back. It was only the wind. It'll be them next time."] },
    { when: [at(QUEST, 2)], told: heardKey(ID, 'the_brook'), lines: ["[listening] No. [pause] They ain't callin'."] },
    {
      when: [at(QUEST, 2)],
      keeps: heardKey(ID, 'the_brook'),
      lines: ["[whispers] Thar. That's the brook. [pause] I'd forgot there was a brook.", "[listening] No. [pause] They ain't callin'."],
    },
    { told: PAW, when: [at(QUEST, 1)], lines: ["[whispers] That's Paw. Dun't ye mind him. By the cross, an' breathe slow."] },
    { when: [at(QUEST, 1)], lines: ["[whispers] By the cross thar. Jest stand, an' breathe slow as ye can. [warmly] Ye dun't have to DO nothin'."] },
    ...asks(QUEST, [
      "[whispers] Dun't hurry, they only count ye faster. [pause] In. An' aout. Thar, that's yourn they've got.",
      "[softly] I'm Lavinny. I ain't got no breath for 'em, so they set up thar an' take it off of whoever comes.",
      "[earnestly] I've two boys. If they was to call me, I'd never hear it, not in this. [pause] Two year I been LISTENIN'.",
      "[shyly] Would ye hush 'em for me? It's only to stand by the cross thar, an' breathe slow. They lose the count.",
    ]),
  ],

  asks: {
    inquiries: [
      {
        ...ask('mamie_asked', 'Mamie Bishop asked me to come.', "[delighted] MAMIE did? [anxiously] Has she got that door shut? She come an' set with me, when I had Wilbur. The rest on 'em come to look."),
        told: SENT, first: true,
      },
      ask('whippoorwill', 'What are they saying?', "[surprised] Whippoorwill. [kindly] It's what they're called."),
      {
        ...ask('the_other_one', 'What is it that walks on Sentinel Hill?', "[proudly] That's my other one. He's biggern the barn by naow. [confiding] I used to sing to him, up through the floor."),
        alive: HORROR,
      },
      {
        ...ask('his_hair', 'What was he like, the one on Sentinel Hill?', "[softly] I never see him plain. I put my hand up in the dark once, an' felt of his head. [wonderingly] He had my HAIR."),
        slain: HORROR,
      },
      ask('aloud', "Did you read your father's books?", "[shyly] Aout loud, is haow I read. I dun't know the half of it. [carefully] Undimensioned. [pleased] Ain't that handsome? I used to say it to the hens."),
      ask('good_shoes', 'Who was their father?', "[proudly] As good a husband as ye'd find this side of Aylesbury. Paw told 'em so, at the store. [confiding] We was wed up on the hill, an' it thundered. I wore my good shoes."),
      ask('clean_apron', "What happened on Hallowe'en?", "[matter of fact] I went up. Wilbur told me not to. I'd went every year since I was a girl, an' I had a clean apron on."),
    ],
    questions: [
      {
        id: 'asked_for_me',
        when: [at(QUEST, 2)],
        asks: ['[very quietly] Ye been all over these hills. Did they ever ask for ME? Either one?'],
        replies: [
          {
            id: 'neither',
            good: GOOD.silence,
            say: 'No. Not that I ever heard.',
            keeps: TRUTH,
            then: ["[softly] No. [pause] Wilbur warn't one to ask.", "[simply] It's only that I'd ha' COME. I been standin' here so's to come.", ...ARMS],
          },
          {
            id: 'his_father',
            good: GOOD.silence,
            slain: HORROR,
            say: 'The one on the hill called out, at the end. He called his father.',
            keeps: TRUTH,
            then: [
              '[breathlessly] He could TALK? [proudly] Nobody ever told me he could talk.',
              "[slowly] His father. [pause] He'd not ha' come. He never come when I called him, neither.",
              "[simply] I'd ha' come.",
              ...ARMS,
            ],
          },
          {
            id: 'both',
            say: 'Yes. They asked for you, both of them.',
            then: [
              "[breathlessly] BOTH on 'em? [laughs softly] I told Paw they'd want me, when they was growed.",
              "[busily] Then I'd best stay right whar they c'n find me. [whispers] Hush, naow. I dun't want to miss it.",
              seen('She turns back to the hills. One after another the birds take it up again, in time with me. She smiles at them, and listens.'),
            ],
          },
        ],
      },
    ],
  },

  mutters: [
    "[calling softly] Ye c'n come up. They dun't bite.",
    '[to herself] Un. Di. Men. Sioned. [pause] [pleased] Undimensioned.',
    '[whispers] Hush. [pause] Was that one of mine?',
  ],
  hush: { told: TRUTH },
  design: {
    voice: 'A woman of fifty from the back hills of Massachusetts, with an old rural Yankee accent. The voice is high, light and soft, like that of a girl who was never much talked to. She confides: hurries a little, stops as if she had said too much, and goes on more quietly. Eager, plain and gentle, never tearful, never eerie. Very close to the microphone, next to a whisper.',
    sample: "I've two boys. If they was to call me, I'd never hear it, not in this. It's only that I'd ha' come. I wore my good shoes, an' it thundered. Whippoorwill. It's what they're called.",
  },
};
