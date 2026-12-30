/**
 * Old Wizard Whateley: who began The Dunwich Horror and died in his bed before it was done, among his neighbours' stones and within sight of his
 * own (docs/those_who_wait/old_whateley.md). The whippoorwills missed him, and keep time with his breath in case. He is wicked and sly, and
 * good company. He wants what Curtis owes him for a cow, and when he has it he owes the investigator, which he cannot bear: he offers what he
 * has left, the long chant (the deed). Or he can be made to laugh, and then they have him. Or he can be told where his daughter is: then
 * he goes and sits by her (lavinia.ts), and holds his breath so that her birds are quiet.
 */

import { ASK_KEY } from '../asks/common';
import { GOOD, WEIGHT } from '../outside';
import { heardKey, replyKey, turningKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, GOLD, HORROR] = ['old_whateley', 'square', 'price_of_a_cow', 'dunwich_horror'];
const [CHANT, LAUGHED, WENT] = [replyKey(ID, QUEST, 'the_chant'), replyKey(ID, QUEST, 'no_card'), replyKey(ID, QUEST, 'her_ridge')];

const TALE: QuestDef = {
  title: 'Square',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'Curtis Whateley sold the old wizard a cow that came home again by herself, and has had the price of her on his mind ever since. People see the old man sitting in the burying ground, by the one stone that looks the wrong way. I am to tell him that they are square.',
    },
    {
      goal: { kind: 'fetch', thing: GOLD },
      note: 'They are not square. Curtis brought the gold piece back as far as the old cattle barn, the one that is boarded to the eaves, threw it down and ran. I am to find it there and bring it up to old Whateley.',
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUEST },
      note: 'I have the gold piece. It is for old Whateley, among the stones of the burying ground. He says that he will see me right.',
    },
  ],
  done: 'The price of the cow is paid. Old Whateley and I are square.',
  reward: { echoes: 9000, insight: 1 },
};

