/**
 * Zadok Allen's night on the wharf (2026-12-29; docs/IN_YOUR_CARE.md 3): ninety-six, and no sober man for forty of them. He sits at the pier's end with his quart; lies down on the planks
 * with it in the crook of his arm; sleeps; is woken and shoves himself back till there is something behind him; is taken by the heels and hauled; hangs with both arms round the
 * bollard; is let go; wakes at the turn of the tide and looks at the planks; laughs, which is a wheeze with him; and gives away his father's whistle. The tale has the manner of it:
 * "the wheezy whisper", "his nervousness", "an inane shriek" [soi]. What each word means and who says it: systems/careBeat.ts. Render only.
 *
 * Numbers: metres in his own frame, before his scale (0.98, 0.92, 0.98). A hip that sits is 0.15 over the planks, one that lies 0.19; 0.57 to the shoulders, 0.63 to the head.
 */

import * as THREE from 'three';
import { CARE_HEAVE, CARE_HEELS, CARE_TAKES } from '../../data/careMotion';
import type { Figure } from '../figures';
import { clamp, ease, hold, ramp, V, type Side } from '../personActs/limbs';
import { handOf } from '../personActs/touch';
import { Played, type Told } from './played';
import { Score, SIDES, turnFrom, type FootKey, type HandKey, type Key, type Posture } from './posture';
import { bottleIn, BOTTLE, whistleIn } from './things';
import type { MakeCareAct } from './types';

/* How he holds himself, once each. */

const foot = (x: number, y: number, z: number, turn: FootKey['turn'] = [0, 0, 0], knee: FootKey['knee'] = [0, 1, 0.3]): FootKey => ({ at: [x, y, z], knee, turn });
const STAND: Key = {
  t: 0, hips: [0, 0.885, -0.02], body: [6, 0, 0], torso: [16, 0, 0], head: [-14, 0, 0],
  R: { at: [-0.31, -0.02, 0.05], fingers: [0, -1, 0.15], palm: [1, 0, 0.3] }, L: { at: [0.31, -0.02, 0.05], fingers: [0, -1, 0.15], palm: [-1, 0, 0.3] },
  footR: foot(-0.13, 0.07, 0, [0, -10, 0], [-0.1, 0.1, 1]), footL: foot(0.13, 0.07, 0.02, [0, 10, 0], [0.1, 0.1, 1]),
};
/** Sitting on the planks: the right knee up and that forearm on it, the left leg out before him, the bottle stood by his left hip. */
const HIP = -0.12;
const SEAT = {
  hips: [0, 0.148, HIP] as const, body: [-10, 0, 1] as const, torso: [27, 4, 0] as const, head: [-12, -4, 0] as const,
  R: { at: [-0.13, 0.4, 0.33], fingers: [0.35, -0.75, 0.6], palm: [0.25, -0.55, -0.8], elbow: [-0.9, -0.3, -0.4], on: 'ground', curl: -0.6 } as HandKey,
  L: { at: [0.33, BOTTLE.grip, 0.12], fingers: [-0.25, -0.12, 1], palm: [-1, 0, -0.2], elbow: [0.8, 0.2, -1], on: 'ground', curl: -0.35 } as HandKey,
  footR: foot(-0.15, 0.07, 0.36, [0, -14, 0], [-0.12, 1, 0.3]),
  footL: foot(0.2, 0.075, 0.6, [-58, 24, 0], [0.35, 1, 0]),
};
/** On his back, a little over to his left, the head on the planks and fallen that way; the bottle along his ribs in the crook of that arm, the other arm flung out with its palm up. */
const BED = {
  hips: [0, 0.192, -0.02] as const, body: [-89, 0, 0, 9] as const, torso: [-2, 3, 0] as const, head: [4, 26, 4] as const,
  R: { at: [-0.6, 0.05, -0.72], fingers: [-0.55, -0.02, -0.83], palm: [0, 1, 0.05], elbow: [-0.6, -0.2, 0.8], on: 'ground', curl: -1.05 } as HandKey,
  L: { at: [0.02, 0.29, 0.275], fingers: [-0.86, 0.5, 0.05], palm: [0.05, -0.1, -1], elbow: [0.9, -0.55, 0.05], curl: -0.45 } as HandKey,
  footR: foot(-0.17, 0.07, 0.4, [0, -22, 0], [-0.3, 1, 0.2]),
  footL: foot(0.16, 0.08, 0.74, [-62, 30, 0], [0.4, 1, 0]),
};
/** Shoved back against whatever it is, both knees drawn up, the bottle hugged. */
const WALL = {
  hips: [0, 0.148, -0.52] as const, body: [-4, 0, 0] as const, torso: [6, 0, 0] as const, head: [2, 0, 0] as const,
  R: { at: [-0.42, 0.045, -0.5], fingers: [-0.45, -0.25, 0.85], palm: [0, -1, 0], elbow: [-0.7, 0.3, -0.8], on: 'ground', curl: -1.2 } as HandKey,
  L: { at: [-0.03, 0.3, 0.2], fingers: [-0.9, 0.35, 0.15], palm: [0, -0.1, -1], elbow: [0.9, -0.6, 0.1], curl: -0.4 } as HandKey,
  footR: foot(-0.13, 0.07, -0.04, [0, -8, 0], [-0.1, 1, 0.3]),
  footL: foot(0.14, 0.07, 0.05, [0, 10, 0], [0.12, 1, 0.3]),
};

const seat = (t: number, over: Partial<Key> = {}): Key => ({ t, ...SEAT, ...over });

/* The moves. */

