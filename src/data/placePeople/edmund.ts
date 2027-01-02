/**
 * Edmund Carter, of "The Silver Key" and "Through the Gates of the Silver Key" (docs/those_who_wait/edmund.md): the wizard who "had fled from the
 * shadow of Gallows Hill just in time", and put by a great silver key in a box "no person since Edmund Carter had dared to open". He is a facet of
 * Randolph, and has been in the middle of one stride since 1692, because he dares not look behind him. One looks for him: back through the panes he
 * came by, to the hill at Salem, where everybody has his back to the road. Then his foot comes down, and there is time to ask what should go into the
 * box with the key. None of the three answers changes what came of it. To leave it open for whoever comes by is the tall man's own wish (the deed).
 */

import { ASK_HORROR, ASK_KEY } from '../asks/common';
import { GOOD, WEIGHT } from '../outside';
import { deedKey, heardKey, replyKey, turnedKey, turningKey, visitKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, QUESTION, DEED] = ['edmund', 'just_in_time', 'in_the_box', 'box_unlocked'];
const [FACET, NAVE, RING] = ['lattice_first_facet', 'lattice_nave_of_prisms', 'lattice_ring_of_hours'];
const [WARNED, EMPTY, OPEN] = [replyKey(ID, QUESTION, 'a_warning'), replyKey(ID, QUESTION, 'nothing'), deedKey(DEED)];
/** He has been told that nobody is behind him, and has set his foot down: once. */
const HANDED = heardKey(ID, 'foot_down');

/** Randolph Carter speaks of one of them at a time: of his friend by the clock first, then of this one. */
const FRIEND = at('letters_that_hang', 'done');

const TALE: QuestDef = {
  title: 'Just in Time',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'One of the Carters got away from Salem by an hour, and shut up the silver key in a box. He is still walking. I shall find him by the first glass of the Lattice, in a brown coat. I am to see what he is in such a hurry about.',
    },
    {
      goal: {
        kind: 'visit',
        ordered: true,
        spots: [
          {
            id: 'low_roof', poi: NAVE, spot: [13, -7.7], up: 1.5,
            press: 'Look behind him',
            seen: 'In the crystal he climbs up into the hills, leading a horse that can go no farther. By the road there is a great roof that reaches nearly to the grass, and a light under it. I look past him, down the way he has come. There is nobody on it.',
          },
          {
            id: 'riding', poi: NAVE, spot: [-9, 7.7], up: 1.5,
            press: 'Look behind him',
            seen: 'Here it is the night before, and he is riding, with a box before him on the saddle. He looks back at every bend, and I look back with him. A dog comes out to the gate of a farm. It goes in again.',
          },
          {
            id: 'the_hill', poi: RING, spot: [9.6, -5.5], up: 1.5,
            press: 'Look behind him',
            seen: 'In every pane there is the same hill, and a ladder against the sky. All Salem is standing there with its back to the road. Down by the last houses a man gets on a horse. Not one head turns.',
          },
        ],
      },
      note: 'Edmund Carter dares not turn his head, and wants to know how near they are. He came by the Ring of Hours and the Nave of Prisms, and is still there in the glass, farther back each time. I am to look behind him.',
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUESTION },
      note: 'I have looked behind Edmund Carter as far back as Salem. Somebody has to tell him what is there.',
    },
  ],
  done: 'There was nobody behind Edmund Carter, and he has set his foot down. He asked me what should go into the box with the key, and I told him.',
  reward: { echoes: 14000, insight: 1 },
};

