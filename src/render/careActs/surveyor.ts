/**
 * The surveyor (2026-12-29; docs/those_who_wait/surveyor.md 3): five feet ten of a Boston engineer who is comfortable, and that is what is the matter with him. The whole of how he moves is
 * here, in one table of moves: at his instrument (which render/personActs/surveyor.ts goes through, round after round), and in the investigator's care, where the systems say what is so
 * (systems/careBeat.ts):
 *
 *   comes       at one's side, talking of gradients with the free hand, and a glance back now and then; `with`: what he glances back at (the well)
 *   slows       the hand stops, then the head goes round to `with`, then the shoulders: three seconds, while whoever moves him lets his pace run out over the first two
 *   goes_back   the same easy walk, toward `with`
 *   argues      stands with his feet together, taps his book, and holds up the pencil
 *   word        one of the words has reached him: a whole second, then the book shuts, and he pats his pockets
 *   good_lord   ...at Mr. Pierce's name he does not; then `hurries`, past one, toward `with`
 *   stays       calm; takes his hat off, and looks for somewhere to put it
 *   after_book  his book has been taken out of his hand (`with`: who has it), and he comes after it, one hand out, his hat on crooked
 *   curb_stop   dead still at the curb, looking into it (`with`)
 *   curb_sits   tries the stone with a flat hand, sits, crosses his ankles, folds his hands. CARE_CURB says where he has to be for it
 *   helped_up   by both hands: he weighs more than he should until he is half-way, and then nothing
 *   wind        it goes through him, and there is nobody (SURVEYOR_TAKES.wind)
 *   lamp        his hands: backs, palms, backs
 *   leaf        gives one the leaf, and looks at his other hand
 *   wipes       his boots, hat in hand; then `goes_in`, sideways, at the door
 *
 * He never stares, never shudders, never drags a foot and never holds his arms out before him: nobody has hold of him. Render only.
 */

import * as THREE from 'three';
import { hash2 } from '../../core/rng';
import { CARE_CURB, SURVEYOR_TAKES, THEODOLITE } from '../../data/careMotion';
import type { Figure } from '../figures';
import { clamp, ease, Follower, hold, ramp, V, type Side } from '../personActs/limbs';
import { Played, type Told } from './played';
import { Score, SIDES, turnFrom, type FootKey, type HandKey, type Key, type Posture } from './posture';
import { Book, Hat, HATS, inHand, Kept, leafIn, onBody, pencilIn } from './things';
import type { CareAct, CareMoment, MakeCareAct } from './types';

const SEED = 1928;

/* How he holds himself. */

const foot = (x: number, z: number, out: number, y = 0.07): FootKey => ({ at: [x, y, z], knee: [Math.sign(out) * 0.12, 0.1, 1], turn: [0, out, 0] });
/** With his weight on one leg, like a man who works out of doors on uneven ground. */
const FEET = { footR: foot(-0.16, 0.06, -20), footL: foot(0.1, -0.02, 11) };
const WIDE = { footR: foot(-0.27, 0.02, -17), footL: foot(0.25, -0.05, 15) };
const TUCK: HandKey = { at: [0.225, 0.17, 0.13], fingers: [-0.75, 0.05, 0.65], palm: [0.35, 0.9, 0.15], elbow: [0.62, -0.9, -0.7], curl: -0.35 }; // under the book, that he has clamped to his ribs
const HANG: HandKey = { at: [-0.3, -0.03, 0.08], fingers: [0.05, -1, 0.2], palm: [1, 0, 0.25], curl: -0.7 };
const EASY: HandKey = { at: [-0.23, 0.17, 0.27], fingers: [0.45, -0.1, 1], palm: [0.75, -0.6, -0.3], elbow: [-0.8, -1, -0.5], curl: -0.6 };
const OPEN: HandKey = { at: [0.085, 0.25, 0.335], fingers: [-0.92, 0.1, 0.38], palm: [0.1, 0.86, -0.5], elbow: [0.75, -0.9, -0.25], curl: -0.8 }; // the book lies open on it
const BEHIND: HandKey = { at: [0.2, 0.0, -0.27], fingers: [-0.25, 0.1, -1], palm: [-1, 0, 0.2], elbow: [1, 0.1, 0.1], curl: -0.35 }; // ...or is held behind him, out of the way, like a tail
const POISED: HandKey = { at: [-0.06, 0.38, 0.33], fingers: [0.6, -0.35, 0.7], palm: [0.4, -0.85, -0.3], elbow: [-0.9, -0.8, -0.2], curl: -0.3 };
const STAND: Key = { t: 0, hips: [0.035, 0.88, -0.01], body: [0, 0, -2], torso: [4, 2, 3], head: [0, 0, 0], R: HANG, L: TUCK, ...FEET };

const [NEAR, EYE] = [THEODOLITE.ahead - THEODOLITE.near, THEODOLITE.eye];
/** The screw he turns, and his finger and thumb on it (in his own measure, which is a little narrower than a metre). */
const SCREW: HandKey = { at: [-0.133, 1.355, 0.523], fingers: [0.62, 0.35, 0.7], palm: [0.75, -0.1, -0.6], elbow: [-1, -0.75, -0.1], on: 'ground', curl: -0.25 };
const BENT = { hips: [0.01, 0.852, -0.17] as const, body: [9, 0, -1] as const, torso: [31, 2, 2] as const, head: [-31, 0, 0] as const };

/* At his instrument. */

/** Feet apart, outside the tripod's legs; the hat pushed back with a knuckle; the hips go back before the head goes down. */
const bends = new Score([
  STAND,
  { t: 0.2, R: HANG, L: TUCK, head: [6, -4, 0] },
  { t: 0.45, footR: foot(-0.16, 0.06, -20) },
  { t: 0.62, footR: foot(-0.22, 0.04, -18, 0.13), hips: [0.06, 0.876, -0.02] },
  { t: 0.82, footR: WIDE.footR, R: { at: [-0.04, 0.79, 0.24], fingers: [0.62, 0.75, -0.3], palm: [0.4, -0.45, -0.8], elbow: [-1, -0.5, 0.2], curl: -0.2 }, footL: foot(0.1, -0.02, 11) },
  { t: 1.0, R: { at: [-0.04, 0.84, 0.19], fingers: [0.62, 0.75, -0.3], palm: [0.4, -0.45, -0.8], elbow: [-1, -0.5, 0.2], curl: -0.2 }, head: [-7, 0, 0], hips: [-0.03, 0.874, -0.03], footL: foot(0.18, -0.03, 13, 0.125), L: { at: [0.27, 0.1, 0.08], fingers: [-0.1, -0.8, 0.6], palm: [-0.9, 0.1, 0.1], elbow: [0.8, -0.3, -0.8], curl: -0.35 } },
  { t: 1.2, footL: WIDE.footL, body: [2, 0, 0], torso: [6, 0, 0] },
  { t: 1.55, hips: [0, 0.86, -0.15], L: { at: [0.33, 0.02, -0.12], fingers: [0, -0.7, -0.7], palm: [-1, 0, 0.1], elbow: [1, 0.1, 0], curl: -0.35 }, R: { at: [-0.3, 0.5, 0.36], fingers: [0.4, 0.35, 0.8], palm: [0.8, -0.3, -0.4], elbow: [-1, -0.7, -0.1], curl: -0.7 }, head: [-4, 0, 0] },
  { t: 2.05, body: [8, 0, -1], torso: [25, 2, 2], head: [-10, 0, 0] },
  { t: 2.2, L: BEHIND },
  { t: 2.45, hips: BENT.hips, R: SCREW },
  { t: 2.75, ...BENT, R: SCREW, L: BEHIND, ...WIDE },
]);
const stoops = (over: Partial<Key>): Key => ({ t: 0, ...BENT, R: SCREW, L: BEHIND, ...WIDE, ...over });
/** Still bent: the right arm straight out from the shoulder. */
const LEVEL: HandKey = { at: [-0.74, 1.27, 0.5], fingers: [-0.9, 0.06, 0.45], palm: [0.4, -0.2, 0.9], elbow: [-0.2, -1, -0.3], on: 'ground', curl: -1.1 };
const waves = new Score([stoops({}), { t: 0.35, R: SCREW }, { t: 0.75, R: { at: [-0.48, 1.17, 0.53], fingers: [-0.3, 0.3, 0.9], palm: [0.8, -0.4, 0.3], elbow: [-0.9, -1, -0.2], on: 'ground', curl: -0.9 } }, stoops({ t: 1.35, R: LEVEL })]);

