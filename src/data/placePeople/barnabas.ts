/**
 * Barnabas Marsh, who owns the refinery at Innsmouth and goes to live in the sea at high water, and his wife from Ipswich, whom he has not let
 * see him for nine years (docs/those_who_wait/barnabas.md). His lips no longer meet. So he never says a word with an m, a b or a p in it, not
 * in one line of his, and cannot say her name, his own, or either of the two notes that he has written her: keep to it in every tongue.
 */

import { GOOD, WEIGHT } from '../outside';
import { heardKey, laidKey, replyKey } from '../outsideKeys';
import type { LaySpot, QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { Company, PlacePerson } from './types';

const [ID, QUEST, QUESTION, NOTE] = ['barnabas', 'still_in_his_clothes', 'two_notes', 'marsh_note'];
const [WORKS, STATION, LANDING] = ['innsmouth_refinery', 'innsmouth_branch_station', 'innsmouth_devil_reef'];
const said = (reply: string): string => replyKey(ID, QUESTION, reply);
const [HOME, COME, WINE, POURED] = ['home', 'come', 'wine', 'poured'].map((spot) => laidKey(NOTE, spot)) as [string, string, string, string];
const [FAREWELL, CROOKED, NEVER_OLD] = [heardKey(ID, 'farewell'), heardKey(ID, 'crooked'), heardKey(ID, 'never_old')];
const [NO_TRAIN, GOUT, HER_VOICE] = [heardKey('mrs_marsh', 'no_train'), heardKey('mrs_marsh', 'gout'), heardKey('mrs_marsh', 'her_voice')];

const HE_CAN_WRITE = 'He cannot say it any more. He can still write it.';

/** What she is given, by what was said to him; and with the flask, whether she is given that. */
const HERS: readonly LaySpot[] = [
  {
    kind: 'with', id: 'home', npc: 'mrs_marsh', told: said('go'), say: HE_CAN_WRITE,
    then: [
      seen('She turns up her veil to read it, and takes a long time over six words.'),
      '[softly] I got down at this platform in 1877, with this trunk. [pause] He had hired a BAND.',
      "[briskly] Well. I know the way. [pause] He told me it was gout. I've lived in Innsmouth fifty-one years.",
    ],
  },
  {
    kind: 'with', id: 'come', npc: 'mrs_marsh', told: said('come'), say: HE_CAN_WRITE,
    then: ["[reading] Come and see me. [pause] Nine years I've been asking him that.", '[briskly] Give me your arm. No, leave the trunk.'],
  },
  {
    kind: 'with', id: 'wine', npc: 'mrs_marsh', told: said('sea'), deed: 'salt_wine', say: 'He sends this with it. It is wine.',
    then: ['[touched] He remembers that I feel the cold.', seen('She turns up her veil and drinks it all, sitting very straight.'), "[puzzled] It's rather salt."],
  },
  {
    kind: 'with', id: 'poured', good: GOOD.wrong, npc: 'mrs_marsh', told: said('sea'), say: 'There was a flask with it. I poured it away.',
    then: ["[quietly] Did you? [pause] I won't tell him. He'd have meant it kindly.", '[briskly] Come and see me, it says. Give me your arm. No, leave the trunk.'],
  },
];

const TALE: QuestDef = {
  title: 'Still in His Clothes',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'Old Barnabas Marsh, of the Innsmouth refinery, has not been seen about for ten years. Zadok Allen says that he will take to the water any tide now, but that he still wears clothes. If he has his hat on, he will talk.',
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUESTION },
      note: 'Old Marsh goes to live in the sea at high water. His wife is waiting for word of him, and he has written her two notes. One says GO HOME TO IPSWICH, MY DEAR, and the other says COME AND SEE ME. I am to tell him which.',
    },
    {
      goal: { kind: 'lay', thing: NOTE, at: HERS },
      note: 'I have a note for Emmeline Marsh. She is sitting on her trunk at the Rowley Branch Station, where no train has called for years.',
    },
  ],
  done: 'I took his note to Emmeline Marsh.',
  reward: { echoes: 9000, insight: 1 },
};

