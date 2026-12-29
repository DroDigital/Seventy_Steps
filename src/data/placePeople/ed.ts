/**
 * The Thing on the Doorstep: Edward Derby's mind in the dead body his wife's was, on the step of the house he crawled out of
 * (docs/those_who_wait/ed.md). It comes from a winter not yet here; the Edward who is alive in this one is behind a lit door in Innsmouth
 * (data/shutIns.ts). It cannot speak. It holds up sheets of paper on the end of a long pencil, and it makes a sound like a drain.
 * It is never uncovered, and nobody says what is under the muffler. The demo has neither the other Edward nor him who did it, and names neither.
 */

import { GOOD, WEIGHT } from '../outside';
import { deedKey, heardKey, laidKey, turnedKey } from '../outsideKeys';
import type { LaySpot, QuestDef } from '../quests';
import { seen, sheet } from '../speech';
import { ask, asks, at, during } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, LETTER] = ['ed', 'three_and_two', 'last_letter'];
const taken = (by: string): string => laidKey(LETTER, by);
const GOODBYE = heardKey(ID, 'goodbye');
/** The night operator has had the tall man's letter (data/questsTallMan.ts), and nobody has told her whose words it was: she speaks as from a pillow (asks/operator.ts). */
const RESTED = { told: deedKey('at_rest'), untold: turnedKey('at_rest') } as const;
const AWAKE = { undone: 'at_rest' } as const;
/** Once the Edward of this winter has read it, there never was anybody who wrote it. */
const UNWRITTEN: readonly string[] = __DEMO__ ? [] : [taken('derby'), taken('derby_after')];

/** Where the letter can go: to him it is written to, to the one it is about, or to the one it is against. */
const DOORS: readonly LaySpot[] = [
  {
    kind: 'door', id: 'dan', good: GOOD.betrayal, region: 'arkham', at: [493, 163], name: "Dan Upton's door", lights: true,
    press: 'Knock, and put the letter under the door',
    seen: 'Three, and then two. A light goes on upstairs, and somebody comes down too fast. The paper is taken in. For a long time there is nothing. Then somebody sits down on the stairs.',
  },
  ...(__DEMO__
    ? []
    : ([
        {
          kind: 'with', id: 'derby', good: GOOD.betrayal, npc: 'derby', alive: 'ephraim_waite',
          say: 'This was written to somebody else. I think it is yours.',
          then: [
            "[slowly] That's how I make my E's.",
            "[frightened] It says I'm going to do it. With a candlestick. [pause] It says that isn't ENOUGH.",
            "Burn it, he says. When it's down, burn what's left, or it will only get up somewhere else. [very quietly] All right. I could do that. I could do that much.",
            "[whispers] The one who wrote this. Is he in pain? [pause] No. Don't tell me.",
          ],
        },
        {
          kind: 'with', id: 'derby_after', good: GOOD.betrayal, npc: 'derby', slain: 'ephraim_waite',
          say: 'This was written to somebody else. I think it is yours.',
          then: [
            "[slowly] That's how I make my E's. [pause] But I never wrote this. I never had to.",
            "As long as the body lasts, it says. [frightened] He's still lying up there in that house. Nobody has touched him. I was so happy, I didn't THINK.",
            "[firmly] I've got lamp oil, and a match. I'll go up there now. It's only walking. [pause] I'll knock three and two when I'm home, so you'll know that it's me.",
          ],
        },
        {
          kind: 'door', id: 'waite', region: 'innsmouth', at: [18, 78], civic: 'waite_mansion', name: 'The Waite Mansion', alive: 'ephraim_waite', deed: 'her_mail',
          press: 'Put the letter through the door',
          seen: 'It goes in as if it had been pulled. Somebody behind the door reads it to the end, quickly, and is pleased. It is an old man who laughs. The step that goes away with it is a woman\'s.',
        },
      ] satisfies LaySpot[])),
];

