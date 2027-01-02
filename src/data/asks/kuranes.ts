/**
 * Kuranes, of "Celephaïs" and "The Dream-Quest of Unknown Kadath": a poor man in London who slept until he need not wake, and has been king of
 * what he dreamt ever since. He would like whoever comes by to have somebody to go home to; he had nobody. Only he can say what an offer like the
 * tall man's costs once it has been accepted, for he accepted his own, and he does not call it wrong. He opens two of the three ways out of the
 * dream: with one question he names those who would notice, and then, in passing, the key (docs/OUTSIDENESS.md 9.2, 9.3). Data only.
 */

import { GOOD } from '../outside';
import { deedKey, replyKey, turnedKey, turningKey } from '../outsideKeys';
import { ask } from '../topics';
import { ASK_HORROR, ASK_KEY, ASK_SONG } from './common';
import type { Asks } from './types';

const ID = 'kuranes';
const CLERK = 'the_clerk';
/** Said to whoever has answered him, whichever way: the other road, in passing. */
const THE_KEY_ITSELF = "[thinking] Or there's the key itself, if you mean to go through and not back. It's turned nine times, and each time is another thing. [pause] I know one of them.";

export const KURANES: Asks = {
  inquiries: [
    {
      id: 'fetch_him', say: 'I was wrong about the clerk. Send him home.', turn: CLERK, told: replyKey(ID, 'clerk', 'let_him'), stood: true,
      then: ["[quickly] I'll go for him myself. I've kept a horse saddled, ever since I came. [pause] One never knew."],
    },
    {
      ...ask(
        'silver_key', ASK_KEY,
        "[thinking] Carter had all nine turns, off the key itself, and he hasn't the key now. Whoever has been near a gate knows a piece. [pause] Some will tell you for the asking. The others have something on their minds first.",
        "[quietly] This much I remember of what Carter told me. He held it up to the setting sun. [pause] [dryly] You'll have no sun where you're going. Hold it up all the same.",
      ),
      first: true, keeps: turningKey(ID),
    },
    // (data/bossMovesDream.ts: priest_flute, one note and then two, 30 degrees apart and aimed anew: tried from 4 to 15 m, whoever steps aside once and stands is passed on both sides, and whoever steps again may walk into one; hypnos_eyes, a gaze to be broken, hypnos_ray, twice; bossMovesDeep.ts: greatones_dance, rows with a gap in each; bokrug_lunge, then bokrug_thrash with the tail)
    { ...ask('horror_priest', ASK_HORROR, "[dryly] The High Priest, at Leng. He plays the flute, and like a fool I took off my hat and waited. One note, and then two together. Step aside for the one. Then stand STILL, and the two will go by on either side of you."), first: true, alive: 'high_priest' },
    { ...ask('horror_gods', ASK_HORROR, "[fondly] Only the gods of earth, at Kadath. I tell everybody to leave them alone. They love to dance, you see, and they'll come at you in rows, with a gap left in each. One is meant to take it."), first: true, slain: 'high_priest', alive: 'great_ones' },
    { ...ask('horror_sleep', ASK_HORROR, "[wryly] Hypnos. I gave him every hour that I could pay for, and he never once looked at me. Don't let him look at YOU. And when the light comes down, red and gold, JUMP, and then jump again. He sends it twice."), first: true, slain: ['high_priest', 'great_ones'], alive: 'hypnos' },
    { ...ask('horror_lizard', ASK_HORROR, "[lightly] There's Bokrug, by the lake. Sarnath was rude about him for a thousand years, and it isn't there now. He'll rush the length of the beach, and lay about him with his tail where he stops. Stand well off."), first: true, slain: ['high_priest', 'great_ones', 'hypnos'], alive: 'bokrug' },
    ask('tall_man', 'What does the tall man want of a dreamer?', "[dryly] An errand, as a rule. The gods of earth went off once to live in a city that Carter had dreamt, and he sent Carter to turn them out of it. I believe it was beautifully put."),
    {
      ...ask(
        'stay', 'Can one stay here?',
        "[gently] Yes. One leaves off going back. There's a stair of onyx, if you'd care to see it. It's very good for tired feet. I shouldn't go up.",
        "[lightly] The house where I was born belongs to a brewer. The day I came here, the tide left me on his rocks, in very bad boots. I'm told that he complained.",
      ),
      marks: 'dream_onyx_stair',
    },
    { ...ask('sky', 'What does the sky look like from here?', "[lightly] One sees it from behind, as one does a carpet. It's all knots. [pause] There's a small light on the far side that goes along by itself, and stops, and looks up. [gently] I expect that's you."), claimed: true },
    { ...ask('song', ASK_SONG, "[lightly] My nurse used to sing it to me, at Trevor Towers. I asked her once where she had it from. [pause] [puzzled] She said that she had it from me."), claimed: true },
    ask('fishermen', 'What does one do here, for ever?', "[brightly] I'm teaching some fishermen to talk Cornish. They're very willing. [pause] [ruefully] But I can only do the vicar, so that's how they all talk."),
  ],

  questions: [
    { // (no condition: his first talk begins the way to Kadath, and it is asked at the end of it)
      id: 'wake',
      asks: ["[pause] One thing, before you go. If you didn't wake, is there anybody who would notice? [quietly] I hadn't many, in London. It was how I came to stay."],
      replies: [
        {
          id: 'somebody', say: 'Yes. Somebody would.',
          then: [
            "[gently] Then look after them. If you mean to shut that gate from this side, you'll want somebody to wake for. Seven or so, I should say. [pause] And the words for it. Those I haven't got.",
            THE_KEY_ITSELF,
          ],
        },
        {
          id: 'not_sure', say: 'I do not know.',
          then: [
            "[gently] One doesn't like to ask. [pause] You might see to it on the way. People are glad of very little. If you mean to shut that gate from this side, you'll want seven or so who'd notice. And the words for it. Those I haven't got.",
            THE_KEY_ITSELF,
          ],
        },
      ],
    },
    {
      id: 'clerk', again: true,
      asks: ["[thinking] There's a man of yours come down, a clerk. One of your eleven, I fancy. He's found a street he likes, and he won't leave it. I could send him up again, if I were quick about it. Shall I?"],
      replies: [
        { id: 'let_him', say: 'Let him stay. He is happy there.', deed: CLERK, then: ["[pause] So was I. [lightly] I'll have somebody show him the harbour."] },
        { id: 'send_him', good: GOOD.wrong, say: 'Send him back. He is lying in a bed up there, and nobody can wake him.', stood: true, then: ["[ruefully] Quite right. [pause] He'd been telling me about the trams. [lightly] I'll go and see him up."] },
        { id: 'are_you_not', asking: true, say: 'Are you not happy?', then: ["[dryly] I'm a king. [pause] I had a bit of Cornwall made, down by the shore. The tide's wrong. [lightly] I'll ask the clerk what HE thinks."] },
      ],
    },
  ],

  remarks: [
    { id: 'clerk_thin', told: deedKey(CLERK), untold: turnedKey(CLERK), just: false, upto: 4, lines: ["[casually] Your clerk's very happy. He has a house with a blue door. [pause] I sent up to ask how he was, at your end. He's got thin."] },
    { id: 'clerk_umbrella', told: replyKey(ID, 'clerk', 'send_him'), just: false, upto: 4, lines: ["[amused] Your clerk went up, and he was very rude to me. He left his umbrella. It doesn't rain in Celephaïs, and they've hung it in the temple."] },
    { id: 'an_offer', from: 2, upto: 2, lines: ["[gently] Somebody has made you an offer. One gets to know the look. [pause] Mine came with horses."] },
    { id: 'not_careful', from: 3, upto: 3, lines: ["[slowly] You were tired, when you came, and very careful. [pause] You're not tired now."] },
    { id: 'new_name', from: 4, upto: 4, lines: ["[quietly] The zoogs say that you've a new name. I took one, too. It's very pleasant. Then one wants the old one back, and there's nobody left to ask."] },
    { id: 'a_small_god', from: 5, lines: ["[from farther off] They made me a god here, you know. Quite a small one. [pause] It didn't SHOW."] },
  ],
};
