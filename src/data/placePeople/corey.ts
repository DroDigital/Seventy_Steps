/**
 * Benijah Corey, of "The Silver Key" and "Through the Gates of the Silver Key" (docs/those_who_wait/corey.md): the Carters' hired man, aged when
 * Randolph was nine, and dead for thirty years; "the tracks of old Benijah Corey's peculiar heel-less boots had met the stubby little tracks in the
 * road". He goes round the Spheres with a lantern and calls a boy in to his supper, and will not go in without him. One follows the boy's prints
 * from place to place, and his lantern is always one place ahead; and then he asks whether the boy is in. He may be told the truth, or a kindness,
 * or what Randolph Carter says to it himself, if one goes back and asks him. He and Lavinia Whateley are the only two to whom a kindness can be said.
 */

import { ASK_HORROR, ASK_KEY } from '../asks/common';
import { GOOD } from '../outside';
import { askedKey, replyKey, visitKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, QUESTION] = ['corey', 'past_supper_time', 'is_he_in'];
const [KEY, DOOR, STONE] = ['spheres_great_key', 'spheres_threshold', 'spheres_wormius_stone'];
const [AT_KEY, AT_DOOR] = [visitKey(QUEST, 'at_the_key'), visitKey(QUEST, 'at_the_door')];
const [TRUTH, IN, COMING] = ['thirty_years', 'had_supper', 'is_coming'].map((r) => replyKey(ID, QUESTION, r)) as [string, string, string];
/** Randolph Carter was asked what he says to it: only then can it be passed on. */
const HIS_WORD = askedKey('carter', 'supper_2');
/** Randolph Carter speaks of one of them at a time: of his friend by the clock, of Edmund, and then of this. Whoever has found Benijah by himself can ask for a word to take back to him at any time. */
const BEFORE = [at('letters_that_hang', 'done'), at('just_in_time', 'done')] as const;

const BY_THE_KEY = { poi: KEY, spot: [11.5, -16.5], lamp: [0.35, 0.35, 2.05, 1.1] } as const;
const BY_THE_DOOR = { poi: DOOR, spot: [10.7, 2], lamp: [0.35, 0.35, 2.05, 1.1] } as const;
const BY_THE_STONE = { poi: STONE, spot: [11.8, -4.5], lamp: [0.35, 0.35, 2.05, 1.1] } as const;

const TALE: QuestDef = {
  title: 'Past Supper-Time',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'Randolph Carter can hear somebody calling him in to his supper. The man has been dead for thirty years, and will not go in without him. I shall see a lantern near the great key, held up rather high.',
    },
    {
      goal: {
        kind: 'visit',
        ordered: true,
        spots: [
          {
            id: 'at_the_key', poi: KEY, spot: [15, 2.8],
            press: 'Hold the light low',
            seen: 'Small prints, square in the toe. They go all the way round the great key, and in one place he has stood on his toes. Then he has gone off at a run to find the door.',
          },
          {
            id: 'at_the_door', poi: DOOR, spot: [3, 0.3],
            press: 'Hold the light low',
            seen: 'The small prints go in at one side of the door and come out at the other. All about them there is a flat print, without a heel. Somebody has walked round this door until there is a path.',
          },
          {
            id: 'at_the_stone', poi: STONE, spot: [5.5, -4.5],
            press: 'Hold the light low',
            seen: 'The small prints come from one side, and the flat ones from the other. Here they stand toe to toe. From here they have gone on beside each other, and the small ones have to take two steps for every one.',
          },
        ],
      },
      note: 'Benijah Corey is looking for a boy of nine, and his eyes are poor. I am to hold my light down low and go after the small prints, from the great key to the door that is everywhere, and from there to the stone. He goes on ahead, and calls.',
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUESTION },
      note: 'I have seen where he caught up with him. Benijah Corey wants to know whether the boy is in. Randolph Carter might have something to say to that, if I went back and asked him.',
    },
  ],
  done: 'Benijah Corey asked me whether Randolph Carter was in yet, and I gave him an answer.',
  reward: { echoes: 14000, insight: 1 },
};