/** Up a piece at a time: head, back, then the weight on to the heels; the pencil out of the breast pocket, the book on the left forearm. */
const writes = new Score([
  stoops({}),
  { t: 0.3, head: [-20, 0, 0], R: SCREW },
  { t: 0.75, R: { at: [-0.3, 0.32, 0.3], fingers: [0.4, 0, 0.9], palm: [0.8, -0.4, -0.3], curl: -0.6 }, head: [-6, 2, 0], L: BEHIND, footR: WIDE.footR },
  { t: 1.1, torso: [12, 2, 1], hips: [0.0, 0.868, -0.1], L: { at: [0.33, 0.06, 0.02], fingers: [0, -0.7, 0.4], palm: [-1, 0, 0.1], elbow: [1, 0, -0.4], curl: -0.35 } },
  { t: 1.35, R: { at: [0.03, 0.42, 0.2], fingers: [0.75, 0.25, -0.5], palm: [0.15, -0.2, -1], elbow: [-1, -0.5, 0.2], curl: -0.35 }, head: [16, 10, 0] }, // three pencils there, points up
  { t: 1.6, R: { at: [0.03, 0.47, 0.22], fingers: [0.75, 0.25, -0.5], palm: [0.15, -0.2, -1], elbow: [-1, -0.5, 0.2], curl: -0.25 }, hips: [0.01, 0.875, -0.04], body: [1, 0, 0], footL: WIDE.footL },
  { t: 1.75, footL: foot(0.17, -0.05, 12, 0.12), torso: [5, 2, 2] },
  { t: 1.95, footL: foot(0.12, -0.04, 11), L: { ...OPEN, at: [0.14, 0.2, 0.3] } },
  { t: 2.3, hips: [0.035, 0.88, -0.03], L: OPEN, head: [22, 7, -2] },
  { t: 2.55, R: POISED, torso: [10, 5, 3] },
  { t: 2.9, hips: [0.035, 0.88, -0.03], body: [0, 0, -2], torso: [11, 6, 3], head: [21, 7, -3], R: POISED, L: OPEN, footR: WIDE.footR, footL: foot(0.12, -0.04, 11) },
]);
const FIST = { R: { at: [-0.035, 0.575, 0.235], fingers: [0.55, 0.8, -0.1], palm: [0.55, -0.35, -0.75], elbow: [-1, -0.8, 0], curl: 0 } as HandKey, L: { at: [0.045, 0.575, 0.24], fingers: [-0.55, 0.8, -0.1], palm: [-0.55, -0.35, -0.75], elbow: [0.9, -1, -0.2], curl: 0 } as HandKey };
const warms = new Score([
  { ...STAND, t: 0, footR: WIDE.footR },
  { t: 0.5, L: { ...TUCK }, head: [10, 4, 0], hips: [0.05, 0.878, -0.01] },
  { t: 0.7, footR: foot(-0.21, 0.04, -19, 0.12) },
  { t: 0.9, footR: FEET.footR, R: FIST.R, torso: [8, 0, 1] },
  { ...STAND, t: 1.35, hips: [0.03, 0.878, -0.01], torso: [9, 0, 1], head: [10, 0, 0], R: FIST.R },
]);
const looksWell = new Score([
  STAND,
  { t: 0.7, R: { at: [-0.27, 0.12, 0.18], fingers: [0.35, -0.7, 0.4], palm: [0.9, -0.1, -0.3], curl: -0.75 }, L: TUCK }, // half-way to a pocket, and there it stays
  { ...STAND, t: 1.2, R: { at: [-0.265, 0.115, 0.17], fingers: [0.35, -0.7, 0.4], palm: [0.9, -0.1, -0.3], curl: -0.75 } },
]);
/** Somebody speaks to him: he looks up on the last word with the pencil still on the paper, and is delighted. */
const talks = new Score([
  { ...STAND, R: POISED, L: { ...OPEN, at: [0.44, 0.08, 0], fingers: [0, -0.5, 0.8], palm: [-1, 0.2, 0], elbow: [1, 0, -0.3] }, torso: [9, 4, 3], head: [19, 6, -2] }, // (round his side, from wherever he had it)
  { t: 0.35, L: { ...OPEN, at: [0.32, 0.15, 0.24], fingers: [-0.4, -0.1, 0.9], palm: [-0.5, 0.7, 0.1] } },
  { t: 0.7, L: OPEN },
  { t: 0.75, head: [17, 5, -2], R: POISED },
  { t: 1.15, head: [-3, 0, 3], torso: [5, 0, 2] },
  { ...STAND, t: 1.9, R: EASY, L: OPEN },
]);

/* In somebody's care. */