const TALE: QuestDef = {
  title: 'Three and Two',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'Somebody rings the exchange from the old Crowninshield house, where nobody lives, and cannot make himself understood. He raps on the mouthpiece, three times and then twice. The night operator would like somebody to go there and knock back.',
    },
    {
      goal: { kind: 'lay', thing: LETTER, at: DOORS },
      note: __DEMO__
        ? 'He cannot speak, and he will not last. He has given me a letter for Dan Upton, in Saltonstall Street, at the foot of the town. I am to knock three times, and then twice, so that Dan will know who it is from.'
        : 'He cannot speak, and he will not last. He has given me a letter for Dan Upton, in Saltonstall Street, at the foot of Arkham. I am to knock three times, and then twice. But the Edward Derby it tells of is alive this winter, behind a lamp in Innsmouth, and has done none of it yet.',
    },
  ],
  done: 'The letter was taken in.', // (at whichever door it was: the Edward of this winter has it put into his hand)
  reward: { echoes: 3000, insight: 1 },
};

/** The letter, as the tale prints it, a little shortened. */
const LAST_LETTER = {
  title: 'A Letter to Dan',
  text: [
    __DEMO__
      ? "Dan, go to the sanitarium and kill it. Exterminate it. It isn't me any more. She got me, and she has been dead three months and a half. I lied when I said she had gone away. I killed her. I had to. It was sudden, but we were alone and I was in my right body. I saw a candlestick."
      : "Dan, go to the sanitarium and kill it. Exterminate it. It isn't Edward Derby any more. She got me. It's Asenath, and she has been dead three months and a half. I lied when I said she had gone away. I killed her. I had to. It was sudden, but we were alone and I was in my right body. I saw a candlestick.",
    `I thought for a while I was all right, and then I felt the tugging at my brain. I ought to have remembered. A soul like ${__DEMO__ ? 'hers' : "hers, or Ephraim's,"} is half detached, and keeps right on after death as long as the body lasts. I knew what was coming. Then it came. I found myself choked in the dark, down there in the cellar, under the boxes where I put it.`,
    "I'm too far gone to talk, but I can still write. See that it is cremated. If you don't, it will live on and on, body to body forever, and I can't tell you what it will do. Keep clear of black magic, Dan, it's the devil's business.",
    "Goodbye. You've been a great friend, and I'm damnably sorry to drag all this on you. I'll be at peace before long. This thing won't hold together much more. Hope you can read this.",
    'Yours, Ed.',
  ],
};