/** From his feet to the planks: he looks where it will be, a hand goes down for it, he lets himself down behind it, and puts his legs out one after the other. */
const sitsDown = new Score([
  STAND,
  { t: 0.35, head: [14, -28, 0], torso: [20, -8, 0] },
  { t: 0.5, L: { at: [0.33, 0.1, 0.18], fingers: [0.1, -0.7, 0.7], palm: [-0.7, -0.7, 0] }, footR: foot(-0.13, 0.07, 0, [0, -10, 0], [-0.1, 0.2, 1]) },
  { t: 0.85, hips: [-0.03, 0.62, -0.18], body: [16, -6, -4], torso: [30, -12, -6], head: [8, -30, 0], R: { at: [-0.34, 0.3, -0.12], fingers: [-0.2, -1, -0.1], palm: [0.2, -0.3, -1], on: 'ground', curl: -1.2 }, footL: foot(0.13, 0.07, 0.02, [0, 10, 0], [0.12, 0.3, 1]) },
  { t: 1.3, hips: [-0.05, 0.3, -0.24], body: [12, -4, -8], torso: [22, -10, -4], head: [-4, -16, 0], R: { at: [-0.36, 0.045, -0.3], fingers: [-0.5, -0.2, -0.5], palm: [0, -1, 0], elbow: [-0.6, 0.4, -0.6], on: 'ground', curl: -1.5 }, L: { at: [0.3, 0.16, 0.3], fingers: [0.1, -0.5, 0.9], palm: [-0.5, -0.8, 0] }, footR: foot(-0.13, 0.07, 0, [0, -10, 0], [-0.15, 0.7, 1]), footL: foot(0.13, 0.07, 0.02, [0, 10, 0], [0.18, 0.7, 1]) },
  { t: 1.62, hips: [-0.02, 0.15, HIP - 0.04], body: [-14, -2, -4], torso: [24, -6, 0], head: [-8, -4, 0], R: { at: [-0.36, 0.045, -0.3], fingers: [-0.5, -0.2, -0.5], palm: [0, -1, 0], elbow: [-0.6, 0.4, -0.6], on: 'ground', curl: -1.5 } },
  { t: 1.75, footR: foot(-0.13, 0.07, 0, [0, -10, 0], [-0.15, 1, 0.6]) },
  { t: 1.95, footR: foot(-0.14, 0.12, 0.2, [12, -12, 0]), footL: foot(0.13, 0.07, 0.02, [0, 10, 0], [0.2, 1, 0.5]) },
  { t: 2.2, hips: SEAT.hips, footR: SEAT.footR, R: { at: [-0.36, 0.045, -0.3], fingers: [-0.5, -0.2, -0.5], palm: [0, -1, 0], elbow: [-0.6, 0.4, -0.6], on: 'ground', curl: -1.5 }, torso: [18, 2, 0] },
  { t: 2.45, footL: foot(0.18, 0.14, 0.36, [-18, 16, 0]), L: { at: [0.2, 0.26, 0.26], fingers: [-0.6, -0.3, 0.7], palm: [-0.4, -0.9, 0] } },
  { t: 2.62, R: { at: [-0.01, 0.62, 0.27], fingers: [0.75, 0.4, -0.35], palm: [0.2, -0.1, -1], elbow: [-1, -0.7, 0.1], curl: -0.2 }, head: [4, 6, 0] }, // the pipe out of his mouth, and by
  { t: 2.66, footL: foot(0.19, 0.14, 0.53, [-40, 20, 0]) },
  { t: 2.85, footL: SEAT.footL, body: SEAT.body, head: [16, 14, 0] },
  { t: 3, R: { at: [-0.06, 0.3, 0.17], fingers: [0.75, -0.3, -0.4], palm: [0.2, -0.1, -1], elbow: [-1, -0.7, 0], curl: -0.2 } },
  { t: 3.15, L: { at: [-0.06, 0.34, 0.14], fingers: [-0.8, 0.45, -0.35], palm: [0.1, 0, -1], elbow: [0.9, -0.4, 0.3], curl: -0.9 }, torso: [24, 6, 0] }, // into his coat for it
  { t: 3.75, R: SEAT.R },
  { t: 3.5, L: { at: [-0.05, 0.3, 0.14], fingers: [-0.8, 0.4, -0.35], palm: [0.1, 0, -1], elbow: [0.9, -0.4, 0.3], curl: -0.35 }, head: [22, 12, 0] },
  { t: 3.95, L: { at: [0.17, 0.27, 0.36], fingers: [-0.5, 0.1, 1], palm: [-1, 0, 0], curl: -0.35 }, head: [10, 18, 0] },
  { t: 4.5, L: SEAT.L, torso: SEAT.torso },
  seat(5, { head: SEAT.head }),
]);

/** Down on his elbow, and over on his back; he hitches himself about till it suits him, and draws the bottle in. */
const liesDown = new Score([
  seat(0),
  { t: 0.4, head: [10, -30, 0], L: { ...SEAT.L } },
  { t: 0.8, L: { at: [0.06, 0.27, 0.24], fingers: [-0.7, 0.3, 0.6], palm: [-0.5, -0.1, -0.9], curl: -0.35 }, torso: [22, -16, 0], R: { at: [-0.3, 0.2, 0], fingers: [-0.4, -0.8, -0.3], palm: [0.3, -0.7, -0.6], on: 'ground', curl: -1 } },
  { t: 1.25, hips: [0, 0.15, HIP + 0.02], body: [-24, -6, -8], torso: [16, -18, -6], head: [6, -34, 0], R: { at: [-0.44, 0.045, -0.4], fingers: [-0.6, -0.15, -0.5], palm: [0, -1, 0], elbow: [-0.7, 0.2, -0.6], on: 'ground', curl: -1.5 } },
  { t: 1.35, footL: SEAT.footL },
  { t: 1.65, footL: foot(0.18, 0.16, 0.68, [-50, 26, 0], [0.4, 1, 0]) },
  { t: 1.95, hips: [0, 0.165, HIP + 0.06], body: [-50, -6, -8, -8], torso: [14, -8, -4], head: [24, -10, 0], R: { at: [-0.44, 0.045, -0.44], fingers: [-0.7, -0.1, -0.35], palm: [0, -1, 0], elbow: [-0.4, -0.2, -1], on: 'ground', curl: -1.2 }, footL: { ...BED.footL } },
  { t: 2.75, hips: [0, 0.185, -0.03], body: [-82, 0, 0, -10], torso: [6, 0, 0], head: [30, -6, 0], R: { at: [-0.45, 0.05, -0.46], fingers: [-0.75, -0.05, 0.1], palm: [0, -1, 0.1], elbow: [-0.5, -0.2, -0.9], on: 'ground', curl: -0.9 }, L: { ...BED.L, at: [0.04, 0.27, 0.2] } },
  { t: 3.3, hips: BED.hips, body: [-87, 0, 0, 2], torso: [0, 2, 0], head: [10, 4, 0], R: { at: [-0.4, 0.12, -0.3], fingers: [-0.4, 0.3, 0.8], palm: [0.6, -0.6, 0.3], elbow: [-0.7, 0.2, -0.7], on: 'ground', curl: -0.8 } },
  { t: 3.8, hips: [0.02, 0.212, -0.03], body: [-84, 0, 0, 16], torso: [-3, 8, 3], footR: { ...BED.footR, at: [-0.16, 0.07, 0.36] } }, // a hitch of the hips
  { t: 4.3, hips: BED.hips, body: BED.body, torso: BED.torso, head: [14, 10, 0], L: BED.L, footR: BED.footR },
  { t: 4.9, R: BED.R, head: [8, 20, 2] },
  { t: 6.2, ...BED, hips: BED.hips, body: BED.body },
]);

