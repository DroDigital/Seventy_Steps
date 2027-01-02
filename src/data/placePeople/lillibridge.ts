/**
 * Edwin M. Lillibridge of the Providence Telegram, of "The Haunter of the Dark" (docs/those_who_wait/lillibridge.md): who went up into the church of
 * the Starry Wisdom in 1893 "in quest of a newspaper sensation which no one else had been bold enough to attempt", looked into the box, and "had never
 * returned to his paper". He has gone on with the story, and has got as far as the Court. He is the only one here who is not in awe of it, and the only
 * one who asks the questions. One looks at three things for him and says what one saw; then he can take it home, or stay and see how it ends. To
 * let the tall man read it first is the deed. What he files of each of the three endings stands below (`LAST_STORY`).
 */

import { ASK_HORROR, ASK_KEY } from '../asks/common';
import type { EndingId } from '../endings';
import { GOOD, WEIGHT } from '../outside';
import { askedKey, deedKey, replyKey, turnedKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, QUESTION, DEED] = ['lillibridge', 'in_your_own_words', 'the_story', 'fair_copy'];
const [SPIRAL, HALL, THRONE, ROAD] = ['court_spiral', 'court_the_hall', 'court_the_unnoticed', 'court_dancers_road'];
const [HOME, STAYS] = [replyKey(ID, QUESTION, 'home'), replyKey(ID, QUESTION, 'stay')];

/** What he files at the end, if he was asked to stay for it: six lines to each of the three, for whoever shows them (the last pages, or the Court itself). */
export const LAST_STORY: Readonly<Record<EndingId, readonly string[]>> = {
  seal: [
    'GATE SHUT AT THE COURT.',
    'It was done by one person, with a key, and took less time than it takes to read this.',
    'The key did not survive. The person is understood to have gone home.',
    'No statement was issued from the throne, where it had not been noticed that there was a gate.',
    'The tall party, asked for a comment, said that it was a pity, and very nicely done.',
    'The sleepers are expected to be up within the week. Somebody ought to have coffee ready.',
  ],
  silver_key: [
    'VISITOR GOES THROUGH.',
    'Asked at the last moment whether there was anything to declare, the visitor looked round once, and said that there was not.',
    'The Guide went first. He has done it before.',
    'There is a bench in Arkham with nobody on it. Friends are asked not to wait up.',
    'The tall party was looking the other way. It is the first time that I have seen him do it.',
    'What is on the other side could not be learned at the hour of going to press. I have asked about tickets.',
  ],
  herald: [
    'POSITION FILLED.',
    'The visitor knelt before the throne, and was helped up again by the tall party in person, who said thank you.',
    'There was no change in the music.',
    'The new herald was asked for a statement, and gave one. It was beautifully put. I have read it four times, and there is nothing in it.',
    'The sleepers are awake, and nobody can say why that should not be good news.',
    'I shall not be sending proofs.',
  ],
};

const TALE: QuestDef = {
  title: 'In Your Own Words',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'A reporter has lain by the box in the church on Federal Hill since 1893. On Sunday there was a page from his notebook in the plate, in fresh pencil. Father Merluzzo thinks that he has gone on with the story, and would like him to know that his funeral was well attended.',
    },
    {
      goal: {
        kind: 'visit',
        spots: [
          {
            id: 'the_hall', poi: HALL, spot: [6.7, 0.5],
            press: 'Take a seat',
            seen: 'The machine on the stage is running. It throws a picture on the wall, of a hall with rows of seats, and somebody sitting in one of them. I put up my hand. In the picture a hand goes up too, a little later.',
          },
          {
            id: 'the_throne', poi: THRONE, spot: [8, 3],
            press: 'Wait to be noticed',
            seen: 'I stand before the great chair for as long as I can. Nothing looks up. After some time I find that I have been getting a speech ready, and that it is an apology.',
          },
          {
            id: 'the_road', poi: ROAD, spot: [16, -5.2],
            press: 'Look on',
            seen: 'The stones are worn hollow in the middle, all the way round. I only look on. When I look down, my left foot has moved twice.',
          },
        ],
      },
      note: 'Edwin Lillibridge is writing up the Court, and nobody who has seen it will tell him the same thing twice. I am to look at the Hall, the throne and the road where they dance, and come back and say what I saw. "Large" will not do.',
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUESTION },
      note: 'I have seen all three. Lillibridge will want it in my own words.',
    },
  ],
  done: 'I told Edwin Lillibridge what I had seen at the Court, and we settled what was to become of it.',
  reward: { echoes: 14000, insight: 1 },
};

