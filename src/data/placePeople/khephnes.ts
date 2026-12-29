/**
 * Khephnes, an Egyptian of the fourteenth dynasty, "who told me the hideous secret of Nyarlathotep" (docs/those_who_wait/khephnes.md). A scholar of
 * the Great Race is wearing him in Egypt, and he sits here in its body and writes down his own times, as Nathaniel Peaslee did at the next desk. He
 * was a scribe of the granary: what he knows he knows as an account, with what a tall visitor gave in the one column and what was paid for it in
 * the other. What it comes to is never written out here. He speaks on an instrument, and he does not turn round.
 */

import { ASK_KEY } from '../asks/common';
import { GOOD, WEIGHT } from '../outside';
import { heardKey, HE_SPOKE, replyKey, turnedKey, turningKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, QUESTION, CASE] = ['khephnes', 'the_second_column', 'the_account', 'khephnes_case'];
const [HEARD, BURNED, FILED] = [replyKey(ID, QUESTION, 'hear'), replyKey(ID, QUESTION, 'burn'), replyKey(ID, QUESTION, 'file')];
/** He has the case back, and has said what is in it: once. */
const HANDED = heardKey(ID, 'handed_over');
/** He has been told what was burned, and has begun again. */
const DEED = 'second_column';
const BEGUN = turnedKey(DEED);

const TALE: QuestDef = {
  title: 'The Second Column',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'Professor Peaslee has seen a light in the archive, and somebody writing by it with his back to the door. He says that it is an Egyptian who had the desk next to his, a clerk of the granaries, and that I need not be afraid of what he looks like.',
    },
    {
      goal: { kind: 'fetch', thing: CASE },
      note: 'Khephnes kept the account of a tall visitor who brought presents to his town. They have filed it with the fables, under the floor of the Vaulted Hall: a thin grey case with one word on it in red. He would like to have it back before he is sent home.',
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUESTION },
      note: 'I have the case. Khephnes will be sent home soon, and what he learned here will be taken out of him first. After that nobody will know what is in it but whoever has read it.',
    },
  ],
  done: 'Khephnes has had his account back.',
  reward: { echoes: 11000, insight: 1 },
};