/** Woken: the head and the breath first, then both arms at once under him, and back and back on his heels and his hand until there is something behind. */
const sitsUp = new Score([
  { t: 0, ...BED },
  { t: 0.16, head: [34, 4, 0], L: { ...BED.L, at: [0.02, 0.33, 0.13], curl: -0.1 } },
  { t: 0.34, R: { at: [-0.42, 0.05, -0.4], fingers: [-0.7, -0.1, 0.2], palm: [0, -1, 0], elbow: [-0.5, 0.2, -0.8], on: 'ground', curl: -1.5 }, footL: { ...BED.footL } },
  { t: 0.62, hips: [0, 0.165, -0.06], body: [-40, 0, 0, -6], torso: [26, -8, 0], head: [10, 24, 0], R: { at: [-0.42, 0.045, -0.4], fingers: [-0.6, -0.15, -0.3], palm: [0, -1, 0], elbow: [-0.6, 0.3, -0.7], on: 'ground', curl: -1.6 }, footR: foot(-0.16, 0.07, 0.36, [0, -20, 0]) },
  { t: 0.8, footL: foot(0.16, 0.1, 0.42, [-10, 14, 0]), footR: foot(-0.16, 0.07, 0.3, [0, -16, 0]) },
  { t: 1.0, hips: [0, 0.18, -0.14], body: [-20, 0, 0], torso: [18, 4, 0], head: [-4, 30, 0], footL: foot(0.15, 0.07, 0.3, [0, 12, 0]), L: { ...WALL.L, at: [-0.02, 0.31, 0.18] } },
  { t: 1.22, hips: [0, 0.15, -0.28], body: [-14, 0, 0], torso: [22, 6, 0], R: { at: [-0.42, 0.045, -0.4], fingers: [-0.6, -0.15, -0.3], palm: [0, -1, 0], elbow: [-0.6, 0.3, -0.7], on: 'ground', curl: -1.6 }, footL: foot(0.15, 0.07, 0.3, [0, 12, 0]), footR: foot(-0.16, 0.07, 0.3, [0, -16, 0]) },
  { t: 1.4, R: { at: [-0.42, 0.12, -0.52], fingers: [-0.5, -0.6, -0.3], palm: [0, -1, 0.3], elbow: [-0.6, 0.3, -0.7], on: 'ground', curl: -1.2 }, footR: foot(-0.15, 0.12, 0.12, [10, -12, 0]), head: [0, -20, 0] },
  { t: 1.58, R: { at: [-0.42, 0.045, -0.64], fingers: [-0.6, -0.15, -0.3], palm: [0, -1, 0], elbow: [-0.6, 0.3, -0.7], on: 'ground', curl: -1.6 }, footR: WALL.footR },
  { t: 1.72, hips: [0, 0.19, -0.38], torso: [14, -4, 0], footL: foot(0.15, 0.07, 0.3, [0, 12, 0]) },
  { t: 1.95, hips: [0, 0.15, -0.5], body: [-8, 0, 0], torso: [16, 0, 0], footL: foot(0.15, 0.12, 0.16, [10, 12, 0]), head: [-2, -34, 0] },
  { t: 2.15, footL: WALL.footL, hips: WALL.hips, body: WALL.body, torso: [1, 0, 0] },
  { t: 2.5, R: { ...WALL.R, at: [-0.42, 0.045, -0.64] }, torso: WALL.torso, head: [0, 26, 0], L: WALL.L },
  { t: 2.75, R: { ...WALL.R, at: [-0.42, 0.09, -0.57] } },
  { t: 3, R: WALL.R, head: WALL.head },
]);

/** Taken hold of by the one ankle, and lifted: he comes up out of his sleep on his elbows, tears it loose with a kick, draws it in, and does not know what it was; and sinks back. */
const HELD = {
  hips: [0, 0.18, -0.06] as const, body: [-54, 0, 0, 0] as const, torso: [22, 0, 0] as const, head: [24, 0, 0] as const,
  R: { at: [-0.44, 0.045, -0.42], fingers: [-0.7, -0.12, -0.3], palm: [0, -1, 0], elbow: [-0.6, 0.1, -0.8], on: 'ground', curl: -1.4 } as HandKey,
  L: { at: [0.42, 0.045, -0.34], fingers: [0.7, -0.12, -0.35], palm: [0, -1, 0], elbow: [0.6, 0.1, -0.8], on: 'ground', curl: -1.4 } as HandKey,
};
const takenHold = new Score([
  { t: 0, ...BED },
  { t: 0.14, head: [26, 6, 0], hips: [0, 0.2, 0.01] },
  { t: 0.34, body: [-74, 0, 0, 4], torso: [10, -4, 0], R: { ...HELD.R, at: [-0.5, 0.1, -0.44] }, hips: [0.02, 0.2, 0.0], L: { ...BED.L, at: [0.06, 0.3, 0.2] } },
  { t: 0.47, L: { at: [0.38, 0.27, 0.24], fingers: [0.5, 0.2, 0.6], palm: [-0.6, -0.5, -0.5], elbow: [0.9, -0.3, -0.4], curl: -1 } },
  { t: 0.42, footL: foot(0.36, 0.44, 0.52, [-30, -10, 0], [0.4, 1, 0.1]) },
  { t: 0.56, footL: foot(0.3, 0.3, 0.68, [-40, -10, 0], [0.4, 1, 0.1]), footR: foot(-0.17, 0.07, 0.34, [0, -20, 0]) }, // the kick
  { t: 0.62, ...HELD, footR: undefined, L: { at: [0.42, 0.14, -0.3], fingers: [0.6, -0.6, -0.3], palm: [0, -1, 0.2], on: 'ground', curl: -1.3 } },
  { t: 0.95, footL: foot(0.17, 0.07, 0.36, [0, 16, 0], [0.3, 1, 0.2]), L: HELD.L, head: [30, 14, 0] },
  { t: 1.5, ...HELD, head: [24, -16, 0], torso: [24, -5, 0] },
  { t: 2.1, body: HELD.body, head: [26, 10, 0], torso: HELD.torso, hips: HELD.hips, R: HELD.R, L: HELD.L },
  { t: 2.36, L: { at: [0.42, 0.2, 0.02], fingers: [0.3, 0.35, 0.85], palm: [-0.7, -0.6, 0], elbow: [0.9, -0.2, -0.5], curl: -0.7 } }, // round by his side, and not through it
  { t: 2.7, body: [-76, 0, 0, 3], torso: [8, 0, 0], head: [20, 6, 0], hips: BED.hips, R: { ...HELD.R, at: [-0.48, 0.05, -0.48], curl: -1 }, L: { at: [0.1, 0.28, 0.2], fingers: [-0.8, 0.5, 0.2], palm: [0, -0.2, -1], elbow: [0.9, -0.55, 0.05], curl: -0.6 } },
  { t: 2.9, footL: foot(0.17, 0.07, 0.36, [0, 16, 0], [0.3, 1, 0.2]) },
  { t: 3.5, ...BED },
]);

/** By the heels, on his back, both arms after him and his nails on the planks. */
const DRAGGED = {
  hips: [0, 0.18, 0.02] as const, body: [-80, 0, 0, 0] as const, torso: [-4, 0, 0] as const, head: [22, 0, 0] as const,
  R: { at: [-0.3, 0.04, -0.98], fingers: [0.1, -0.2, -1], palm: [0.75, -0.65, 0.1], elbow: [-1, -0.1, 0.1], on: 'ground', curl: -0.9 } as HandKey,
  L: { at: [0.38, 0.04, -0.9], fingers: [-0.05, -0.2, -1], palm: [-0.75, -0.65, 0.1], elbow: [1, -0.1, 0.1], on: 'ground', curl: -0.9 } as HandKey,
  footR: foot(-0.1, 0.55, 0.66, [-20, 0, 0], [0, 1, 0]),
  footL: foot(0.1, 0.55, 0.66, [-20, 0, 0], [0, 1, 0]),
};
const goesOff = new Score([{ ...HELD, ...DRAGGED, t: 0, body: HELD.body, torso: HELD.torso, head: HELD.head, R: HELD.R, L: HELD.L }, { t: 0.35, hips: [0, 0.2, 0], head: [30, 0, 0], torso: [8, 0, 0] }, { t: 0.7, ...DRAGGED }]);

