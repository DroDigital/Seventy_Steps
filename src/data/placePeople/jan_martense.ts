/**
 * Jan Martense, the one of his house in The Lurking Fear who went away, and who came back (docs/those_who_wait/jan_martense.md): on his feet
 * beside his own grave behind the mansion, with his pack on. His brothers killed him in 1762, and whatever has crept out of that house since
 * was laid to him. He wants something on the grave: the first tile of his old chimney, where the prodigal son rides away. A friend did come
 * for him, and nobody has told him. What is cut under the tile is for the investigator to say, and whoever passes can read it afterwards.
 */

import { GOOD } from '../outside';
import { askedKey, heardKey, replyKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, TILE] = ['jan_martense', 'gone_for_a_soldier', 'first_tile'];
const [TRUTH, ALBANY, THEIRS] = [replyKey(ID, QUEST, 'by_his_brothers'), replyKey(ID, QUEST, 'to_albany'), replyKey(ID, QUEST, 'by_lightning')];
const SENT = askedKey('munroe', 'got_wrong');
const NEWS = heardKey('munroe', 'gifford_came'); // that a friend came for him: Munroe tells whomever he sends, and whoever found Jan first

const TALE: QuestDef = {
  title: 'Gone for a Soldier',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'Arthur Munroe got one story wrong. Jan Martense never haunted anybody: his brothers killed him, and a friend of his rode up from Albany to look for him, twice, the second time with a spade. Jan is by a bare grave behind the Martense Mansion in Vermont, and nobody has told him.',
    },
    {
      goal: { kind: 'fetch', thing: TILE },
      note: 'There is nothing on Jan Martense\'s grave. He would like the first tile of the chimney that was in his room, with the prodigal son on a horse. It came down with the wall, and lies in the rubble round the far side of the Martense Mansion.',
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUEST },
      note: 'I have the tile with the rider. Jan Martense is waiting for it beside his grave, behind the Martense Mansion.',
    },
  ],
  done: "There is something on Jan Martense's grave now. He would have me take the buttons off his coat. They are silver.",
  reward: { echoes: 8500, silver: 10 },
};