export const EDMUND: PlacePerson = {
  id: ID,
  name: 'Edmund Carter',
  title: 'Late of Salem',
  region: 'pale_lattice',
  at: [{ poi: FACET, spot: [11.7, 3] }],
  body: { kind: 'person', look: { coat: 'rust', hat: 'fedora', hair: 'dark' }, figure: 'edmund' },
  act: { kind: 'own', heeds: true },
  hail: 'A man in the middle of a stride',
  quiets: [NAVE, RING].map((poi) => ({ poi, told: WARNED })), // (he looks behind whoever has looked behind him: what the good answer has, and the other can never have)
  quest: QUEST,
  tale: TALE,
  deeds: { [DEED]: { weight: WEIGHT.wrong, about: ID, realm: 'pale_lattice', line: 'I told a man that he need not lock the box with the key in it.' } },

  leads: [
    {
      by: 'carter',
      asks: [
        {
          id: 'whose_key',
          say: 'Who had the key before you?',
          first: true,
          slain: 'umr_at_tawil',
          when: [FRIEND, at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: FACET,
          then: [
            '[dryly] One of us knew better than to turn it. He got away from Salem with it, by about an hour, and shut it in a box with such faces on the lid that nobody would care to look inside. [pause] I had it forced. I was very taken with the faces.',
            "[quietly] I was him, for about a second, on my way through. He's still walking. By the first of the glass, in the Lattice, in a brown coat. [pause] See what he's in such a hurry about.",
          ],
        },
        {
          id: 'whose_key_go',
          say: 'How shall I know him?',
          when: [FRIEND, at(QUEST, 0)],
          marks: FACET,
          then: ["[wryly] You'll think that it's me. [pause] Walk round him, and it will be."],
        },
        ...([1, 2] as const).map((stage) => ({
          id: `whose_key_met_${stage}`,
          say: 'I have found him. He has one foot off the ground.',
          when: [FRIEND, at(QUEST, stage)],
          then: ["[dryly] That's the family all over."],
        })),
      ],
      after: [
        { told: WARNED, lines: ["[slowly] There was a slip of paper in it. I'd forgotten. 'Do not turn it.' [pause] [ruefully] I thought it was charming."] },
        { told: EMPTY, lines: ['[dryly] There was nothing in with it. I turned the box over and shook it. [pause] I remember thinking that somebody might have said something.'] },
        { told: turnedKey(DEED), lines: ['[dryly] Parks had to take a chisel to that lock. [pause] I had some idea, for a while, that it was open.'] },
        { told: OPEN, lines: ['[uneasily] I have it two ways now. In one of them, poor old Parks is half a morning at that lock with a chisel. [pause] In the other he blows the dust off, and it opens. I liked it better with the chisel.'] },
      ],
    },
  ],

  topics: [
    { told: WARNED, lines: ["[dryly] He'll read it, and be charmed. [pause] I know the family."] },
    { just: true, told: EMPTY, lines: ["[softly] How quiet it is. [pause] I'd never have known. I was making all the noise."] },
    { told: EMPTY, lines: ['[listening] I keep thinking that I hear horses. [pause] Nobody sent any. I do know that.'] },
    { told: turnedKey(DEED), lines: ["[dryly] 'Tis shut. I have sat on it, to be sure."] },
    { just: true, told: OPEN, lines: ['[uneasily] It lies very light, for a lid. [pause] The wind could have it off.'] },
    { told: OPEN, lines: ["[uneasily] There's been a tall man by, to thank me. I had taken care never to meet him, in Salem. [pause] He bowed to the box."] },
    { when: [at(QUEST, 2)], told: HANDED, lines: ['[quietly] With their backs to the road. [pause] I had my collar up, and all.'] },
    {
      when: [at(QUEST, 2)],
      keeps: HANDED,
      lines: [
        seen('I tell him all of it, back to the hill, and the ladder, and how they stood.'),
        '[after a while] Looking at the ladder. [pause] Ay. They would be.',
        '[quietly] They hanged nineteen on that hill, before they had done, for what I was. [pause] There was not one of them could have soured milk.',
        seen("His foot comes down. It makes no more noise than anybody else's. Then he takes a box out from under his coat, a foot square, with faces on the lid."),
      ],
    },
    { when: [at(QUEST, 1)], lines: ["[quickly] The nave first, and then the ring. [pause] Are they riding? No. Don't tell me. Look first."] },
    ...asks(QUEST, [
      "[quickly] Stand there. Not there. THERE, before me. [pause] If you walk round me I'm somebody else, and he has no conversation.",
      "[breathless] Edmund Carter, of Salem. They were to hang me. I had an hour's start, and I've not stopped since to see whether I have it yet.",
      seen('He is in the middle of a step. One foot is off the ground, and does not come down.'),
      "[low] They're behind me. I dare not turn my head. [pause] Would you look?",
      "[quickly] I came by a ring of glass, and then a nave of it. You'll see me there still, farther back, and farther. Look behind me. [pause] And then tell me how near they are.",
    ]),
  ],

  asks: {
    inquiries: [
      {
        id: 'lock_it', say: 'Lock the box after all. I was wrong about it.', turn: DEED,
        then: [
          '[relieved] I have had my hand flat on it ever since you went. [pause] It lifts.',
          seen('He leans on the lid with his whole weight. Something in the wood goes home, and there is no keyhole anywhere.'),
        ],
      },
      {
        id: 'silver_key', say: ASK_KEY, first: true, met: 'kuranes', helped: true, keeps: turningKey(ID),
        then: [
          "[dryly] 'Twas mine, and my fathers' before me, and I put it by under such a lid that none hath lifted it. [pause] I'll tell you one thing of it. It is no use in a common place. Turn it where a gate hath been forced before.",
        ],
      },
      // (data/bossMovesLast.ts: ancients_sceptre, "The sceptre is lowered on whoever stands at the foot of the pedestal. Roll aside as it falls.")
      { ...ask('horror', ASK_HORROR, '[dryly] They sit hooded, each on his stone, like a bench of magistrates. Stand at the foot of it, and he lets his sceptre down on you. [pause] Roll to the SIDE, as it falls. I never knew it help anybody to step back from a bench.'), first: true, alive: 'ancient_ones' },
      ask('were_you', 'Were you what they said you were?', '[plainly] I was. I called things down, of a night, and I called things up. [pause] They came. I could never find the use of them.'),
      ask('the_others', 'Who are you, from the side?', "[low] On the one hand there's a tired man, who thinks about Boston. I can feel that his feet hurt. [pause] On the other hand I don't look. It buzzes."),
      ask('thrown_away', 'Why did you not throw the key into the sea?', "[ruefully] I stood on the wharf with it, the winter before they came for me, until it was light. [pause] 'Tis silver, and it was my father's. [dryly] I went home to bed."),
      { ...ask('low_roof', 'Who lives under the low roof?', "[warmly] Goody Fowler. She'll have left the door on the latch. She's a worse one than ever I was, and nobody thought of her. [pause] I owe her money."), told: visitKey(QUEST, 'low_roof') },
    ],
    questions: [
      {
        id: QUESTION,
        when: [at(QUEST, 2)],
        asks: ["[dryly] Well. Then there's time to do this properly. [pause] The key is in here. There are some that I called, once, who would be glad of it. I am going to shut it up, and some day one of mine will open it. What shall I put in with it?"],
        leave: 'Let me think about that.',
        replies: [
          {
            id: 'a_warning',
            good: GOOD.wrong,
            say: 'A word of warning. Tell him not to turn it.',
            then: [
              seen("He tears the corner off a letter, and writes against the lid. 'Do not turn it.' He reads it over, lays it in with the key, and shuts the lid. There is no keyhole anywhere."),
              "[dryly] 'Twould not have stopped me. [pause] [quietly] But I'd have liked to be told.",
              "[plainly] You looked behind me. I'll look behind you, in the nave and in the ring. Nobody shall come at your back there. [pause] [dryly] I've had the practice.",
            ],
          },
          {
            id: 'nothing',
            say: 'Nothing. Shut it, and let it be forgotten.',
            then: [
              "[dryly] Then he'll have to be his own fool. [pause] We've mostly managed that.",
              seen('He shuts the lid, and something in the wood goes home. He feels all round it with his thumb. There is no keyhole anywhere.'),
            ],
          },
          {
            id: 'unlocked',
            say: 'Do not lock it. He will only have to break it.',
            deed: DEED,
            then: [
              "[surprised] That's civil. [pause] I'd not have thought of that.",
              seen('He lays the lid on, and does not press it down. There is a smell of spices, and I cannot think of the name of one.'),
              '[uneasily] It never smelt when it was shut.',
            ],
          },
        ],
      },
    ],
  },

  mutters: [
    "[low] Come round to the front. [pause] The front, I said. I can't see you from there.",
    '[listening] Was that a horse? [pause] No. That was me.',
    seen('He puts two fingers inside the linen at his throat, and keeps them there for a while.'),
    '[under his breath] An hour. [pause] It was a good hour.',
  ],
  design: {
    voice: "A gentleman of Salem in Massachusetts, a little past fifty, in 1692. A dry, light baritone, low and quick, out of breath, the voice of a man who is being followed and keeps his head by being amusing about it. Plain New England speech of an old cut, the r's sounded, never a stage Puritan, never grand. He breaks off to listen. When he speaks of the others he is quite quiet. Outdoors, near. Every word clear. Perfect audio quality, a close and dry studio recording.",
    sample: "Stand there. Before me. If you walk round me I'm somebody else, and he has no conversation. They were to hang me. I had an hour's start, and I've not stopped since to see whether I have it yet. Would you look?",
  },
};