/** Both arms round the bollard, on his face, his cheek to the iron, his legs out behind him over the edge. */
const HUNG = {
  hips: [0.02, 0.155, -0.3] as const, body: [68, 0, 0, 0] as const, torso: [-34, 0, 0] as const, head: [-16, 42, 14] as const,
  R: { at: [0.06, 0.29, 0.6], fingers: [1, 0.05, 0.12], palm: [-0.1, 0, -1], elbow: [-1, -0.2, -0.1], on: 'ground', curl: -0.6 } as HandKey,
  L: { at: [-0.07, 0.36, 0.61], fingers: [-1, 0.02, 0.1], palm: [0.1, 0, -1], elbow: [1, -0.1, -0.1], on: 'ground', curl: -0.2 } as HandKey,
  footR: foot(-0.14, 0.1, -1.04, [82, 0, 0], [0, -1, 0.1]),
  footL: foot(0.17, 0.12, -1.0, [78, 8, 0], [0.2, -1, 0.1]),
};
const hangsOn = new Score([
  { t: 0, ...HUNG, hips: [0.02, 0.15, -0.42], head: [-34, 0, 0], torso: [-46, 0, 0], R: { at: [-0.18, 0.2, 0.35], fingers: [0.3, 0.2, 1], palm: [0.9, -0.3, 0], elbow: [-1, -0.2, 0], on: 'ground', curl: -1.4 }, L: { at: [0.24, 0.3, 0.38], fingers: [-0.3, 0.2, 1], palm: [-0.9, -0.3, 0], elbow: [1, -0.2, 0], on: 'ground', curl: -1.4 } },
  { t: 0.3, R: { ...HUNG.R, at: [-0.14, 0.27, 0.5], fingers: [0.8, 0.1, 0.7] } },
  { t: 0.5, ...HUNG, L: { ...HUNG.L, at: [0.17, 0.34, 0.52], fingers: [-0.7, 0.05, 0.75] } },
  { t: 0.8, ...HUNG },
]);

/** Let go: he draws his knees up under him, and sits back from the iron on his heels, one hand still on it, and then on the planks. */
const letsGo = new Score([
  { t: 0, ...HUNG },
  { t: 0.5, head: [-30, 30, 0], footR: foot(-0.14, 0.13, -0.85, [80, 0, 0], [0, -1, 0.4]) },
  { t: 0.95, hips: [0, 0.3, -0.3], body: [52, 0, 0], torso: [-24, 0, 0], footR: foot(-0.14, 0.12, -0.52, [78, 0, 0], [0, -0.7, 0.7]), footL: foot(0.16, 0.13, -0.78, [80, 0, 0], [0, -1, 0.4]), R: { at: [-0.12, 0.42, 0.38], fingers: [0.4, 0.5, 0.8], palm: [0.6, -0.6, 0.3], elbow: [-1, -0.4, -0.2], on: 'ground', curl: -1 } },
  { t: 1.4, hips: [0, 0.34, -0.36], body: [26, 0, 0], torso: [4, 0, 0], head: [16, 10, 0], footL: foot(0.15, 0.12, -0.5, [78, 0, 0], [0, -0.7, 0.7]), L: { at: [0.16, 0.5, 0.36], fingers: [-0.3, 0.3, 0.9], palm: [-0.4, -0.9, 0.2], elbow: [1, -0.6, -0.2], on: 'ground', curl: -1 } },
  { t: 2, hips: [0, 0.27, -0.42], body: [8, 0, 0], torso: [26, 0, 0], head: [22, 0, 0], footR: foot(-0.13, 0.1, -0.54, [84, 0, 0], [0, -0.5, 0.8]), footL: foot(0.14, 0.1, -0.52, [84, 0, 0], [0, -0.5, 0.8]), R: { at: [-0.16, 0.38, -0.08], fingers: [0.3, -0.4, 0.9], palm: [0.1, -1, -0.3], elbow: [-1, -0.2, -0.4], on: 'ground', curl: -0.9 } },
  { t: 2.6, L: { at: [0.14, 0.52, 0.34], fingers: [-0.3, 0.2, 0.9], palm: [-0.3, -1, 0.2], elbow: [1, -0.6, -0.2], on: 'ground', curl: -0.9 }, torso: [32, 0, 0], head: [28, 0, 0] },
  { t: 3.3, L: { at: [0.17, 0.38, -0.06], fingers: [-0.3, -0.4, 0.9], palm: [-0.1, -1, -0.3], elbow: [1, -0.2, -0.4], on: 'ground', curl: -0.9 }, head: [8, 16, 0], torso: [28, 4, 0] },
]);

/** The turn of the tide: he comes up out of it by inches, a hand over his face, up on his elbow; and then sees the planks beside him. */
const wakesUp = new Score([
  { t: 0, ...BED },
  { t: 0.7, head: [2, 6, 0], R: { ...BED.R, curl: -0.5 }, torso: [-4, 0, 0] },
  { t: 1.3, R: { at: [-0.4, 0.26, -0.42], fingers: [0.4, 0.3, -0.7], palm: [0.4, -0.6, -0.4], elbow: [-1, 0.1, 0.2], on: 'ground', curl: -0.9 } },
  { t: 1.75, R: { at: [-0.05, 0.69, 0.16], fingers: [0.75, 0.6, -0.05], palm: [0.1, 0.05, -1], elbow: [-1, -0.7, 0.4], curl: -1 }, head: [0, 0, 0] }, // over his eyes
  { t: 2.3, R: { at: [-0.04, 0.6, 0.17], fingers: [0.8, 0.45, -0.05], palm: [0.1, 0.05, -1], elbow: [-1, -0.7, 0.4], curl: -0.8 }, head: [8, 0, 0] },
  { t: 2.75, R: { at: [-0.4, 0.2, -0.36], fingers: [-0.4, -0.4, -0.3], palm: [0.1, -1, 0], elbow: [-0.6, 0.3, -0.7], on: 'ground', curl: -1.2 }, body: [-84, 0, 0, -8], head: [22, 0, 0] },
  { t: 3.05, R: { at: [-0.42, 0.045, -0.4], fingers: [-0.6, -0.15, -0.35], palm: [0, -1, 0], elbow: [-0.6, 0.2, -0.8], on: 'ground', curl: -1.5 }, footL: BED.footL },
  { t: 3.8, hips: [0, 0.165, -0.08], body: [-40, 0, 0, -6], torso: [26, -10, 0], head: [6, -6, 0], L: { ...BED.L, at: [0.05, 0.27, 0.2] } },
  { t: 4.5, hips: SEAT.hips, body: [-14, 0, 0], torso: [28, -6, 0], head: [12, 0, 0], footL: SEAT.footL, footR: SEAT.footR, R: { at: [-0.42, 0.045, -0.4], fingers: [-0.6, -0.15, -0.35], palm: [0, -1, 0], elbow: [-0.6, 0.2, -0.8], on: 'ground', curl: -1.5 } },
  { t: 5, L: SEAT.L, head: [18, -30, 0] },
  { t: 5.5, R: { at: [-0.4, 0.05, -0.1], fingers: [-0.3, -0.35, 0.9], palm: [0, -1, 0], elbow: [-0.9, 0.2, -0.5], on: 'ground', curl: -1.3 }, torso: [32, -22, 0], head: [26, -44, 0], body: [-9, -4, 1] }, // the wet on the boards, and he puts his hand in it
  { t: 6.4, R: { at: [-0.42, 0.045, 0.04], fingers: [-0.3, -0.25, 0.9], palm: [0, -1, 0], elbow: [-0.9, 0.2, -0.5], on: 'ground', curl: -1.4 }, torso: [34, -26, 0], head: [30, -40, 0] },
  { t: 7.2, R: { at: [-0.24, 0.36, 0.26], fingers: [0.3, 0.35, 0.8], palm: [0.5, 0.8, -0.3], elbow: [-0.9, -0.6, -0.3], on: 'ground', curl: -1.1 }, torso: [30, -8, 0], head: [24, -14, 0] }, // and looks at what is on his fingers
  { t: 8.4, R: { at: [-0.23, 0.37, 0.26], fingers: [0.3, 0.3, 0.8], palm: [0.5, 0.8, -0.3], elbow: [-0.9, -0.6, -0.3], on: 'ground', curl: -0.6 }, body: SEAT.body },
  seat(9.2),
]);