const WIFE: Company = {
  id: 'mrs_marsh',
  name: 'Emmeline Marsh',
  title: 'From Ipswich',
  at: [
    { poi: WORKS, spot: [0.8, 0.2], face: 0.2, told: COME },
    { poi: WORKS, spot: [0.8, 0.2], face: 0.2, told: POURED },
    { poi: LANDING, spot: [13, -0.4], face: Math.PI, told: WINE },
    { poi: STATION, spot: [-0.3, 10.4], face: 1.57, up: 0.3, untold: HOME }, // on the platform's boards, past the last post, looking along the rails
  ],
  body: { kind: 'person', look: { coat: 'black', hat: 'none', hair: 'white' }, figure: 'mrs_marsh' },
  act: { kind: 'own', calm: true },
  hail: 'A small woman in a veil',
  light: 'lantern',
  topics: [ // (`just`: at the same meeting; true on the platform and where she goes, for she is gone as soon as nobody looks)
    { told: HOME, lines: ['[looking along the rails] It rained on that band. [pause] They played right through.'] },
    { told: [WINE, HER_VOICE], lines: ['[slowly] He is very kind. There is a garden.'] },
    { just: true, told: WINE, lines: ['[listening] Is that the TIDE? [pause] I never used to hear it.'] },
    { told: WINE, keeps: HER_VOICE, lines: ["[hoarsely] I can't say what he's called. [pause] It won't shut, in front."] },
    { told: GOUT, lines: ["[busy] I've sent the clerks for my trunk. They're very willing, poor things."] },
    { just: true, told: COME, lines: ["[briskly] He won't have eaten. [pause] He never does, with a letter to write."] },
    { told: COME, keeps: GOUT, lines: ["[fondly] Gout! [pause] Stand still, Barnabas. You've got it in crooked."] },
    { just: true, told: POURED, lines: ["[briskly] He won't have eaten. [pause] He never does, with a letter to write."] },
    { told: POURED, keeps: GOUT, lines: ["[fondly] Gout! [pause] Stand still, Barnabas. You've got it in crooked."] },
    {
      when: [at(QUEST, 2)],
      lines: [
        "[without turning round] You've come from the works, by the smell. [pause] Is he dressed?",
        seen('She sees the envelope, and does not take it yet.'),
        "That's my name. [quietly] Nine years he has talked to me through a door, and he's never once said it. I thought he'd gone off it.",
      ],
    },
    { told: NO_TRAIN, lines: ["[dryly] I know there isn't one. I can read a timetable."] },
    { keeps: NO_TRAIN, lines: ["[politely] No, thank you, I have all I need. I'm waiting for a train."] },
  ],
  mutters: ['[under her breath] Fifty-one years.', '[to herself] I ought to have worn the other gloves.', seen('She looks at the small watch pinned to her coat, and turns it face down again.')], // (true wherever she stands; and with no m, b or p, for after the wine)
  design: {
    voice: "A small, upright woman of seventy-two from a respectable Massachusetts town, born in 1856. Light, dry, clear old voice, a little worn at the edges, plain New England speech with soft r's. Practical and brisk, with humour kept to herself and great tenderness that she would rather one did not notice. Not frail, not sweet, never tearful. Very close to the microphone, in the open air, no echo.",
    sample: "No, thank you, I have all I need. I'm waiting for a train. I know there isn't one. I can read a timetable. He told me it was gout. I've lived in Innsmouth fifty-one years.",
  },
};

