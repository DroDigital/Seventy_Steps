/**
 * Old Zebulon Whateley, of "The Dunwich Horror" (docs/those_who_wait/zebulon.md): the one who remembered "chantings in the great stone circles", who
 * "spoke aloud" when it was over, and was interrupted. He has walked in his sleep as far as the Goat's Altar in the Black Wood, with his boots on. The
 * wood sings the first half of a thing his people always sang back to, and waits, and he holds his mouth shut with both hands. He would wake for his
 * own telephone, which the Night Operator can ring. There are two ways to answer the wood: one shuts it, and the other bids it come in (the deed).
 * Whichever it is, he goes home from here; what became of him there is heard of from Dr. Morgan, who once let him be interrupted.
 */

import { ASK_HORROR, ASK_KEY } from '../asks/common';
import { GOOD, WEIGHT } from '../outside';
import { deedKey, heardKey, replyKey, turnedKey, turningKey } from '../outsideKeys';
import type { LaySpot, QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, QUESTION, PAPER] = ['zebulon', 'boots_on', 'sing_it_back', 'pinned_paper'];
const [ALTAR, HELD] = ['wood_black_altar', 'voice_in_the_tomb'];
const [SHUT, WOKE, ASKED_IN] = [replyKey(ID, QUESTION, 'shut_it'), replyKey(ID, QUESTION, 'telephone'), replyKey(ID, QUESTION, 'come_in')];
/** He has heard his telephone, and said what it is that he is holding in: once. */
const HANDED = heardKey(ID, 'it_rings');

const PUT_THROUGH = 'Would you ring this number, please? Three long.';
/**
 * The girl at the exchange, as she is by then (asks/operator.ts): awake, and her lines alive again, or every one of them dead but one, until that one
 * has been hung up; or resting, since the tall man's letter, and nobody has told her whose words it was.
 */
const EXCHANGE: readonly LaySpot[] = [
  {
    kind: 'with', id: 'exchange', npc: 'operator', undone: 'at_rest', slain: HELD, say: PUT_THROUGH,
    then: [
      "[briskly] Dunwich? That's a party line. Ring one of them, and you've rung them all. [pause] Who's the paper off?",
      seen('I tell her. For a moment there is only the hum of the board.'),
      "[softly] In his boots. [pause] [firmly] Three long. I'll keep on till somebody picks up. You get back to him.",
    ],
  },
  {
    kind: 'with', id: 'exchange_dead', npc: 'operator', undone: 'at_rest', alive: HELD, say: PUT_THROUGH,
    then: [
      "[tired] Dunwich is dead. They're all dead, but the one. [pause] Who's the paper off?",
      seen('I tell her. For a moment there is only the hum of the board.'),
      "[slowly] He's asleep, though. [pause] [firmly] Then I don't see why it shouldn't ring. Three long. I'll keep on till somebody picks up. You get back to him.",
    ],
  },
  {
    kind: 'with', id: 'exchange_rested', npc: 'operator', told: deedKey('at_rest'), untold: turnedKey('at_rest'), say: PUT_THROUGH,
    then: ['[drowsily] Three long. [yawning] I can do that lying down. [pause] There. It goes on by itself, if you lean on it. [vaguely] Is he sure that he wants to be woken?'],
  },
];

const TALE: QuestDef = {
  title: 'Boots On',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'When it was over at Dunwich, an old man began to tell Dr. Morgan and the others something, and was interrupted. Now he cannot be woken, and talks in his sleep of a black altar in a wood. If I come by there, I am to let him finish.',
    },
    {
      goal: { kind: 'lay', thing: PAPER, at: EXCHANGE },
      note: 'Old Zebulon Whateley has walked here in his sleep, with his boots on. He would wake for his own telephone. There is a paper pinned to his nightshirt: Dunwich, three long. The night operator in Arkham could ring it.',
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUESTION },
      note: 'She is ringing Dunwich, three long, and will go on until somebody picks it up. I should get back to the old man by the altar.',
    },
  ],
  done: "Old Zebulon's telephone has stopped ringing, and there is nobody by the altar.",
  reward: { echoes: 14000, insight: 1 },
};