/** What he laughs at nobody else has heard of: it starts in his belly, throws his head back, has him by the ribs, and leaves him coughing. */
const laughsOut = new Score([
  seat(0),
  { t: 0.3, torso: [31, 2, 0], head: [4, -4, 0] },
  { t: 0.85, torso: [8, 0, 0], body: [-16, 0, 0], head: [-30, 6, 0], R: { at: [-0.14, 0.52, 0.28], fingers: [0.3, -0.2, 0.9], palm: [0.2, -0.9, -0.3], elbow: [-0.9, -0.3, -0.4], on: 'ground', curl: -1.1 } },
  { t: 1.15, R: { at: [-0.13, 0.4, 0.32], fingers: [0.35, -0.6, 0.7], palm: [0.25, -0.7, -0.6], elbow: [-0.9, -0.3, -0.4], on: 'ground', curl: -1 } }, // his palm on his knee
  { t: 2.2, torso: [12, 0, 0], head: [-26, -8, 0], body: [-15, 0, 0], R: { at: [-0.13, 0.4, 0.32], fingers: [0.35, -0.6, 0.7], palm: [0.25, -0.7, -0.6], elbow: [-0.9, -0.3, -0.4], on: 'ground', curl: -1 } },
  { t: 2.9, torso: [36, 4, 0], head: [12, 0, 0], body: [-6, 0, 0] },
  { t: 3.2, R: { at: [-0.02, 0.38, 0.2], fingers: [0.85, 0.3, -0.1], palm: [0.1, 0, -1], elbow: [-0.9, -0.6, 0.2], curl: -0.9 } }, // and it hurts him
  { t: 4.2, torso: [38, 6, 0], head: [18, 2, 0], R: { at: [-0.02, 0.38, 0.2], fingers: [0.85, 0.3, -0.1], palm: [0.1, 0, -1], elbow: [-0.9, -0.6, 0.2], curl: -0.9 } },
  { t: 5, torso: [24, 0, 0], head: [-8, 6, 0], body: SEAT.body },
  seat(6),
]);

/** The whistle: he feels for it in his breast, has it, weighs it, and holds it out. */
const givesIt = new Score([
  seat(0),
  { t: 0.45, head: [22, -14, 0], R: { at: [-0.12, 0.42, 0.22], fingers: [0.6, 0.2, -0.2], palm: [0.3, -0.2, -1], elbow: [-0.9, -0.6, -0.1], curl: -1 } },
  { t: 0.95, torso: [29, 8, 0], R: { at: [0.045, 0.37, 0.135], fingers: [0.85, 0.05, -0.45], palm: [0.1, 0.1, -1], elbow: [-0.9, -0.5, 0.1], curl: -0.9 } },
  { t: 1.6, R: { at: [0.05, 0.33, 0.135], fingers: [0.85, -0.15, -0.45], palm: [0.1, 0.1, -1], elbow: [-0.9, -0.5, 0.1], curl: -0.2 }, head: [26, -4, 0] },
  { t: 2.2, R: { at: [-0.12, 0.33, 0.36], fingers: [0.5, 0.15, 0.85], palm: [0.1, 1, 0], elbow: [-0.8, -0.9, -0.3], curl: -0.5 }, torso: [30, 2, 0], head: [30, -8, 0] },
  { t: 3.1, R: { at: [-0.12, 0.32, 0.36], fingers: [0.5, 0.1, 0.85], palm: [0.1, 1, 0], elbow: [-0.8, -0.9, -0.3], curl: -0.7 }, head: [28, -8, 0] },
  { t: 3.8, R: { at: [-0.24, 0.43, 0.52], fingers: [0.1, 0.1, 1], palm: [0.05, 1, -0.05], elbow: [-0.6, -1, -0.3], curl: -1 }, torso: [30, 14, 0], head: [-10, -14, 0], body: [-6, 0, 0] },
  { t: 5, R: { at: [-0.24, 0.42, 0.53], fingers: [0.1, 0.05, 1], palm: [0.05, 1, -0.05], elbow: [-0.6, -1, -0.3], curl: -1.1 }, torso: [31, 14, 0], head: [-12, -12, 0] },
]);

/** Up off the planks, an old man's way: over on one hand, a foot under him, both hands on that knee, and the back last. */
const getsUp = new Score([
  seat(0),
  { t: 0.3, head: [16, -24, 0], L: { at: [0.2, 0.24, 0.3], fingers: [-0.2, -0.3, 0.9], palm: [-1, -0.2, 0] } },
  { t: 0.45, footL: foot(0.2, 0.13, 0.38, [-20, 16, 0]), R: { at: [-0.38, 0.045, -0.06], fingers: [-0.5, -0.2, 0.7], palm: [0, -1, 0], elbow: [-0.9, 0.3, -0.5], on: 'ground', curl: -1.5 }, torso: [34, -16, 0] },
  { t: 0.7, footL: foot(0.15, 0.07, 0.08, [0, 12, 0], [0.2, 1, 0.5]), footR: foot(-0.15, 0.07, 0.36, [0, -14, 0], [-0.12, 1, 0.3]) },
  { t: 1.0, hips: [0, 0.27, -0.02], body: [22, -4, 0], torso: [34, -10, 0], head: [-10, -8, 0], footR: foot(-0.15, 0.12, 0.2, [8, -12, 0], [-0.12, 1, 0.5]), R: { at: [-0.38, 0.045, -0.06], fingers: [-0.5, -0.2, 0.7], palm: [0, -1, 0], elbow: [-0.9, 0.3, -0.5], on: 'ground', curl: -1.5 } },
  { t: 1.25, footR: foot(-0.13, 0.07, 0, [0, -10, 0], [-0.12, 0.7, 1]), footL: foot(0.14, 0.07, 0.04, [0, 12, 0], [0.14, 0.7, 1]) },
  { t: 1.45, hips: [0, 0.48, -0.1], body: [34, 0, 0], torso: [28, 0, 0], head: [-26, 0, 0], R: { at: [-0.14, 0.5, 0.16], fingers: [0.3, -0.6, 0.6], palm: [0.2, -0.9, -0.4], elbow: [-0.9, 0.1, -0.4], on: 'ground', curl: -1 } },
  { t: 2, hips: [0, 0.76, -0.1], body: [24, 0, 0], torso: [28, 0, 0], head: [-28, 0, 0], R: { at: [-0.15, 0.53, 0.14], fingers: [0.3, -0.6, 0.6], palm: [0.2, -0.9, -0.4], elbow: [-0.9, 0.1, -0.4], on: 'ground', curl: -1 }, L: { at: [0.32, 0.12, 0.24], fingers: [0, -0.5, 0.9], palm: [-1, -0.2, 0] } },
  { ...STAND, t: 2.6, footL: foot(0.13, 0.07, 0.02, [0, 10, 0], [0.1, 0.1, 1]) },
]);