export const JAN_MARTENSE: PlacePerson = {
  id: ID,
  name: 'Jan Martense',
  title: 'Late of the Colonial Army',
  region: 'vermont',
  at: [{ poi: 'vermont_martense', spot: [12, -3.2], untold: ALBANY }],
  body: { kind: 'person', look: { coat: 'rust', hat: 'none', hair: 'dark' }, figure: ID },
  act: { kind: 'own', heeds: true, calm: true },
  hail: 'A man in a three-cornered hat',
  quietAfter: { when: [at(QUEST, 'done')], untold: THEIRS },
  placeSays: [
    { told: TRUTH, line: 'A tile is set in the half stone, a man on a horse, and under it: Jan Martense. Killed by his brothers.' },
    { told: ALBANY, line: 'A tile is set in the half stone, a man on a horse, and under it: Jan Martense. Gone to Albany.' },
    { told: THEIRS, line: 'Under the tile it says: Jan Martense. Struck by lightning. There are the prints of bare feet all round it, and of one pair of shoes.' },
  ],
  quest: QUEST,
  tale: TALE,
  things: {
    [TILE]: { poi: 'vermont_martense', name: 'The First Tile', found: 'Blue on white, and not a corner off it. A young man rides away from a house. He has a feather in his hat.' },
  },

  leads: [
    {
      by: 'munroe',
      asks: [
        {
          id: 'got_wrong',
          say: 'Did you ever get a story wrong?',
          when: [at('the_window', 'done'), at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: 'vermont_martense',
          keeps: NEWS,
          then: [
            "[ruefully] One. Jan Martense. He went for a soldier, and he came home, and his brothers beat his head in. The whole county has called it HIS ghost ever since. I had it written that way.",
            "[low voice] He had a friend in Albany who got no more letters. Gifford. He rode up the September after, and they told him it was lightning. [pause] In a week he was back, with a spade. I've read his diary.",
            "[wryly] Nobody has told Jan. He's behind the old house, by a grave with nothing on it. Tell him that Gifford came. [pause] The paper regrets the error.",
          ],
        },
        {
          id: 'which_one',
          say: 'How shall I know Jan Martense?',
          when: [at('the_window', 'done'), at(QUEST, 0)],
          marks: 'vermont_martense',
          then: ["[dryly] He'll be the one who isn't DIGGING."],
        },
        ...([1, 2] as const).map((stage) => ({
          id: `met_him_${stage}`,
          say: 'I have met Jan Martense.',
          when: [at('the_window', 'done'), at(QUEST, stage)],
          told: SENT,
          then: ['[eagerly] Did you tell him about the spade?'],
        })),
        {
          id: 'tell_him',
          say: 'I have met Jan Martense.',
          when: [at('the_window', 'done')],
          met: ID,
          untold: [SENT, ALBANY], // (found first, and not gone yet: the news can still be brought him)
          keeps: NEWS,
          then: [
            '[eagerly] Then tell him that Gifford came. His friend, from Albany. They said it was lightning, and in a week he was back, with a spade.',
            '[ruefully] I had it printed that the ghost was HIS. [pause] The paper regrets the error.',
          ],
        },
      ],
      after: [
        { told: TRUTH, lines: ['[soberly] Killed by his brothers. A hundred and sixty years we had it wrong, and it takes four words.'] },
        { told: ALBANY, lines: ['[amused] Gone to Albany. I was a newspaperman for fifteen years, and I never wrote a line as good as that.'] },
        { lines: ["[slowly] Struck by lightning. [pause] That's what the BROTHERS gave out."] },
      ],
    },
  ],

  topics: [
    { told: ALBANY, lines: ['[briskly] Four days, if the ferry is running. Good night to you.'] },
    { told: [TRUTH, heardKey(ID, 'an_egg')], lines: ["[dryly] My uncle came up to look at it. He can't read. [pause] I read it to him."] },
    { told: TRUTH, keeps: heardKey(ID, 'an_egg'), lines: ['[at ease] A woman came by with baskets, and stopped, and read it through. She left me an EGG.'] },
    { told: [THEIRS, heardKey(ID, 'stubborn')], lines: ["[pleasantly] They have laid a place for me. There's soup."] },
    { told: THEIRS, keeps: heardKey(ID, 'stubborn'), lines: ["[wondering] It thundered, a while ago. It's a FINE thing, once one leaves off being stubborn."] },
    { when: [at(QUEST, 2)], told: heardKey(ID, 'got_up'), lines: [seen('He has stood the tile against the half stone, where the lamp falls on it.')] },
    {
      when: [at(QUEST, 2)],
      keeps: heardKey(ID, 'got_up'),
      lines: [
        seen('He turns it to the lamp. A young man on a horse, with a feather in his hat. The house behind him is very small.'),
        seen('It thunders, out of a clear sky. Under the ground, all together, a great many things stand up. He goes on looking at the tile.'),
        '[quietly] The first night I was home it thundered, and they all got up from table. I went on with my soup. [pause] I saw them LOOK.',
      ],
    },
    { when: [at(QUEST, 1)], lines: ['[curtly] In the rubble, round the far side of the house. He has a feather in his hat.'] },
    ...asks(QUEST, [
      "[sharply] Stand. [pause] No, you've SHOES on. Come up.",
      "[stiffly] You'll have met my family. I heard you meet them. I ask your pardon for it.",
      '[formally] Jan Martense. I was six years at the war, and two years home, and I had my pack on to go again.',
      "[gruffly] There is nothing on my grave, you see. One wouldn't know that it was anybody.",
      "[stiffly] I had a chimney in my room, with the prodigal son on the tiles. The last is where he comes home, and there's a feast. [dryly] I came home on the strength of that one.",
      "[curtly] Fetch me the FIRST. He's on a horse.",
    ]),
  ],

  asks: {
    inquiries: [
      { ...ask('september', 'Gifford came for you, the September after.', '[slowly] In September? [pause] The road is very bad, in September.'), told: NEWS, first: true },
      {
        ...ask('the_spade', 'They told him it was lightning. He came back with a spade.', '[unsteadily] Jonathan did? He never had a spade in his hand in his LIFE.'),
        told: askedKey(ID, 'september'), first: true,
      },
      { ...ask('lightning', 'They say that it was lightning.', '[dryly] It came from behind.'), untold: THEIRS },
      ask('where_to', 'Where were you going?', "[warming] Albany. There's a baker by the ferry. One smells him before one sees the town. [pause] I had taken the room above."),
      ask('mounds', 'What are all these mounds?', '[curtly] Cousins.'),
      ask('silver', 'What are they afraid of, your family?', "[stiffly] Silver. We ate off it, at burials. They've not liked the sight of it since."),
    ],
    questions: [
      {
        id: QUEST,
        when: [at(QUEST, 2)],
        asks: ["[gravely] That half stone is nobody's. It will do for him. You have a knife. [pause] What will you cut under it?"],
        leave: 'I will think about it.',
        replies: [
          {
            id: 'by_his_brothers',
            good: GOOD.silence,
            say: 'Jan Martense. Killed by his brothers.',
            then: [
              '[reading it slowly] That is so.',
              "[stiffly] Folk have laid it all to me, whatever came out of that house. I've stood here and watched them run from the wrong man.",
            ],
          },
          {
            id: 'to_albany',
            good: GOOD.silence,
            say: 'Jan Martense. Gone to Albany.',
            keeps: heardKey(ID, 'leaves_off'),
            then: [
              seen('He reads it, and reads it again. He does not say anything for some time.'),
              "[low voice] There's a man there I owe a letter.",
              seen('He settles his pack. At the edge of the light he turns round, and comes back, and sets the tile straight.'),
            ],
          },
          {
            id: 'by_lightning',
            say: 'Jan Martense. Struck by lightning.',
            keeps: heardKey(ID, 'leaves_off'),
            then: [
              "[gently] That's handsomely done. My mother would have wished it so.",
              seen('It thunders again, farther off. Under the ground they stand up, and he has gone three steps toward the house with them.'),
              "[puzzled] I beg your pardon. I don't know why I did that.",
            ],
          },
        ],
      },
    ],
  },

  mutters: [
    "[calling] Who's there? Come up, where there's a light.",
    '[hums a marching tune] [quietly] They never liked that one.',
    '[gruffly] Lie down, Pieter.',
    '[to himself] Four days. Three, on a dry road.',
  ],
  hush: { told: heardKey(ID, 'leaves_off') },
  design: {
    voice: "A man of about twenty-eight, a farmer's son and an old soldier, from the Dutch families of the Hudson valley: careful, slightly formal English learned in the ranks, with a faint old Dutch colour in the consonants. A light, level baritone, dry and close, on guard. Stern and courteous, sparing of words, with a very dry humour he does not point out. When he is moved the voice gets quieter and stiffer.",
    sample: "Stand. No, you've shoes on. Come up. I was six years at the war, and two years home, and I had my pack on to go again. There's a baker by the ferry. One smells him before one sees the town.",
  },
};