export const KHEPHNES: PlacePerson = {
  id: ID,
  name: 'Khephnes',
  title: 'Scribe of the Granary at Xois',
  region: 'pnakotus',
  at: [{ poi: 'pnakotus_archive', spot: [1.6, 0], face: Math.PI }], // at a high desk of his own in the middle of the floor, with his back to whoever comes in
  body: { kind: 'creature', of: 'yithian_archivist' },
  act: { kind: 'own', heeds: true, calm: true },
  bulk: { radius: 1.1, height: 3, aim: 2 },
  hail: 'Somebody writing',
  light: 'lantern',
  quietAfter: { when: [at(QUEST, 'done')] },
  placeSays: [
    { told: BURNED, line: 'There is a smell of burnt reed in here. Somebody is still writing.' },
    { told: FILED, line: 'One of the cases on the shelves has a new label. The ink is black, and one word of it is red.' },
  ],
  quest: QUEST,
  tale: TALE,
  things: {
    [CASE]: { poi: 'pnakotus_vaulted_hall', name: "Khephnes's Case", found: 'It is thin grey metal, no larger than a ledger, and very cold. The writing on it runs from right to left. One word is in red.' },
  },
  deeds: {
    [DEED]: { weight: WEIGHT.wrong, about: ID, realm: 'pnakotus', line: 'I burned the only account there was of what is paid for his presents.' },
  },

  leads: [
    {
      by: 'nathaniel',
      asks: [
        {
          id: 'the_next_desk',
          say: 'Who had the desk next to yours?',
          first: true,
          when: [at('archives', 'done'), at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: 'pnakotus_archive',
          then: [
            "[warming] An Egyptian. Khephnes. He was a clerk of the granaries. I taught him English, and he taught me to rule a page.",
            "[low] There's a light in the archive, and somebody writing by it, with his back to the door. I'd know that back anywhere. It's ten feet high.",
            "[ruefully] I didn't go in. He told me something once, over the ink. I've got the FEELING of it back, and not the words. [pause] Would you look in on him?",
          ],
        },
        {
          id: 'the_next_desk_go',
          say: 'What does he look like, your Egyptian?',
          when: [at('archives', 'done'), at(QUEST, 0)],
          marks: 'pnakotus_archive',
          then: ["[dryly] Like a scholar of theirs. A cone, with claws. I looked just the same. [pause] You'll know him by the red ink."],
        },
        {
          id: 'the_next_desk_case',
          say: 'He wants his account back.',
          when: [at('archives', 'done'), at(QUEST, 1)],
          then: ["[uneasy] Does he? They'll have it under the big dome. [quietly] I'd carry it shut, if I were you."],
        },
        {
          id: 'the_next_desk_what',
          say: 'What was it that he told you?',
          when: [at('archives', 'done'), at(QUEST, 2)],
          then: ["[slowly] He says that I wept, and then asked for the catalogue. I don't remember either."],
        },
      ],
      after: [
        { told: HEARD, lines: ["[quietly] He's read it to you. [pause] [gently] It goes to the knees, doesn't it? Sit down. No, don't tell me."] },
        { told: BURNED, lines: ["[slowly] It's burned? [pause] There was one other copy, you know. They took it out of me, before they sent me home."] },
        { lines: ["[dryly] It's in the catalogue now. I've stood in front of that drawer twice. [pause] I got as far as the handle."] },
      ],
    },
  ],

  topics: [ // (`just`: at the same meeting)
    { just: true, told: HEARD, lines: ["[gently] Breathe. I'm told that it helps."] },
    { told: HEARD, lines: ["[politely] Good evening. Are you sleeping? [pause] No. Nor did Professor Peaslee."] },
    { told: BEGUN, lines: ["[evenly] Good evening. I have two columns again. [pause] Has he asked you anything?"] },
    { just: true, told: BURNED, lines: [seen('He has taken a clean page. The reed stands over it, and does not come down.')] },
    { told: BURNED, lines: ["[pleasantly] They have begun with me. [pause] We had a visitor at home, a tall man. He brought us presents. [warmly] He never asked for anything."] },
    { just: true, told: FILED, lines: ["[with satisfaction] It's in the right place. You would be surprised how seldom that can be said."] },
    { told: FILED, lines: ["[evenly] Somebody has already asked to see it. [pause] I may not tell you who. We are a library."] },
    { when: [at(QUEST, 2)], told: HANDED, lines: ["[evenly] I have it here. I have not closed it."] },
    {
      when: [at(QUEST, 2)],
      keeps: HANDED,
      lines: [
        seen('A long arm comes back over his shoulder and takes the case out of my hands. He opens it at the place without looking for it.'),
        "[evenly] On the right, what he gave: a lame ox made sound, a well, a brother brought home. On the left, what was paid. [pause] For three years I left that column empty, and thought him generous.",
        "[slowly] He used to ask one small question before he went. I had noted them in the margin. It was only here that I was able to add them up.",
      ],
    },
    { when: [at(QUEST, 1)], lines: ["[politely] Under the great dome, with the fables. The word in red is his name. I shouldn't pronounce it."] },
    ...asks(QUEST, [
      seen('It is one of their scholars, a ridged cone as high as two men, bent over a page with its back to the door. A thin grey chain runs from it to a satchel. It is writing from right to left.'),
      seen('The reed stops. A claw goes out to a thing of glass tubes and rods beside the page, and plays on it, and the thing speaks English.'),
      "[evenly] Good evening. I can't turn round, the ink is wet. [pause] Khephnes, scribe of the granary at Xois. A scholar of theirs is at home in my place. I hope that he can count.",
      "[evenly] I was asked to write down my own times. There was a visitor to our town, a tall man, who brought presents. I kept the account of them. [dryly] They have filed it with the FABLES.",
      "[evenly] It's in a grey case, under the great dome. I should like to have it back. They are sending me home.",
    ]),
  ],

  asks: {
    inquiries: [
      {
        id: 'begin_again', say: 'There was a second column. I had you burn it.', turn: DEED, told: BURNED, first: true,
        then: [
          seen('The reed stops, and for a long time nothing in the room moves but the lamp.'),
          "[evenly] Then I shall rule another. [pause] You will have to tell me what he has given you. [slowly] And what he asked.",
          seen('The reed goes over to the red, dips, and waits until the drop has fallen.'),
        ],
      },
      {
        id: 'silver_key', say: ASK_KEY, first: true, met: 'kuranes', helped: true, keeps: turningKey(ID),
        then: ["[evenly] I have no knowledge of a key. When I was brought here I was asked to write down who I was, in my own language. [pause] I advise it to anybody who is going far. I have had occasion to consult mine."],
      },
      {
        ...ask('i_have_met_him', 'I think that I have met your visitor.', seen('The reed stops.'), "[evenly] Is he well? [pause] I beg your pardon. It's what we were taught to say."),
        told: HE_SPOKE, untold: BURNED, first: true,
      },
      ask(
        'mummies', 'Do you know the mummies that walk out there?',
        "[stiffly] The head of a crocodile on a man, and SEWN. In my time that would not have left the workshop. [pause] They are very dry. I should use fire.",
      ),
      ask('the_chain', 'Who has put you on a chain?', "[evenly] It is for the satchel. There was a theft. [pause] My keeper has gone to look something up. I have not heard him for some time."),
      ask(
        'others', 'Who else has had a desk here?',
        "[considering] A Roman, who hummed. A king of Lomar, who had never had to ask for ink. And a Mr. Kingston-Brown, who knew the year in which he will die. [warmly] He was by far the most cheerful.",
      ),
      ask('beer', 'What do you miss from home?', "[after a moment] Beer. [pause] I have nothing here to drink it with."),
      {
        ...ask('barley_tax', 'What will you do when you are home?', "[evenly] The barley tax. [with interest] Professor Peaslee tells me that you have none in Massachusetts. Who feeds the clerks?"),
        untold: BURNED,
      },
    ],
    questions: [
      {
        id: QUESTION,
        when: [at(QUEST, 2)],
        asks: [
          "[evenly] They will take out what I have learned here, before they send me home. It isn't painful. [pause] And he will still be calling on us, and I shall bow to him.",
          "[slowly] I could read it to you. I could file it under his name. [pause] Or there is the lamp. I have looked at the lamp a good deal.",
        ],
        leave: 'I should like to think about it.',
        replies: [
          {
            id: 'what_sum', say: 'What does it come to?', asking: true,
            then: ["[politely] Sit down first."],
          },
          {
            id: 'hear',
            good: GOOD.wrong,
            say: 'Read it to me.',
            then: [
              seen('He reads it to me as accounts are read, one item and then the next, and after each of them he waits until I have nodded. Then he reads me the sum.'),
              "[gently] Yes. [pause] Professor Peaslee wept, and then he asked for the catalogue.",
              "[evenly] You will see that column now, whenever he does you a kindness. I am sorry. It doesn't close again.",
            ],
          },
          {
            id: 'burn',
            say: 'Burn it. Nobody should have to know that.',
            deed: DEED,
            then: [
              seen('He holds the pages out to me, and it is I who put them to the lamp. They are very dry. The red word is the last to go.'),
              "[after a long silence] So. [pause] Then he is generous again.",
            ],
          },
          {
            id: 'file',
            good: GOOD.silence,
            say: 'File it under his name.',
            then: [
              seen('He writes a new label, and lets the ink dry. Then he puts the case up on the shelf behind me, over my head, without getting up. His arm is long enough.'),
              "[with satisfaction] Whoever looks for him will find it. That may not be a man. I have no objection to beetles.",
            ],
          },
        ],
      },
    ],
  },

  mutters: [
    '[counting] Barley, forty sacks. Barley, forty sacks. Barley, thirty-nine.',
    '[to himself] Who has had the red?',
    seen('He writes one word in red, and holds the reed over it until it has dried.'),
    seen('He has heard me. He does not turn round. A claw points, without any hurry, to where there is room to stand.'),
  ],

  design: {
    voice:
      "A voice played on an instrument by somebody who has learned English very exactly from a professor of economics. A man of about fifty, a scribe of ancient Egypt: grave, precise, unhurried, dry, with perfect courtesy. Low middle register, every word finished and set down by itself like a bead, the pitch a little too even, a faint glassy resonance under it, as of a harmonium or a glass reed. No accent of the films, no menace, no robot. Quite close, in a high stone room, almost no echo.",
    sample:
      "Good evening. I can't turn round, the ink is wet. A scholar of theirs is at home in my place. I hope that he can count. I was asked to write down my own times. They have filed them with the fables. Barley, forty sacks. Barley, thirty-nine.",
  },
};
