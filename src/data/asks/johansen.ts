/**
 * Gustaf Johansen, of "The Call of Cthulhu": second mate of the Emma, who took seven men ashore and came back with one, and that one laughing. He is
 * sober and plain, hates to be asked, and would like to have told it for the last time. Only he has put a ship into the thing, so only he can say how
 * she is handled; and what he wrote of it lies under his coat, the names on the last leaf. Data only.
 */

import { GOOD } from '../outside';
import { heardKey, replyKey, turnedKey } from '../outsideKeys';
import { seen } from '../speech';
import { ask } from '../topics';
import { ASK_HORROR, ASK_SKY, ASK_SONG } from './common';
import type { Asks } from './types';

const [ID, LENT] = ['johansen', 'paper_given'];
const [LEND, KEEP] = [replyKey(ID, 'paper', 'lend_it'), replyKey(ID, 'paper', 'keep_it')];

export const JOHANSEN: Asks = {
  inquiries: [
    // (once he has said that it has not come back)
    {
      id: 'write_again', say: 'The paper is gone. Tell it to me again, and I will write it.', turn: LENT, told: [LEND, heardKey(ID, 'paper_gone')], stood: true,
      then: [
        "[heavily] All of it? [pause] Sit there. [evenly] The Emma cleared from Auckland on the twentieth of February, in ballast.",
        seen('He tells it to the end, and I write. It takes a long time. At the last leaf he spells the names for me.'),
      ],
    },
    // (data/bossMovesDeep.ts and heft.ts: cthulhu_fall, 200 frames of lifting and 115 of getting up, reach 14.68/11.93 m. Tried in the running simulation at 2.5, 8 and 14 m: whoever walks back from the first is clear at each, whoever walks aside or goes early to the side is under it)
    { ...ask('horror_door', ASK_HORROR, "[evenly] It gets up to its whole height, and then it lets itself fall on you. Go straight BACK while it's getting up. When it's down, go in. It's slow to rise."), first: true, alive: 'cthulhu' },
    // (ghatan_stare, "Break its sight behind a monolith": a stone between takes nearly all of it away; those who are stone are the tale's own, "Out of the Aeons")
    { ...ask('horror_stone', ASK_HORROR, "[uneasily] There's one more, under the mountain. Some men were standing about by the way in, and I called to them. They were stone. When it looks at you, get a pillar in between."), first: true, slain: 'cthulhu', alive: 'ghatanothoa' },
    // (data/alertTuning.ts: she is taken with her fires at 0.3 and wants 210 frames for all her steam; under 8.5 m/s, or more than 42 degrees off, she only shoulders him and is thrown back)
    { ...ask('helm', 'How do I handle the Alert?', "[plainly] Her fires are low when you take her. Give her a long run, and then put her stem on it, dead ahead. If you're slow, or crooked, she only shoves at it."), alive: 'cthulhu' },
    // ("knowing that the Thing could surely overtake the Alert until steam was fully up, he resolved on a desperate chance")
    ask('turned', 'Why did you turn the ship round?', "[evenly] It was gaining, and she hadn't the steam up to run from it. I set the engine full ahead, with nobody to mind it, and went up and put the wheel over. [pause] One asks the captain, for a thing like that. I'd only Briden."),
    ask('hear', 'Do you hear it still?', "[evenly] It's Briden I hear. He looked back at it once, from the deck, and he began to laugh. He was ten days about it."),
    { ...ask('sky', ASK_SKY, "[firmly] I could find Canopus blind. There's no star where you're pointing. [pause] There was a DOOR there. I couldn't tell you if it was standing up or lying down."), claimed: true },
    { ...ask('song', ASK_SONG, "[evenly] We'd fog, the night before the island. One whistles, and counts, and if there's land about it comes back. [pause] I whistled five. I got back SEVEN."), claimed: true }, // (seven notes to a line)
    { ...ask('english', 'Why did you write it down in English?', "[stiffly] So that my wife can't read it. She has only the English for the shops. [pause] She asked what I shout about, in the night. I told her, bad weather."), again: true },
    { ...ask('landing', 'What sort of ship was the Emma?', "[warming] Two masts, and very wet. She'd do eleven knots, if nobody told the captain. [pause] [quietly] Her rail came up with the island, and her log. They're in the weed, by the shore. Green was writing it when they opened fire, and he stopped in the middle of a word. [pause] I've tried all the words it could be."), marks: 'rlyeh_landing' },
  ],

  questions: [
    {
      id: 'paper', again: true, upto: 4, // (whom he keeps off with steam up he gives nothing to carry)
      asks: [
        "[pause] I wrote it all down, what I told you. It's here, under my coat. There's only the one. [evenly] A stranger has asked for the loan of it. Very civil. He says you go his way, and would you bring it?",
        "[wearily] Then he could read it, and I needn't be asked.",
      ],
      replies: [
        { id: 'lend_it', say: 'Give it to me. I will see that he gets it.', deed: LENT, then: ["[relieved] Good. [pause] The names are on the last leaf. Ask him if he'd read as far as that."] },
        {
          id: 'keep_it', good: GOOD.betrayal, say: 'Nobody gets it. Seal it, and send it to your wife.', stood: true,
          page: {
            title: "The Last Leaf of Johansen's Paper",
            text: [
              'These are the men.',
              'Capt. Collins and Mr. Green, on the deck of the Alert, and a hand who joined us the day we sailed. I never saw his name written. I am sorry for that.',
              'Donovan, who found how the door went. Guerrera. Ångstrom. It took them together.',
              'Rodriguez, who climbed up first and shouted to us to come. Hawkins, who heard it before we did. Nothing touched those two.',
              'Parker, at the corner.',
              'Wm. Briden. He got to the boat.',
              'I was in command. G. Johansen.',
            ],
          },
          then: [
            "[slowly] She'll put it in the drawer with the good tablecloth, and walk round it. [pause] And they'll go on asking.",
            "[quietly] I've copied out the one leaf, for you. Somebody else ought to know what they were called.",
          ],
        },
        { id: 'what_for', asking: true, say: 'What does he want with it?', then: ["[thinking] Technical matters, he said. [pause] [flatly] That's what I tell my wife. I'll leave it under my coat."] },
      ],
    },
  ],

  remarks: [
    { id: 'paper_gone', told: LEND, untold: turnedKey(LENT), just: false, lines: ["[evenly] He hasn't brought it back. I sat down to write it out again. I had the date, and the weather, and then I'd nothing."] },
    { id: 'paper_home', told: KEEP, just: false, upto: 4, lines: ["[quietly] She writes that it's come, and it's very thick. [pause] She doesn't ask. She wants to know if I'm eating."] },
    { id: 'the_lamp', from: 2, upto: 2, lines: ["[evenly] That lamp's hanging dead still. [pause] It's your shadow that's swinging."] },
    { id: 'one_hand', from: 3, upto: 3, lines: ["[quietly] You did up your coat just now with one hand. [pause] I've sailed with one-handed men. They use their teeth."] },
    { id: 'the_rest_after', from: 4, upto: 4, lines: ["[flatly] It came out of the door like that. The front of it first, and the rest a little after."] },
    { id: 'steam_up', from: 5, lines: ["[from farther off] Stop there, please. [pause] I have steam up."] },
  ],
};