const TOGETHER = { footR: foot(-0.062, 0, -7), footL: foot(0.062, 0, 7) };
const argues = new Score([
  STAND,
  { t: 0.62, R: { at: [0.03, 0.44, 0.21], fingers: [0.75, 0.25, -0.5], palm: [0.15, -0.2, -1], elbow: [-1, -0.5, 0.2], curl: -0.3 }, L: { ...OPEN, at: [0.15, 0.19, 0.28] }, head: [14, 6, 0] },
  { t: 0.98, L: OPEN, hips: [0, 0.888, -0.01], footR: TOGETHER.footR },
  { t: 1.4, hips: [0, 0.888, -0.01], body: [0, 0, 0], torso: [3, 0, 0], head: [14, 5, 0], R: POISED, L: OPEN, ...TOGETHER },
]);
const STOPS = SURVEYOR_TAKES.stops;
const HOVER: HandKey = { ...POISED, at: [-0.07, 0.42, 0.33] };
const stopped: Key = { t: 0, hips: [0, 0.888, -0.01], body: [0, 0, 0], torso: [5, 2, 0], head: [18, 5, 0], R: HOVER, L: OPEN, ...TOGETHER };
const CLAPPED: HandKey = { at: [0.07, 0.27, 0.27], fingers: [-0.5, 0.35, 0.8], palm: [-0.8, 0.2, -0.3], elbow: [0.8, -0.9, -0.3], curl: -0.35 };
const word = new Score([
  stopped,
  { ...stopped, t: 0.55, head: [16, 5, 0] },
  { t: STOPS, R: HOVER, L: OPEN, head: [4, 0, 2], torso: [3, 0, 0] },
  { t: STOPS + 0.22, L: CLAPPED, R: { at: [-0.08, 0.36, 0.3], fingers: [0.8, 0.2, 0.5], palm: [0.6, -0.2, -0.7], curl: -0.3 } },
  { t: STOPS + 0.6, R: { at: [0.04, 0.43, 0.2], fingers: [0.75, 0.3, -0.5], palm: [0.15, -0.2, -1], elbow: [-1, -0.5, 0.2], curl: -0.3 }, L: TUCK, head: [12, 6, 0] },
  { t: STOPS + 0.95, R: { at: [0.05, 0.36, 0.19], fingers: [0.8, -0.2, -0.4], palm: [0.15, -0.1, -1], elbow: [-1, -0.5, 0.2], curl: -0.9 } }, // that pocket...
  { t: STOPS + 1.35, R: { at: [-0.225, 0.04, 0.16], fingers: [0.1, -0.95, 0], palm: [0.7, 0, -0.7], elbow: [-1, -0.2, -0.4], curl: -0.9 }, head: [22, -12, 0], torso: [8, -5, 0] }, // ...and that one, and that one again
  { t: STOPS + 1.55, R: { at: [-0.27, 0.05, 0.17], fingers: [0.1, -0.95, 0], palm: [0.7, 0, -0.7], elbow: [-1, -0.2, -0.4], curl: -0.9 } },
  { t: STOPS + 1.72, R: { at: [-0.22, 0.03, 0.155], fingers: [0.1, -0.95, 0], palm: [0.7, 0, -0.7], elbow: [-1, -0.2, -0.4], curl: -0.9 }, hips: [0.02, 0.884, -0.01] },
  { t: STOPS + 2.1, R: { at: [-0.21, 0.27, 0.19], fingers: [0.55, -0.4, -0.3], palm: [0.5, 0, -0.9], elbow: [-1, -0.4, 0], curl: -0.9 }, head: [10, 6, 3] },
  { ...STAND, t: STOPS + 2.9, ...FEET },
]);
const goodLord = new Score([
  stopped,
  { ...stopped, t: 0.6, head: [16, 5, 0] },
  { t: STOPS - 0.08, R: HOVER, L: OPEN, head: [-9, 0, 0], torso: [-2, 0, 0] },
  { t: STOPS + 0.12, L: CLAPPED, R: { at: [-0.1, 0.38, 0.32], fingers: [0.8, 0.2, 0.5], palm: [0.6, -0.2, -0.7], curl: -0.3 } },
  { t: STOPS + 0.42, L: { at: [0.27, 0.12, 0.14], fingers: [0, -0.7, 0.7], palm: [-1, 0, 0], elbow: [0.6, -0.2, -1], curl: -0.35 }, R: { at: [-0.26, 0.3, 0.3], fingers: [0.2, 0.6, 0.7], palm: [0.9, -0.2, -0.2], curl: -0.5 }, torso: [9, 0, 0] },
  { t: STOPS + 0.55, hips: [0.02, 0.87, 0.05], body: [4, 0, 0], torso: [11, 0, 0], head: [-8, 0, 0], ...TOGETHER },
]);
const BRIM = HATS.felt.brim;
const AT_BRIM: HandKey = { at: [-BRIM - 0.004, 0.82, 0.03], fingers: [0.12, 1, 0.12], palm: [1, -0.05, 0], elbow: [-1, -0.35, 0.25], curl: -0.35 };
const CHEST: HandKey = { at: [-0.2, 0.24, 0.27], fingers: [0.25, 0.25, 0.95], palm: [0.95, 0.1, -0.25], elbow: [-0.9, -0.9, -0.4], curl: -0.35 };
const HAT_TAKEN = 0.95;
const stays = new Score([
  STAND,
  { t: 0.45, R: { at: [-0.35, 0.42, 0.3], fingers: [0.1, 0.8, 0.5], palm: [1, 0, 0], elbow: [-1, -0.6, 0.1], curl: -0.8 } },
  { t: 0.88, R: AT_BRIM, head: [7, 3, 3] },
  { t: 1.05, R: AT_BRIM },
  { t: 1.7, R: { ...CHEST, at: [-0.26, 0.42, 0.32] }, head: [0, 0, 0], torso: [2, 0, 2] },
  { t: 2.2, R: CHEST },
  { t: 2.7, head: [20, -38, 0], torso: [5, -10, 1] }, // somewhere to put it
  { t: 3.1, R: { ...CHEST, at: [-0.34, 0.16, 0.24] } },
  { t: 3.7, head: [18, -32, 0], torso: [5, -9, 1] },
  { t: 4.4, head: [16, 34, 0], torso: [4, 7, 3], R: { ...CHEST, at: [-0.19, 0.2, 0.29] } },
  { t: 5.1, head: [14, 30, 0] },
  { ...STAND, t: 5.9, torso: [3, 0, 3], R: CHEST },
]);
const { high, before } = CARE_CURB;
const SAT = { hips: [0, high + 0.137, -(before + 0.16)] as const, body: [-4, 0, 0] as const, torso: [5, 0, 0] as const, head: [1, 0, 0] as const };
const LAP = { R: { at: [-0.025, high + 0.262, -0.075], fingers: [0.85, -0.1, 0.5], palm: [0.3, -0.85, -0.3], elbow: [-0.9, -0.2, -0.6], on: 'ground', curl: -0.6 } as HandKey, L: { at: [0.03, high + 0.23, -0.07], fingers: [-0.85, -0.1, 0.5], palm: [0.1, 1, 0.1], elbow: [0.9, -0.5, -0.6], on: 'ground', curl: -0.5 } as HandKey };
const CROSSED = { footR: { at: [0.045, 0.085, 0.235], knee: [-0.05, 1, 0.5], turn: [-16, -16, -12] } as FootKey, footL: { at: [-0.03, 0.07, 0.15], knee: [0.05, 1, 0.5], turn: [-4, 14, 8] } as FootKey };
const sitting: Key = { t: 0, ...SAT, ...LAP, ...CROSSED };
const sits = new Score([
  { ...STAND, footR: foot(-0.13, 0.02, -10), footL: foot(0.13, 0, 10) }, // (they stand where they will bear him, before he lets himself down)
  { t: 0.5, head: [22, -30, 0], torso: [8, -12, 0], L: TUCK, R: HANG },
  { t: 1.05, hips: [0, 0.79, -0.16], body: [14, -6, 0], torso: [24, -14, -4], head: [14, -34, 0], R: { at: [-0.27, high + 0.035, -(before + 0.06)], fingers: [-0.9, -0.1, -0.2], palm: [0, -1, -0.1], elbow: [-0.7, 0.6, -0.3], on: 'ground', curl: -1.3 }, footR: foot(-0.13, 0.02, -10), footL: foot(0.13, 0, 10) }, // the stone, with a flat hand
  { t: 1.45, R: { at: [-0.25, high + 0.035, -(before + 0.1)], fingers: [-0.9, -0.1, -0.2], palm: [0, -1, -0.1], elbow: [-0.7, 0.6, -0.3], on: 'ground', curl: -1.3 }, L: { at: [0.27, 0.04, -0.12], fingers: [0.1, -0.9, -0.4], palm: [-0.5, 0, 0.8], elbow: [1, 0, -0.3], curl: -0.8 } }, // his coat under him
  { t: 1.95, hips: [0, high + 0.2, -(before + 0.13)], body: [10, 0, 0], torso: [20, -4, 0], head: [6, -12, 0], L: { at: [0.23, -0.05, -0.2], fingers: [-0.1, -0.9, -0.3], palm: [-0.3, 0, 0.9], elbow: [1, 0, -0.3], curl: -0.8 } },
  { t: 2.25, hips: [SAT.hips[0], SAT.hips[1] - 0.008, SAT.hips[2]], body: [-2, 0, 0], torso: [12, 0, 0], footR: { at: [-0.13, 0.07, 0.02], knee: [-0.1, 1, 0.5], turn: [0, -10, 0] }, footL: { at: [0.13, 0.07, 0], knee: [0.1, 1, 0.5], turn: [0, 10, 0] } },
  { t: 2.5, footL: { at: [0.06, 0.12, 0.09], knee: [0.1, 1, 0.5], turn: [-4, 12, 0] }, head: [8, 0, 0], R: { at: [-0.2, high + 0.3, -0.12], fingers: [0.3, -0.4, 0.8], palm: [0.3, -0.9, 0], elbow: [-0.9, -0.3, -0.6], on: 'ground', curl: -0.7 } },
  { t: 2.72, footL: CROSSED.footL, L: { at: [0.16, high + 0.29, -0.13], fingers: [-0.3, -0.2, 0.9], palm: [-0.6, 0, -0.2], elbow: [0.9, -0.4, -0.6], on: 'ground', curl: -0.6 } },
  { t: 2.9, footR: { at: [-0.05, 0.17, 0.17], knee: [-0.08, 1, 0.5], turn: [-10, -14, -6] }, hips: SAT.hips },
  { t: 3.2, footR: CROSSED.footR, R: { ...LAP.R, at: [-0.05, high + 0.29, -0.08] } },
  { ...sitting, t: SURVEYOR_TAKES.sits },
]);
/** The hands of whoever helps him up are before him. */
const GIVEN = { R: { at: [-0.13, 0.36, 0.42], fingers: [0.1, 0.05, 1], palm: [0.1, -1, 0], elbow: [-0.7, -1, -0.3], curl: -0.6 } as HandKey, L: { at: [0.13, 0.36, 0.42], fingers: [-0.1, 0.05, 1], palm: [-0.1, -1, 0], elbow: [0.7, -1, -0.3], curl: -0.6 } as HandKey };
const helpedUp = new Score([
  sitting,
  { t: 0.45, head: [-10, 0, 0], R: { ...GIVEN.R, at: [-0.12, 0.3, 0.34] } },
  { t: 0.6, footR: { at: [-0.08, 0.13, 0.12], knee: [-0.1, 1, 0.5], turn: [-4, -12, 0] }, L: { ...GIVEN.L, at: [0.12, 0.3, 0.34] } },
  { t: 0.82, footR: { at: [-0.13, 0.07, 0.03], knee: [-0.1, 0.9, 0.6], turn: [0, -10, 0] }, R: GIVEN.R, L: GIVEN.L, torso: [16, 0, 0], footL: { at: [0.04, 0.12, 0.06], knee: [0.1, 1, 0.5], turn: [0, 10, 0] } },
  { t: 1.05, footL: { at: [0.13, 0.07, -0.02], knee: [0.1, 0.9, 0.6], turn: [0, 10, 0] }, hips: [0, high + 0.137, -(before + 0.13)], body: [14, 0, 0], torso: [28, 0, 0], head: [-24, 0, 0] },
  { t: 1.6, hips: [0, high + 0.19, -0.2], R: { ...GIVEN.R, at: [-0.13, 0.42, 0.44] }, L: { ...GIVEN.L, at: [0.13, 0.42, 0.44] } },
  { t: 2.25, hips: [0, high + 0.25, -0.13], body: [18, 0, 0], torso: [24, 0, 0], head: [-18, 0, 0] }, // as far as that he is lead
  { t: 2.6, hips: [0.01, 0.89, 0.0], body: [2, 0, 0], torso: [3, 0, 0], head: [-6, 0, 0], footR: foot(-0.13, 0.03, -10), footL: foot(0.13, -0.02, 10) }, // ...and then he weighs nothing
  { t: 2.85, hips: [0.03, 0.876, 0.01], R: { ...GIVEN.R, at: [-0.17, 0.3, 0.36] }, L: { ...GIVEN.L, at: [0.17, 0.3, 0.36] } },
  { t: 3.4, head: [14, -52, 0], torso: [6, -22, 0], R: { at: [-0.31, 0.02, 0.04], fingers: [0, -1, 0], palm: [1, 0, -0.3], curl: -0.8 }, L: { at: [0.3, 0.02, 0.1], fingers: [0, -1, 0.2], palm: [-1, 0, 0], curl: -0.7 } }, // that stone
  { t: 3.8, head: [16, -48, 0], R: { at: [-0.25, -0.06, -0.12], fingers: [0.1, -1, -0.1], palm: [0.6, 0, 0.8], elbow: [-1, 0.1, -0.3], curl: -0.9 } }, // and his coat
  { t: 4.0, R: { at: [-0.27, -0.16, -0.15], fingers: [0.1, -1, -0.2], palm: [0.6, 0, 0.8], elbow: [-1, 0.1, -0.3], curl: -0.9 } },
  { t: 4.2, R: { at: [-0.25, -0.05, -0.12], fingers: [0.1, -1, -0.1], palm: [0.6, 0, 0.8], elbow: [-1, 0.1, -0.3], curl: -0.9 }, torso: [7, -16, 0] },
  { t: 4.4, R: { at: [-0.27, -0.16, -0.15], fingers: [0.1, -1, -0.2], palm: [0.6, 0, 0.8], elbow: [-1, 0.1, -0.3], curl: -0.9 }, head: [10, -20, 0] },
  { ...STAND, t: 5.2, L: { ...HANG, at: [0.3, -0.02, 0.08], palm: [-1, 0, 0.25], fingers: [-0.05, -1, 0.2] } },
]);
const goesThrough = new Score([
  sitting,
  { t: 0.9, head: [-3, 8, 5], torso: [4, 0, 0], ...LAP },
  { t: 1.7, head: [-6, 10, 6], torso: [1, 0, 0] }, // as if somebody had said something reasonable
  { t: 2.3, R: { ...LAP.R, at: [-0.11, high + 0.255, -0.05], palm: [0.5, 0.8, 0], curl: -1 }, hips: SAT.hips },
  { t: 2.5, L: { ...LAP.L, at: [0.12, high + 0.25, -0.05], palm: [-0.4, 0.9, 0], curl: -1 }, head: [6, 8, 4] },
  { t: SURVEYOR_TAKES.wind, hips: [0, SAT.hips[1] - 0.045, SAT.hips[2]], body: [-2, 0, 0], torso: [19, 2, 2], head: [26, 5, 3], R: { ...LAP.R, at: [-0.13, high + 0.235, -0.02], palm: [0.5, 0.8, 0], curl: -1 }, L: { ...LAP.L, at: [0.14, high + 0.23, -0.02], palm: [-0.4, 0.9, 0], curl: -1 }, ...CROSSED },
]);
const PALMS = (turned: boolean, s: 1 | -1, over: Partial<HandKey> = {}): HandKey => ({ at: [s * 0.115, 0.285, 0.35], fingers: [-s * 0.18, 0.25, 0.95], palm: turned ? [-s * 0.12, 0.96, -0.25] : [-s * 0.1, -0.95, 0.25], elbow: [s * 0.8, -1, -0.3], curl: -1, ...over });
const L_HANG: HandKey = { ...HANG, at: [0.3, -0.03, 0.08], fingers: [-0.05, -1, 0.2], palm: [-1, 0, 0.25] };
const lamp = new Score([
  { ...STAND, L: L_HANG },
  { t: 0.5, R: HANG, head: [14, -4, 0] },
  { t: 0.62, L: L_HANG },
  { t: 1.15, R: PALMS(false, -1), torso: [9, 0, 2], head: [24, -4, 0] },
  { t: 1.3, L: PALMS(false, 1) },
  { t: 2.4, R: PALMS(false, -1, { at: [-0.115, 0.3, 0.35] }), L: PALMS(false, 1, { at: [0.12, 0.3, 0.35] }), head: [25, 5, 0] },
  { t: 3.05, R: PALMS(true, -1) },
  { t: 3.3, L: PALMS(true, 1), head: [27, 0, 0] },
  { t: 4.5, R: PALMS(true, -1, { at: [-0.12, 0.3, 0.34] }), L: PALMS(true, 1, { at: [0.12, 0.3, 0.34] }), head: [27, -5, 0] },
  { t: 5.2, L: PALMS(false, 1) },
  { t: 5.45, R: PALMS(false, -1) },
  { ...STAND, t: 6.2, torso: [10, 0, 3], head: [26, 2, 0], R: PALMS(false, -1), L: PALMS(false, 1) },
]);
const LEAF_OUT = 1.05;
const leaf = new Score([
  { ...STAND, torso: [10, 0, 3], head: [26, 4, 0], R: PALMS(false, -1), L: PALMS(false, 1) },
  { t: 0.55, R: { at: [0.02, 0.4, 0.22], fingers: [0.8, 0.1, -0.5], palm: [0.15, -0.1, -1], elbow: [-1, -0.5, 0.2], curl: -0.6 }, L: PALMS(false, 1) },
  { t: 0.95, R: { at: [0.055, 0.36, 0.165], fingers: [0.8, 0, -0.55], palm: [0.15, -0.1, -1], elbow: [-1, -0.5, 0.2], curl: -0.35 }, torso: [9, 4, 3], head: [27, 10, 0] },
  { t: 1.5, R: { at: [-0.12, 0.4, 0.36], fingers: [0.3, 0.3, 0.9], palm: [0.7, 0.5, -0.4], elbow: [-0.9, -0.8, -0.2], curl: -0.3 }, L: PALMS(true, 1) },
  { t: 2.1, R: { at: [-0.13, 0.42, 0.55], fingers: [0.1, 0.1, 1], palm: [0.6, 0.8, 0], elbow: [-0.7, -1, -0.2], curl: -0.3 } },
  { ...STAND, t: SURVEYOR_TAKES.leaf, torso: [10, -4, 3], head: [27, 12, 0], R: { at: [-0.13, 0.42, 0.55], fingers: [0.1, 0.1, 1], palm: [0.6, 0.8, 0], elbow: [-0.7, -1, -0.2], curl: -0.3 }, L: PALMS(true, 1) },
]);
const stops = new Score([STAND, { t: 0.35, R: { ...HANG, at: [-0.29, 0.0, 0.1] }, L: TUCK }, { t: 0.55, hips: [0.01, 0.872, 0.02], torso: [7, 0, 0] }, { ...STAND, t: 1.4, hips: [0.02, 0.882, 0], torso: [2, 0, 1], head: [6, 0, 0] }]);
const wipes = new Score([
  STAND,
  { t: 0.4, R: { at: [-0.35, 0.42, 0.3], fingers: [0.1, 0.8, 0.5], palm: [1, 0, 0], elbow: [-1, -0.6, 0.1], curl: -0.8 } },
  { t: 0.88, R: AT_BRIM, head: [7, 3, 3] },
  { t: 1.05, R: AT_BRIM },
  { t: 1.75, R: CHEST, head: [18, 0, 0] },
  { ...STAND, t: 2.1, R: CHEST, torso: [7, 0, 2], head: [20, 0, 0] },
]);
const nothing = new Score([STAND]);

