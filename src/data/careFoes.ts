/**
 * Those who come for somebody in the investigator's care (2026-12-29; docs/IN_YOUR_CARE.md 2.3; systems/careFoes.ts), and what one hears and reads of
 * the trouble they make (systems/careTrouble.ts, careWords.ts). The minute itself, the hand and the reach of it are in data/care.ts. Seconds and
 * metres. Data only.
 */

export const CARE_FOES = {
  walks: 2.2, // m/s at which the one that wants them comes: at a walk, so that one sees where he is going
  meek: 1.6, // ...and one who does not want to
  goes: 1.7, // ...and whoever goes home, his hat on his head
  round: 1.3, // metres at which he begins to walk round somebody who stands in his way...
  berth: 0.95, // ...and by how much
  takes: { move: 'hybrid_take_hold', frames: 100, blow: 72 }, // he looks, bends, and has hold of them on that frame: more than `CARE.shows` after he began
  sets: 45, // frames at the most in which he turns to them before he bends
  again: 3.2, // seconds before he bends down to them again
  hauls: { move: 'hybrid_haul', frames: 60, pace: 0.9 },
  heaves: { move: 'hybrid_heave', frames: 102 }, // ...where they do not come away: they have their arms round something
  hat: { move: 'hybrid_hat', frames: 130 },
  stands: 2.3, // metres off at which he stands and waits, while they are awake
  steps: 1.6, // seconds he stands off when he has had to let go
  follows: 0.7, // seconds after one another in which they turn to go home
  gone: 45, // metres from everybody at the screen past which nobody asks whether he is seen to go
  floor: 1, // the health at which he has had enough of it
  stuck: 4, // seconds in which he gets no farther on his way, until he is past what holds him up as soon as nobody looks
  fetch: 5, // metres from everybody past which one who has been knocked off the planks gives up on the straight way, and walks round
} as const;

export const CARE_WORDS = {
  word: 0.3, // seconds it takes to say a word...
  least: 2, // ...a line, at the least
  pause: 0.6, // ...and between two of them
  read: 0.25, // seconds it takes to read one (ui/seenLines.ts has the same)
  reads: 3.4,
} as const;

export const CARE_HARD = {
  half: 0.5, // the share of the minute that is left when they are heard for the first time
  late: 0.2, // ...and for the second
  away: 10, // metres past which he was somewhere else as it ran out
  tried: 0.15, // seconds a hand was held out, from which on he came too late and did not only stand there
  kneels: 0.95, // metres he comes to from whoever lies, sits or hangs there, his hand out...
  takes: 1.2, // ...and from whoever stands
  nearer: 1.2, // ...and how fast, m/s
  fights: 14, // metres within which something that is after him has him occupied
} as const;
