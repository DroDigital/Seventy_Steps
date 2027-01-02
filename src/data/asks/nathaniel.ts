/**
 * Nathaniel Wingate Peaslee, of "The Shadow out of Time", who fainted before his class one Thursday in 1908 and finished the sentence five years
 * later: a scholar of the Great Race had worn him meanwhile, and he had sat in its body, at its desk, and written down his own times. He has come
 * to the desert to find what he wrote, and hopes that it is not there. Only he can say what the investigator's state is like from inside, the
 * hands and the not looking down, and that whoever is put out of a body is somewhere, and may be well treated or not. His son is at the university,
 * and is not to be told. Data only.
 */

import { replyKey, turningKey } from '../outsideKeys';
import { seen } from '../speech';
import { ask } from '../topics';
import { ASK_HORROR, ASK_KEY, ASK_LIKE_THIS, ASK_SKY, ASK_SONG } from './common';
import type { Asks } from './types';

const ID = 'nathaniel';

export const NATHANIEL: Asks = {
  inquiries: [
    // (data/entities/greater.ts flying_polyp: weak to light; data/salts.ts copper and FLAME_WEAK: lamp oil burns blue with it, the blue flame counts as light, and does such a one more than half as much again. "Camera-like weapons which produced tremendous electrical effects")
    {
      ...ask('horror', ASK_HORROR, "[low voice] It hasn't any eyes. You may hold up a lamp to it, and it won't know. But the scholars had a thing like a camera, that they carried past the trap-doors. It went off BLUE, and that it couldn't bear. If you've anything that burns blue, don't save it."),
      first: true, alive: 'flying_polyp',
    },
    // (data/bossMovesDream.ts colossus_columns, under half its health: a guard is no help against the stones, and any roll is clear of them)
    {
      ...ask('horror_colossus', ASK_HORROR, "[dryly] The large one, out by the pyramids. When it's half beaten the pillars drop their stones on you, and one puts up an arm. I saw a man do it. It's no help at all. DIVE, and don't mind your clothes."),
      first: true, slain: 'flying_polyp', alive: 'colossus_pyramids',
    },
    { ...ask('silver_key', ASK_KEY, "[dryly] I never had a key. They had a thing of rods and wheels and mirrors. The mind went by it, and the body stayed behind in its chair. [pause] Have yours well looked after while you're gone. If it dies, there's nothing to come back to."), first: true, met: 'kuranes', keeps: turningKey(ID), helped: true },
    { ...ask('like', ASK_LIKE_THIS, "[quietly] No. I was in the middle of a sentence, and then it was five years later, and I finished it. [slowly] You're there while it's done. I don't believe I'd have cared to watch."), first: true, claimed: true },
    ask(
      'in_there', 'What does one do in the body of another?',
      "[dryly] Desk work. They wanted my own times written down, for the library. I had claws for carrying, and something else to hold the pen.",
      "[ruefully] I took great care for weeks not to look down. Then I looked, and I woke half of Crane Street.",
    ),
    ask('margins', 'What did it leave behind, when it went?', "[uneasy] Notes. It went round the libraries, and corrected the books in ink. Pages of it, over my name, in three languages that I can't read. [dryly] I've had to pay for the books."),
    ask('after', 'What comes after men?', "[mildly] Beetles. Five of them had desks near mine. They were hard workers, and I liked them. I asked what had become of us, and they all began to talk about something else."),
    { ...ask('sky', ASK_SKY, "[slowly] It was my class. The whole room of them, up there, with their pens ready, and it was still that Thursday. They were waiting for me to go on. [pause] I'd opened my mouth."), claimed: true },
    { ...ask('song', ASK_SONG, "[dryly] No. I've no ear for music.", seen('He hums it while he looks for his pen, and he hums it to the end.'), "[absently] Wingate used to knock on the wall, at night. [pause] I never found out what he wanted."), claimed: true },
    ask('jevons', 'What was the lecture about?', "[warming] Jevons. He held that trade goes bad when there are spots on the sun. It's a lovely piece of work, and quite wrong. [ruefully] I was told that I came round explaining it, to a doctor and a housemaid. Neither of them had a question."),
  ],

  questions: [
    {
      id: 'wingate', met: 'peaslee', again: true,
      asks: ["[carefully] You'll have been at the university. I don't ask if you've said anything. [pause] Only whether my son is well."],
      replies: [
        {
          id: 'well', say: 'He is well. People go to him when they are afraid.',
          then: ["[softly] Do they? I did. He was thirteen, and he'd sit on the stairs until I was asleep. [pause] I never told him that I knew."],
        },
        {
          id: 'tired', say: 'He is tired. He reads one page over and over.',
          then: ["[slowly] He did that the winter I came home. I'd hear the page turn back, whenever I got up to look out of the window. [pause] Thank you. I'd sooner know."],
        },
        {
          id: 'ask_him', say: 'Ask him yourself. He would come.',
          then: ["[ruefully] I know he would. He'd be on the next boat, with a scarf for me. [quietly] Let him have his term. I took five years of his as it is."],
        },
      ],
    },
  ],

  remarks: [
    { id: 'my_chin', told: replyKey('peaslee', 'father', 'asked_not_to'), just: false, upto: 4, lines: ["[dryly] You've told him. You looked at my chin before you looked at me. [pause] Tell him there's no barber out here."] },
    { id: 'a_letter', told: replyKey(ID, 'wingate', 'tired'), just: false, upto: 4, lines: ["[shyly] I've begun a letter to Wingate. So far it's four pages about sand."] },
    { id: 'your_hands', from: 2, upto: 2, lines: ["[gently] You look at your hands before you use them. I did that. It went off, once I gave up trying to catch them at it."] },
    { id: 'my_papers', from: 3, upto: 3, lines: ["[quietly] You'd put that hand down, and it's gone back to turn over my papers. [pause] I don't mind. Mine liked to know things, too."] },
    { id: 'the_buttons', from: 4, upto: 4, lines: ["[gently] You needn't look down, you know. I got through two terms without. [pause] Have somebody else see to the buttons."] },
    { id: 'a_desk', from: 5, lines: ["[from farther off] Whoever it was that had that coat. Have you let them have a desk? [pause] I was given one. It was a great help."] },
  ],
};
