/**
 * Zadok Allen, of "The Shadow over Innsmouth", ninety-six: he saw the reef from his father's cupola as a boy, said the first Oath of Dagon and the
 * second with everybody else, and stopped before the third. He wants a drink, and to be believed, and one night's sleep, in that order. Only he can
 * say what it is to have said yes a little, and how it goes on from there, one oath after another. He tells nobody anything until he has had his
 * swallow, so all of this waits for that. What he knows of old Marsh and the second wife is with them: placePeople/barnabas.ts, pth_thya.ts.
 * The words are the tale's, their spelling thinned as in all he says. What comes of `watch` is played, and what he says in it
 * is with the others in the investigator's care: careFolk/zadok.ts. Data only.
 */

import { GOOD } from '../outside';
import { heardKey, keptKey, replyKey, stoodKey } from '../outsideKeys';
import { ask, at, during } from '../topics';
import { ASK_HORROR, ASK_LIKE_THIS, ASK_SKY } from './common';
import type { Asks } from './types';

const ID = 'zadok';
const STATION = replyKey(ID, 'rest', 'come_away'); // he had one night at the fire station

/** To whoever says that he will watch: he goes there by himself. */
const WATCH: readonly string[] = [
  "[wearily] Ye will? [pause] Not here, then. The end of the North Wharf. There's only the planks to watch, there, and the water.",
  "[whispers] I'll go round by the shore. Don't let 'em see ye come with me.",
];

export const ZADOK: Asks = {
  inquiries: during(
    'zadok', 'done',
    // (systems/seaBosses.ts: the two never strike at once, and there is a rest between; data/bossMovesDream.ts: dagon_tide is rolled into when it is close, and whoever walks into it is hit; the three of hydra_spawn stop before they take hold, one after another, and one jump does not do for all; bossMovesMiddle.ts: martin_undertow, a pull and then a burst)
    { ...ask('horror_both', ASK_HORROR, "[low] Father Dagon and Mother Hydra, down under the reef. They been wed so long, they don't NEVER both holler to once. When one's done, get your lick in afore t'other starts."), first: true, alive: ['father_dagon', 'mother_hydra'] },
    { ...ask('horror_him', ASK_HORROR, "[low] Father Dagon. When he rears up, there's a sea comin'. Let it get right up to ye, and then DIVE into it. Any boy off the wharf knows that."), first: true, slain: 'mother_hydra', alive: 'father_dagon' },
    { ...ask('horror_her', ASK_HORROR, "[low] Mother Hydra. She sends three of her spawn creepin' after your boots. Each one'll stop, jest afore it takes holt. That's when ye jump. Then ye jump for the next one."), first: true, slain: 'father_dagon', alive: 'mother_hydra' },
    { ...ask('horror_beach', ASK_HORROR, "[low] That one off Martin's Beach? She pulls the water out from under ye. Run up the beach, hard, and when it breaks, jump. [grudgingly] I never fished there."), first: true, slain: ['father_dagon', 'mother_hydra'], alive: 'martins_beach_horror' },
    { ...ask('like', ASK_LIKE_THIS, "[quietly] I was fifteen. I said it after Obed, along with everybody, and looked at my boots. And then ye go home, and there's fish for supper. [pause] It's kept me safe eighty year. That's the worst I can say of it."), first: true, claimed: true },
    ask('obed', 'What did the fish and the gold cost?', "[slyly] Nothin', to them as had it. Ye could a walked out to the reef on them fish. Eight year it went on, and all they wanted for it was other folks. [low] Then they wanted ROOMS."),
    ask('pa', 'What became of your father?', "[low] They was rattlin' our door, that night in 'forty-six. He clumb out the kitchen window with his musket, to find Selectman Mowry. I never heerd of him no more. [pause] 'Twas me told Mowry, what I seen from the cupola."),
    { ...ask('sky', ASK_SKY, "[low] It was the reef, wrong side up, with lights all over it. I shet the blind. I looked at a thing too long once, through pa's glass, when I was little. Ye don't get it back out."), claimed: true },
    ask('away', 'Did you never go away from here?', "[gruffly] I went to the war. Then somebody wrote me it weren't so bad here now, so I come back. [low] I been askin' round since 'sixty-five who wrote that letter."),
    ask('firemen', 'Have you any friends in this town?', "[brightly] There's two fellers let me set by the stove, at the fire station. They ain't never been to a fire. There's nothin' in Innsmouth dry enough to catch."),
    { ...ask('the_two', 'Two of them were from the fire station.', "[quietly] I figgered. [pause] They had the stove goin' when I come by, and my chair pulled up. None of us said nothin'."), told: [keptKey(ID), heardKey(ID, 'the_apron')] } // (he slept, and has it from their faces; and he has been back there before he says so),
  ),

  questions: [
    {
      id: 'rest', again: true, untold: STATION, when: [at('zadok', 'done')],
      asks: ["[whispers] Don't turn round. They SEEN us talkin'. They come for a man when he's asleep, and he goes in the water. I ain't shet my eyes since. [pause] I'm ninety-six. I can't hold 'em open another night. D'ye think they'll come?"],
      leave: 'I will come back.',
      replies: [
        { id: 'watch', say: 'Not tonight. Sleep. I will watch.', cares: 'zadok', then: WATCH },
        {
          id: 'come_away', good: GOOD.silence, say: 'Not here. Drink this, and come away from the water.', costs: { laudanum: 1 }, // (it buys him the one night)
          then: [
            '[astonished] The WHOLE of it?',
            "[gruffly] All right. I'll set at the fire station till the tide's out. They got a door there that shets.",
          ],
        },
      ],
    },
    {
      id: 'another', just: false, told: STATION, when: [at('zadok', 'done')], // (the night after that)
      asks: ["[gruffly] That was one night. I'm obliged to ye. [low] There's another one comin'."],
      leave: 'I will come back.',
      replies: [
        { id: 'watch', say: 'Then sleep. I will watch.', cares: 'zadok', then: WATCH },
        { id: 'a_dose', say: 'I have another dose for you.', has: 'laudanum', untold: replyKey(ID, 'another', 'a_dose'), then: ["[after a moment] No. Ye'll want it yourself. [low] It ain't a drink I'm short of."] },
      ],
    },
  ],

  remarks: [
    { id: 'whistle', told: stoodKey(ID), token: true, lines: ["[gruffly] Here. It's a bosun's whistle, it was pa's. What comes up out of the water goes to the sound, and not to him that blowed it. I ain't got the wind for it no more."] },
    { id: 'the_apron', told: keptKey(ID), just: false, lines: ["[uneasily] The feller with the apron touched his hat to me. [pause] I liked it better when they crossed over."] },
    { id: 'civil', from: 2, upto: 2, lines: ["[low] Somebody's been talkin' nice to ye. I can tell. Obed always asked after your mother, first."] },
    { id: 'one', from: 3, upto: 3, lines: ["[quietly] Ye've swore to one. Mine was Dagon's, and yours ain't. But I walked home jest like that, with a hand in my pocket."] },
    { id: 'two', from: 4, upto: 4, lines: ["[very low] That's two, ain't it? I stopped at two. They ask ye so civil, for the third."] },
    { id: 'three', from: 5, lines: ["[from farther off] So that's the third. [pause] I always wondered."] },
  ],
};
