/**
 * Walter Gilman, of "The Dreams in the Witch House": the student who wanted to know where Keziah Mason's angles lead, and was taken there. He
 * wants one night's sleep, and somebody in the room. Only he can tell what it is like to be called from the sky, and that it can be walked
 * against. He does not know that he signed: he had the quill in his hand, a rat bit him, and he woke, and he reasons from that. Frank Elwood
 * knows (data/speechShutIns.ts), and so may the investigator; nobody here tells him. Data only.
 */

import { GOOD } from '../outside';
import { CONFIDED, deedKey, replyKey, turningKey } from '../outsideKeys';
import { seen } from '../speech';
import { ask, at } from '../topics';
import { ASK_HORROR, ASK_KEY, ASK_LIKE_THIS, ASK_SKY, ASK_SONG, TAKE_BACK_NOTHING } from './common';
import type { Asks, Inquiry } from './types';

const ID = 'gilman';
const BURNT = replyKey('elwood', 'leaf', 'here');

/** Kuranes names the key to everybody at the end of his first talk; the demo has no Kuranes. */
const THE_KEY: readonly Inquiry[] = __DEMO__ ? [] : [
  { ...ask('silver_key', ASK_KEY, "[hurried] Not of the key. Of going through, yes. It only wants two stages. A passage out, and a passage back at some other point. [pause] I've got the first. [lower] The second is a turn by itself, and I'm never sure of it."), first: true, met: 'kuranes', keeps: turningKey(ID) },
];

export const GILMAN: Asks = {
  inquiries: [
    { id: 'pale_back', say: TAKE_BACK_NOTHING, turn: 'nothing_seen', told: replyKey(ID, 'pale', 'nothing'), keeps: CONFIDED, stood: true, then: ["[quickly] I know. The wind doesn't do ONE side. Sit down, I've got some bread."] },
    {
      id: 'sit_up_after_all', say: 'I should have stayed. I will sit up with you.', turn: 'left_gilman', told: replyKey(ID, 'sleep', 'try_to'), stood: true,
      then: ["[flatly] I did lie down. I'd taken my boots off, and now they're wet.", seen('I sit where he can see the lamp. He goes to sleep in the middle of a sum.')],
    },
    ...THE_KEY,
    // (data/bossMovesFirst.ts: keziah_step, she steps out of an angle beside one, with the knife; both are weak to silver; jenkin_gnaw, three bites and then the heart; blackman_draw)
    { ...ask('horror_witch', ASK_HORROR, "[quickly] Keziah Mason? She goes out by an angle and in again beside you, with the knife, so turn as she GOES. She couldn't bear a crucifix, and that was only nickel. I'd take silver."), first: true, alive: 'keziah_mason' },
    { ...ask('horror_rat', 'And the thing with the little hands?', "[uneasily] It bites three times, low down, and then it comes UP, for the heart. I dream that one a good deal."), alive: 'brown_jenkin', met: 'peaslee' }, // (he speaks of it to whoever Peaslee has sent)
    { ...ask('horror_island', ASK_HORROR, "[lower] The one on the island, in the river. He points, and you go where he's pointing. Lean AGAINST it, and when his hands come up, get out from under them."), first: true, slain: 'keziah_mason', alive: 'black_man' },
    {
      ...ask(
        'like', ASK_LIKE_THIS,
        "[quickly] Yes. I'd stand still, and find that I'd turned round to it.",
        "[firmly] What helped was to head against it. I walked NORTH, and kept on till it let go. It's like a boot in the mud, you do get your foot back.",
      ),
      first: true, claimed: true,
    },
    { ...ask('sky', ASK_SKY, "[not looking up] I needn't look. It's THERE.", seen('He points, with his head down. It is where I was facing already.'), '[quietly] Which side of your face does it warm? Mine was the left. It peeled.'), claimed: true },
    // ("he had long ago stopped the cheap mantel clock whose ticking had come to seem like a thunder of artillery". And nobody in it draws breath: data/claimSound.ts)
    { ...ask('song', ASK_SONG, "[quickly] I'd stopped the clock, I couldn't bear the ticking. This went on all the same. [pause] Nobody in it takes a BREATH. [lower] I lie there and hold mine, and wait for one of them to."), claimed: true },
    { ...ask('the_book', 'Did you ever go with the tall man?', "[uneasily] I dreamt that I did. A loft with a slanting floor, and a big book lying open. Keziah put a quill in my hand, and he only pointed. Then a rat bit my wrist, and I woke up. [pause] So I CAN'T have signed."), met: 'peaslee' }, // (who has said that he talked with the man more than anybody)
    { ...ask('frank', 'Do you know Frank Elwood?', "[warmly] He sat up with me once, so that I shouldn't walk. He fell asleep. I could hear him snoring, for quite some way. It was a great comfort."), met: 'elwood' },
  ],

  questions: [
    {
      id: 'pale', claimed: true, again: true, untold: [deedKey('nothing_seen'), CONFIDED],
      asks: ["[quickly] You're burnt. Only on the one side. Did you see something, out there?"],
      replies: [
        { id: 'nothing', say: 'Nothing. It is only the wind.', deed: 'nothing_seen', then: ["[relieved] Yes. It'll be the wind. Mine was the wind, too."] },
        { id: 'told', good: GOOD.silence, say: 'I saw something. I have lost some hours.', keeps: CONFIDED, stood: true, then: ["[softly] Then it isn't only me. [pause] I'm sorry, that's a rotten thing to be glad of.", "[quickly] Sit here, with your back to the wall. I've got some bread."] },
      ],
    },
    {
      id: 'sleep', again: true, upto: 4, when: [at('sleepers', 'done')], // (she may be up or down: it is true of him either way; at the last he would not have the investigator in the room)
      asks: ["[casually] Are you in a hurry? [pause] I ought to lie down, and I don't like to. It's easier with somebody in the room."],
      leave: 'I am, just now.',
      replies: [
        { id: 'try_to', say: 'You should try to sleep. I will come back.', deed: 'left_gilman', then: ["[agreeing] Yes. That's sensible. I'll wait up for you."] },
        {
          id: 'sit_up', good: GOOD.wrong, say: 'I will sit up with you.', stood: true, token: true,
          then: [
            seen('He lies down with his boots on. I turn the lamp low. It is a long while. Nothing comes.'),
            "[astonished] I didn't GO anywhere.",
            "[shyly] Have this chalk. I did my own floor with it. It's a farmer's sign, and the small things won't step over it.",
          ],
        },
        { id: 'frank', met: 'elwood', asking: true, say: "There is a light on at Frank Elwood's. Would he not sit with you?", then: ["[warmly] He'd only fall asleep. No, that's all right. That's the part I like."] },
      ],
    },
  ],

  remarks: [
    { id: 'slept', told: BURNT, just: false, upto: 4, lines: ["[puzzled] I lay down, and I SLEPT, and I was in the same place afterwards. I've been over the figures, and I can't account for it."] },
    { id: 'read_out', told: deedKey('kept_leaf'), just: false, upto: 4, lines: ["[tired] I haven't slept. I lie down, and somebody says my name, as though he were READING it."] },
    { id: 'that_corner', from: 2, upto: 2, lines: ["[quietly] You stopped just now, and faced that corner. I looked as well. There isn't anything there yet."] },
    { id: 'downhill', from: 3, upto: 4, lines: ["[uneasily] You don't walk against it any more, do you? [pause] I know. It's downhill."] },
    { id: 'corners_on_you', from: 5, lines: ["[from farther off] I've counted the corners on you. [pause] A person hasn't got any."] },
  ],
};
