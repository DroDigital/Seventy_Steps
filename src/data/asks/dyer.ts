/**
 * William Dyer, of "At the Mountains of Madness", geologist, who led the Miskatonic expedition, buried eleven of its men and told everybody that it
 * had been the wind. He stands here in October 1928 with a notebook that says 1931: nothing of it has happened yet, and Lake is alive in Arkham. He
 * wants to stop it, and cannot think of a warning that would not bring Lake sooner. Only he can say what is on the walls of the city: what its
 * makers would not draw, and what they did draw, and could not account for, of the servants who killed them. "Whatever they had been, they were
 * men!" is his, and he says it of worse than the investigator. Data only.
 */

import { GOOD } from '../outside';
import { deedKey, replyKey, turnedKey } from '../outsideKeys';
import { ask } from '../topics';
import { ASK_HORROR, ASK_SKY } from './common';
import type { Asks } from './types';

const [ID, HORROR, KEPT] = ['dyer', 'shoggoth', 'kept_back'];

export const DYER: Asks = {
  inquiries: [
    {
      id: 'print_after_all', say: 'I was wrong about the photographs. Print them.', turn: KEPT, told: replyKey(ID, 'prints', 'keep_back'), stood: true,
      then: ["[after a moment] The trays are out. [dryly] They've been out ever since you left. I couldn't seem to put them away."],
    },
    // (data/bossMovesDream.ts: shoggoth_train, under half its health and only from 13 m off and more; whoever runs as it draws itself together is clear of it, and so is a guard; a roll to the side is too short)
    {
      ...ask('horror', ASK_HORROR, "[low] Once it's badly hurt, stay CLOSE. Give it a stretch of floor and it comes down it like a train in a tunnel. You won't clear that with a dive to the side. [urgent] Run for the wall, as soon as it gathers itself."),
      first: true, alive: HORROR,
    },
    // (the tale's "palimpsest" in the tunnel, "more like a parody than a perpetuation"; data/entities/greater.ts: the shoggoth is weak to fire, and the Elder Shoggoth with it. "Curiously cold-resistant shoggoths" were adapted to the land)
    {
      ...ask(
        'copies', 'Is there anything that it cannot do?',
        "[thinking] Carve. They did their masters' walls over, below the city, with the same spirals and the same fives. It's like a signature copied by a child. [slowly] And they were bred for the COLD, the last of them. I've lamp oil in the stores.",
      ),
      first: true, alive: HORROR,
    },
    ask(
      'the_date', 'How can your notebook say 1931?',
      "[dryly] I did ask you not to ask me. I wound my watch, and lay down in the tent with my boots on. I got up in the same tent, and it was three years earlier.",
      "[quietly] Lake is in Arkham at this moment, marking papers. All of them are at home. I've begun a telegram. But I know him. If I tell him what's here, he'll come at ONCE.",
    ),
    ask(
      'not_drawn', 'Was there anything that the makers of the city would not draw?',
      "[low] There's a scene that they carved again and again. A crowd of them on the bank of the river, starting back from what has come down it. And where it ought to be, the wall is smooth. They'd taken great care over the smooth part.",
    ),
    ask(
      'servants', 'Why did the servants rise against them?',
      "[slowly] They'd lost the art of making new ones, so they let the old ones breed. After that they were obeyed a little late. They carved the whole of the war, you know, in fine style. I went along it twice with a torch. Nobody had put down what it was about.",
    ),
    { ...ask('sky', ASK_SKY, "[stiffly] I kept my eyes on my instruments. It's what I did the last time, flying back over the pass. The man beside me looked up. [pause] I've never got him to tell me."), claimed: true },
    ask(
      'slate', 'What does a geologist like best?',
      "[warming] Slate. It's only mud that has been sat upon. Shut a leaf in it, and you may have the leaf back in a hundred million years. [ruefully] Lake brought me a print in slate, and I told him it was ripples. I was extremely learned about it.",
    ),
  ],

  questions: [
    {
      id: 'prints', again: true,
      asks: [
        "[uneasy] There's another party fitting out, in my notebook. Starkweather and Moore. They mean to bore where we bored. [pause] I've photographs that I never printed. If I print them, I'm finished as a geologist. What would you do?",
      ],
      replies: [
        { id: 'keep_back', say: 'Keep them back. They would only laugh, and you have lost enough.', deed: KEPT, then: ["[relieved] Yes. I suppose they would. [pause] It was the wind, then. We'll say the wind."] },
        {
          id: 'print', good: GOOD.wrong, say: 'Print them. All of them.', stood: true,
          then: ["[slowly] Then Pabodie will see them, and the rest of my own people. I told them we'd been sixteen hours up there collecting ROCKS. [pause] Very well. I'll get the trays out."],
        },
        {
          id: 'what_is_in_them', asking: true, say: 'What is in them?',
          then: ["[evenly] The camp, as we found it. Carved walls, two reels of those. And six graves in the snow, very neat, with a pattern of dots on each. We hadn't dug them."],
        },
      ],
    },
  ],

  remarks: [
    { id: 'on_schedule', told: deedKey(KEPT), untold: turnedKey(KEPT), just: false, upto: 4, lines: ["[evenly] There's a page in my notebook that I haven't written yet. They sail on schedule. [pause] They're taking twice as many dogs."] },
    { id: 'first_print', told: replyKey(ID, 'prints', 'print'), just: false, upto: 4, lines: ["[warmly] The first one came up in the tray, and it was Lake, laughing at a penguin. I'd quite forgotten that we took any others."] },
    { id: 'lead_dog', from: 2, upto: 2, lines: ["[quietly] The lead dog got up when you came, and he wouldn't be told. I've had him taken round behind the tents. [pause] It was the dogs that knew, the last time."] },
    { id: 'the_voice', from: 3, upto: 3, lines: ["[uneasy] You've caught my way of speaking. It's very well done. [pause] They'd no voice of their own in there, the servants. They used their masters'."] },
    { id: 'tracks', from: 4, upto: 4, lines: ["[quietly] I measured your tracks, out by the sledges. They're divided. [pause] [gently] The wind does that. It gets into a print and spreads it."] },
    { id: 'were_men', from: 5, lines: ["[from farther off] There were four of them lying dead in that tunnel. They'd wings, and five eyes apiece, and I caught myself calling them men. [pause] I'd say it of you. Stay there, please, by the sledges."] },
  ],
};
