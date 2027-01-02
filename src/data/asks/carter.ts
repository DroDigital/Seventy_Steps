/**
 * Randolph Carter, of "The Dream-Quest of Unknown Kadath" and "Through the Gates of the Silver Key": the tall man's guest once, told nothing but
 * the truth and all but lost by it; and afterwards long years in another's body, whose owner still comes to the front of him for half a sentence. He
 * is dry, tired and civil, and would like one person to go into this with their eyes open. Only he can name the tall man out of his own
 * acquaintance, say what is still wanting for a way out (data/roads.ts `CARTER_SAYS`), and give the ninth turning, for a plain answer
 * (docs/OUTSIDENESS.md 9.3, 9.5). Data only.
 */

import { GOOD } from '../outside';
import { askedKey, courtesyKey, deedKey, HE_SPOKE, replyKey, stepStruck, stepTaken, sungKey, turnedKey, turningKey } from '../outsideKeys';
import { REGIONS } from '../regions';
import { CARTER_SAYS } from '../roads';
import { seen } from '../speech';
import { ask, at } from '../topics';
import { ASK_HORROR, ASK_KEY, ASK_LIKE_THIS, ASK_SONG } from './common';
import type { Asks } from './types';

const [ID, ONLY] = ['carter', 'only_offered'];
const [GUIDE, GATE, WIZARD] = ['umr_at_tawil', 'yog_sothoth', 'zkauba'];
const NINTH = turningKey(ID);
const NOT_THOUGHT = replyKey(ID, 'how_out', 'not_thought');
/** The last turn, said over. The syllables are written nowhere. */
const THE_LAST = [
  "[quietly] The last turn is mostly a saying. I read the syllables off the key while I had it. [pause] They go out into the void, at the ninth and last. I'll say them, and you say them after me.",
  seen('He says them. I say them after him.'),
];
const WHICH = 'Which way should I go?';
const WRONG_MAN = "[dryly] I'm the wrong man to ask. I went through, and you see me.";
const THREE_WAYS = "It can be shut, or it can be gone through, or there's his way. None of the three is to be had for the asking.";