/* What he draws in the air: a slope, a corner, a line going down, and how far; and between them the hand lies easy. */

type Way = readonly [at: readonly [number, number, number], fingers: readonly [number, number, number], palm: readonly [number, number, number]];
const DRAWN: readonly (readonly Way[])[] = [
  [[[-0.34, 0.5, 0.3], [0.35, 0.3, 0.9], [0.2, -1, 0.2]], [[-0.2, 0.42, 0.42], [0.5, 0, 0.9], [0.25, -1, 0]], [[-0.02, 0.27, 0.45], [0.7, -0.25, 0.7], [0.2, -1, -0.1]]], // the slope
  [[[-0.3, 0.3, 0.42], [0.1, 0.5, 0.9], [0.9, -0.1, -0.1]], [[-0.29, 0.52, 0.42], [0.1, 0.7, 0.7], [0.9, 0, 0]], [[-0.06, 0.53, 0.44], [0.6, 0.5, 0.6], [0.7, -0.4, -0.5]]], // up, and across: the corner
  [[[-0.15, 0.62, 0.38], [0.3, 0.8, 0.5], [0.95, 0, -0.2]], [[-0.14, 0.4, 0.44], [0.2, 0.2, 1], [0.95, 0, -0.1]], [[-0.14, 0.2, 0.4], [0.2, -0.3, 0.9], [0.95, 0, 0]]], // a line going down
  [[[-0.12, 0.42, 0.36], [0.3, 0.6, 0.7], [0.6, 0.2, -0.7]], [[-0.24, 0.46, 0.42], [0, 0.7, 0.7], [0.35, 0.3, -0.8]], [[-0.34, 0.45, 0.4], [-0.3, 0.6, 0.7], [0.2, 0.8, -0.4]]], // and there you are
];

/** Whoever drives him says where these are, in his own frame. */
export interface SurveyorTold {
  well: THREE.Vector3 | null;
  round: number; // radians he is to stand turned from his root (one who speaks to him from the side)
  speaks: number; // 0 to 1: how far it is he who is speaking
}

export class SurveyorBody implements CareAct {
  readonly told: SurveyorTold = { well: null, round: 0, speaks: 1 };
  readonly act: Played;
  private readonly book: Book;
  private readonly hat: Hat;
  private readonly pencil: Kept;
  private readonly leaf: Kept;
  private readonly turned = new Follower(0.9, 1);
  private readonly heed = new Follower(1.1, 1); // how far his eyes are on whoever he talks to
  private readonly hears = new Follower(0.9, 1); // ...and in a talk where he stands: they do not leave one who is gone all at once
  private heard: THREE.Vector3 | null = null;
  private readonly shut = new Follower(2.6, 1);
  private pageTurns = 0;
  private gesture = { n: 0, from: 0, long: 2.2, rest: 0.8 };
  private lastR: { at: THREE.Vector3; fingers: THREE.Vector3; palm: THREE.Vector3; elbow: THREE.Vector3; curl: number } | null = null;
  private held: SurveyorBody['lastR'] = null;
  private hatIn = false; // his hat is in his hand
  private jams = false; // ...as he goes after his book: it has to go on first
  private lost = false; // the book is

  private care = -Infinity; // when he was last in somebody's care

  /** He is in somebody's care now... */
  leads(time: number): void {
    this.care = time;
    this.told.round = 0;
  }
  /** ...or was a moment ago, and what he does at his instrument has no say. */
  led(time: number): boolean {
    return Math.abs(time - this.care) < 0.25;
  }

  constructor(private readonly f: Figure) {
    this.book = new Book(f);
    this.hat = new Hat(f, 'felt');
    this.pencil = new Kept(pencilIn(f), 0.2);
    this.leaf = new Kept(leafIn(f), 0.2);
    this.act = new Played(f, this.moves(), { breath: 1.4, after: (m, k) => this.things(m, k) });
  }

  pose(m: CareMoment): number {
    return this.act.pose(m);
  }

  /* Pieces the moves are made of. */

  private ribs(p: Posture): THREE.Quaternion {
    return p.body.clone().multiply(p.torso);
  }

  /** A hand, `k` of the way to a place in the ribs' frame. */
  private hand(p: Posture, side: Side, to: Way, k: number, elbow: readonly [number, number, number] = [side === 'R' ? -0.8 : 0.8, -1, -0.45], curl = -0.6): void {
    if (k <= 0) return;
    const [ribs, h] = [this.ribs(p), p.hand[side]];
    h.at.lerp(V(...to[0]).applyQuaternion(ribs).add(p.hips), k);
    h.fingers.lerp(V(...to[1]).normalize().applyQuaternion(ribs), k).normalize();
    h.palm.lerp(V(...to[2]).normalize().applyQuaternion(ribs), k).normalize();
    h.elbow.lerp(V(...elbow).normalize().applyQuaternion(ribs), k).normalize();
    h.curl += (curl - h.curl) * k;
  }

