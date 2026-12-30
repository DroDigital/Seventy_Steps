/**
 * Parker, of the schooner Emma, on the side of the spire at R'lyeh (docs/those_who_wait/parker.md): "Parker slipped", says "The Call of Cthulhu", "and
 * Johansen swears he was swallowed up by an angle of masonry which shouldn't have been there; an angle which was acute, but behaved as if it were
 * obtuse." Of the seven who went ashore he is the only one nobody saw dead. He went into a corner, and for him it is still that minute: he is running
 * for the boat, and there is more of this stair than he remembers. Johansen has the other end of his line. He is never lied to, and he comes out or goes
 * on up as he likes; and not while the thing is behind him. The tower stands at his right hand, and it is his right side that it has. Neither is a deed.
 */

import { GOOD } from '../outside';
import { heardKey, replyKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, QUESTION, SPIRE] = ['parker', 'the_other_end', 'did_they_hold_the_boat', 'rlyeh_wrong_spire'];
const said = (reply: string): string => replyKey(ID, QUESTION, reply);
const [OUT, UP] = [said('the_mate'), said('three_years')];
const [SENT, WAITS, QUIET, LATER] = [heardKey(ID, 'sent'), heardKey(ID, 'behind_him'), heardKey(ID, 'quiet'), heardKey(ID, 'later')];

const TALE: QuestDef = {
  title: 'The Other End of the Line',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'Johansen took seven men ashore, and for six of them he knows where they are. Parker ran into a corner of the masonry that should not have been there, with a line in his hand, and it was cut off clean. I am to look for him at the twisted tower.',
    },
    {
      goal: { kind: 'visit', ordered: true, spots: [
        {
          id: 'first', poi: SPIRE, spot: [0, -6.5], press: 'Pass the line round the corner',
          seen: 'The corner stands out like the bow of a ship. I pass the line round it, and look back, and it goes in.',
        },
        {
          id: 'second', poi: SPIRE, spot: [-4, -4], press: 'Pass the line round the corner',
          seen: 'Here the line runs uphill, and I have not climbed. I can hear him counting over my head. Then I hear him under the stone that I stand on.',
        },
        {
          id: 'third', poi: SPIRE, spot: [-4, 4], press: 'Pass the line round the corner',
          seen: 'A line comes round the next corner to meet me. It is wet, and it is this one, and I have the end of it in my hand.',
        },
        {
          id: 'fast', poi: SPIRE, spot: [3.5, 4.5], press: 'Make the line fast',
          seen: 'I take two turns about the stone and make it fast. High up, the counting stops. "There you are," says somebody. "You\'ve been an age."',
        },
      ] },
      note: 'Parker cannot tell which way round he is. He has let down his line to me. I am to carry it once round the foot of the tower, keeping the stone on my left, and make it fast on the other side of the steps. He asks me not to pull.',
    },
    {
      goal: { kind: 'slay', boss: 'cthulhu' },
      note: 'The line is fast, and Parker could come down it like a ladder. He will not, while the thing out of the great door is behind him. When it has gone down I am to sing out.',
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUESTION },
      note: 'It has gone down. I should tell Parker, on the side of the twisted tower. He will ask me about the boat.',
    },
  ],
  done: "I carried Parker's line round the tower, and told him about the boat.",
  reward: { echoes: 12000, insight: 1 },
};