export const CARTER: Asks = {
  inquiries: [
    {
      id: 'offer_back', say: 'He offered me more than that. I will tell you what.', turn: ONLY, told: replyKey(ID, 'offer', 'only_that'), keeps: NINTH, stood: true,
      then: ['[quietly] Go on.', seen('I tell him. He has me say one part of it again, slowly, and he nods.'), "[wryly] Yours is longer than mine was. [pause] I'll give it you.", ...THE_LAST],
    },
    // (it leads to what he asks, and is gone once that is answered: he would ask nothing more, whatever he says here)
    { id: 'silver_key', say: ASK_KEY, first: true, met: 'kuranes', untold: [NINTH, replyKey(ID, 'offer', 'only_that')], then: ["[pause] I have the last one, yes. I'll ask you something first, and I'd like it plainly."] },
    { id: 'all_of_it', say: 'Is that all of it?', first: true, told: NINTH, then: ["[slowly] It's all there is for going. What brings one back the same was written on a parchment, and I left that in the car. [pause] I thought I had everything."] },
    // (at the head of the list once the gate is shut: he has just said that he can be asked it, `instead` below)
    { ...ask('which_yet', WHICH, `${WRONG_MAN} [pause] ${THREE_WAYS}`), first: true, untold: NOT_THOUGHT, whole: false, slain: GATE, tells: 'ways' },
    { ...ask('which_then', WHICH, WRONG_MAN), first: true, told: NOT_THOUGHT, whole: false, tells: 'ways' }, // (whoever had not thought of it has just been told of the three)
    // (data/bossMovesLast.ts: umr_step, he is beside one and puts the sphere forward; a step back is clear of it at every distance. In his last phase he yields, strikes no more, and can be spoken with: systems/signatures/umr.ts)
    { ...ask('horror', ASK_HORROR, "[calmly] The Guide will be beside you all at once, and put his sphere out. Step straight back from it. [pause] When he's had enough he stops, and stands there. Stop too, and SPEAK to him."), first: true, alive: GUIDE },
    // (data/bossMovesLast.ts: yog_quarters, ten pieces, half of them and 50 frames later the other half. Tried from forty bearings at each of six distances: of 240 who walked onto the burst ones the second five caught 14, of 240 who rolled onto them one)
    { ...ask('horror_gate', ASK_HORROR, "[quietly] The floor goes in ten pieces, five and then the other five. Stand on one that's waiting. The moment the first have gone off, ROLL across onto them."), first: true, slain: GUIDE, alive: GATE },
    { ...ask('like', ASK_LIKE_THIS, "[quietly] He told me where to find a city I'd lost, and had something saddled to take me there. [pause] It was all quite true. I only noticed how fast we were going."), first: true, claimed: true },
    ask('who_is_he', 'Who is the tall man?', "[low voice] Nyarlathotep. He came down a long hall to trumpets, and then he talked to me about Boston. [pause] He told me how to steer, and when to turn back. [dryly] He had told the bird something else."),
    ask('away', 'How did you get away from him?', "[plainly] I remembered that I could turn. I let go, and it was a long drop. [pause] Then I was in Boston, and the cat got up off the hearth and yawned at me."),
    // ("rein your shantak when the first note lures"; and he was told it "only to taunt", and turned too late)
    { ...ask('song', ASK_SONG, "[quietly] I was told to turn at the first note. [dryly] It may have been the fiftieth. [pause] How does the second line go? I was falling by then."), claimed: true },
    { ...ask('second_line', 'Six and twenty thousand years.', "[after a while] As long as that. [pause] I told Parks that he needn't cover the chairs."), told: [askedKey(ID, 'song'), sungKey(1)] },
    { ...ask('who_else', 'Who else is in there with you?', "[quietly] Zkauba. He's a wizard, from Yaddith, and I was some thousands of years in him. He still drops in. [buzzing] It shivers. It is repellent. [pause] [quietly] I beg your pardon. Was that me?"), alive: WIZARD },
    // (data/bossMovesLast.ts: zkauba_clock and zkauba_hands, "his claws come round out of it": a roll as they come, or going back, is clear at every distance)
    { ...ask('wizard', 'Where is he now, your wizard?', "[dryly] On the terraces here. He goes through his clock, and it opens beside you, and his own hands come round out of it. Roll when you see them."), told: askedKey(ID, 'who_else'), alive: WIZARD },
    { ...ask('alone', 'Who else is in there with you?', "[quietly] Nobody, since you were on the terraces. [pause] I keep leaving him room."), slain: WIZARD },
    { ...ask('which_way', WHICH, `${WRONG_MAN} [pause] ${THREE_WAYS}`), untold: NOT_THOUGHT, whole: false, alive: GATE, tells: 'ways' },
    { ...ask('which_now', WHICH, WRONG_MAN), whole: true, tells: 'ways' },
  ],

  questions: [
    { // (at the end of his first talk, unasked; what is still wanting is said after `then`: systems/roads.ts `carterSays`)
      id: 'how_out', whole: false,
      asks: ['[pause] And how do you mean to get out again?'],
      replies: [
        { id: 'shut_it', say: 'I mean to shut it.', leads: 'seal', then: ["[with interest] I never thought of that. I'd come such a long way."] },
        { id: 'go_through', say: 'I mean to go through.', leads: 'silver_key', then: ["[wryly] I'd come with you this minute, if you asked me."] },
        { id: 'not_thought', say: 'I had not thought of that.', then: [`[dryly] No. Neither had I. [pause] ${THREE_WAYS}`, CARTER_SAYS.after] },
      ],
    },
    {
      id: 'offer', told: askedKey(ID, 'silver_key'),
      asks: ['[quietly] What did he offer you?'],
      replies: [
        { id: 'nothing_yet', good: GOOD.silence, say: 'Nothing. He has not spoken with me.', untold: HE_SPOKE, keeps: NINTH, then: ["[quietly] He will. He'll come when you're in want of something, and he'll have it by him.", ...THE_LAST] },
        // (every kindness he offered turned down, and his book not signed)
        { id: 'took_none', good: GOOD.silence, say: 'Kindnesses. I took none of them.', told: HE_SPOKE, untold: [stepTaken(1), stepStruck(1), ...REGIONS.map((r) => courtesyKey(r.id))], keeps: NINTH, then: ["[quietly] And you let it lie. [pause] That's more than I did.", ...THE_LAST] },
        { id: 'everything', good: GOOD.silence, say: 'Whatever I happened to want just then.', told: HE_SPOKE, keeps: NINTH, then: ["[quietly] Yes. They're useful, too. [pause] Thank you for saying so.", ...THE_LAST] },
        { id: 'i_signed', good: GOOD.silence, say: 'His book. My name is in it.', told: stepTaken(1), keeps: NINTH, then: ["[quietly] Thank you for saying so. [pause] I'll give it you all the same. It won't turn in a hand that has signed for him. Have that struck out first, and then go to the Guide.", ...THE_LAST] },
        // (true of everybody, whatever has happened)
        { id: 'cannot_say', good: GOOD.silence, say: 'I could not tell you which of it was an offer.', keeps: NINTH, then: ["[slowly] No. [pause] I couldn't either, until I'd taken it.", ...THE_LAST] },
        { id: 'only_that', say: 'Only what he offered you.', deed: ONLY, then: ["[pause] That's what I said, when I was asked. [quietly] I'll be here, if you think of anything else."] },
      ],
    },
  ],

  remarks: [
    { id: 'thanked', told: deedKey(ONLY), untold: turnedKey(ONLY), just: false, upto: 4, lines: ["[dryly] He's sent to thank me. I can't think what for. [pause] I haven't told you anything."] },
    { id: 'better_accent', told: NINTH, alive: WIZARD, just: false, upto: 2, lines: ["[quietly] I said the last turn over, after you'd gone. Zkauba said it with me. [ruefully] He has the better accent."] },
    { id: 'turn', from: 3, upto: 3, lines: ["[quietly] Would you turn round for me? Right round. [pause] Good. You still can. I'd do it now and then, for practice."] },
    { id: 'less_repellent', from: 4, upto: 4, alive: WIZARD, lines: ["[buzzing] This one is less repellent than before. [pause] [quickly] That wasn't me. I'd take no notice."] },
    { id: 'let_out', from: 4, upto: 4, slain: WIZARD, lines: ["[quietly] There were two of me in one coat, for years. I know how it's cut. [pause] Yours has been let out."] },
    { id: 'not_too_late', from: 5, lines: ["[from farther off] It isn't too late. [pause] I know how that sounds. I was nearly at the bottom, myself."] },
  ],

  // Once the gate is shut he sends one on to the Court, and it will have been one's own choice: but not whoever has none to make yet
  instead: ([2, 3, 4] as const).map((stage) => ({
    when: [at('silver_key', stage)], whole: false,
    lines: ['[softly] It is closed, then. [long pause] Or as closed as it ever was.', "[plainly] There's only the Court now, and it'll keep. You've no way out of it yet. Ask me what you're short of."],
  })),
};