export const OLD_WHATELEY: PlacePerson = {
  id: ID,
  name: 'Old Whateley',
  title: 'Of the decayed Whateleys',
  region: 'dunwich',
  at: [
    { poi: 'dunwich_old_plot', spot: [0.5, 1.8], untold: [LAUGHED, WENT] },
    { poi: 'dunwich_whippoorwills', spot: [7.8, -3.2], face: 0.79, told: WENT },
  ],
  body: { kind: 'person', look: { coat: 'black', hat: 'none', hair: 'grey', beard: true, stoop: 0.5 }, figure: ID },
  act: { kind: 'own', heeds: true, calm: true },
  bulk: { radius: 0.4, height: 1.35, aim: 1.1 },
  hail: 'An old man in a nightshirt',
  quietAfter: { when: [at(QUEST, 'done')] },
  placeSays: [
    { told: CHANT, line: 'He has seen me from the gate, and is moving over to make room on the stone.' },
    { told: LAUGHED, line: 'There is nobody among the stones. The birds in the black tree have eaten well, and are asleep.' },
    { told: WENT, line: 'There is nobody among the stones. One of them has been sat on for years, and is still warm.' },
  ],
  quest: QUEST,
  tale: TALE,
  things: {
    [GOLD]: { poi: 'dunwich_whateley_barn', name: 'The Price of a Cow', found: 'A gold piece as broad as a watch, with a king on it. No bank would know him.' },
  },
  deeds: {
    chant_learned: { weight: WEIGHT.wrong, about: ID, realm: 'dunwich', line: 'I let old Whateley teach me the long chant.' },
  },

  leads: [
    {
      by: 'curtis',
      asks: [
        {
          id: 'two_alderneys',
          say: 'What had you to do with the other Whateleys?',
          when: [at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: 'dunwich_old_plot',
          then: [
            "[uneasily] Sold the old wizard two Alderneys, the year the boy was born. He paid in gold, with a king on it nobody'd heard tell of.",
            "[gruffly] One of 'em come home by herself, inside the week. I took the price of her back to him. [shamefaced] Near as I DARED.",
            "[low voice] Four year he's been dead, and folks see him yet, settin' in the burying ground, by the one stone that looks the wrong way. [grimly] Go and tell him we're square. I ain't goin'.",
          ],
        },
        {
          id: 'wrong_way',
          say: 'Where does the old wizard lie?',
          when: [at(QUEST, 0)],
          marks: 'dunwich_old_plot',
          then: ["The burying ground. One stone looks the wrong way. [dryly] Can't miss it. I've TRIED."],
        },
        ...([1, 2] as const).map((stage) => ({
          id: `met_him_${stage}`,
          say: 'I have met old Whateley.',
          when: [at(QUEST, stage)],
          then: ["[slowly] Met him. [pause] [resigned] What's he say I owe?"],
        })),
      ],
      after: [
        { told: CHANT, lines: ["[warily] Don't hum that here. [pause] My cows got up, just now, the lot of 'em, and stood lookin' at the WALL."] },
        { told: LAUGHED, lines: ["[uneasily] Whippoorwills was at it all night, up at the burying ground. Laughin' like a wedding. [pause] I never knew HIM to see a joke."] },
        { lines: ["[uneasily] I went by the burying ground with a lantern. He's gone. There was a gold piece left on the wall, right where I'd see it. [pause] I ain't touchin' it."] },
      ],
    },
  ],

  topics: [
    { told: LAUGHED, lines: [seen('He flaps his hand at me to go away. He has no breath to say it with.')] },
    { told: [WENT, heardKey(ID, 'saving')], lines: ['[gasping] Drat ye. I was up to NINETY.'] },
    { told: WENT, keeps: heardKey(ID, 'saving'), lines: ["[gruffly] I ain't talkin'. I'm savin' my breath."] },
    { told: [CHANT, heardKey(ID, 'goes_sour')], lines: ["[slyly] Ye been hummin' it. [pause] Dun't tell ME ye ain't."] },
    { told: CHANT, keeps: heardKey(ID, 'goes_sour'), lines: ["[cheerfully] Say it over, nights. It goes sour if ye dun't use it."] },
    { when: [at(QUEST, 2)], told: heardKey(ID, 'bit_it'), lines: ["[irritably] I'm owin' ye yit, an' it ITCHES."] },
    {
      when: [at(QUEST, 2)],
      keeps: heardKey(ID, 'bit_it'),
      lines: [
        seen('He bites it, looks at the mark of his teeth in it, and puts it away inside his coat.'),
        "[contentedly] Thar. Curtis an' me is square. [pause] [irritably] Naow it's ye I'm owin', an' I can't abide it.",
      ],
    },
    { when: [at(QUEST, 1)], lines: ["[wheezes] The big barn, boarded to the eaves. It's only money, it wun't bite ye. [pleasantly] Mind the rest of it. I left it kind o' LIVED in."] },
    ...asks(QUEST, [
      "[wheezing] Set daown. Not thar. That un's a Bishop, an' she kicks.",
      seen('He holds his breath. Every bird in the black tree stops with him. He lets it go, and they go on, and he looks to see how I liked it.'),
      "[smugly] They missed me, four year ago, an' they're awful sore abaout it. I keep it slow an' even naow. I dursn't LAUGH.",
      "[amused] If Curtis Whateley says he's square with me, he ain't. I give him gold fer two Alderneys, an' one on 'em walked home.",
      "[wheedling] He brung the money back as fur as my barn, an' hove it daown, an' run. It's layin' thar yit. Fetch it up here, an' I'll see ye right.",
    ]),
  ],

  asks: {
    inquiries: [
      { ...ask('the_view', 'What will you say to her?', '[gruffly] That I come up fer the view.'), told: WENT },
      ...[
        {
          ...ask(
            'silver_key',
            ASK_KEY,
            "[slyly] A key? What ye want's the long chant, an' that's page seven hunderd an' fifty-one. [pause] But they's one thing the same fer both. Ye turn, an' ye hark fer the answer. [low voice] From the HILL, naow. Not aout o' the air.",
          ),
          first: true as const,
          met: 'kuranes',
          keeps: turningKey(ID),
        },
        ask('other_way', 'Why does your stone face the other way?', "[huffily] It dun't. It's all the REST on 'em."),
        ask('cattle', 'What did you want with so many cattle?', '[pleasantly] Milk.'),
        {
          ...ask('shells', 'How does one put it down, the thing on the hill?', "[proudly] Lavinny's other boy? Ye dun't. [amused] Curtis'll sell ye shells fer it. Let him. Shot only TICKLES him."),
          alive: HORROR,
        },
        {
          ...ask('osborns_store', "It called its father's name, on the top of Sentinel Hill.", "[triumphantly] I TOLD 'em so! I stood up in Osborn's store an' told 'em, the week they was born. [pause] [eagerly] Did he come? [pause] No. He wouldn't."),
          slain: HORROR,
        },
        ask('missed', 'How did they come to miss you?', "[smugly] I held it in. They was all set to ketch it comin' aout, an' it never come."),
      ].map((q) => ({ ...q, untold: [LAUGHED, WENT] })),
    ],
    questions: [
      {
        id: QUEST,
        when: [at(QUEST, 2)],
        asks: [
          "[slyly] I wun't part with the same gold twicet. But I c'n larn ye the long chant, that opens up the gates to Yog-Sothoth. [confiding] My book hed that leaf gone. I've hed it off the hills sence, settin' here.",
          "[curious] Wilbur was to git it aout o' the complete edition. How'd he make aout?",
          "[offhand] An' ye ain't seen my gal, I s'pose. Nowhar?",
        ],
        replies: [
          {
            id: 'the_chant',
            say: 'Teach me the long chant.',
            deed: 'chant_learned',
            then: [
              "[delighted] I KNOWED it. [pause] Say it arter me. Dun't stop fer breath, whatever ye see.",
              seen('It is long. Toward the end I find that I know what comes next. When it is over the hill answers, once, low down, and all the birds have turned round to look at me.'),
              "[contentedly] Thar. Naow I dun't owe ye nothin'.",
            ],
          },
          {
            id: 'no_card',
            good: GOOD.silence,
            say: 'They would not lend it to him. He had no library card.',
            then: [
              "[wheezing] No CARD? [pause] [laughing] Sech a FATHER as that boy's got, an' they ast him fer his card!",
              seen('He cannot get his breath back. The whole tree goes up at once and comes down round him, and they are laughing too, in time with him.'),
              "[laughing helplessly] Oh, drat ye. That's a GOOD un.",
            ],
          },
          {
            id: 'her_ridge',
            good: GOOD.wrong,
            met: 'lavinia',
            say: 'I have met her. She is on the ridge with the dead tree.',
            then: [
              seen('He does not say anything. He has forgotten to breathe, and the birds have stopped.'),
              "[hoarsely] With the BIRDS. [pause] That was my place. I give 'em the slip, an' they went an' took Lavinny.",
              "[roughly] Git along with ye. I got to find a pair o' shoes.",
            ],
          },
        ],
      },
    ],
  },

  mutters: [
    "[calling] Hi! Over here. I've had nobody to talk to but Bishops.",
    "[breathing in slowly] [pause] Keep UP, can't ye.",
    '[hums, wheezing] [pause] [to himself] Wilbur allus went flat on that.',
  ],
  hush: { told: WENT },
  design: {
    voice: "A man of eighty from the back hills of Massachusetts, thin and tough, with a thick old rural Yankee accent. The voice is dry, high and cracked, with a wheeze under it: he breathes slowly, loudly and on purpose between the phrases. Sly, proud and hospitable, very much amused by himself, like a horse trader at a stove. Wicked, and never sinister about it. Close, as if on the same bench.",
    sample: "Set daown. Not thar. That un's a Bishop, an' she kicks. I give him gold fer two Alderneys, an' one on 'em walked home. It's only money, it wun't bite ye. Fetch it up here, an' I'll see ye right.",
  },
};
