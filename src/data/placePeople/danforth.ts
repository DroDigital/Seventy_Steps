/**
 * Danforth, graduate student, who flew back over the pass with William Dyer, looked behind him, and has never told what he saw
 * (docs/those_who_wait/danforth.md). He sits on a crate at the lookout with his back to the field glass that he set up himself, and asks to be
 * sat beside. He never tells here either, to nobody and in no answer, and nobody finds it out: whoever looks tears the page out. The one thing
 * he would give anything to know is whether it is only he.
 */

import { ASK_KEY, ASK_SKY } from '../asks/common';
import { GOOD } from '../outside';
import { heardKey, replyKey, turningKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, QUESTION, VISTA] = ['danforth', 'back_to_it', 'the_glass', 'mountains_danforth'];
const [CAP, LOOK] = [replyKey(ID, QUESTION, 'cap'), replyKey(ID, QUESTION, 'look')];
/** He has said what the cap is for: once. */
const TOLD = heardKey(ID, 'the_cap');

const TALE: QuestDef = {
  title: "Don't Look Back",
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'Danforth is up at the lookout, on a crate, with his back to the pass. He looked behind him once, flying out, and he has never said what was there. Professor Dyer has given up asking. I am only to sit with him for a while.',
    },
    {
      goal: {
        kind: 'visit',
        spots: [
          {
            id: 'beside', poi: VISTA, spot: [-0.4, -0.5], press: 'Sit down beside him', hold: 9,
            seen: 'We sit side by side, and our two shadows lie before us on the snow. Neither of us moves. After a time I see that the shadows do.',
          },
        ],
      },
      note: 'He would like me to sit down beside him, on his side of the crate, with my back to the field glass. I need not say anything.',
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUESTION },
      note: 'There is a field glass behind us, and it points at the place where he saw it. He would like me to put the cap on the lens. Or I could look, and not tell him what is there.',
    },
  ],
  done: 'I sat with Danforth at the lookout.',
  reward: { echoes: 9500, insight: 1 },
};

const SEAT = { poi: VISTA, spot: [-0.4, 0.4] } as const;