export const COREY: PlacePerson = {
  id: ID,
  name: 'Benijah Corey',
  title: 'Hired Man to the Carters',
  region: 'spheres',
  at: [ // (wherever he is next he is there only when nobody can see him go: he is found ahead, and never walks along)
    { ...BY_THE_KEY, told: COMING }, // where the prints begin: he waits, and does not call
    { ...BY_THE_STONE, told: TRUTH },
    { ...BY_THE_STONE, told: AT_DOOR, untold: IN },
    { ...BY_THE_DOOR, told: AT_KEY, untold: IN },
    { ...BY_THE_KEY, untold: IN }, // (told that the boy is in, he goes in)
  ],
  body: { kind: 'person', look: { coat: 'rust', hat: 'fedora', hair: 'white', beard: true, stoop: 0.3 }, figure: ID },
  act: { kind: 'own', heeds: true },
  hail: 'An old man holding up a lantern',
  light: 'own',
  placeSays: [
    { told: IN, line: 'An iron lantern has been left standing on the ground, alight, where the small prints begin. Nobody has forgotten it.' },
  ],
  hush: { when: [at(QUEST, 'done')] },
  quest: QUEST,
  tale: TALE,

  leads: [
    {
      by: 'carter',
      asks: [
        {
          id: 'supper',
          say: 'You are listening to something. What is it?',
          first: true,
          slain: 'umr_at_tawil',
          when: [...BEFORE, at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: KEY,
          then: [
            "[ruefully] You'll think me a fool. I can hear somebody calling me in. [pause] It's old Benijah. He was my uncle's hired man, and he was old when I was nine.",
            "[quietly] He's been dead for thirty years, and it's past supper-time, and he won't go in without me. [pause] Somebody ought to tell him something.",
          ],
        },
        {
          id: 'supper_0',
          say: 'How shall I know him?',
          when: [...BEFORE, at(QUEST, 0)],
          marks: KEY,
          then: ["[dryly] You'll see a lantern by the great key, held up as high as it will go. [pause] He'll scold you. It's how he counts people."],
        },
        {
          id: 'supper_1',
          say: 'I have met Benijah. We are looking for your prints.',
          when: [...BEFORE, at(QUEST, 1)],
          then: ["[softly] Is he still doing that? [pause] I used to hear him from up in the rocks. I'd wait until he had been past twice."],
        },
        {
          id: 'supper_2',
          say: 'He asks whether you are in. What shall I tell him?',
          first: true,
          when: [at(QUEST, 2)],
          then: [
            '[long pause] [quietly] Everybody else has asked me where I went.',
            "[pause] I did go in, that night. I had my supper, and went up to bed. And then I went out again. [very quietly] Tell him that I'm coming.",
          ],
        },
      ],
      after: [
        { told: COMING, lines: ["[listening] He's stopped calling. He's only waiting, now. [pause] [wryly] I have been expected in a good many places. I never minded being late before."] },
        { told: IN, lines: ['[quietly] I heard a kitchen door, just now. He always let it bang. [pause] Did you tell him I was in? [softly] One of me was, I suppose.'] },
        { told: TRUTH, lines: ["[quietly] He has left off calling. But if I look that way, there's a light. [pause] He holds it a good deal too high. He always did."] },
      ],
    },
  ],

  topics: [
    { just: true, told: COMING, lines: ["[gruffly] Did he say when? [pause] No. He wouldn't."] },
    { told: COMING, lines: ["[contentedly] Let him take his time. He'll have to eat it cold, is all. Hannah's put a plate over it."] },
    { just: true, told: TRUTH, lines: ["[quietly] An' nobody told me. [pause] I dun't know's I ever asked."] },
    { told: TRUTH, lines: ["[squinting] Stand out o' the light, can't ye? He might be a-lookin'."] },
    { when: [at(QUEST, 2)], lines: [seen('He has let the lantern down as far as his chest. He takes care not to look at the ground.')] },
    { when: [at(QUEST, 1)], told: AT_DOOR, lines: ["[low] By the stone, thar. [pause] You look. I got somethin' in my eye."] },
    { when: [at(QUEST, 1)], told: AT_KEY, lines: ["[scolding] You took yer time. He's ben in an' out o' this door, an' it ain't even OURS. [pause] Git yer light down, an' look on both sides of it."] },
    { when: [at(QUEST, 1)], lines: ["[impatient] Round the front o' the key, I told ye. Hold it LOW. Thar's nothin' up thar but stars."] },
    ...asks(QUEST, [
      seen('He holds the lantern out over me, and a little too low, and looks for a face about the height of my belt. Then the light comes up by degrees until he has found one.'),
      "[scolding] So thar ye be! Ain't ye got a tongue in yer head, that ye can't answer a body? I ben callin' this haff hour! [pause] [disgusted] You ain't him.",
      "[gruffly] Benijah Corey. I hire out to Chris Carter. It's past supper-time, an' Mister Randy ain't come in, an' I dun't set down till he does.",
      "[brisk] He's ben by here. Thar's a print of his front o' that great key, square in the toe. My eyes ain't much. You hold yer light low an' foller 'em, an' I'll go on ahead an' holler.",
    ]),
  ],

  asks: {
    inquiries: [
      { id: 'silver_key', say: ASK_KEY, first: true, met: 'kuranes', then: ["[scolding] He never showed me no key, an' I'd ha' took it off him. They's things abroad what dun't do nobody no good, as my gran'sir' knowed afur me. [pause] You git in an' git yer supper, an' leave such things lay."] },
      // (data/bossMovesLast.ts, yog_keeper: "The Guardian of the Gate brings its weight down on any who stand at its edge. Roll as it falls.")
      { ...ask('horror', ASK_HORROR, "[low] Big feller, mindin' a gate. He brings his whole weight down on anybody that stands nigh the edge of it. [pause] You wait till it's a-comin', an' ROLL. I seen hogs do it."), first: true, alive: 'yog_sothoth' },
      ask('who_is_he', 'Who is it that you are calling?', "[proudly] Mister Randy. He's nine. He can tell ye the name of every star thar is, an' he can't tell ye whar he left his other boot."),
      ask('where', 'Do you know where you are?', "[scornfully] Course I know. I'm lost. [pause] I ben lost afore. It's him I'm a-lookin' fer."),
      ask('snake_den', 'Where does he go, when he goes off?', "[low] That snake-den, in the upper timber-lot. I wun't go no nearer than the big elm. [pause] I went. His handkerchief was lyin' thar."),
      ask('go_in', 'Why do you not go in?', "[gruffly] They's a light in the kitchen, an' Hannah's got the plates out. I kin see it from the road. [pause] An' whose chair d'ye think I'd have to look at?"),
      ask('black_coat', 'Has anybody else come by here?', "[suspicious] Black-coated feller, civil-spoken, askin' after the boy. I told him the boy was nobody's business. [pause] I've held the light up higher, since."),
    ],
    questions: [
      {
        id: QUESTION,
        when: [at(QUEST, 2)],
        asks: ["[quietly] You seen it too, then. I always git that fur. I see whar I caught him, an' then I'm out here again, a-callin'. [pause] [plainly] Is he in, or ain't he?"],
        leave: 'Let me go and find out.',
        replies: [
          {
            id: 'is_coming',
            good: GOOD.silence,
            told: HIS_WORD,
            say: 'He says that he is coming.',
            then: [
              '[pause] He SAID so?',
              seen('The light comes down. I had not thought how long that arm had been up. He takes hold of it with the other hand, and rubs it.'),
              "[gruffly] Then I'll wait. I dun't mind waitin'. It's the not knowin'. [pause] You tell him to come by the road.",
            ],
          },
          {
            id: 'thirty_years',
            good: GOOD.silence,
            say: 'He is a grown man. You have been dead for thirty years.',
            then: [
              "[pause] Thirty. [long pause] An' him without his supper.",
              seen('After a while he puts the light up again, to the end of his arm. He does not call.'),
              "[plainly] Then he'll be a-comin' home in the dark, whenever it is. I'd as soon thar was a light.",
            ],
          },
          {
            id: 'had_supper',
            good: GOOD.silence,
            say: 'He is in. He has had his supper.',
            then: [
              "[indignant] Durn it, nobody ever tells me NOTHIN'! Here's me a-hollerin' till I'm hoarse, an' him in bed. [pause] [softly] Ate it all, did he?",
              seen('He sets the lantern down where the small prints begin, and goes off without it, up a road that I cannot see. He does not need it. He has walked it every night.'),
            ],
          },
        ],
      },
    ],
  },

  mutters: [
    '[calling] Mister Randy! Whar be ye?',
    '[calling] Ran-dee! [pause] Ran-dee!',
    "[grumbling] Haff the time a-settin' moonin' raound that snake-den.",
    "[calling] Hannah wun't keep supper no longer!",
    "[calling] You thar, with the light! Come over here an' help me holler!",
  ],

  design: {
    voice: "An old hired man of about seventy-five from the hills of Massachusetts in the eighteen-eighties. A high, thin, piping voice, cracked and toothless, that carries across three fields. Thick old rural Yankee accent, quick and scolding, always a little out of breath from walking uphill. Cross on the surface and fond beneath it, like a man calling a child in who has never once been angry with him. When he drops his voice it becomes very plain and still.",
    sample: "Ain't ye got a tongue in yer head, that ye can't answer a body? I ben callin' this haff hour! It's past supper-time, an' I dun't set down till he does. Thirty. An' him without his supper. Then I'll wait. I dun't mind waitin'.",
  },
};
