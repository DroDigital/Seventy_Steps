/**
 * The girl on the Arkham telephone exchange, whom no tale names: the other end of the line on which something laughed in "The Statement of Randolph
 * Carter" has come up on her board. Forty hours alone with it have made her quicker and funnier, and she wants a voice that is nobody's in particular.
 * She hears people before she knows them, by their breath; and only she has talked with what is in the tomb, and knows that it wants one to stay
 * on the line. For a while, after a letter in the investigator's hand, she sleeps, and there is nobody on the board. Data only.
 */

import { chalkDeed } from '../deeds';
import { GOOD } from '../outside';
import { CONFIDED, deedKey, keptKey, lostKey, replyKey, turnedKey } from '../outsideKeys';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import { ASK_AFRAID, ASK_SONG, TAKE_BACK_NOTHING } from './common';
import type { Topic } from '../npcs';
import type { Asks } from './types';

const [ID, QUEST, HELD] = ['operator', 'light_on_the_board', 'voice_in_the_tomb'];
const LAMP = chalkDeed(ID);
const PLUGGED = "[firmly] I'm plugging you in. There's nothing on it, it's only so I've a light up for you. [pause] There. If that goes out, I'll know.";

/** The tall man's letter is under her door, and nobody has told her whose words it was (data/questsTallMan.ts): she is rested, and speaks as from a pillow. */
const RESTED = { told: deedKey('at_rest'), untold: turnedKey('at_rest') } as const;
const rested = (...topics: readonly Topic[]): Topic[] => topics.map((t) => ({ ...t, ...RESTED }));
/** What is said to somebody wide awake: before the letter, and again once she has been told whose it was. */
const AWAKE = { undone: 'at_rest' } as const;
const BEST = 'Whom did you like best to put through?';
const COUPLE = "[warmly] There was a couple who never could hang up. Twenty minutes of 'No, you first.' I charged them for three. [pause] [softly]";
const PAID = '[drowsily] That light went out. I saw it, turning over. [yawning] The company owes you for forty hours.';

