/**
 * Pánfilo de Zamacona y Nuñez, of "The Mound", a hidalgo of Luarca in Asturias, who left Coronado's company in October 1541 for the gold and found
 * the people who cannot die. He has lived among them ever since, a guest who may not go home, and has written it all down in the old Spanish that
 * nobody about him reads for pleasure. He wants to be read. Only he can say what comes of a people to whom flesh is a toy, and that he stopped
 * crossing himself at it; and there is one he does not name, who went with him and paid for it. Data only.
 */

import { GOOD } from '../outside';
import { heardKey, replyKey, turnedKey, turningKey } from '../outsideKeys';
import { ask } from '../topics';
import { ASK_HORROR, ASK_KEY, ASK_SKY } from './common';
import type { Asks } from './types';

const [ID, TAKEN] = ['zamacona', 'report_taken'];
const GIVEN = replyKey(ID, 'report', 'tsath');

export const ZAMACONA: Asks = {
  inquiries: [
    // (once he has told what came of it: before that he has nothing to be told)
    {
      id: 'report_back', say: 'I was wrong about Tsath. Have you nothing left of it?', turn: TAKEN, told: [GIVEN, heardKey(ID, 'a_wall')], stood: true,
      then: ["[slowly] My first drafts. There's more in them. I hadn't learned yet what a Christian doesn't write. [dryly] This time I'll leave out which door."],
    },
    // (data/bossMovesDeep.ts tsath_slumber, 70 frames of lifting: walked straight back from, or rolled, it is clear at every distance, and stepped aside from it is not. That he dreamed his way down there is the tale's)
    {
      ...ask('horror', ASK_HORROR, "[low] I've seen him only in dreams, but those were true ones. He gets up as a fat man leaves a table, by stages, and then he falls on you. Go straight BACK. He's too wide to step around."),
      first: true, alive: 'tsathoggua',
    },
    // (yig_coils: his coils, his tail, and the bite; a guard held through all three is enough, one roll is not. "Timed by the tail-beats of Great Yig")
    { ...ask('horror_yig', ASK_HORROR, "[formally] Yig. In Tsath they tell the hours by his tail. It goes round you twice, and on the third beat he bites. Keep your guard up for all THREE."), first: true, slain: 'tsathoggua', alive: 'yig' },
    // (nug_pound: the second is the harder and reaches further. Tried: walked straight back from, both miss at every distance; one roll aside or forward and then standing is struck by the second)
    { ...ask('horror_nug', ASK_HORROR, "[stiffly] Nug. I was at his feast once, and left by a window. He strikes with one fist, and you think that you have your chance. The other is heavier, and it reaches FARTHER. Keep going back."), first: true, slain: ['tsathoggua', 'yig'], alive: 'nug' },
    // (yeb_veil: whoever rolls late, once it gropes, is struck; a roll as the light goes is clear)
    { ...ask('horror_yeb', ASK_HORROR, "[low] Yeb puts out the light, and then feels about for you. Don't wait for your eyes. The moment it's dark, DIVE."), first: true, slain: ['tsathoggua', 'yig', 'nug'], alive: 'yeb' },
    { ...ask('silver_key', ASK_KEY, '[formally] Of a key, nothing. But they of Tsath pass through what is solid, by the will and by nothing else. I was taken so, and learned a little of it after. [pause] One must not let go of it upon the way. [lower] That is the whole of the danger.'), first: true, met: 'kuranes', keeps: turningKey(ID), helped: true },
    ask(
      'going_home', 'Why did you never go home?',
      "[formally] I went twice. The first time there was something in the passage. The second time they sent twelve riders after us. I was brought back to my own rooms, and my supper was laid.",
      "[lower] There was none laid for the other. [pause] You'll allow me not to say the name.",
    ),
    ask('pastimes', 'What do people do who cannot die?', "[wearily] They pass the time. A man takes off his arm, and puts it on again the other way, and is applauded. At first I crossed myself. [quietly] Then there came a year when I noticed that I'd been clapping."),
    { ...ask('sky', ASK_SKY, "[slowly] There is no sky here. There's a mile of rock. I saw the sun over Luarca all the same, and the boats in, and Doña Ynés at the shutters, calling somebody to table."), claimed: true },
    ask('a_horse', 'Had you a horse?', "[warming] A grey, with a filthy temper. He bit captains, and never a common soldier. I left him tied up with the others, on the plains. The scholars tell me there are herds of them up there now. [hopefully] Do any of them bite?"),
  ],

  questions: [
    {
      id: 'report', again: true,
      asks: [
        "[formally] This is my relación. It's all there, the gold and the gates, and how I mean to leave. [pause] The scholars of Tsath have sent to ask for it, very graciously. What would you do?",
      ],
      replies: [
        { id: 'tsath', say: 'Let them have it. They would read every word.', deed: TAKEN, then: ["[moved] Every word. Yes, they would. They're great readers. I'll write the last page out fair for them. I was in a hurry there."] },
        {
          id: 'carry_it_up', good: GOOD.betrayal, say: 'It must go up, and be read in Spanish. They will not believe it.', stood: true,
          then: ["[slowly] No. In Luarca I'd have laughed until I had to sit down. [firmly] Up, then. As far as the mound, and the cap screwed tight."],
        },
        {
          id: 'left_out', asking: true, say: 'What did you leave out of it?',
          then: ["[ruefully] Whatever a man ought to be told. I give a roof two pages, and then I write that a Christian can't describe the rest. [quietly] It's in there so often that they'll take me for a pious man."],
        },
      ],
    },
  ],

  remarks: [
    { id: 'a_wall', told: GIVEN, untold: turnedKey(TAKEN), just: false, lines: ["[formally] The scholars have been. They had read every word. They thanked me for the page about the passage, and there's a wall across it now. [lower] They corrected my spelling."] },
    { id: 'a_better_word', told: replyKey(ID, 'report', 'carry_it_up'), just: false, upto: 4, lines: ["[quietly] It's in the ground up there, with the cap on. [pause] I came down again. [ruefully] I'd thought of a better word for the second page."] },
    { id: 'by_the_eyes', from: 2, upto: 2, lines: ["[uneasily] I answered you just now, and you hadn't spoken yet. That's how they talk in Tsath, by looking. [pause] I'd so liked it that you moved your lips."] },
    { id: 'the_mark', from: 3, upto: 3, lines: ["[quietly] No blade made that mark at your cuff. Here they wear such things for a feast, and have them off with the rings. [pause] Yours looks as if it meant to stay."] },
    { id: 'who_did_it', from: 4, upto: 4, lines: ["[formally] There's more of you than there was. [lower] In Tsath nobody would stare. They'd only ask you who did it, and if he had an hour free."] },
    { id: 'what_have_they', from: 5, lines: ["[from farther off] When I came here they gave me rooms, and ten servants, and a stable. [pause] What were you given?"] },
  ],
};