export const LILLIBRIDGE: PlacePerson = {
  id: ID,
  name: 'Edwin M. Lillibridge',
  title: 'Of the Providence Telegram',
  region: 'court_centre',
  at: [{ poi: SPIRAL, spot: [20.5, -4], untold: HOME }],
  body: { kind: 'person', look: { coat: 'grey', hat: 'fedora', hair: 'dark' }, figure: ID },
  act: { kind: 'own', heeds: true },
  hail: 'A man writing in a notebook',
  quiets: [{ poi: ROAD, told: STAYS }], // (he has had a word with the dancers)
  placeSays: [
    { told: HOME, line: 'Somebody has walked up and down before the pillars, and sharpened a pencil. There is a smell of singed straw.' },
  ],
  quest: QUEST,
  tale: TALE,
  deeds: { [DEED]: { weight: WEIGHT.wrong, about: ID, realm: 'court_centre', line: 'I said that the tall man should read it before anybody else did.' } },

  leads: [
    {
      by: 'merluzzo',
      asks: [
        {
          id: 'the_steeple',
          say: 'Did your people find anybody, up in the church?',
          first: true,
          slain: 'haunter_of_the_dark',
          when: [at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: SPIRAL,
          then: [
            "[quietly] A reporter. He has lain by that box since 'ninety-three. The police say that he stays there until somebody has signed for him. So I read the service where he was. I had his name from a card.",
            "[offended] And on Sunday there was a page in the plate, in fresh pencil. 'Father Merluzzo, a precise man, declines to comment.' [pause] I wasn't ASKED.",
            "[softly] If you should ever meet him, tell him that it was well attended. [pause] It wasn't. There were four of us, and one was the policeman.",
          ],
        },
        {
          id: 'the_steeple_where',
          say: 'Where would I find a man like that?',
          when: [at(QUEST, 0)],
          marks: SPIRAL,
          then: ["[thinking] Where the story is. It says on the back, 'The Court, by the pillars that go round.' [pause] [apologetically] I don't know the parish."],
        },
        {
          id: 'the_steeple_met',
          say: 'I have met your reporter.',
          when: [at(QUEST, 1)],
          then: ['[eagerly] And is he well? [pause] [ruefully] Madonna, what a thing to ask. Is he WARM enough?'],
        },
        {
          id: 'the_steeple_asks',
          say: 'He has some questions for me.',
          when: [at(QUEST, 2)],
          then: ["[firmly] Then answer him. I've read his notes. Thirty years of this hill, and it's all about who wouldn't speak to him."],
        },
      ],
      after: [
        { told: HOME, lines: ["[proudly] Forty pages in the plate, in pencil! I took them to the newspaper myself. [pause] They'll print it on page nine. [softly] He has spelt my name with both the z's."] },
        { told: STAYS, lines: ["[quietly] There was no page in the plate this Sunday. So he's still at work. [pause] I've lit one for him. [ruefully] A short one."] },
        { told: turnedKey(DEED), lines: ['[warmly] Another page came. It was full of mistakes, and crossed out, and there was a hole burnt in it. [pause] I was so GLAD.'] },
        { told: deedKey(DEED), lines: ["[troubled] There was a page in the plate, in ink, in a beautiful hand. It says that the church is in excellent repair. [pause] I've BEEN in the church."] },
      ],
    },
  ],

  topics: [
    { told: turnedKey(DEED), lines: ["[writing fast] Slower. 'Rows of seats.' Yes. [pause] [contentedly] It's a worse story. I like it a good deal better."] },
    { just: true, told: deedKey(DEED), lines: ["[reading] He has put in a skylark. [pause] There hasn't been a BIRD."] },
    { told: deedKey(DEED), lines: ["[flatly] It's very well written. I'm told that people are asking for it. [pause] I don't know which people."] },
    { just: true, told: STAYS, lines: ["[writing] 'The visitor seemed to be in good spirits.' [pause] [out of the corner of his mouth] Do try."] },
    { told: STAYS, lines: ["[without looking up] Don't mind me. Go on just as if I weren't here. [pause] [dryly] People do."] },
    { when: [at(QUEST, 2)], lines: ["[turning a page] You've still got both shoes. Good. That's more than the last one had. [pause] Now, then."] },
    { when: [at(QUEST, 1)], lines: ["[writing] The Hall, the throne, and the road where they dance. Look on from the side, for that one. [pause] Take your time. I'm paid by the column."] },
    ...asks(QUEST, [
      seen('He writes without looking at the page. His straw hat sits perfectly level, and a thread of smoke goes up from the crown of it. He does not seem to have noticed.'),
      "[briskly] Lillibridge, of the Telegram. You'll be the party from below. Age? Occupation? [pause] [writing] Never mind. I've put 'respectable'.",
      "I'm doing the Court. Nobody ever has. I've got the music, I've got who sits where, and I can't get one witness to tell me the same thing twice. [pause] They will go down on their faces.",
      "[quickly] Have a look at the Hall for me, and the throne, and the road where they dance. Then come back and tell me, in your own words. And 'large' won't do. I've GOT 'large'.",
    ]),
  ],

  asks: {
    inquiries: [
      {
        id: 'tell_again', say: 'Throw that away. I will tell you all of it again.', turn: DEED, stood: true,
        then: [
          '[pause] [quietly] Would you? I read it over and over, and I can\'t remember what you SAID.',
          seen('He tears the fair copy out, and it makes no sound at all. Then he licks his pencil.'),
        ],
      },
      { id: 'silver_key', say: ASK_KEY, first: true, met: 'kuranes', then: ["[writing] A key. Silver. [pause] No. I've never been given a key to anything. I generally find that there's a window."] },
      // (data/bossMovesLast.ts, nyar_pharaoh: a mark under one's feet, and out of the circle before it closes; he never wears the same face in two of his phases)
      { ...ask('horror', ASK_HORROR, "[amused] The tall party? He's sat for me twice. Never the same face. Very obliging. [pause] [lower] When a ring comes up round your feet, get out of it, and don't stop to be polite. He likes people to stay where he's put them."), first: true, alive: 'nyarlathotep' },
      { ...ask('well_attended', 'Father Merluzzo says that your funeral was well attended.', "[pleased] Was it? How many? [pause] [dryly] Yes. That's what I'd have said. [quietly] Four's a good number, on a hill like that. I'll put 'numerous'."), told: askedKey('merluzzo', 'the_steeple') },
      ask('the_hat', 'Your hat is on fire.', "[lightly] It's the climate. [pause] [quietly] Don't look at it. I've put my finger through, and it goes a good deal farther than the hat. I'd like to get the story in first."),
      ask('the_box', 'How did you come here?', "[briskly] Up a stair, in Providence. There was a box at the top, and I looked in. [pause] I still had to see a man called Lanigan, about a photograph. I expect that he's given it to somebody else."),
      ask('the_year', 'What year do you have?', "[feeling in his pocket] Eighteen ninety-three. It's on celluloid, they give them away. Why, what have you got? [pause] [whistles] Well, that's my deadline gone."),
    ],
    questions: [
      {
        id: 'the_hall',
        when: [at(QUEST, 2)],
        asks: ["[pencil ready] The Hall first. What is it that he shows them?"],
        leave: 'Give me a moment.',
        replies: [
          { id: 'seats', say: 'Rows of seats. I was sitting in one of them.', then: ["[stops writing] Were you. [pause] [writing] And did you look well?"] },
          { id: 'end_of_the_world', say: 'The end of the world, and everybody screaming.', then: ["[writing] 'Everybody screaming.' [pause] [dryly] I've filed that one myself. It was a flower show."] },
          { id: 'no_comment', say: 'I would rather not say.', then: ["[cheerfully] 'The visitor was visibly moved.' [pause] You see, that's what happens if you don't."] },
        ],
      },
      {
        id: 'the_throne',
        when: [at(QUEST, 2)],
        asks: ['[turning a page] And the party on the throne. Did it have anything to say about us?'],
        leave: 'Give me a moment.',
        replies: [
          { id: 'an_apology', say: 'It did not look up. I had an apology ready.', then: ["[quietly] So had I. I've left that out, so far. [pause] [writing] I'll put it in."] },
          { id: 'looked_at_me', say: 'It turned, and looked straight at me.', then: ["[pause] Did it? [kindly] It's an easy thing to think. I thought so, the first week."] },
          { id: 'no_comment_either', say: 'I have nothing to say about that.', then: ["[writing] Nor had it. [pause] That's the best line I've got, and it took the two of you."] },
        ],
      },
      {
        id: QUESTION,
        when: [at(QUEST, 2)],
        asks: ["[slower] That's everything but the end, then. I could take it home as it is. I know of a plate. Or I could stop on, and see how you come out. [pause] [dryly] And the tall party would like to read it first. He's offered to do the spelling."],
        leave: 'I will sleep on it.',
        replies: [
          {
            id: 'home',
            good: GOOD.wrong,
            gives: { insight: 1 },
            say: 'Take it home. Somebody ought to print it.',
            then: [
              "[pause] Home. [briskly] Well, it's a story, and it ought to be in. [quietly] I've a name for not coming back with the copy.",
              "[tearing out a leaf] Here. That's from nearer than I ought to have gone. I couldn't use it. It hasn't got anybody in it.",
              seen('He goes quickly, and writes as he goes. For some time there is a thread of smoke between the pillars. Then that has gone home, too.'),
            ],
          },
          {
            id: 'stay',
            good: GOOD.wrong,
            say: 'Stay for the end. I should like a witness.',
            then: [
              "[delighted] WOULD you? Nobody ever does. [pause] I'll keep out of the way. Don't look round for me, it spoils the picture.",
              "[writing] And never mind the road any more. I've had a word with the dancers. They don't trouble the press, and you're with me.",
            ],
          },
          {
            id: 'proofs',
            say: 'Let him read it. He will only correct the spelling.',
            deed: DEED,
            then: [
              "[doubtfully] It isn't done, you know. [pause] He has been very civil.",
              seen('As far as I can see, the notebook never leaves his hand. He turns the page, and from there on all of it has been written out fair, in ink.'),
              "[reading] It's all here. It's a good deal better than mine. [pause] [puzzled] I can't find one thing in it that happened.",
            ],
          },
        ],
      },
    ],
  },

  mutters: [
    "[writing] 'Crowds.' No. 'A crowd.' No. [pause] 'Somebody', and leave it at that.",
    "[under his breath] 'Indescribable.' Well, that's no use to anybody.",
    '[to himself] "Gibbering." [pause] Is that two b\'s? I could go back and look.',
    "[calling] You there! Have you got a minute? It's for the paper.",
  ],

  design: {
    voice: "An American newspaper reporter of about thirty from Providence, Rhode Island, in 1893. A quick, light, nasal tenor, bright and dry, with crisp old New England vowels. He talks as he writes, in short runs, always half a sentence ahead, and breaks off to note something down. Cheeky and unimpressed, good company, never loud. Very occasionally he goes quiet and plain for one sentence, and is off again.",
    sample: "Lillibridge, of the Telegram. You'll be the party from below. Age? Occupation? Never mind. I've put 'respectable'. And tell me in your own words. 'Large' won't do. I've got 'large'. Well, that's my deadline gone.",
  },
};