export const ED: PlacePerson = {
  id: ID,
  name: 'Ed',
  title: 'Who Left in January',
  region: 'arkham',
  at: [
    { poi: 'arkham_doorstep', spot: [0.85, 0], face: Math.PI, untold: [...UNWRITTEN, taken('dan')] },
    { poi: 'arkham_doorstep', spot: [0.82, 0.14], face: 0.1, told: [taken('dan')], untold: UNWRITTEN }, // (it is delivered: down on the step, its back against the door)
  ],
  body: { kind: 'person', look: { coat: 'black', hat: 'fedora', hair: 'dark', stoop: 1 }, figure: ID },
  act: { kind: 'own', calm: true },
  bulk: { radius: 0.4, height: 1.45, aim: 1.1 },
  hail: 'A figure on the step',
  greet: 'Knock back',
  light: 'none',
  placeSays: [
    ...UNWRITTEN.map((told) => ({ told, line: 'The door stands open in the grass. Nobody is knocking.' })),
    { told: taken('dan'), line: 'Nobody is knocking now.' },
  ],
  quest: QUEST,
  tale: TALE,
  things: {
    [LETTER]: { poi: '', name: 'A Letter to Dan', found: 'It is in pencil, in a hand like that of a child, or of somebody very ill.' },
  },
  deeds: __DEMO__
    ? {}
    : { her_mail: { weight: WEIGHT.betrayal, about: ID, realm: 'innsmouth', line: "I put the letter through Ephraim Waite's own door. I knocked three times, and then twice." } },

  leads: [
    {
      by: 'operator',
      asks: [
        {
          id: 'high_street',
          say: 'Has anybody else rung?',
          ...AWAKE,
          first: true,
          when: [{ quest: 'light_on_the_board', at: 'done' }, { quest: QUEST, at: 'unstarted' }],
          starts: QUEST,
          marks: 'arkham_doorstep',
          then: [
            "[crisply] There's one. The old Crowninshield place, out at the end of High Street, and there's nobody IN it. The servants were sent off.",
            "[uneasily] It lights, I plug in, and there's a noise like a drain. Glub, glub. And then it waits. [pause] The way you wait when you've said please.",
            "It wants Mr. Upton, in Saltonstall Street. I put it through once. He said that he couldn't hear a word, and it had better hang up and try Information. [pause] [flatly] I AM Information.",
            "[softly] It raps on the mouthpiece. Three, and then two. I think somebody ought to go round there and knock back.",
          ],
        },
        {
          id: 'high_street_rested',
          say: 'Has anybody else rung?',
          ...RESTED,
          first: true,
          when: [{ quest: 'light_on_the_board', at: 'done' }, { quest: QUEST, at: 'unstarted' }],
          starts: QUEST,
          marks: 'arkham_doorstep',
          then: [
            "[drowsily] There's one. The old Crowninshield place, out at the end of High Street. Nobody lives there. [yawning] It's no trouble. It lights, and I look at it.",
            "[vaguely] It raps on the mouthpiece. Three, and then two. It was so POLITE about it. [pause] [drowsily] You might knock back, going by. I'm lying down.",
          ],
        },
        {
          id: 'high_street_go',
          say: 'Who was it that rang?',
          ...AWAKE,
          when: [{ quest: 'light_on_the_board', at: 'done' }, { quest: QUEST, at: 0 }],
          marks: 'arkham_doorstep',
          then: ["The Crowninshield place, at the end of High Street. [gently] If it raps at you, rap back. It's only manners."],
        },
        {
          id: 'high_street_go_rested',
          say: 'Who was it that rang?',
          ...RESTED,
          when: [{ quest: 'light_on_the_board', at: 'done' }, { quest: QUEST, at: 0 }],
          marks: 'arkham_doorstep',
          then: ['[drowsily] Hm? The Crowninshield place. The end of High Street. [yawning] Three, and then two, and then it goes away again.'],
        },
        {
          id: 'high_street_met',
          say: 'There was somebody at the Crowninshield place.',
          ...AWAKE,
          when: [{ quest: 'light_on_the_board', at: 'done' }, { quest: QUEST, at: 1 }],
          then: [
            '[softly] You went, then. Was it a him? I thought that it was a him.',
            "And it's a letter, for Mr. Upton. [crisply] Then he ought to have it. They pay me to connect people.",
          ],
        },
        {
          id: 'high_street_met_rested',
          say: 'There was somebody at the Crowninshield place.',
          ...RESTED,
          when: [{ quest: 'light_on_the_board', at: 'done' }, { quest: QUEST, at: 1 }],
          then: ["[drowsily] Was there? That's nice. [pause] [yawning] Then it can stop ringing."],
        },
      ],
      after: [
        {
          told: taken('dan'),
          lines: [
            "[quietly] That line's stopped. It lit once more, at two o'clock, and I plugged in. It didn't glub. It breathed out, that was all, and rang off.",
            "[crisply] And Mr. Upton has been on to me for the Sanitarium. He asked them if they had a friend of his there. They hadn't. [pause] Not yet, he said, and he thanked me.",
          ],
        },
        ...(__DEMO__
          ? []
          : [
              {
                told: taken('waite'),
                lines: [
                  "[flatly] It's ringing again. Two o'clock, every night. Three, and then two.",
                  "[uneasily] And there's a lady rings up from the coast directly after, to ask me if it has. When I say yes, she says, good. [pause] She sounds like somebody's GRANDFATHER.",
                ],
              },
              {
                lines: [
                  "[puzzled] Did I say something to you about the Crowninshield place? I've ruled a line for it here, the way I do for a call, and there's nothing written on it.",
                  "[slowly] It's been a quiet night. I keep looking at that one jack, and I couldn't tell you what for.",
                ],
              },
            ]),
      ],
    },
  ],

  topics: [
    ...(__DEMO__
      ? []
      : [
          {
            told: [taken('waite'), heardKey(ID, 'was_there_a_light')],
            lines: [sheet("He'll come. He sleeps very soundly."), seen('It has turned back to the door already. Three, and then two.')],
          },
          {
            told: taken('waite'),
            keeps: heardKey(ID, 'was_there_a_light'),
            lines: [sheet('You took it to him? Was there a light?'), seen('I say that there was a light.'), seen('It waits a little longer, in case there is more. Then it turns back to the door, and knocks. Three, and then two.')],
          },
        ]),
    {
      told: [taken('dan'), GOODBYE],
      lines: [seen('The hat has come down over the collar. There is one sheet left on the pencil.'), sheet('Yours,')],
    },
    {
      told: taken('dan'),
      keeps: GOODBYE,
      lines: [
        sheet('I heard you knock. Three, and two. And I heard him come DOWN.'),
        sheet("You've been a great friend. I'm damnably sorry to have dragged you into it."),
        seen('It lets itself down on the step by the lamp, a little at a time, and puts its back against the door. It does not knock again.'),
      ],
    },
    { when: [at(QUEST, 1)], lines: [sheet('Three, and then two. He always comes down in his dressing gown.'), seen('It has gone back to the door. I do not think it knows that the door leads nowhere.')] },
    ...asks(QUEST, [
      seen("It comes round by stages. A man's overcoat, with the hem nearly on the ground, and nobody big enough inside it. It holds a sheet of paper out to me on the end of a long pencil, a little too high."),
      sheet('Please stand where the wind goes past you. I know.'),
      sheet("Too far gone to talk. I couldn't manage the telephone. But I can still write."),
      sheet("It's Ed. The coat is mine. I dressed in the dark."),
      sheet('What month is it? I left in January.'),
      seen('I tell it. For a while the pencil does not move.'),
      sheet("Then it hasn't happened yet. There's a me somewhere who still has his own hands."),
      sheet("This is for Dan Upton, in Saltonstall Street. Knock three, and then two, and he'll know who it's from."),
    ]).map((topic) => ({ ...topic, page: LAST_LETTER })),
  ],

  asks: {
    inquiries: during(
      QUEST, 1,
      ...(__DEMO__
        ? []
        : [
            {
              ...ask('you_are_there', 'I have met you. In Innsmouth, behind a door.', sheet('Is he counting? I used to count. Up to ten, and then my name.'), sheet("Don't tell him all of it. If you tell him, tell him the LAST part.")),
              met: 'derby', first: true as const,
            },
            {
              ...ask('he_is_dead', 'Ephraim Waite is dead.', sheet('Did they burn him?'), seen('I do not answer fast enough.'), sheet('Then he is not dead.')),
              slain: 'ephraim_waite', first: true as const,
            },
          ]),
      ask('the_signal', 'What is three and two?', sheet('So that Dan would know it was me on the step. She never got it right. That was how he could tell.')),
      ask('the_changing', 'How was it done to you?', sheet('You are looking at her. And then you are looking at yourself, from across the room.'), sheet("It's only will. I never had much of it.")),
      ask('the_first', 'Who was she?', sheet('She was the first. Her own father. He changed with her, and shut her up in what was left of him, and let it die.'), sheet("Please don't ask me any more about her.")),
      ask('the_cellar', 'What was in the cellar?', seen('It draws a small square on the paper, and crosses it out.'), sheet('Boxes.')),
      ask('anything_else', 'Is there anything I can do for you?', sheet("Knock when you go. So that I'll know which side I'm on.")),
    ),
    questions: [],
  },

  mutters: [seen('Three knocks. It rests. Then two.'), seen('A wet, bubbling sound, cut up like words.'), seen('It is listening at the wood. Nobody comes.')],
  hush: { told: taken('dan') },
};