export const ZEBULON: PlacePerson = {
  id: ID,
  name: 'Old Zebulon Whateley',
  title: 'Of Dunwich, in His Boots',
  region: 'black_wood',
  at: [{ poi: ALTAR, spot: [12.8, 2.7], untold: [SHUT, WOKE, ASKED_IN, deedKey('come_in')] }],
  body: { kind: 'person', look: { coat: 'grey', hat: 'none', hair: 'white' }, figure: 'zebulon' },
  act: { kind: 'own', heeds: true },
  hail: 'An old man with both hands over his mouth',
  light: 'moon',
  quietAfter: { told: SHUT },
  placeSays: [
    { told: SHUT, line: 'There is nobody by the altar. In all the wood there is not a hoof to be heard.' },
    { told: WOKE, line: 'There is nobody by the altar. A pipe lies in the mud where he sat, and it is cold.' },
    { told: ASKED_IN, line: 'The cloven prints lead away from the altar now. They go in a line, like people who have been told the way.' },
  ],
  quest: QUEST,
  tale: TALE,
  things: {
    [PAPER]: { poi: '', name: 'A Paper with a Pin in It', found: 'It was pinned to his nightshirt, between the shoulders. "This is Z. Whateley of Dunwich. He walks. Please telephone, three long."' },
  },
  deeds: { come_in: { weight: WEIGHT.betrayal, about: ID, realm: 'black_wood', line: 'I told an old man to ask the wood in, and he told it where he lives.' } },

  leads: [
    {
      by: 'morgan',
      asks: [
        {
          id: 'left_undone',
          say: 'Is there anything that you left undone?',
          slain: 'umr_at_tawil',
          when: [at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: ALTAR,
          then: [
            "[quietly] At Dunwich, when it was over, an old man began to tell us something. He got out one sentence. Then somebody cut in with a question, and Armitage answered it. [pause] Nobody went back to him.",
            "[lower] His people write that he went to bed in his boots, and they can't wake him. He talks of a black altar, in a wood. If you come by it, let him finish.",
          ],
        },
        {
          id: 'left_undone_who',
          say: 'Who is he, your old man?',
          when: [at(QUEST, 0)],
          marks: ALTAR,
          then: ['[quietly] Zebulon Whateley. One of the sound ones. [pause] [dryly] More or less.'],
        },
        ...([1, 2] as const).map((stage) => ({
          id: `left_undone_met_${stage}`,
          say: 'I have found him. He has his boots on.',
          when: [at(QUEST, stage)],
          then: ['[dryly] Then his feet are warm. [pause] [quietly] Did he get to the end?'],
        })),
      ],
      after: [
        { told: SHUT, lines: ["[quietly] He's awake. He told them the whole of it, sitting up in bed. His daughter took it down for us. [pause] [dryly] Armitage has it by heart already."] },
        { told: WOKE, lines: ["[quietly] He's awake, and hungry, and doesn't remember a thing. [pause] He keeps asking them where he left his pipe."] },
        { told: ASKED_IN, lines: ["[quietly] He's awake, and very cheerful. [pause] He has them lay another place at table, his daughter writes. He won't say who for."] },
      ],
    },
  ],

  topics: [
    { told: SHUT, lines: ["[feeling for the ground with one boot] Naow whar's that floor... [calling] I'm a-comin', I'm a-comin'!"] },
    { told: WOKE, lines: [seen('He does not hear me. He is listening to somebody else.')] },
    { told: ASKED_IN, lines: [seen('He is nodding and smiling to somebody among the trees, and does not hear me.')] },
    { when: [at(QUEST, 2)], told: HANDED, lines: ["[listening] Three long. [pause] It dun't stop, dew it?"] },
    {
      when: [at(QUEST, 2)],
      keeps: HANDED,
      lines: [
        seen('A long way off between the trunks, and very small, a telephone is ringing. Three long.'),
        "[listening] Thar! That's ourn. [pause] [lower] An' hark. THEY'VE left off. They're a-waitin' on me.",
        "[in a low voice] Thar's tew ways to sing it back. One shets it. That's what I was a-goin' to tell them Arkham men. [pause] T'other says, come in, an' welcome.",
      ],
    },
    { when: [at(QUEST, 1)], lines: ["[through his fingers] Three long. [pause] Tew short was Seth Bishop's."] },
    ...asks(QUEST, [
      seen('An old man in a nightshirt sits on a root before the altar, in his boots, with both hands over his mouth. He looks me up and down. Then he takes one hand away.'),
      '[wandering] Be ye from the telephone? [pause] No. Ye wouldn\'t be.',
      "[wandering] I went to bed. I wear my boots, naow, on account o' my walkin'. An' then it was all daownhill.",
      "[lower] They sing, aout thar in the trees. The fust half. Then they stop, an' WAIT for ye.",
      seen('He claps both hands to his mouth. His shoulders shake. After a while he takes the hands down again, and looks at them.'),
      "[ashamed] I know haow it goes on, ye see. We allus sung it back, up to the stones. I can't hold it much longer, an' I can't wake.",
      "[hopefully] I'd wake for the 'phone. My darter's pinned a paper on me. [pause] Behind. I can't reach it.",
    ]),
  ],

  asks: {
    inquiries: [
      {
        // (told when he has been found, as with Ward and Old Whateley: whichever answer he is given, he goes home with it, and there is nobody left to ask)
        id: 'silver_key', say: ASK_KEY, first: true, met: 'kuranes', keeps: turningKey(ID),
        then: [
          "[wandering] Key... I dun't rightly know o' no key. I heerd 'em, though, up to the stone circles. They'd put up their arms. Both arms, allus. [pause] An' then the hills'd commence to rumble.",
        ],
      },
      // (data/bossMovesLast.ts: shub_hoof, "A hoof lifted a long breath. Roll as it falls, then strike.")
      { ...ask('horror', ASK_HORROR, "[wandering] The Goat? [pause] Ye ever been kicked by a caow? She lifts it up, an' then she THINKS abaout it. Dun't ye jump then. Jump when it's a-comin' daown. Then hit her."), first: true, alive: 'shub_niggurath' },
      ask(
        'on_the_hill', 'What did you want to say, at Dunwich?',
        "[wandering] Fifteen year gone, I heerd Ol' Whateley say as haow some day we'd hear a child o' Lavinny's a-callin' its father's name. I'd got that far, an' they all went to talkin'. [pause] What I was a-COMIN' to was, they'd sent it back, an' nobody'd sung it shet.",
      ),
      ask('interrupted', 'Has nobody ever let you finish?', "[mildly] My wife did. Forty year. She'd go on a-knittin', an' then she'd say, 'An' what then, Zeb?'"),
      ask('party_line', 'Who else is on your line?', "[warmly] Everybody. I sneezed into it, onct, an' four on 'em says God bless ye. [pause] It's comp'ny, nights."),
    ],
    questions: [
      {
        id: QUESTION,
        when: [at(QUEST, 2)],
        asks: ["[tired] I could git up an' go. Or I could sing it fust. [pause] My hands is so tired. What'll I dew?"],
        leave: 'Hold on a little longer.',
        replies: [
          {
            id: 'shut_it',
            good: GOOD.betrayal,
            say: 'And what then? Sing it shut. I am listening.',
            then: [
              "[softly] That's what my wife'd say.",
              seen('He lays both hands on his knees. Then he sings it, in a cracked voice, looking straight before him. It is quite short. Nobody interrupts him.'),
              "[surprised] Wal. [pause] That's the fust time I ever got to the end.",
              "[getting up] An' that's our 'phone.",
            ],
          },
          {
            id: 'telephone',
            good: GOOD.betrayal,
            say: 'Do not sing at all. That is your telephone. Go and answer it.',
            then: [
              "[relieved] I'd ruther. [pause] It's a pity, though. I had it all ready. The way it goes is...",
              seen('He stops in the middle of the word, with his mouth open. The telephone has stopped too.'),
            ],
          },
          {
            id: 'come_in',
            say: 'Tell them to come in, then, and welcome.',
            deed: 'come_in',
            then: [
              "[doubtfully] T'other one? [pause] Wal. I s'pose it's only manners.",
              seen('He puts back his head and sings it out, in a fine, strong voice, as if he were twenty. All round us the wood comes one step nearer.'),
              "[happily] They're real pleased! They want to know whar I live. [pause] [calling] Fust haouse past the bridge!",
            ],
          },
        ],
      },
    ],
  },

  mutters: [
    '[through his fingers] Mmf. [pause] Not yit. Not yit.',
    seen('His shoulders jerk, like those of somebody with the hiccups. He holds his mouth shut with both hands until it is over.'),
    "[wandering] Set daown, set daown. I dun't bite. It's only the singin'.",
    "[listening] Was that ourn? [pause] No.",
  ],
  design: {
    voice: 'A farmer of about eighty from the back hills of Massachusetts, 1928. An old, soft, cracked tenor, slow and wandering, with the broad country speech of that time: haow, naow, dun\'t, arter. Gentle, a little ashamed, and used to not being listened to; his sentences lose their way and come home by another road. Now and then he speaks through his fingers. Never a comic yokel, never a stage dodderer. Outdoors at night, near. Every word clear. Perfect audio quality, a close and dry studio recording.',
    sample: "I went to bed. I wear my boots, naow, on account o' my walkin'. An' then it was all daownhill. They sing, aout thar in the trees. The fust half. Then they stop, an' wait for ye. Set daown, set daown. I dun't bite.",
  },
};