export const BARNABAS: PlacePerson = {
  id: ID,
  name: 'Barnabas Marsh',
  title: 'Of the Marsh Refining Company',
  region: 'innsmouth',
  at: [
    { poi: LANDING, spot: [13, 1], face: Math.PI, told: HOME, untold: FAREWELL },
    { poi: LANDING, spot: [13, 1], face: Math.PI, told: WINE },
    { poi: WORKS, spot: [1.2, 1.6], face: -1.2, untold: HOME },
  ],
  body: { kind: 'person', look: { coat: 'black', hat: 'fedora', hair: 'white', stoop: 0.5 }, figure: ID },
  act: { kind: 'own', heeds: true },
  hail: 'A gentleman in a frock coat',
  light: 'lantern',
  quietAfter: { when: [at(QUEST, 'done')] },
  placeSays: [{ told: HOME, line: 'Under the smell of fish, there is a gardenia somewhere.' }],
  company: [WIFE],
  quest: QUEST,
  tale: TALE,
  things: {
    [NOTE]: { poi: '', name: 'A Note to Emmeline', found: 'The name is written out very large and clear, by a man who used to say it.' },
  },
  deeds: { salt_wine: { weight: WEIGHT.wrong, about: ID, realm: 'innsmouth', line: 'I told Emmeline Marsh that it was wine.' } },

  leads: [
    {
      by: 'zadok',
      asks: [
        {
          id: 'old_marsh',
          say: 'Would anybody else in this town talk to me?',
          first: true,
          when: [at('zadok', 'done'), at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: WORKS,
          then: [
            "[low] Old Barnabas Marsh, mebbe. He's about changed. Can't shet his eyes no more, and he's all out o' shape. But they say he still wears clothes.",
            "He'll take to the water soon. [grudgingly] He give me a cigar once. Down to the refin'ry, nights. If he's got his hat on, he'll talk.",
          ],
        },
        {
          id: 'old_marsh_go',
          say: 'Where do I find old Marsh?',
          when: [at('zadok', 'done'), at(QUEST, 0)],
          marks: WORKS,
          then: ["The refin'ry. There's smoke comin' out of a chimbly that's got no business smokin'. [low] Mind the yard."],
        },
        {
          id: 'old_marsh_met',
          say: 'I have seen old Marsh.',
          when: [at('zadok', 'done'), at(QUEST, 1)],
          then: ["[eagerly] Had he got his hat on? [pause] Then he ain't gone yet."],
        },
        {
          id: 'old_marsh_wife',
          say: 'I have a letter for his wife.',
          when: [at('zadok', 'done'), at(QUEST, 2)],
          then: ["[quietly] I seen her go by with her trunk. She come from Ipswich, and she never done nothin' to nobody. [pause] I took my cap off."],
        },
      ],
      after: [
        { told: [HOME, FAREWELL], lines: ['[very low] I seen him. Out on the reef, and he WAVED. [pause] I waved back. God forgive me.'] },
        { told: HOME, lines: ["[low] He's gone down to the landin'. Right across this square, on foot, with a flower in his coat. [pause] Ten year since anybody seen him."] },
        { told: COME, lines: ["[gruffly] She's had a rockin' chair sent over to the refin'ry. [pause] Fifty years, and I never heard nobody laugh in there afore."] },
        { told: POURED, lines: ["[gruffly] She's had a rockin' chair sent over to the refin'ry. [pause] Fifty years, and I never heard nobody laugh in there afore."] },
        { lines: ["[whispers] I seen his wife, down by the landin'. She looked at me, and looked at me, and never shet her eyes once. [pause] And her from Ipswich."] },
      ],
    },
  ],

  topics: [
    { told: [WINE, NEVER_OLD], lines: ["[quietly] She looks at the water. [pause] She hasn't asked for her sister."] },
    { told: WINE, keeps: NEVER_OLD, lines: ["[brightly] She'll never grow old. [pause] She doesn't say a great deal."] },
    { told: [HOME, FAREWELL], lines: ['[kindly] Do go in, out of the cold. One feels it so, in shoes.'] },
    {
      told: HOME,
      keeps: FAREWELL,
      lines: [
        seen('There are heads in the water, close in, nine or ten of them, and all of them are turned to him. A long hand is held out already.'),
        "[proudly] You see, they've all turned out. That's the eldest, with her hand out. She never could wait.",
        '[quietly] Did she go? [pause] Good. I shall write to her. The ink is the only difficulty.',
        "[lightly] I'll wave, when we get there. Do look out for it.",
      ],
    },
    { told: CROOKED, lines: ["[contentedly] The sea can wait. It isn't as if it closes."] },
    { told: POURED, keeps: CROOKED, lines: ["[under his breath] It didn't take, that cordial. [pause] I was never so glad of anything."] },
    { told: COME, keeps: CROOKED, lines: ["[happily] She says the flower's crooked. [pause] She says it was ALWAYS crooked."] },
    { when: [at(QUEST, 2)], lines: ["[anxiously] She's at the station still? [pause] She will have had nothing hot."] },
    { when: [at(QUEST, 1)], lines: ["[politely] The tide has turned, and I've still got the two of these."] },
    ...asks(QUEST, [
      seen('A frock coat, a gardenia, a grey felt hat set quite straight. He gets down from his stool when he sees me, and it takes him some time.'),
      "[courteously] Do forgive the hat. Without it, visitors don't know where to look.",
      '[amused] I was the great dandy of this county, until the tailor gave out. [lightly] I retire at high water. The elder daughters went on ahead, and they say the gardens are extraordinary.',
      "[quieter] There is a wife. Fifty-one years. She hasn't seen any of this. We talk through a door, and she thinks that it's gout.",
      "She has gone down to the old railway station with a trunk, and there she sits until I send word. I've written two notes. [embarrassed] I can't say either one aloud. It won't shut, in front.",
      seen('He touches his mouth. His lips do not meet. "Go home to Ipswich, my dear," says one note, and the other, "Come and see me." Both are addressed to Emmeline.'),
    ]),
  ],

  asks: {
    inquiries: [
      ask('courting', 'How did you win her?', '[amused] In lilac gloves. Her uncles threw us in the river, the gloves and I. [pause] I was under for half an hour. They got quite anxious.'),
      ask('hurt', 'Does it hurt?', '[considering] It itches. And one hears the tide through a wall, which I rather like.'),
      ask('ever', 'And will you live for ever?', '[dryly] So they say. One wonders what there is to do on Sundays.'),
      ask('ledgers', 'What is in the books?', '[lightly] Fish on the left, and gold on the right. There is a third row, that grandfather left without a heading. [pause] I never asked.'),
      ask('clerks', 'Are those your people in the yard?', '[apologetically] The clerks. Did they go for you? They are dreadfully shy.'),
    ],
    questions: [
      {
        id: QUESTION,
        when: [at(QUEST, 1)],
        asks: ["[politely] I've sat two nights over these. Which one ought she to have?"],
        leave: 'I should like to think about it.',
        replies: [
          {
            id: 'go',
            good: GOOD.silence,
            say: 'Send her home.',
            then: [
              '[slowly] Yes. That is the decent one. [lightly] Her sister always said it would not last.',
              "Once she's gone I shall walk down to the landing. Do look in, if it isn't out of your way. [anxiously] And if she asks, I was dressed.",
            ],
          },
          {
            id: 'come',
            good: GOOD.silence,
            say: 'Ask her to come and see you.',
            then: ['[startled] Like THIS? [pause] Then I shall want a fresh flower.', "[hurriedly] If she asks, I was dressed. And it's gout."],
          },
          {
            id: 'sea',
            say: 'Send for her, and take her down with you.',
            then: [
              '[very low] The clergy have a cordial for that. One needn\'t tell her what it does. [pause] She would never grow old.',
              seen('He puts "Come and see me" into its envelope, and sets a small stoppered flask beside it. His hand is not steady.'),
              "[quietly] She feels the cold. Say that it's wine.",
            ],
          },
        ],
      },
    ],
  },

  mutters: ['[to himself] Fish on the left. Gold on the right.', "[calling] It's all right, walk in. They only stare.", seen('He wets one gloved finger in a saucer, and turns a page that is too wet to turn.')],
  hush: { when: [at(QUEST, 'done')] },
  design: {
    voice: 'A courteous old gentleman of seventy-odd, head of an old New England counting-house, born in 1852, once the best dressed man in his county. Light, cultivated baritone, amused, vain and kind, very good manners. There is a little water in the voice, a soft wet edge to the s, a faint gulp for breath between sentences, as if the mouth did not quite close. Never croaking, never sinister. Close to the microphone, no echo.',
    sample: "Do forgive the hat. Without it, visitors don't know where to look. There is a wife. Fifty-one years. We talk through a door, and she thinks that it's gout. She feels the cold.",
  },
};