/** Off his knees, where he has been let go: up on them, the one foot set before him, a hand on that knee, and he pushes himself up by it. */
const offHisKnees = new Score([
  { t: 0, hips: [0, 0.27, -0.42], body: [8, 0, 0], torso: [28, 4, 0], head: [8, 16, 0], footR: foot(-0.13, 0.1, -0.54, [84, 0, 0], [0, -0.5, 0.8]), footL: foot(0.14, 0.1, -0.52, [84, 0, 0], [0, -0.5, 0.8]),
    R: { at: [-0.16, 0.38, -0.08], fingers: [0.3, -0.4, 0.8], palm: [0.1, -1, -0.3], elbow: [-1, -0.2, -0.4], on: 'ground', curl: -0.9 }, L: { at: [0.17, 0.38, -0.06], fingers: [-0.3, -0.4, 0.9], palm: [-0.1, -1, -0.3], elbow: [1, -0.2, -0.4], on: 'ground', curl: -0.9 } },
  { t: 0.45, hips: [-0.03, 0.44, -0.27], body: [16, 0, 0], torso: [24, 0, 0], head: [-4, 10, 0], footL: foot(0.14, 0.12, -0.5, [80, 0, 0], [0, -0.5, 0.8]) },
  { t: 0.8, hips: [-0.06, 0.47, -0.26], footL: foot(0.18, 0.24, -0.16, [16, 6, 0], [0.15, 0.3, 1]), torso: [18, 4, -3], L: { at: [0.3, 0.52, 0.02], fingers: [0, -0.5, 0.9], palm: [-1, -0.2, 0], elbow: [1, -0.2, -0.6], on: 'ground', curl: -0.8 } },
  { t: 1.1, footL: foot(0.17, 0.07, 0.13, [0, 12, 0], [0.12, 0.7, 1]), L: { at: [0.17, 0.55, 0.17], fingers: [-0.2, -0.5, 0.85], palm: [-0.1, -0.95, -0.4], elbow: [1, 0.1, -0.3], on: 'ground', curl: -1 } },
  { t: 1.4, hips: [0.02, 0.5, -0.17], body: [26, 0, 0], torso: [32, 0, 0], head: [-14, 0, 0], footR: foot(-0.13, 0.12, -0.52, [62, 0, 0], [0, -0.3, 1]), R: { at: [-0.2, 0.44, 0.06], fingers: [0.2, -0.6, 0.7], palm: [0.6, -0.7, -0.2], elbow: [-1, 0, -0.4], on: 'ground', curl: -1 } },
  { t: 1.85, hips: [0.07, 0.68, 0.0], body: [26, 0, 0], torso: [32, 0, 0], head: [-26, 0, 0], footR: foot(-0.13, 0.13, -0.44, [58, 0, 0], [0, 0, 1]), L: { at: [0.18, 0.57, 0.17], fingers: [-0.2, -0.6, 0.75], palm: [-0.1, -0.95, -0.4], elbow: [1, 0.1, -0.3], on: 'ground', curl: -1 } },
  { t: 2.15, footR: foot(-0.14, 0.16, -0.16, [18, -4, 0], [-0.05, 0.1, 1]) },
  { t: 2.4, hips: [0.05, 0.78, 0.0], body: [18, 0, 0], torso: [26, 0, 0], head: [-20, 0, 0], footR: foot(-0.13, 0.07, 0.03, [0, -10, 0], [-0.1, 0.1, 1]), L: { at: [0.32, 0.12, 0.24], fingers: [0, -0.5, 0.9], palm: [-1, -0.2, 0] } },
  { ...STAND, t: 2.75, footL: foot(0.17, 0.07, 0.13, [0, 12, 0], [0.1, 0.1, 1]), footR: foot(-0.13, 0.07, 0.03, [0, -10, 0], [-0.1, 0.1, 1]) },
]);