export const DANFORTH: PlacePerson = {
  id: ID,
  name: 'Danforth',
  title: 'Who Read the Whole of the Book',
  region: 'mountains',
  at: [
    { ...SEAT, face: -1.57, told: CAP }, // half turned round: the capped glass is at the edge of what he sees
    { ...SEAT, face: 0 },
  ],
  body: { kind: 'person', look: { coat: 'tweed', hat: 'cap', hair: 'dark' }, figure: ID },
  act: { kind: 'own', heeds: true },
  bulk: { radius: 0.4, height: 1.4, aim: 1.1 },
  hail: 'A boy in a flying helmet',
  light: 'lantern',
  placeSays: [
    { told: CAP, line: 'The glass has its cap on. Somebody has tied a scarf round it as well.' },
    { told: LOOK, line: 'There is a second crate beside the first. Both of them have their backs to the pass.' },
  ],
  quest: QUEST,
  tale: TALE,

  leads: [
    {
      by: 'dyer',
      asks: [
        {
          id: 'danforth',
          say: 'Where is Danforth now?',
          first: true,
          when: [at('elder_city', 'done'), at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: VISTA,
          then: [
            "[quietly] Up at the lookout, on a crate. He's got his back to the pass, and he won't turn round, and he won't come down.",
            "[slowly] He was flying us out, and his hands shook, so I took the controls from him. [pause] That left him nothing to do but look about him.",
            "[dryly] You needn't get it out of him. I've been trying since we landed. Just sit with him for a bit.",
          ],
        },
        {
          id: 'danforth_saw',
          say: 'What did Danforth see?',
          when: [at('elder_city', 'done'), at(QUEST, 0)],
          marks: VISTA,
          then: ["[low] I don't know. He whispers a word or two, and takes it back the moment he has hold of himself. I've a page of them. They don't add up to anything I'd care to add up."],
        },
        ...([1, 2] as const).map((stage) => ({
          id: `danforth_glass_${stage}`,
          say: 'He has a field glass up there.',
          when: [at('elder_city', 'done'), at(QUEST, stage)],
          then: ["[alarmed] Is that still standing? I told him to leave it in the PLANE. [quietly] No, you're quite right. It's his. Do whatever he can stand."],
        })),
      ],
      after: [
        { told: CAP, lines: ["[warmly] He walked in here while we were eating, and had two helpings, and beat me at cribbage. Then he went back up. [amused] He says that somebody has to mind the cap."] },
        { lines: ["[slowly] I asked him again, from habit. He said that there were two of you now, and I'd get nothing out of either. He was LAUGHING. [pause] No. I shan't ask you."] },
      ],
    },
  ],

  topics: [ // (`just`: at the same meeting)
    { just: true, told: CAP, lines: ["[carefully] I can do as far as the glass. I don't go over the top of it."] },
    { told: CAP, lines: ["[brightly] I went down to the tents, and I came back up here on PURPOSE. [pause] Somebody has to mind the cap."] },
    { just: true, told: LOOK, lines: ["[quietly] Don't tell Professor Dyer. He'd want to write it down."] },
    { told: LOOK, lines: [seen('He looks up at me, all the way, and moves along the crate.'), "[quietly] Has it got any smaller? [pause] Mine's down to about the size of a house."] },
    { when: [at(QUEST, 2)], told: TOLD, lines: ["[lightly] I don't mind waiting. I'm getting very good at sitting."] },
    {
      when: [at(QUEST, 2)],
      keeps: TOLD,
      lines: [
        "[low] You never turned round. [pause] Professor Dyer turns round every time.",
        "[carefully] There's a field glass behind us. I put it up to show myself that there wasn't anything there. And then I found I couldn't look.",
      ],
    },
    { when: [at(QUEST, 1)], lines: ["[quickly] On this side. With your back to it."] },
    ...asks(QUEST, [
      seen('A boy in a flying helmet and a fur coat made for somebody larger. He is sitting on a crate and rocking a little, as people do in a train.'),
      "[quickly] Hello. Would you mind not looking over my shoulder? People do, and then I see their FACES.",
      "[politely] I'm Danforth. I flew the plane. Some of the way.",
      "[too lightly] I looked back, you see, coming over the pass. Orpheus, Lot's wife. I'd READ all that.",
      "[shyly] Would you sit down for a bit? On this side, with your back to it. You needn't say anything. Professor Dyer always says something.",
    ]),
  ],

  asks: {
    inquiries: [
      {
        id: 'silver_key', say: ASK_KEY, first: true, met: 'kuranes', helped: true, keeps: turningKey(ID),
        then: ["[whispering] Yog-Sothoth. The moon-ladder. The original, the eternal, the undying. [pause] [too loud] No. That's out of the book. I read the whole of the book. [pause] That was reading."],
      },
      { ...ask('sky', ASK_SKY, "[rocking faster] I was sitting this way round. The snow lit up, all of it, with me in the middle. [pause] So I looked at my shadow. I've had practice."), claimed: true },
      ask(
        'the_stations', 'What is it that you say under your breath?',
        "[embarrassed] Stations. It's the tunnel from Boston out to Cambridge. I said them out loud, running, with that thing coming up behind us. [pause] They came out in the right order every time.",
        "[warming] At Harvard you get off. You go up the steps, and there's a man selling papers.",
      ),
      ask(
        'penguins', 'Is there anything up here that is harmless?',
        "[brightening] The penguins! They're six feet high, and they've no eyes, and all they ever do is run away. [ruefully] I met one in the dark. I screamed, and IT screamed.",
      ),
      ask(
        'the_cry', 'What was it that the thing in the city sang?',
        "[flatly] Tekeli-li. Poe has it, and nobody could ever tell me where he got it. [quickly] There are more of them. If one starts, get a rock between you, and stay there until it stops.",
      ),
      ask('tell_dyer', 'Would it help to tell Professor Dyer?', "[with a short laugh] He thinks it's a TOOTH. He thinks that it'll stop once it's out. [pause] It would only be out."),
    ],
    questions: [
      {
        id: QUESTION,
        when: [at(QUEST, 2)],
        asks: [
          "[holding it out] This is the cap for the lens. Would you put it on? [pause] [very quickly] Or you could look. Don't say what it is. I'd just like to know whether it's only me.",
        ],
        leave: 'Let me sit a little longer.',
        replies: [
          {
            id: 'what_is_there', say: 'What shall I see?', asking: true,
            then: ["[flatly] I don't tell that. [pause] [apologetically] Not to you, either. You've been awfully decent."],
          },
          {
            id: 'cap',
            good: GOOD.wrong,
            say: 'Give me the cap.',
            then: [
              seen('It takes him a moment to open his fingers. I go round behind him with my eyes on my own boots, feel for the end of the glass, and push the cap on.'),
              "[watching me] You didn't look. [pause] I WOULD have.",
              seen('He turns round on the crate by inches, holding on to it, until he can see what is standing there.'),
              "[shakily] It's got a LID on.",
            ],
          },
          {
            id: 'look',
            good: GOOD.silence,
            say: 'I will look.',
            then: [
              seen('I bent down to the glass. That night I wrote here what I saw, and I have torn the page out since.'),
              seen('When I come round the crate again he is looking up at me. He has not looked anybody in the face until now.'),
              "[very quietly] Oh, thank God. [pause] [horrified] No. I'm sorry. I'm so sorry, what a thing to say.",
              "[gently] Sit down. You're shaking. It does stop. [pause] Well. It gets smaller.",
            ],
          },
        ],
      },
    ],
  },

  mutters: [
    'South Station Under. Washington Under. Park Street Under.',
    'Kendall. Central. Harvard.',
    "[whispering] The windowless solids. [sharply] I didn't say anything.",
    seen('He has heard somebody coming. He looks at my boots, and moves along the crate.'),
  ],
  hush: { told: CAP },

  design: {
    voice:
      "An American graduate student of twenty-three, New England, well brought up and very well read. A light, quick young tenor, a little hoarse from the cold and from not having slept. He talks fast and softly, starts brightly, and runs out of breath before the end of a sentence, as somebody does who is holding himself together by being polite. Dry, funny, ashamed of being afraid. Never mad, never whining, no sobbing. Very close to the microphone, out of doors in the snow, no echo.",
    sample:
      "Hello. Would you mind not looking over my shoulder? I flew the plane, some of the way. Then I looked back. Would you sit down for a bit, with your back to it? You needn't say anything. South Station Under, Washington Under, Park Street Under.",
  },
};