export const OPERATOR: Asks = {
  inquiries: [
    {
      id: 'letter_back', say: 'I brought you that. It was my hand. I did not write it.', turn: 'at_rest', stood: true,
      then: [seen('The headset is picked up from the table, and a plug goes home.'), '[awake] Exchange. [pause] Go ahead, I can hear you now.', "[slowly] It had your hand and it had your manners. [pause] It never asked me how I was. [quietly] I'd noticed that."],
    },
    { id: 'pale_back', say: TAKE_BACK_NOTHING, turn: 'nothing_seen', ...AWAKE, told: replyKey(ID, 'pale', 'nothing'), keeps: CONFIDED, stood: true, then: ['[warmly] I know. You rang off too quick.', PLUGGED] },
    // (data/entities/named.ts: it never leaves its place. data/bossMovesFirst.ts: tomb_voice takes the mind of whoever is within ten metres; tomb_gases come up over the opening within four)
    { ...ask('afraid', ASK_AFRAID, "[briskly] Being hung up on. [pause] It can't come after you, so it has to keep you TALKING. Don't stay on the line with it. Go in, hit it, and get well away again. And when the ground breathes out, don't be over it."), ...AWAKE, first: true, alive: HELD, when: [at(QUEST, 3)] },
    { ...ask('afraid_rested', ASK_AFRAID, "[drowsily] Of my ringing off, I suppose. [pause] It can't get out, you know. You go in, and hit it, and come away. [yawning] Only don't stop to chat."), ...RESTED, first: true, alive: HELD, when: [at(QUEST, 3)] },
    // (the eleven of the telegram lie at St. Mary's, and the investigator lay down on a bench in the reading room: data/intro.ts. She knows people by their breath, and is the only one who can hear
    // that side from this one. Before her own line is hung up every other is dead)
    {
      ...ask(
        'song', ASK_SONG,
        "[low] It's come up on two lines, since that night. [pause] One's the ward at St. Mary's, where they've put the sleepers. Nobody talks. They breathe, all eleven of them, and they do it TOGETHER.",
        "[quietly] The other's the library. That's just the one. [pause] I know people by their breathing. [gently] I didn't like to say.",
      ),
      ...AWAKE, claimed: true, when: [at(QUEST, 'done')],
    },
    { ...ask('song_rested', ASK_SONG, "[drowsily] Mm. It's on the board all night. I've left it plugged in. [pause] [yawning] One goes off to it so nicely."), ...RESTED, claimed: true },
    { ...ask('the_couple', BEST, `${COUPLE} I've still got their plug in.`), untold: RESTED.told },
    { ...ask('the_couple_rested', BEST, "[drowsily] There was a couple who never could hang up. 'No, you first.' [yawning] I took their plug out, I think. It was in the way."), ...RESTED },
    { ...ask('the_couple_since', BEST, `${COUPLE} I've put their plug in again.`), told: RESTED.untold },
  ],

  questions: [
    {
      id: 'pale', claimed: true, again: true, untold: [deedKey('nothing_seen'), CONFIDED], ...AWAKE, // (she would not hear it, from a pillow)
      asks: ["[warily] Who's there? I've only got breathing. [pause] Oh, it's YOU. [gently] You sound like that line did. What's happened?"],
      replies: [
        { id: 'nothing', say: 'Nothing. It must be a bad connection.', deed: 'nothing_seen', then: ["[lightly] We get a lot of those. [pause] I'll just stay on, if it's all the same to you."] },
        { id: 'told', good: GOOD.silence, say: 'I saw something over the town. It knew that I was looking.', keeps: CONFIDED, stood: true, then: ['[quietly] Mine knows my name. [pause] Right.', PLUGGED] },
      ],
    },
  ],

  remarks: [
    { id: 'letter', ...RESTED, just: false, lines: ["[slowly] I've read it over. There isn't one word in it that you wouldn't have said. [pause] I think that's what's the matter with it.", '[drowsily] There was a light on the board, after. It said to let it. So I let it burn.'] },
    { id: 'no_lamp', told: deedKey(LAMP), untold: turnedKey(LAMP), just: false, lines: ["[low] The lamp's out, on the step. I've been keeping my voice down ever since. [pause] I don't know who for."] },
    { id: 'lamp_again', told: turnedKey(LAMP), just: false, lines: ['[loudly] Number, please! [pause] [relieved] Oh, that is better.'] },
    // (of the surveyor, whom Ammi Pierce sends one to: careFolk/surveyor.ts. "Every line out of Arkham is dead but one": they come back once that one has been hung up)
    { id: 'the_sister', just: false, when: [at(QUEST, 'done')], told: lostKey('surveyor'), lines: ["[quietly] The Boston line's come up again. There's a lady on it, asking for her brother. He's a surveyor. I tell her there's no answer, and she says thank you."] },
    { id: 'the_sandwich', just: false, when: [at(QUEST, 'done')], told: keptKey('surveyor'), lines: ["[brightly] The Boston line's come up again! A gentleman put a call through to his sister. It was mostly about a sandwich."] },
  ],

  instead: rested( // (each has what is still wanted from the words it stands for: data/speechShutIns.ts)
    ...asks(QUEST, [PAID]).map((t) => ({ ...t, slain: HELD })),
    ...asks(QUEST, [
      "[drowsily] Hm? Oh. I was only lying down. [yawning] There's one line that isn't ours. Two men ran it out to the swamp, and one came back, and dropped his end on Hangman's Hill. [vaguely] You might bring me the set.",
    ]),
    { when: [at(QUEST, 1)], lines: ["[drowsily] Hangman's Hill. A box, with a crank on it. [pause] If it rings, let it ring."] },
    {
      when: [at(QUEST, 2)],
      lines: [
        "[drowsily] Put it down anywhere. [pause] It asked if I was alone. I said yes. [yawning] Somebody ought to hang it up. It's in that tomb, in the swamp.",
      ],
    },
    { when: [at(QUEST, 3)], lines: ["[drowsily] It's still on. It doesn't laugh now. [pause] It's that tomb, in the swamp. You might hang up for me, going by."] },
    {
      when: [at(QUEST, 'done')],
      lines: [
        "[drowsily] I've slept the clock round. [pause] It lights up, sometimes. It's pretty, from lying down.",
        "[yawning] There was something about Mazurewicz, by the Witch House. He rang and rang. You might look in on him.",
      ],
    },
  ),
};
