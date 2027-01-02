/**
 * What the voice says aloud (2027-01-02; docs/OUTSIDENESS.md 6.1, docs/VOICES.md): at the third stage and at the fifth it has a sound, and it is the tall man's
 * own, as near as one's own thought. These are its lines of those two stages that stand low on the screen (data/whispers.ts), as they are performed; what
 * stands in the margin is only read, and at the fourth stage, where it says "we", nobody is heard. A line with no recording yet is read alone. How near, and
 * what becomes of the world meanwhile: data/influenceTuning.ts `NEAR`. Pure: no DOM, no Three.js.
 */

import type { Line } from './speech';
import { shown } from './speech';
import { WHISPERS } from './whispers';

/** Whose voice it is: his recordings of everything else are his too. */
export const HIS_VOICE = 'npc:tall_man';

/** By the line's id. He sits beside one, and speaks as one does who need not be heard by anybody else: never hushed, no breath in it. */
const SAID: Readonly<Record<string, string>> = __DEMO__ ? {} : {
  // the third: you, and I
  good_evening: '[pleasantly] Good evening. [amused] No, do not get up.',
  did_rain: '[mildly] I said that it would rain.',
  the_cuff: '[kindly] It is a small mark. Your cuff will cover it.',
  both_names: '[fondly] You have the old name again. [evenly] I can remember both.',
  steadying: '[reassuring] It was only steadying you.',
  little_good: '[matter of fact] That lamp does you less good than it did.',
  not_looked_up: '[lightly] You have not looked up for some time.',
  the_corner: '[helpfully] It is quicker by the corner.',
  say_no: '[sincerely] You may always say no. [with respect] Mr. Carter said it very well.',
  closed: '[evenly] There is no light there now. [kindly] He may have gone to sleep.',
  papers: '[warmly] You read what you are given. Very few do. I was glad to see it.',
  the_others: '[evenly] She said yes, too. [pause] This was her house.',
  speak_well: '[pleased] They speak well of you. I had wondered whether they would.',
  the_glass: '[lightly] Mind the glass.',
  audience: '[reminiscent] They were a very good audience.',
  the_pillars: '[thoughtful] I make it ninety-seven.',
  that_one: '[kindly] You need not answer that one.',
  // the fifth: I, and no longer he
  small_things: '[content] I need not point things out to you any more. You see them yourself.',
  in_front: '[kindly] Walk in front. They know you.',
  not_tired: '[observing] You have not been tired for some time.',
  still_happy: '[simply] I said that I was happy here. [pause] I still am.',
  the_chair: '[plainly] There is a chair, and a noise. What sits there has never once looked up. [pause] I have tried.',
  a_dance: '[dreamily] It is very like a dance.',
  open_your_hand: '[sincerely] You may still open your hand.',
  you_looked_up: '[fondly] This is where you looked up. I had not been sure that you would.',
};

/** Whether a line of the voice is said aloud. */
export const saidNear = (id: string): boolean => id in SAID;

/** All of them, for whoever makes the recordings and for the tests. */
export const nearLines = (): (Line & { id: string })[] => WHISPERS.filter((w) => saidNear(w.id)).map((w) => ({ id: w.id, speaker: HIS_VOICE, text: shown(SAID[w.id]!), say: SAID[w.id]! }));