export const PARKER: PlacePerson = {
  id: ID,
  name: 'Parker',
  title: 'Of the schooner Emma, out of Auckland',
  region: 'rlyeh',
  at: [{ poi: SPIRE, spot: [3.5, -3.5], face: 0.6, untold: OUT }], // (hard against the foot of the tower, which is at his right hand: he runs along it, and his face is toward whoever comes)
  body: { kind: 'person', look: { coat: 'black', hat: 'none', hair: 'dark' }, figure: 'parker' },
  act: { kind: 'own', heeds: true },
  hail: 'A man running up the same step',
  light: 'lantern',
  placeSays: [
    { told: OUT, line: 'Each course is turned a little on the one below. A line is made fast to the foot of it, and there is nobody on the line.' },
    { told: UP, line: 'He is still climbing. The line at the foot of the tower draws tight, and slackens, once in every round.' },
  ],
  quest: QUEST,
  tale: TALE,

  leads: [
    {
      by: 'johansen',
      asks: [
        {
          id: 'what_line',
          say: 'What is that line for?',
          first: true,
          when: [at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: SPIRE,
          then: [
            "[evenly] I say seven names. For six of them I know where they are. [pause] Parker slipped, and went in at a corner. [flatly] To the court I said that he fell down a hole.",
            "[quietly] He had a line on him off the yacht, and I had the other end. I came to the boat with forty feet of it, cut off clean. I've been splicing on to that ever since. [pause] There's a tower, all twisted. Would you go and look?",
          ],
        },
        {
          id: 'which_corner',
          say: 'Which corner did he go in at?',
          when: [at(QUEST, 0)],
          marks: SPIRE,
          then: ["[flatly] I have tried to draw it. I turn the paper round, and round again. [pause] It looks right to me each time."],
        },
        {
          id: 'his_line',
          say: 'I have found him. He has let down his line to me.',
          when: [at(QUEST, 1)],
          then: ["[after a while] Is he hurt? [pause] No. He'd have told you. He'd have told you first thing."],
        },
        {
          id: 'behind_him',
          say: 'He will not come while it is behind him.',
          when: [at(QUEST, 2)],
          then: ["[evenly] He was always the sensible one. [pause] Then it'll have to be got from behind him."],
        },
        {
          id: 'what_to_tell',
          say: 'What shall I tell him?',
          when: [at(QUEST, 3)],
          then: ['[quietly] How it was. [pause] He may come out or not, as he likes. I only want to know that he was asked.'],
        },
      ],
      after: [
        {
          told: OUT,
          lines: [
            "[evenly] He sat down there, and took the line out of my hands, and undid my splice. He says that it was never any good. [pause] I say six names now.",
            "[quietly] He asked me if we'd held the boat. I said no. [pause] He said that he wouldn't have, either.",
          ],
        },
        {
          told: UP,
          lines: [
            "[slowly] So that's what it is. It pulls, you know. Once every quarter of an hour. I had thought that it was the sea. [pause] I'll make it a bit longer.",
            "[evenly] I still say seven. But I say his last, and I wait, and then there's a pull.",
          ],
        },
        { lines: ['[quietly] Thank you for asking him.'] },
      ],
    },
  ],

  topics: [ // (`just`: at the same meeting)
    { just: true, told: OUT, lines: ["[stamping his feet] It doesn't MOVE. [pause] Lovely. Look at that."] },
    { told: [OUT], lines: ['[shaking his arm] Which way did you say the mate was?'] },
    { just: true, told: UP, lines: ['[panting] Four hundred and one. Four hundred and two.'] },
    { told: [UP, LATER], lines: ["[calling out] All well! [pause] Tell the mate that he splices like a grocer."] },
    { told: UP, keeps: LATER, lines: ["[cheerfully] I nearly had him that time. Hawkins. I saw his boot. [pause] It's not so bad, now that I've a line on me. You'd be surprised."] },
    { when: [at(QUEST, 3)], told: QUIET, lines: ['[panting] It HAS gone quiet. [pause] Hasn\'t it?'] },
    { when: [at(QUEST, 3)], keeps: QUIET, lines: ["[slowing down] Hold on. It's gone quiet. [pause] I can hear the water in my own boots."] },
    { when: [at(QUEST, 2)], told: WAITS, lines: ["[panting] Is it still there? [pause] Then I'd as soon keep climbing, thanks."] },
    {
      when: [at(QUEST, 2)], keeps: WAITS,
      lines: [
        "[pleased] That's better. I can feel which way is down. I could come down that like a LADDER.",
        "[low] Only it's right behind me, and I'm not turning round to see how near. [pause] When it's gone, you sing out, and I'll come.",
      ],
    },
    { when: [at(QUEST, 1)], told: SENT, lines: ['[panting] Once round. Stone on your left hand. [pause] Four hundred and thirty.'] },
    { when: [at(QUEST, 1)], keeps: SENT, lines: ["[panting] Go right round the foot of it, to the other side of the steps. If a corner goes in where it came out, take no notice. They all do it."] },
    ...asks(QUEST, [
      seen('A man in a wet oilskin is running up the side of the tower, and he has been on the same step ever since I came. His right arm and his shoulder are not behind the stone. They stop at it, along an edge as straight as a ruler.'),
      "[out of breath] You're not one of ours. Never mind. Get ON, get on, the mate's holding the boat!",
      "[panting] He'll hold it. He's Norwegian. He went back two miles once, for my cap. [annoyed] And now I've lost the thing again.",
      '[counting] Four hundred and eleven. Four hundred and twelve. [pause] There was a good deal less of this coming up.',
      "[puzzled] I put my right hand out when I slipped, and it went in somewhere. Can you see it? [pause] No. Nor can I.",
      "[practical] I've got a line on me. If you took it once round the foot of this thing, I'd know which way round I was. [quickly] Only don't pull.",
      seen('He shakes a coil off his shoulder without stopping, and the end of it falls past me. A little later it lands at my feet.'),
    ]),
  ],

  asks: {
    inquiries: [
      { ...ask('who_opened', 'Who opened the great door?', "[panting] Donovan. He'd very good hands. He could open a tin with a spoon. [pause] We all told him to, mind."), untold: OUT },
      { ...ask('anybody_else', 'Do you meet anybody in there?', "[panting] There's a fellow goes past, the other way. I say good day to him. [pause] [thoughtfully] He's got my cap on."), untold: OUT },
      { ...ask('what_day', 'What day is it, where you are?', '[panting] Monday. [pause] The twenty-third of March. Why, what have YOU got?'), untold: [OUT, UP] },
      { ...ask('look_back', 'What is it that is behind you?', "[quickly] I didn't look. [pause] Nobody gave the word to run, you know. We were just all of us running. [pause] Where was I? Four hundred and something."), untold: [OUT, UP] },
    ],
    questions: [
      {
        id: QUESTION,
        when: [at(QUEST, 3)],
        asks: ["[out of breath] Has it gone down? [pause] And did they hold the boat?"],
        leave: 'Wait. I am thinking how to say it.',
        replies: [
          {
            id: 'the_mate',
            good: GOOD.silence, // (both are the truth, and neither is the easy thing to say)
            say: 'It has gone down. The mate got away. He has your other end.',
            then: [
              '[pleased] Has he? Good old... [pause] Who else?',
              seen('I tell him who else.'),
              "[after a while] I had Hawkins by the sleeve. [pause] He wouldn't come. [hoarsely] Stand clear, will you?",
              seen('He takes hold of the line, leans back on it, and steps out of the corner sideways, as a man comes out of a narrow hatch. All of him is there.'),
              "[shaking his right arm] It's gone to sleep. [laughing] It's only gone to SLEEP!",
            ],
          },
          {
            id: 'three_years',
            good: GOOD.silence,
            say: 'It has gone down. But it was three years ago. Only the mate is left.',
            then: [
              '[pause] Three YEARS? [slowly] I had Hawkins by the sleeve just now.',
              seen('He looks up the stair. It is the first time that I have seen him stand still.'),
              "[slowly] They're all of them just ahead of me, in here. [pause] If I come out, they're not. [practical] I'll go up a bit farther. I can hear his boots.",
              '[panting] Leave that line fast. And tell the mate that I\'ve got my end.',
            ],
          },
          {
            id: 'would_you',
            say: 'Do you want to come out, whatever I tell you?',
            asking: true,
            then: ["[panting] If there's a boat to come out TO, I'm coming. [pause] If it's only you and the rocks, no offence, I'd sooner go after the others."],
          },
        ],
      },
    ],
    remarks: [
      {
        id: 'a_bit_extra', from: 3, again: true,
        lines: ["[panting] You've got a bit missing, too. [pause] [peering] No. It's the other way about. You've got a bit EXTRA."],
      },
    ],
  },

  mutters: [
    '[panting] Four hundred and nine. Four hundred and ten.',
    '[calling up the stair] Hawkins! [pause] Is that YOU?',
    '[panting] I had it on my head when we landed. I know I did.',
    seen('He looks back over the shoulder that he has, as far as his own ear, and thinks better of it.'),
  ],
  design: {
    voice: 'A New Zealand merchant seaman of about thirty, 1925. A light, warm, good-natured baritone, plain and quick, always out of breath, because he is running up a stair while he talks: short bursts between breaths, never gasping for effect. Cheerful, practical, a little frightened and ashamed of it. Outdoors, near, with stone close beside him on one side only.',
    sample: "You're not one of ours. Never mind. Get on, get on, the mate's holding the boat! He'll hold it. He's Norwegian. Four hundred and eleven. Four hundred and twelve. There was a good deal less of this coming up.",
  },
};