  /** The head, `k` of the way toward a point in his own frame; `most`: radians it goes round. */
  private looks(p: Posture, at: THREE.Vector3, k: number, most = 1.2, tilt = 0): void {
    if (k <= 0) return;
    const ribs = this.ribs(p);
    const eyes = this.f.head.position.clone().add(V(0, 0.15, 0.05)).applyQuaternion(ribs).add(p.hips);
    const to = at.clone().sub(eyes).applyQuaternion(ribs.invert());
    const yaw = clamp(Math.atan2(to.x, to.z), -most, most);
    p.head.slerp(turnFrom(clamp(-Math.atan2(to.y, Math.hypot(to.x, to.z)), -0.6, 0.75) * 57.3, yaw * 57.3, tilt), clamp(k));
  }

  /** Just past one's ear: that is where he talks to. */
  private ear(m: CareMoment): THREE.Vector3 | null {
    return m.me ? m.me.clone().add(V(0.16, 0.05, 0)) : null;
  }

  private breathes(p: Posture, much = 1, awake = 1): void {
    const { life } = this.act;
    const b = life.breath * much;
    p.torso.multiply(turnFrom(-1.2 * b + 0.8 * awake * life.w(2.7), 1.3 * awake * life.w(5.2, 0.8), 0.9 * awake * life.w(8.1, 0.7)));
    p.head.multiply(turnFrom(0.7 * b + 1.8 * awake * life.w(1.9, 0.9), 2.4 * awake * life.w(7.3, 0.6), 1.5 * awake * life.w(4.6, 0.7)));
    for (const s of SIDES) p.hand[s].at.y += 0.004 * b;
  }

  /** From the one leg to the other, now and then: the hips go, the shoulders stay over the feet. */
  private weight(p: Posture, much = 1): void {
    const over = Math.tanh(2 * this.act.life.w(6.4, 0.36)) * much;
    p.hips.x -= 0.041 * Math.max(0, over);
    p.hips.x += 0.012 * Math.min(0, over);
    p.body.multiply(turnFrom(0, -3 * over, 2.6 * over));
    p.torso.multiply(turnFrom(0, 2.4 * over, -3.6 * over));
  }

  /** The eye to the eyepiece, whatever the back does. */
  private eye(p: Posture, k: number): void {
    if (k <= 0) return;
    const ribs = this.ribs(p);
    const eye = V(-0.032, 0.15, 0.125).applyQuaternion(p.head).add(this.f.head.position).applyQuaternion(ribs).add(p.hips);
    const { scale } = this.f.root;
    p.hips.add(V(0, EYE / scale.y, NEAR / scale.z - 0.014).sub(eye).clampLength(0, 0.2).multiplyScalar(k));
  }

  /** What the free hand does while he explains; `k`: how much of it there is. A new thing drawn each time, and never at once after the last. */
  private explains(p: Posture, t: number, k: number, curl = -0.55, much = 1): void {
    const g = this.gesture;
    if (t < g.from) Object.assign(g, { from: t, n: g.n + 1 });
    if (t - g.from > g.long + g.rest) Object.assign(g, { from: t, n: g.n + 1, long: 1.7 + 1.1 * hash2(SEED, g.n, 1), rest: 0.5 + 1.6 * hash2(SEED, g.n, 2) ** 2 });
    const { life } = this.act;
    this.hand(p, 'R', [[EASY.at[0] + 0.012 * life.w(3.1), EASY.at[1] + 0.02 * life.w(5.7), EASY.at[2] + 0.015 * life.w(9.2)], EASY.fingers, EASY.palm], k, [-0.8, -1, -0.5], curl);
    const u = (t - g.from) / g.long;
    if (u >= 1) return;
    const [a, b, c] = DRAWN[Math.floor(hash2(SEED, g.n, 3) * DRAWN.length)]!;
    const on = hold(t - g.from, 0, g.long, 0.5, 0.6) * k * much;
    const v = clamp((u - 0.2) / 0.55);
    const way = v < 0.5 ? [a, b, ease(v * 2)] as const : [b, c, ease(v * 2 - 1)] as const;
    const mixed = [0, 1, 2].map((i) => way[0]![i as 0].map((x, j) => x + (way[1]![i as 0][j]! - x) * way[2])) as unknown as Way;
    this.hand(p, 'R', mixed, on, [-0.9, -0.9, -0.3], curl);
    p.torso.multiply(turnFrom(2 * on * Math.sin(Math.PI * u), (v - 0.4) * 9 * on, 0));
  }

  /** The point of the pencil on the open page: `col` -1 to 1 across it, `row` -1 (its foot) to 1; `off` metres over it. */
  private onPage(p: Posture, page: 1 | -1, col: number, row: number, off: number, k: number): void {
    const l = p.hand.L;
    const [y, z] = [V().crossVectors(l.palm, l.fingers).normalize(), l.palm.clone()];
    const x = V().crossVectors(y, z);
    const at = l.at.clone().addScaledVector(l.palm, BOOK_ON[0]).addScaledVector(l.fingers, BOOK_ON[1]).addScaledVector(y, BOOK_ON[2] + row * 0.075).addScaledVector(x, page * 0.058 + col * 0.04).addScaledVector(z, 0.012 + off);
    const ribs = this.ribs(p);
    const fingers = V(0.62, -0.3, 0.72).normalize();
    const palm = V(0.35, -0.9, -0.3);
    palm.addScaledVector(fingers, -palm.dot(fingers)).normalize();
    for (const v of [fingers, palm]) v.applyQuaternion(ribs);
    const h = p.hand.R;
    at.addScaledVector(palm, -PENCIL.off[0] - PENCIL.point * PENCIL.down[0]).addScaledVector(fingers, -PENCIL.off[1] - PENCIL.point * PENCIL.down[1]);
    h.at.lerp(at, k);
    h.fingers.lerp(fingers, k).normalize();
    h.palm.lerp(palm, k).normalize();
    h.elbow.lerp(V(-0.9, -0.8, -0.2).applyQuaternion(ribs), k).normalize();
    h.curl += (-0.28 - h.curl) * k;
  }