export const zadok: MakeCareAct = (f: Figure) => {
  const [bottle, whistle] = [bottleIn(f), whistleIn(f)];
  const [had, gave] = [{ k: 0, shown: false, left: null as THREE.Matrix4 | null }, { shown: false }];
  /** Where the bottle is: 1 in his left hand, 0 in the crook of that arm. */
  let inHand = 1;
  const nod = turnFrom;

  /** Breath, at his age and full of that: the ribs, the belly after them, the shoulders. `deep`: how deep; `turns` their waking wander. */
  const breathes = (p: Posture, deep: number, awake: number): void => {
    const { life } = act;
    const b = life.breath * deep;
    p.torso.multiply(nod(-1.5 * b + 0.9 * awake * life.w(1.3), 1.4 * awake * life.w(4.1, 0.8), 0.9 * awake * life.w(7.7, 0.7)));
    p.head.multiply(nod(0.8 * b + 2.6 * awake * life.w(2.2, 0.8), 4.5 * awake * life.w(9.4, 0.55), 2 * awake * life.w(5.8, 0.6)));
    for (const s of SIDES) p.hand[s].at.y += 0.004 * b;
  };

  const awakeSitting = (p: Posture, t: number, m: { me: THREE.Vector3 | null }): void => {
    const { life } = act;
    breathes(p, 1, ramp(t, 3.5, 6));
    const s = Math.max(0, t - 6);
    // He drinks when he thinks of it; never in the same time again.
    const round = 13 + 4 * Math.sin(s * 0.05 + 1.3);
    const u = (s % round) - 3;
    const up = hold(u, 0, 3.4, 1.15, 1.3);
    if (s > 0 && up > 0) {
      const h = p.hand.L;
      const ribs = p.body.clone().multiply(p.torso);
      const mouth = V(0.05, 0.6, 0.22).applyQuaternion(ribs).add(p.hips);
      const tilt = hold(u, 0.85, 2.9, 0.5, 0.6);
      h.at.lerp(mouth, up).add(V(0, 0, 0.14 * up * (1 - up)));
      h.fingers.lerp(V(-0.75, 0.25 + 0.3 * tilt, -0.1).applyQuaternion(ribs), up).normalize();
      h.palm.lerp(V(-0.35, -0.2, -0.9).applyQuaternion(ribs), up).normalize();
      h.elbow.lerp(V(1, -0.6 + 0.5 * tilt, 0.1).applyQuaternion(ribs), up).normalize();
      p.head.multiply(nod(-20 * tilt, 6 * up, 0));
      p.torso.multiply(nod(-9 * tilt, 0, 0));
    }
    if (m.me && s > 0) { // else his eyes go to whoever has come, now and then
      const k = 0.75 * (1 - up) * ramp(s, 0, 1.2) * ease(clamp(0.5 + 1.4 * life.w(12.2, 0.35)));
      p.head.slerp(nod(-14, clamp(Math.atan2(m.me.x, m.me.z), -1, 1) * 57, 0), k);
    }
  };

  const asleep = (p: Posture, t: number): void => {
    const { life } = act;
    const deep = ramp(t, 5, 8);
    breathes(p, 1 + 1.5 * deep, 0.6 * (1 - deep));
    const b = life.breath;
    // the ribs of one who sleeps on his back go up, and the bottle on them
    p.hand.L.at.y += 0.011 * b * deep;
    p.hips.y += 0.002 * b * deep;
    const s = Math.max(0, t - 8);
    const round = 11 + 3 * Math.sin(s * 0.06);
    const u = s % round;
    // now and then: a shoulder shifted and the head with it, a while after the hand opens, and closes on nothing
    const shift = s > 0 ? hold(u, 2, 6.8, 1.1, 1.9) : 0;
    p.body.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), 0.24 * shift));
    p.torso.multiply(nod(2 * shift, 7 * shift, -3 * shift));
    p.head.multiply(nod(-4 * shift, -30 * shift, 3 * shift));
    p.foot.R.knee.x -= 0.5 * shift * (0.6 + 0.4 * Math.sin(s * 0.3));
    p.foot.R.knee.normalize();
    const opens = s > 0 ? hold(u, 4.2, 9.2, 0.9, 1.6) : 0;
    p.hand.R.curl += -0.75 * opens + 0.35 * Math.max(0, life.w(3.3, 0.5));
    p.hand.R.fingers.add(V(-0.1 * opens, 0.12 * opens, -0.14 * opens)).normalize();
  };

  const afraid = (p: Posture, t: number, m: { me: THREE.Vector3 | null }): void => {
    const { life } = act;
    const on = ramp(t, 2, 3.2);
    const fast = 0.6 + 0.4 * Math.sin(t * 5.1); // his breath, twice as quick as he can
    p.torso.multiply(nod(-1.6 * on * fast + 0.7 * life.w(2.1, 2), 5 * on * life.w(8.3, 1.1), 0));
    // looks: along the planks, at the water, over his shoulder; and at whoever is there
    const look = Math.sin(t * 1.35) + 0.6 * Math.sin(t * 2.9 + 1);
    const jerk = Math.tanh(2.2 * look);
    p.head.multiply(nod(-3 * on * life.w(1.1, 1.5), 34 * on * jerk, 4 * on * life.w(6, 1)));
    if (m.me) p.head.slerp(nod(-12, clamp(Math.atan2(m.me.x, m.me.z), -1.1, 1.1) * 57, 0), on * 0.85 * ease(clamp(-0.2 + 1.8 * life.w(5.5, 0.5))));
    const shiver = on * 0.004 * Math.sin(t * 47) * (0.4 + 0.6 * Math.max(0, life.w(4.4, 0.9)));
    for (const s of SIDES) p.hand[s].at.x += shiver;
  };

  type M = Parameters<NonNullable<Told['lives']>>[2];
  /** A point before whoever stands there, in his own frame: to that one's left, up, and ahead. */
  const before = (who: NonNullable<M['with']>, left: number, up: number, ahead: number): THREE.Vector3 => {
    const [s, c] = [Math.sin(who.yaw), Math.cos(who.yaw)];
    return V(who.at.x + s * ahead + c * left, who.at.y + up / f.root.scale.y, who.at.z + c * ahead - s * left);
  };
  /** One foot in somebody's hands: as far as the leg goes toward them. */
  const footTo = (p: Posture, side: Side, to: THREE.Vector3, k: number, turn = -38, knee = V(0, 1, 0.1)): void => {
    const line = to.clone().sub(p.hips);
    if (line.length() > 0.79) to.copy(p.hips).add(line.setLength(0.79));
    p.foot[side].ankle.lerp(to, k);
    p.foot[side].knee.lerp(knee, k).normalize();
    p.foot[side].turn.slerp(turnFrom(turn, side === 'R' ? -6 : 6, 0), k);
  };
  /** His heels in the hands of whoever hauls him: both in one man's, or one in each man's where there are two of them; the second stands to his left. */
  const heelsIn = (p: Posture, m: M, k: number, up: number, ahead: number, turn?: number, knee?: THREE.Vector3): void => {
    if (!m.with || k <= 0) return;
    const nearer = m.and && m.and.at.x > m.with.at.x ? m.and : m.with; // (whoever is more to his left has the left one)
    const other = m.and && nearer === m.and ? m.with : m.and ?? m.with;
    const aside = m.and ? 0 : CARE_HEELS.aside * 0.6;
    footTo(p, 'R', before(other, aside, up, ahead), k, turn, knee);
    footTo(p, 'L', before(nearer, -aside, up, ahead), k, turn, knee);
  };

  const struggles = (p: Posture, t: number, m: M): void => {
    if (m.with) { // his left ankle, as far as that hand has it
      const last = CARE_TAKES[CARE_TAKES.length - 1]!;
      const i = Math.max(0, CARE_TAKES.findIndex(([at]) => at > t) - 1);
      const [a, b] = t >= last[0] ? [last, last] : [CARE_TAKES[i]!, CARE_TAKES[i + 1]!];
      const u = b[0] > a[0] ? ease((t - a[0]) / (b[0] - a[0])) : 0;
      const at = [1, 2, 3].map((n) => a[n as 1] + (b[n as 1] - a[n as 1]) * u);
      footTo(p, 'L', before(m.with, at[0]!, at[1]!, at[2]!), ramp(t, 0, 0.06) * (1 - ramp(t, last[0], last[0] + 0.12)), -30, V(0.35, 1, 0.1));
    }
    const on = hold(t, 0.4, 2.3, 0.4, 0.8);
    const shakes = Math.exp(-Math.max(0, t - 0.5) * 0.9);
    p.torso.multiply(nod(3 * on * Math.sin(t * 7.3 + 1) * shakes - 1.6 * act.life.breath, 5 * on * Math.sin(t * 3.1), 3 * on * Math.sin(t * 4.3) * shakes));
    p.head.multiply(nod(2 * on * Math.sin(t * 7.3 + 2) * shakes, 12 * on * act.life.w(3.3, 0.9), 0));
    if (t > 3.5) asleep(p, 5 + t);
  };

  const hauledOff = (p: Posture, t: number, m: M): void => {
    heelsIn(p, m, ramp(t, 0, 0.35), CARE_HEELS.up, CARE_HEELS.ahead);
    const on = ramp(t, 0.5, 1);
    // He rocks on the boards from one side to the other as the steps go; each hand has hold, is drawn along, slips, and is thrown out for another.
    const step = t * 4.6;
    p.body.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), 0.2 * on * Math.sin(step)));
    p.hips.x += 0.035 * on * Math.sin(step + 0.5);
    p.torso.multiply(nod(4 * on * Math.sin(step * 2), 8 * on * Math.sin(step - 0.6), 5 * on * Math.sin(step - 0.9)));
    const lift = 0.5 + 0.5 * act.life.w(3.7, 1.2);
    p.head.multiply(nod(-18 * on * (1 - lift) + 4 * Math.sin(step * 2 + 1), 26 * on * act.life.w(6.6, 1.3), 6 * on * Math.sin(step)));
    for (const [side, at] of [['R', 0], ['L', 0.55]] as const) {
      const u = (t * 0.85 + at) % 1; // it drags for two thirds of the time, and is thrown for the rest
      const back = u < 0.66 ? ease(u / 0.66) : 1 - ease((u - 0.66) / 0.34);
      const up = u < 0.66 ? 0 : Math.sin((Math.PI * (u - 0.66)) / 0.34);
      const x = side === 'R' ? -1 : 1;
      p.hand[side].at.add(V(x * (0.05 * back + 0.12 * up), 0.13 * up, -0.02 - 0.12 * back).multiplyScalar(on));
      p.hand[side].curl += (-0.9 * up + 0.35 * (1 - up)) * on;
      p.hand[side].fingers.add(V(x * 0.5 * up, 0.5 * up, 0)).normalize();
    }
  };

  const clings = (p: Posture, t: number, m: M): void => {
    const { life } = act;
    const on = ramp(t, 0.6, 1.4);
    // Something has hold of his legs still: it draws, he gives a hand's breadth, and gets it back.
    const pull = 0.5 - 0.5 * Math.cos((t * 2 * Math.PI) / 3.4 + 0.7 * Math.sin(t * 0.61));
    const gives = on * pull * pull;
    p.hips.z -= 0.06 * gives;
    p.hips.y -= 0.02 * gives;
    p.torso.multiply(nod(7 * gives + 1.6 * life.breath, 3 * on * life.w(2.9, 1.4), 0));
    p.head.multiply(nod(10 * gives, -16 * gives, 0));
    p.hand.R.at.add(V(-0.05, -0.012, 0).multiplyScalar(gives));
    p.hand.L.at.add(V(0.045, -0.02, 0).multiplyScalar(gives));
    const kick = on * Math.max(0, Math.sin(t * 5.7)) * (0.4 + 0.6 * (1 - pull));
    p.foot.R.ankle.add(V(-0.03, 0.13 * kick, 0.12 * kick - 0.05 * gives));
    p.foot.L.ankle.add(V(0.03, 0.1 * on * Math.max(0, Math.sin(t * 5.7 + 2.6)), -0.05 * gives));
    if (m.with) {
      const drawn = CARE_HEAVE.draws * (0.5 - 0.5 * Math.cos(t * 3.7));
      heelsIn(p, m, ramp(t, 0, 0.5) * (1 - 0.35 * kick), CARE_HEAVE.up, CARE_HEAVE.ahead - drawn, 40, V(0, -1, 0.2));
    }
    if (m.me) p.head.slerp(nod(-34, clamp(Math.atan2(m.me.x, m.me.z), -1.1, 1.1) * 57, 0), on * 0.9 * ease(clamp(0.1 + 1.6 * life.w(8.1, 0.8))));
    for (const s of SIDES) p.hand[s].at.x += 0.003 * on * Math.sin(t * 43 + (s === 'R' ? 0 : 1));
  };

  const spent = (p: Posture, t: number): void => {
    const pant = Math.sin(t * 4.4) * Math.exp(-Math.max(0, t - 2) / 7);
    p.torso.multiply(nod(-3.4 * pant * ramp(t, 0.6, 2), 0, 0));
    p.head.multiply(nod(2.2 * pant, 7 * act.life.w(3.1, 0.7) * ramp(t, 2, 3.4), 0));
    if (t > 3.3) breathes(p, 1, 1);
  };

  const shakes = (p: Posture, t: number): void => {
    const wheeze = hold(t, 0.55, 2.9, 0.35, 0.8) * Math.sin(t * 2 * Math.PI * 3.6);
    const cough = hold(t, 2.8, 4.6, 0.2, 0.7) * Math.max(0, Math.sin(t * 2 * Math.PI * 1.55)) ** 3;
    p.torso.multiply(nod(-3 * wheeze + 11 * cough, 1.6 * wheeze, 0));
    p.head.multiply(nod(2.6 * wheeze + 12 * cough, 0, 2 * wheeze));
    for (const s of SIDES) p.hand[s].at.y += 0.006 * wheeze;
    breathes(p, 0.7, 0.6 + 0.4 * ramp(t, 5, 6));
  };

  const moves: Readonly<Record<string, Told>> = {
    sits: { score: sitsDown, ends: 'sits', from: { sits: -1, low: 3.9, lies: 3.9 }, within: 1, lives: awakeSitting, free: { L: false } },
    lies: { score: liesDown, ends: 'lies', from: { lies: -1 }, within: 1.1, lives: asleep, free: { L: false, torso: 0.35 } },
    sits_up: { score: sitsUp, ends: 'sits', from: { sits: 1.95 }, within: 0.5, lives: afraid, free: { L: false, torso: 0.8 } },
    hands: { score: takenHold, ends: 'lies', from: { sits: 0.3, lies: 0, low: 0.3, stands: 0.3 }, within: 0.6, lives: struggles, free: { R: false, L: false, torso: 0.4 } },
    hauled: { score: goesOff, ends: 'lies', from: { stands: 0.7 }, within: 0.45, lives: hauledOff, free: { R: false, L: false, torso: 0.15 } },
    hangs: { score: hangsOn, ends: 'low', within: 0.85, lives: clings, free: { R: false, L: false, torso: 0.3 } },
    freed: { score: letsGo, ends: 'low', within: 0.5, lives: spent, free: { torso: 0.8 } },
    wakes: { score: wakesUp, ends: 'sits', from: { sits: 4.8, low: 4.8 }, within: 0.9, lives: (p, t) => breathes(p, 1.4, ramp(t, 4, 6)), free: { L: false } },
    laughs: { score: laughsOut, ends: 'sits', within: 0.7, lives: shakes, free: { L: false } },
    whistle: { score: givesIt, ends: 'sits', within: 0.7, lives: (p) => breathes(p, 1, 0.5), free: { L: false, R: false } },
    off_knees: { score: offHisKnees, ends: 'stands', within: 0.5, lives: (p) => breathes(p, 1.6, 0.4) },
    rises: { score: getsUp, ends: 'stands', within: 0.7, lives: (p) => breathes(p, 1, 0.4) },
  };

  const [m1, m2, one, q] = [new THREE.Matrix4(), new THREE.Matrix4(), V(1, 1, 1), new THREE.Quaternion()];
  const laid = { p: V(), q: new THREE.Quaternion(), k: V() };
  /** The bottle and the whistle are where his hands, or the crook of his arm, have them. */
  const things = (m: { dt: number }, k: number): void => {
    const { is, t } = act;
    if (k <= 0) (had.shown = false), (gave.shown = false);
    if (is === 'sits' && t > 3.45) had.shown = true;
    else if (is && ['lies', 'sits_up', 'wakes', 'laughs', 'whistle'].includes(is)) had.shown = true;
    const lost = is === 'hands' || is === 'hauled' || is === 'hangs' || is === 'freed'; // it stands where he left hold of it
    if (is === 'rises' && t > 1.6) had.shown = false;
    const crook = is === 'lies' ? ramp(t, 1.7, 3) : is === 'sits_up' ? 1 : is === 'wakes' ? 1 - ramp(t, 3.7, 4.7) : 0;
    inHand += (1 - crook - inHand) * (1 - Math.exp(-m.dt * 10));
    bottle.visible = had.shown && !lost;
    if (f.loose?.pipe && is && (is !== 'sits' || t > 2.62)) f.loose.pipe.visible = false; // (from when his fist is about it; it is back as he walks off)
    if (bottle.visible) {
      const h = handOf(f, 'L');
      const up = h.thumb.clone();
      const side = V().crossVectors(up, h.fingers).normalize();
      q.setFromRotationMatrix(m1.makeBasis(side, up, V().crossVectors(side, up)));
      m1.compose(h.at.clone().addScaledVector(h.palm, 0.043).addScaledVector(h.fingers, -0.012), q, one);
      const ribs = f.body.quaternion.clone().multiply(f.torso.quaternion);
      const at = V(0.115, 0.335, 0.245).applyQuaternion(ribs).add(f.body.position);
      m2.compose(at, ribs.multiply(turnFrom(-4, 0, 26)), one);
      m1.decompose(laid.p, laid.q, laid.k);
      const to = { p: V(), q: new THREE.Quaternion(), k: V() };
      m2.decompose(to.p, to.q, to.k);
      bottle.position.copy(laid.p).lerp(to.p, 1 - inHand);
      bottle.quaternion.copy(laid.q).slerp(to.q, 1 - inHand);
    }
    gave.shown = is === 'whistle' && t > 1.7;
    whistle.visible = gave.shown;
    if (gave.shown) {
      const h = handOf(f, 'R');
      whistle.position.copy(h.at).addScaledVector(h.palm, 0.024).addScaledVector(h.fingers, 0.012);
      const x = h.fingers.clone().lerp(h.thumb, 0.55).normalize();
      const y = h.palm.clone().addScaledVector(x, -h.palm.dot(x)).normalize();
      whistle.quaternion.setFromRotationMatrix(m1.makeBasis(x, y, V().crossVectors(x, y)));
    }
  };
  const act: Played = new Played(f, moves, { rises: 'rises', kneels: 'off_knees', breath: 1.35, after: things });
  return act;
};