  /** The whole of him turned about where he stands. */
  private about(p: Posture, dt: number): void {
    const a = this.turned.step(this.told.round, dt);
    if (Math.abs(a) < 1e-3) return;
    const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a);
    p.hips.applyQuaternion(q);
    p.body.premultiply(q);
    for (const s of SIDES) {
      for (const k of ['at', 'fingers', 'palm', 'elbow'] as const) p.hand[s][k].applyQuaternion(q);
      p.foot[s].ankle.applyQuaternion(q);
      p.foot[s].knee.applyQuaternion(q);
      p.foot[s].turn.premultiply(q);
    }
  }

  /** ...and whatever is looked at while he is. */
  private unturned(v: THREE.Vector3): THREE.Vector3 {
    return v.clone().applyAxisAngle(V(0, 1, 0), -(this.turned.at || 0));
  }

  private remember(p: Posture): void {
    const back = this.ribs(p).invert();
    const h = p.hand.R;
    this.lastR = { at: h.at.clone().sub(p.hips).applyQuaternion(back), fingers: h.fingers.clone().applyQuaternion(back), palm: h.palm.clone().applyQuaternion(back), elbow: h.elbow.clone().applyQuaternion(back), curl: h.curl };
  }

  /* The moves. */

  private moves(): Readonly<Record<string, Told>> {
    const life = (): Played['life'] => this.act.life;
    /** Under his arm, or in that hand: everything he does on the way has the book somewhere. */
    const tucks = (p: Posture, k: number): void => {
      if (!this.lost) this.hand(p, 'L', [TUCK.at, TUCK.fingers, TUCK.palm], k, TUCK.elbow, TUCK.curl);
    };
    const back = (m: CareMoment): THREE.Vector3 | null => (m.with ? m.with.at.clone().add(V(0, 0.9, 0)) : this.told.well ? this.told.well.clone() : null);
    const standing = (lives: NonNullable<Told['lives']>): Told['lives'] => (p, t, m) => {
      lives(p, t, m);
      this.about(p, m.dt);
    };

    return {
      /* at the instrument */
      bends: { score: bends, ends: 'stands', within: 0.7, steps: true, free: { torso: 0.6 }, lives: standing((p, t) => {
        this.breathes(p, 0.6, 0.35 * ramp(t, 2.6, 4));
        this.eye(p, ramp(t, 2.1, 2.9));
        const s = t - 3.2;
        if (s <= 0) return;
        // between finger and thumb: on, and on, stops, and back by half of it
        const u = (s % 5.3) / 5.3;
        const turn = 0.75 * (ramp(u, 0.05, 0.22) + ramp(u, 0.3, 0.46) - ramp(u, 0.62, 0.74)) - 1.5 * ramp(u, 0.84, 0.97) * 0.75 + 0.03 * life().w(11, 3);
        p.hand.R.palm.applyAxisAngle(p.hand.R.fingers, 0.62 * (turn - 0.45));
        p.hand.R.at.y += 0.007 * (turn - 0.45);
        p.torso.multiply(turnFrom(0, 1.6 * life().w(3.3, 0.6), 1.8 * life().w(5.9, 0.5)));
        p.hand.L.at.add(V(0.01 * life().w(4.8, 0.7), 0.02 * life().w(6.6, 0.8), 0));
        // and once he looks over the top of it, with his hand where it was, whether the fence is still there
        const over = hold(s, 9.4, 12.3, 0.6, 0.55);
        this.eye(p, 1);
        p.torso.multiply(turnFrom(-7 * over, 0, 0));
        p.head.multiply(turnFrom(4 * over, -9 * over, 2 * over));
      }) },
      waves: { score: waves, ends: 'stands', within: 0.6, steps: true, free: { torso: 0.6 }, lives: standing((p, t) => {
        this.breathes(p, 0.6, 0.3);
        const s = t - 1.5;
        // a little to the left; a little more; and up, flat: there
        const left = 0.13 * ramp(s, 0.6, 1.5) - 0.04 * ramp(s, 1.7, 2.3) + 0.15 * ramp(s, 3.0, 3.9) + 0.05 * ramp(s, 5.3, 5.8);
        const there = ramp(s, 6.2, 6.75) * (1 - ramp(s, 9.6, 10.6));
        const h = p.hand.R;
        h.at.add(V(left * 1.25, 0.012 * life().w(2.4, 1.4) - 0.02 * Math.sin(Math.PI * ramp(s, 0.6, 1.5)), left * 0.55));
        const flick = Math.sin(Math.PI * ramp(s, 0.5, 1.5)) + Math.sin(Math.PI * ramp(s, 2.9, 3.9)) + 0.6 * Math.sin(Math.PI * ramp(s, 5.2, 5.8));
        h.fingers.applyAxisAngle(V(0, 1, 0), 0.5 * flick);
        h.at.add(V(0.2, 0.16, 0.02).multiplyScalar(there));
        h.elbow.lerp(V(-0.6, -1, -0.2), there).normalize();
        h.fingers.lerp(V(-0.35, 1, 0.2), there).normalize();
        h.palm.lerp(V(0.4, 0.1, 1), there).normalize();
        h.curl += -0.35 * there;
        const thanks = hold(s, 7.2, 8.6, 0.35, 0.6); // he says thank you to it, half aloud
        this.eye(p, 1);
        p.head.multiply(turnFrom(2.5 * thanks, 0, 0));
        // the arm comes down when he is done
        const down = ramp(s, 9.6, 11);
        this.hand(p, 'R', [[-0.27, 0.1, 0.3], [0.2, -0.7, 0.7], [1, -0.1, -0.1]], down, [-0.7, -0.7, -0.5], -0.6);
      }) },
      writes: { score: writes, ends: 'stands', within: 0.7, steps: true, lives: standing((p, t) => {
        this.breathes(p, 0.9, 0.7 * ramp(t, 2.4, 3.6));
        this.weight(p, ramp(t, 4, 6));
        this.eye(p, 1 - ramp(t, 0.05, 0.5));
        const s = t - 3;
        if (s <= 0) return;
        // one line, a word at a time
        const line = hold(s, 0, 6.6, 0.45, 0.7);
        const words = s * 0.62 + 0.13 * Math.sin(s * 3.1);
        const col = -0.95 + 1.9 * clamp(words / 4.0);
        const lifts = 0.012 * Math.max(0, Math.sin(s * 3.1 + 2.2)) ** 6;
        this.onPage(p, 1, col, 0.15 + 0.028 * Math.sin(s * 17) * Math.sin(s * 2.3 + 1), lifts, line);
        p.head.multiply(turnFrom(0, -5 * (col + 0.5) * line, 0));
        // he turns a page back, and another, to compare it
        this.pageTurns = 0;
        for (const from of [8.2, 13.4]) {
          const u = clamp((s - from) / 1.5);
          const k = hold(s, from - 0.6, from + 2.1, 0.6, 0.6);
          if (k <= 0) continue;
          const over = ease(clamp((u - 0.15) / 0.7));
          if (u > 0 && u < 1) this.pageTurns = 1 - over;
          this.onPage(p, 1, -1.6 + 1.8 * over, 0.2, 0.02 + 0.075 * Math.sin(Math.PI * over), k);
        }
        // and his head goes from the one to the other
        const compares = Math.max(hold(s, 9.8, 13.2, 0.4, 0.5), ramp(s, 15.1, 15.6));
        p.head.multiply(turnFrom(1.5 * compares, 11 * compares * Math.tanh(3 * Math.sin(s * 1.9)), 0));
        // at first he looks up, across the instrument, at what he has written down
        const up = hold(s, 6.7, 8.1, 0.45, 0.5);
        p.head.slerp(turnFrom(1, -4, 2), up * 0.9);
      }) },
      warms: { score: warms, ends: 'stands', within: 0.7, steps: true, lives: standing((p, t) => {
        this.weight(p, 0.8 * ramp(t, 0.9, 2.2)); // (not while the other foot is in the air)
        const s = t - 1.2;
        // he blows into the one fist and into the other: a breath in, and out; beats them together twice; and tucks the muffler in
        const [one, two] = [hold(s, -0.6, 2.6, 0.5, 0.55), hold(s, 2.2, 5.6, 0.7, 0.5)];
        const beats = hold(s, 5.3, 7.5, 0.55, 0.6);
        const tuck = hold(s, 7.4, 11.2, 0.8, 0.9);
        const puff = (from: number): number => hold(s, from, from + 1.15, 0.2, 0.35);
        const blows = puff(0.6) + puff(1.75) * 0.6 + puff(3.4) + puff(4.5) * 0.6;
        this.hand(p, 'R', [[-0.13, 0.33, 0.32], [0.6, 0.35, 0.5], [0.6, -0.4, -0.5]], 1 - Math.max(one, 0), [-1, -0.9, -0.2], -0.1);
        this.hand(p, 'L', [FIST.L.at, FIST.L.fingers, FIST.L.palm], two, FIST.L.elbow, 0);
        this.hand(p, 'L', [[0.1, 0.3, 0.32], [-0.6, 0.35, 0.5], [-0.6, -0.4, -0.5]], Math.max(beats, 0.8 * hold(s, 0, 2.6, 0.8, 0.6)), [0.8, -1, -0.4], -0.1);
        const clap = beats * Math.max(Math.exp(-(((s - 6.05) / 0.13) ** 2)), Math.exp(-(((s - 6.62) / 0.13) ** 2)));
        p.hand.R.at.add(V(0.06 * clap, 0.015 * clap, 0).applyQuaternion(this.ribs(p)));
        p.hand.L.at.add(V(-0.05 * clap, -0.01 * clap, 0).applyQuaternion(this.ribs(p)));
        const into = Math.sin(s * 4.2) * hold(s, 8.4, 10.2, 0.3, 0.4);
        this.hand(p, 'R', [[-0.05 + 0.012 * into, 0.535 + 0.03 * into, 0.2], [0.72, 0.2, -0.45], [0.1, -0.35, -0.95]], tuck, [-1, -0.75, 0.15], -0.7);
        tucks(p, ramp(s, 7.2, 8.2));
        p.head.multiply(turnFrom(6 * (one + two) - 7 * blows * 0.5 - 14 * hold(s, 8.2, 10.4, 0.5, 0.6), 5 * two - 5 * one, 3 * beats));
        p.torso.multiply(turnFrom(3.4 * blows + 2 * clap, 0, 0));
        p.hips.y -= 0.006 * clap;
        this.breathes(p, 0.7, 0.6);
      }) },
      looks_well: { score: looksWell, ends: 'stands', within: 0.8, steps: true, lives: standing((p, t) => {
        // The quietest of them: the head turns, by itself. As one looks out of a train.
        const on = ramp(t, 1, 3.4);
        this.breathes(p, 0.8 - 0.35 * on, 1 - 0.75 * on);
        const { well } = this.told;
        if (well) this.looks(p, this.unturned(well), on, 1.22, 5 * hold(t, 4.8, 7.6, 1.2, 1.6));
        p.torso.multiply(turnFrom(0.5 * Math.sin(t * 0.9), 0, 0));
      }) },
      talks: { score: talks, ends: 'stands', within: 0.75, steps: true, free: { L: false }, lives: standing((p, t, m) => {
        this.breathes(p, 1, ramp(t, 1, 2));
        this.weight(p, ramp(t, 2, 4));
        this.onPage(p, 1, 0.4 + 0.5 * ramp(t, 0, 0.7), 0.15 + 0.03 * Math.sin(t * 17), 0, ramp(t, 0.1, 0.6) * (1 - ramp(t, 0.9, 1.35)));
        this.explains(p, t, ramp(t, 1.3, 1.9), -0.4, this.told.speaks);
        p.head.multiply(turnFrom(4 * (1 - this.told.speaks) * Math.max(0, life().w(2.2, 1.3)), 0, 0)); // (he hears one out, nodding)
        const ears = this.ear(m);
        const there = ears && Math.hypot(ears.x, ears.z) < 5 ? ears : null; // (nobody is talked to from farther off: whoever is, has gone)
        this.heard = there ?? this.heard;
        const ear = this.heard && this.unturned(this.heard);
        const s = t - 1.1;
        const heeds = this.hears.step(there ? ramp(s, 0, 0.55) : 0, m.dt);
        const gone = clamp(-0.5 + 2.2 * life().w(4.4, 0.55)); // his eyes go to what he is drawing, too
        const h = p.hand.R.at.clone();
        if (ear) this.looks(p, ear.lerp(h, 0.75 * gone), 0.92 * clamp(heeds), 1.1, 5 * life().w(3.9, 0.5));
      }) },

      /* on one's arm, and beside one */
      comes: { score: nothing, over: true, ends: 'stands', within: 0.7, lives: (p, t, m) => {
        tucks(p, ramp(t, 0, 0.8));
        this.explains(p, t, ramp(t, 0.7, 1.6));
        this.breathes(p, 1, 0.6);
        const at = this.ear(m);
        const w = back(m);
        // the ground, the one he talks to, and what is behind them
        const glances = w ? hold(t % 9.7, 6.1, 7.9, 0.55, 0.6) * ramp(t, 3, 4) : 0;
        const down = clamp(-0.55 + 2 * life().w(2.9, 0.6));
        const to = clamp(0.62 + 1.2 * life().w(6.1, 0.55));
        if (at) this.looks(p, at, this.heed.step(0.85 * to * (1 - down) * (1 - glances), m.dt), 1.0, 3);
        p.head.multiply(turnFrom(13 * down * (1 - glances), 0, 0));
        if (w && glances > 0) {
          p.torso.multiply(turnFrom(0, Math.sign(w.x || 1) * 12 * glances, 0));
          this.looks(p, w, glances, 1.25);
        }
        this.remember(p);
      } },
      slows: { score: nothing, over: true, ends: 'stands', within: 0.35, lives: (p, t, m) => {
        tucks(p, 1);
        if (t < 0.06 || !this.held) this.held = this.lastR;
        const w = back(m);
        // First the hand stops explaining, in the middle of something; then the hat turns away by degrees; and only then do the shoulders come round.
        const sinks = ramp(t, 1.5, 3);
        const side = w ? Math.sign(w.x || 1) : 1;
        p.torso.multiply(turnFrom(0.5 * life().breath, side * 24 * ramp(t, 2.1, 3.2), 0));
        if (this.held) {
          const { at, fingers, palm, elbow, curl } = this.held;
          this.hand(p, 'R', [at.toArray(), fingers.toArray(), palm.toArray()], 1 - sinks, elbow.toArray(), curl);
        }
        if (w) this.looks(p, w, ramp(t, 0.55, 2.3), 1.3, 3 * ramp(t, 1.5, 2.6));
      } },
      goes_back: { score: nothing, over: true, ends: 'stands', within: 0.9, lives: (p, t, m) => {
        tucks(p, 1);
        this.breathes(p, 1, 0.5);
        const w = back(m);
        if (w) this.looks(p, w, 0.75 * ramp(t, 0, 0.8), 0.9, 2);
        // he might have left his gloves there: a hand to that pocket, once
        this.hand(p, 'R', [[-0.24, 0.07, 0.17], [0.1, -0.95, 0.1], [0.7, 0, -0.7]], hold(t, 1.6, 3.1, 0.5, 0.6), [-1, -0.2, -0.4], -0.9);
        this.remember(p);
      } },
      argues: { score: argues, ends: 'stands', within: 0.7, steps: true, free: { L: false, R: false, torso: 0.5 }, lives: (p, t, m) => {
        this.breathes(p, 1, 0.8);
        const s = t - 1.3;
        const c = Math.floor(Math.max(0, s) / 5.6);
        const u = s - c * 5.6;
        // He taps it at each point he makes, two or three; and holds up the pencil. Four would be better than three.
        const many = 2 + Math.floor(hash2(SEED, c, 4) * 2);
        let tap = 0;
        for (let i = 0; i < many; i++) tap = Math.max(tap, Math.exp(-(((u - 0.65 - i * 0.55) / 0.1) ** 2)));
        const page = hold(u, 0, 0.65 + many * 0.55, 0.4, 0.4);
        const row = 0.55 - 0.45 * Math.min(many - 1, Math.max(0, Math.round((u - 0.65) / 0.55)));
        this.onPage(p, c % 2 ? -1 : 1, 0.1, row, 0.045 * (1 - tap), s > 0 ? page : 0);
        const up = s > 0 ? hold(u, 0.8 + many * 0.55, 5.1, 0.45, 0.55) : 0;
        const beat = up * (Math.exp(-(((u - 3.2) / 0.12) ** 2)) + Math.exp(-(((u - 3.75) / 0.12) ** 2)));
        this.hand(p, 'R', [[-0.17, 0.47 - 0.035 * beat, 0.33 + 0.03 * beat], [0.15, 0.9, 0.4], [0.5, 0.1, -0.85]], up, [-0.8, -1, -0.1], -0.4);
        p.torso.multiply(turnFrom(2.5 * beat - 2 * up, 0, 0));
        p.hips.y += 0.004 * up;
        p.head.multiply(turnFrom(2 * tap, 0, 0));
        const ear = this.ear(m);
        if (ear) this.looks(p, ear, 0.95 * ramp(s, 0.2, 0.7) * Math.max(up, 0.55 * hold(u, 5.0, 5.6, 0.2, 0.2)), 1.15, 6 * up);
        p.head.multiply(turnFrom(3 * beat, 0, 0));
      } },
      word: { score: word, ends: 'stands', within: 0.35, steps: true, leaves: true, free: { L: false, torso: 0.5 }, lives: (p, t, m) => {
        this.breathes(p, ramp(t, 1, 1.6), ramp(t, 1.4, 2.4));
        const me = m.me;
        if (me) this.looks(p, me, 0.9 * Math.max(hold(t, STOPS - 0.1, STOPS + 0.55, 0.3, 0.3), hold(t, STOPS + 2, STOPS + 2.9, 0.4, 0.3)), 1.15);
      } },
      good_lord: { score: goodLord, ends: 'stands', within: 0.3, steps: true, leaves: true, free: { L: false, torso: 0.4 }, lives: (p, t, m) => {
        const w = m.with ? m.with.at.clone().add(V(0, 1.2, 0)) : m.me;
        if (w) this.looks(p, w, ramp(t, STOPS - 0.2, STOPS + 0.15), 1.25);
        if (t > STOPS) this.breathes(p, 1.4, 0.3);
      } },
      hurries: { score: nothing, over: true, ends: 'stands', within: 0.5, lives: (p, t, m) => {
        this.breathes(p, 1.5, 0.5);
        p.torso.premultiply(turnFrom(8, 0, 0));
        p.head.multiply(turnFrom(-7, 0, 0));
        if (!this.lost) this.hand(p, 'L', [[0.25, 0.13, 0.14 + 0.05 * Math.sin(this.act.life.time * 5)], [0, -0.6, 0.8], [-1, 0, 0]], 0.75, [0.6, -0.2, -1], -0.35); // the book in his fist
        // a hand to his hat, for as long as it wants one
        this.hand(p, 'R', [[-0.09, 0.79, 0.19], [0.55, 0.75, -0.35], [0.3, -0.5, -0.8]], hold(t % 5.2, 0.5, 2.8, 0.65, 0.85), [-1, -0.15, 0.35], -0.6);
        this.hand(p, 'R', [[-0.36, 0.42, 0.24], [0.1, 0.1, 0.95], [1, 0, 0]], hold(t % 5.2, 2.2, 3.4, 0.4, 0.6), [-0.8, -0.8, -0.3], -0.6); // (and down again by his side)
        const w = m.with ? m.with.at.clone().add(V(0, 1.4, 0)) : null;
        if (w) this.looks(p, w, 0.7, 0.8);
        this.remember(p);
      } },
      stays: { score: stays, ends: 'stands', within: 0.7, steps: true, free: { L: false, R: false, torso: 0.45 }, lives: (p, t, m) => {
        this.breathes(p, 1.1, 0.6);
        this.weight(p, ramp(t, 4, 6));
        const s = t - 5.6;
        const far = clamp(0.5 + 1.6 * life().w(5.5, 0.32)); // at one, kindly; and at nothing, past one
        const ear = this.ear(m);
        const w = back(m);
        const k = Math.max(hold(t, 1.4, 2.4, 0.4, 0.4), ramp(s, 0, 0.8));
        if (ear) this.looks(p, w ? ear.lerp(w, 0.85 * ramp(s, 1, 2) * far) : ear, 0.85 * k, 1.15, 5);
        p.hand.R.at.add(V(0.006 * life().w(7.7), 0.012 * life().w(3.6, 1.1), 0));
      } },
      after_book: { score: nothing, over: true, ends: 'stands', within: 0.4, lives: (p, t, m) => {
        // The hand that had it, and nothing in it. Then the hat, on anyhow. Then after it.
        const looks = hold(t, 0.05, 0.95, 0.25, 0.3);
        this.hand(p, 'L', [[0.16, 0.24, 0.32], [-0.35, 0.1, 0.9], [-0.2, 0.95, 0.1]], hold(t, 0, 1.25, 0.2, 0.45), [0.8, -1, -0.3], -1.1);
        const goes = ramp(t, 1.15, 1.85);
        this.breathes(p, 1.5, 0.4);
        p.torso.premultiply(turnFrom(4 + 10 * goes, 0, 0));
        if (t < 0.1) this.jams = this.hatIn;
        if (this.jams) {
          this.hand(p, 'R', [CHEST.at, CHEST.fingers, CHEST.palm], 1 - ramp(t, 0.9, 1.3), CHEST.elbow, -0.35);
          this.hand(p, 'R', [[-0.34, 0.55, 0.27], [0.15, 0.9, 0.3], [1, 0, 0]], hold(t, 0.3, 1.1, 0.3, 0.4), [-1, -0.7, 0], -0.35); // (up past his shoulder, and not through it)
          this.hand(p, 'R', [AT_BRIM.at, AT_BRIM.fingers, AT_BRIM.palm], hold(t, 0.55, 1.95, 0.35, 0.8), AT_BRIM.elbow, -0.35);
        }
        const reach = goes * (0.82 + 0.18 * life().w(2.1, 1.6));
        const me = m.with?.at.clone().add(V(0, 1.15, 0)) ?? m.me;
        if (me) {
          const ribs = this.ribs(p);
          const shoulder = this.f.armR.position.clone().applyQuaternion(ribs).add(p.hips);
          const way = me.clone().sub(shoulder).setY(0).normalize();
          if (way.z < 0.25) way.set(way.x * 0.6, 0, 0.6).normalize();
          const h = p.hand.R;
          const at = shoulder.addScaledVector(way, 0.53).add(V(0, -0.13 + 0.025 * Math.sin(life().time * 6.1), 0));
          h.at.lerp(at, reach);
          h.fingers.lerp(way.clone().add(V(0, 0.22, 0)), reach).normalize();
          h.palm.lerp(V(0.5, 0.85, 0.1), reach).normalize();
          h.elbow.lerp(V(-0.5, -1, -0.2), reach).normalize();
          h.curl += (-1.1 - h.curl) * reach;
          this.looks(p, me, Math.max(0.92 * ramp(t, 0.75, 1.15), 0), 1.1);
        }
        p.head.slerp(turnFrom(30, 22, 0), looks * (1 - ramp(t, 0.7, 1.1)));
      } },
      curb_stop: { score: stops, ends: 'stands', within: 0.45, steps: true, free: { L: false }, lives: (p, t, m) => {
        this.breathes(p, 1 - 0.7 * ramp(t, 0.4, 2), 1 - 0.85 * ramp(t, 0.4, 2));
        const w = back(m);
        if (w) this.looks(p, w.clone().setY(0.1), 0.96 * ramp(t, 0.1, 0.8), 1.3, 2);
      } },
      curb_sits: { score: sits, ends: 'sits', within: 0.8, free: { torso: 0.35 }, lives: (p, t) => {
        this.breathes(p, 0.8 - 0.3 * ramp(t, 4, 9), 0.45 * (1 - 0.6 * ramp(t, 4, 9)));
      }, from: { sits: -1 } },
      helped_up: { score: helpedUp, ends: 'stands', within: 0.7, leaves: true, free: { L: false, R: false, torso: 0.3 }, lives: (p, t, m) => {
        this.breathes(p, 1.2, 0.5);
        const heavy = hold(t, 1.1, 2.3, 0.3, 0.2);
        p.torso.multiply(turnFrom(0.9 * heavy * Math.sin(t * 13), 0, 0.6 * heavy * Math.sin(t * 9)));
        if (m.me) this.looks(p, m.me, 0.8 * Math.max(hold(t, 0.3, 2.9, 0.4, 0.3), ramp(t, 4.6, 5.1)), 1);
      } },
      wind: { score: goesThrough, ends: 'sits', within: 0.4, free: { torso: 0, R: false, L: false }, lives: (p, t) => {
        this.breathes(p, 0.5 * (1 - ramp(t, 0.8, 1.7)), 0.3 * (1 - ramp(t, 1, 2)));
      } },
      lamp: { score: lamp, ends: 'stands', within: 0.8, steps: true, free: { R: false, L: false }, lives: (p, t) => {
        this.breathes(p, 1.3, 0.7);
        const on = ramp(t, 1.3, 2);
        for (const s of SIDES) {
          p.hand[s].curl += on * (-0.18 * Math.max(0, Math.sin(t * 1.7 + (s === 'R' ? 0 : 0.7))) + 0.12 * life().w(s === 'R' ? 3 : 4, 1.4));
          p.hand[s].at.add(V(0, 0.008 * life().w(s === 'R' ? 5 : 8, 1.2), 0).multiplyScalar(on));
        }
      } },
      leaf: { score: leaf, ends: 'stands', within: 0.6, steps: true, free: { R: false, L: false }, lives: (p, _t, m) => {
        this.breathes(p, 1.1, 0.6);
        if (!m.me) return;
        const turn = clamp(Math.atan2(m.me.x, m.me.z), -0.9, 0.9) * ramp(_t, 1.2, 2.1); // that hand finds one by itself
        const at = p.hand.R.at.clone().sub(p.hips).applyAxisAngle(V(0, 1, 0), turn * 0.8).add(p.hips);
        p.hand.R.at.copy(at);
        p.hand.R.fingers.applyAxisAngle(V(0, 1, 0), turn * 0.8);
        p.torso.premultiply(turnFrom(0, turn * 14, 0));
      } },
      wipes: { score: wipes, ends: 'stands', within: 0.7, steps: false, free: { R: false }, lives: (p, t) => {
        this.breathes(p, 1, 0.5);
        const s = Math.max(0, t - 1.3);
        const u = (s % 3.2) / 3.2;
        const right = u < 0.5;
        const v = right ? u * 2 : u * 2 - 1;
        const on = s > 0 ? hold(v, 0, 1, 0.16, 0.16) : 0;
        const scrape = Math.sin(v * Math.PI * 4);
        const [swings, stands] = right ? (['R', 'L'] as const) : (['L', 'R'] as const);
        p.hips.x += (stands === 'L' ? 0.05 : -0.1) * on;
        p.body.multiply(turnFrom(0, 0, (stands === 'L' ? -2 : 3) * on));
        p.foot[swings].ankle.add(V(0, 0.012 * on + 0.03 * on * Math.max(0, Math.cos(v * Math.PI * 4)), (0.02 + 0.1 * scrape) * on));
        p.foot[swings].turn.multiply(turnFrom(8 * scrape * on, 0, 0));
        p.torso.multiply(turnFrom(0, (right ? 4 : -4) * scrape * on, 0));
      } },
      goes_in: { score: nothing, over: true, ends: 'stands', within: 0.6, lives: (p, t) => {
        this.breathes(p, 1, 0.4);
        const on = ramp(t, 0, 0.6);
        p.torso.premultiply(turnFrom(3 * on, 34 * on, 0));
        p.head.slerp(turnFrom(14, -24, 0), 0.9 * on);
        this.hand(p, 'R', [CHEST.at, CHEST.fingers, CHEST.palm], on, CHEST.elbow, -0.35);
      } },
    };
  }

  /* What he has about him. */

  private things(m: CareMoment, k: number): void {
    const { f, act, book } = this;
    const { is, t } = act;
    const { dt } = m;
    if (is !== 'slows') this.held = null;
    // the book
    if (is === 'after_book') this.lost = true;
    else if (is === 'bends' || is === 'writes') this.lost = false;
    const open = (is === 'writes' && t > 1.75) || (is === 'talks') || (is === 'argues' && t > 0.4) || ((is === 'word' || is === 'good_lord') && t < STOPS + 0.05);
    const inLeft = (is === 'bends' && t > 0.75) || is === 'waves' || (is === 'writes' && !open) || is === 'hurries' || (is === 'good_lord' && !open) || (is === 'word' && !open && t < STOPS + 0.45);
    if (Number.isNaN(this.shut.at)) this.shut.at = 0;
    const out = open ? 1 : 0;
    this.shut.step(out, open ? dt : dt * 2.2);
    book.set(clamp(this.shut.at), is === 'writes' ? this.pageTurns : 0);
    const gone = this.lost || k <= 0 || is === 'curb_sits' || is === 'wind' || is === 'helped_up' || is === 'lamp' || is === 'leaf' || is === 'wipes' || is === 'goes_in'; // (he has put it in the big pocket)
    if (gone) book.kept.lay('', null, dt);
    else if (open) book.kept.lay('open', inHand(f, 'L', BOOK_ON, [0, 0, 1], [1, 0, 0]), dt);
    else if (inLeft) book.kept.lay('hand', inHand(f, 'L', [0.017, -0.02, 0.0], [0, 0, 1], [0, 1, 0]), dt);
    else book.kept.lay('arm', onBody(f, 'torso', [0.222, 0.295, -0.035], turnFrom(12, 4, 0)), dt);
    // the pencil: out of the breast pocket, and into it again
    const has = k > 0 && ((is === 'writes' && t > 1.5) || is === 'talks' || (is === 'argues' && t > 0.6) || ((is === 'word' || is === 'good_lord') && t < STOPS + 0.62));
    this.pencil.lay('hand', has ? inHand(f, 'R', PENCIL.off, [-PENCIL.down[0], -PENCIL.down[1], 0], [0, 0, 1]) : null, dt);
    this.leaf.lay('hand', is === 'leaf' && t > LEAF_OUT ? inHand(f, 'R', [0.02, 0.1, 0], [0, 1, 0], [1, 0, 0]) : null, dt);
    // the hat
    const takes = is === 'stays' || is === 'wipes';
    if (takes && t > HAT_TAKEN) this.hatIn = true;
    const jams = is === 'after_book' && t > 0.92;
    if (jams || (!takes && !(is && ['after_book', 'goes_in'].includes(is))) || k <= 0) this.hatIn = false; // (nothing more is asked of him: it goes back where it belongs before that hand hangs)
    if (k <= 0) this.hat.lay(null, dt);
    else if (is === 'after_book' && !this.hatIn) this.hat.lay('head', dt, { crooked: ramp(t, 0, 0.2) });
    else if (this.hatIn) this.hat.lay('R', dt);
    else if (takes || !is) this.hat.lay('head', dt);
    else this.hat.lay(null, dt);
  }
}

/** Where the open book lies in his left hand: along the palm's way, the fingers', the thumb's. */
const BOOK_ON = [0.034, 0.01, 0.0] as const;
/** How the pencil is held: where it is taken, along the palm's way and the fingers'; which way its point looks; and how far that is. */
const PENCIL = { off: [0.034, 0.03, 0.0], down: [0.62, 0.785], point: 0.04 } as const;

const bodies = new WeakMap<Figure, SurveyorBody>();

/** What he is and has, once for a figure: at his instrument and in one's care he is the same man with the same book. */
export function surveyorBody(f: Figure): SurveyorBody {
  const had = bodies.get(f);
  if (had) return had;
  const body = new SurveyorBody(f);
  bodies.set(f, body);
  return body;
}

export const surveyor: MakeCareAct = (f) => {
  const body = surveyorBody(f);
  return {
    pose(m) {
      body.leads(m.time);
      return body.pose(m);
    },
  };
};
