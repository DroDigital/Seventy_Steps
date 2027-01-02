/**
 * The window, and what plays at it: the curtains breathe with what is outside; the player looks at nothing, and has not for a long time.
 * The whole of it stands loose on its sill and rocks as one thing, and all that hangs in it (the curtains, the casements, the shutter, the
 * dead man's head) goes on after it in its own time. How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { HEAD } from '../motionRigs';
import type { Motion, MotionStroke } from '../motionTypes';
import { allAtOnce } from '../strokes';

const [CURTAINS, CASEMENTS, SHUTTER, FRAME] = [/^cur[LR][ab][1-7]$/, /^case[LR]$/, /^shut$/, /^frame$/];

/** The curtains flapping, from the rod down to the hem; the inner edge of each is a little before the outer. */
const flap = (deg: number, beats: number, from: number, to: number): MotionStroke[] => [
  { bones: /^cur[LR]a[1-7]$/, turn: [deg, 0, deg * 0.3], side: 'pair', from, to: to - 0.05 * (to - from), beats, late: 0.03, hold: 0.3 },
  { bones: /^cur[LR]b[1-7]$/, turn: [deg * 0.8, 0, deg * 0.3], side: 'pair', from: from + 0.05 * (to - from), to, beats, late: 0.03, hold: 0.3 },
];

/** What is on hinges rattling: the two casements against each other, and the shutter to a beat of its own. */
const rattle = (deg: number, beats: number, from: number, to: number): MotionStroke[] => [
  { bones: /^caseL$/, turn: [0, deg, 0], side: 'own', from, to, beats, hold: 0.1 },
  { bones: /^caseR$/, turn: [0, -deg * 0.8, 0], side: 'own', from: from + 0.06 * (to - from), to, beats: beats * 0.85, hold: 0.1 },
  { bones: SHUTTER, turn: [0, deg * 0.9, 0], side: 'own', from: from + 0.1 * (to - from), to, beats: beats * 0.7, hold: 0.1 },
];

/** The shutter slammed to and thrown back: always on the beat of what is played. */
const bang = (from: number, to: number, deg = 100): MotionStroke => ({ bones: SHUTTER, turn: [0, -deg, 0], side: 'own', from, to, hold: 0.04 });

/** He sways to it from the hips; his arms are held as they were, so that the bow stays on the strings and his fingers on the neck. */
const sway = (ahead: number, aside: number, beats: number, from: number, to: number): MotionStroke[] => [
  { bones: /^chest$/, turn: [ahead, 0, aside], side: 'own', from, to, beats },
  { bones: /^arm[LR]$/, turn: [-ahead, 0, -aside], side: 'own', from, to, beats },
  { bones: /^(neck|head)$/, turn: [ahead * 0.6, 0, aside * 0.7], side: 'own', from: from + 0.1 * (to - from), to, beats },
];

/** The bow gone to and fro on the strings so fast that it only shivers there. */
const tremolo = (beats: number, from: number, to: number): MotionStroke[] => [
  { bones: /^foreR$/, turn: [0, 7, 0], side: 'own', from, to, beats, hold: 0.6 },
  { bones: /^handR$/, turn: [0, -7, 0], side: 'own', from, to, beats, hold: 0.6 },
];

/** The window itself, all of it: it has feet to rock on, and leans, and comes down. */
const leans = (turn: MotionStroke['turn'], more: Partial<MotionStroke> = {}): MotionStroke => ({ bones: FRAME, turn, side: 'own', ...more });

/** There is no one in him to stiffen against a blow: he is thrown by it at once, and hangs there, and his arms take him back to his playing. */
const thrown = (...does: readonly MotionStroke[]): readonly MotionStroke[] => allAtOnce(does, 0.045, 0.32);

export const MOTION: Motion = {
  rig: {
    hips: 'frame', trunk: ['spine', 'chest'], neck: ['neck'], head: 'head',
    hinges: [ // from shut, inward into the room and round to the wall: on that they bang, and as near shut as the curtains and he let them
      { bones: /^caseL$/, within: [66, 173], gives: 230, hz: 1, damp: 0.17, bounces: 0.42, jars: 0.35 },
      { bones: /^caseR$/, within: [-173, -66], gives: 230, hz: 1, damp: 0.17, bounces: 0.42, jars: 0.35 },
      { bones: SHUTTER, within: [0, 168], gives: 340, hz: 0.8, damp: 0.14, bounces: 0.35, jars: 0.4 },
    ],
  }, // (what a blow drives is the window itself, and he goes with it in his chair)
  steps: null,
  place: { // it has no hinge to the floor: it comes round as a wardrobe is walked, corner by corner; and what throws it rocks it on them
    walks: { bone: 'root', half: 0.84, deep: 0.44, knock: 'snd_knock' },
    stands: { bone: 'frame', feet: [[0.84, 0.44], [-0.84, 0.44], [0.84, -0.44], [-0.84, -0.44]], sits: 0.9, knock: 'snd_rap' },
  },
  waves: [
    { bones: CURTAINS, deg: 2.6, every: 4.4, late: 0.11, deeper: 1.08, still: 0.5 },
    { bones: /^fume\d\d$/, deg: 5, every: 4, late: 0.17 },
    { bones: CASEMENTS, deg: 1.6, every: 6, late: 0, axes: [0, 1] },
  ],
  soft: [
    { bones: /^head$/, hz: 1.8, damp: 0.3, share: 0.45, most: 15 }, // (a dead man's: it lolls after his back)
    { bones: /^hand[LR]$/, hz: 3.2, damp: 0.4, share: 0.25, most: 9 },
    { bones: CURTAINS, hz: 1.5, damp: 0.25, share: 0.12, most: 3 },
  ],
  holds: [{ thing: 'bow', by: ['handR'] }],
  adds: { // nothing in it is ever held like a picture: what is drawn taut shivers, what is on a hinge claps, and after a gust all of it swings itself out
    arrive: [
      { from: 12, to: 72, does: [...flap(1.6, 1.5, 0, 1), ...rattle(4, 4, 0.25, 1)] }, // (shut, and something tries it from behind)
      { from: 140, to: 200, does: [bang(0, 0.45), bang(0.5, 0.85, 45)] },
      { from: 226, to: 346, does: [...flap(2.6, 5, 0, 1), ...rattle(6, 7, 0.1, 1), { bones: FRAME, turn: [0.7, 0, 0.9], beats: 6, side: 'own', from: 0.2 }] },
    ],
    phase: [
      { from: 26, to: 124, does: [ // the longer it draws the harder it shakes, till it lets him through
        ...flap(3.5, 6, 0, 1),
        ...rattle(9, 7, 0.1, 1),
        { bones: FRAME, turn: [0.8, 0, 1.2], beats: 7, side: 'own', from: 0.25 },
        bang(0.1, 0.32, 60),
        bang(0.45, 0.66),
      ] },
      { from: 126, to: 200, does: [...flap(2.5, 2, 0, 1), bang(0.3, 0.7)] },
    ],
    death: [
      { from: 2, to: 32, does: [leans([-4, 0, 3], { hold: 0.2 }), leans([0, 0, 1.6], { beats: 4 })] }, // (it is dragged back after him as he is taken...)
      { from: 52, to: 80, does: [...flap(2.4, 1.5, 0, 1), leans([2.6, 0, 1.8], { beats: 2 })] }, // (...and when the leaves have shut it rocks, and is only a window)
    ],
    // Each thing that is done to you from it has its own beginning. The gale: the window is drawn back off its front feet by what it breathes in, and dropped as that is let go.
    zann_gale: [{ from: 1, to: 27, does: [leans([-8, 0, 0], { hold: 0.35 }), ...rattle(6, 4, 0.3, 1)] }, { from: 37, to: 68, does: [leans([4.5, 0, 0], { to: 0.6, hold: 0.1 }), leans([-2.5, 0, 1.5], { from: 0.45, hold: 0.1 })] }, { from: 38, to: 69, does: [...flap(1.6, 1.5, 0, 1), ...rattle(9, 2, 0, 1)] }],
    zann_blackout: [
      { from: 3, to: 46, does: [...rattle(6, 3, 0, 1), leans([8, 0, 0], { hold: 0.3 }), leans([0, 0, 1], { beats: 7, from: 0.3 })] }, // the dark: it bows over you, slowly, from its full height, and trembles there
      { from: 44, to: 79, does: [ // called, and all the light goes: a clap runs through it from the roof to the sill
        { bones: FRAME, turn: [-3.2, 0, 1.6], beats: 2, hold: 0.5, side: 'own' },
        ...flap(-6, 2, 0, 1),
        ...rattle(18, 2.5, 0, 1),
      ] },
    ],
    zann_chord: [{ from: 0, to: 17, does: [leans([0, 0, 7], { hold: 0.3 }), { bones: /^(spine|chest)$/, turn: [-6, 0, 0], side: 'own', hold: 0.4 }] }, { from: 18, to: 50, does: [leans([0, 0, -3], { beats: 2 })] }, { from: 19, to: 61, does: [bang(0, 0.5), ...flap(1.6, 2, 0.1, 1), { bones: CASEMENTS, turn: [0, 12, 0], side: 'pair', from: 0.1, beats: 2.5 }] }],
    zann_notes: [
      { from: 2, to: 39, does: [...sway(0, 9, 2, 0, 1), ...rattle(5, 3, 0.2, 1), leans([0, 0, 4.5], { beats: 2 })] }, // the notes: it keeps time, from the one foot to the other, and he with it
      { from: 39, to: 87, does: [bang(0, 0.5), ...flap(1.6, 2, 0.1, 0.9), ...sway(6, 5, 1.5, 0.1, 1)] },
    ],
    zann_shriek: [{ from: 0, to: 15, does: [{ bones: /^(spine|chest)$/, turn: [9, 0, 0], side: 'own', hold: 0.4 }, { bones: /^(neck|head)$/, turn: [-4, 0, 0], side: 'own', hold: 0.4 }] }, { from: 48, to: 76, does: [{ bones: /^(spine|chest|neck|head)$/, turn: [8, 0, 3], side: 'own', hold: 0.3, late: 0.04 }] }, { from: 13, to: 58, does: [ // one note, and no end to it: he shakes with it, and the window with him
      ...tremolo(6, 0, 1),
      { bones: /^(spine|chest)$/, turn: [2, 0, 1.4], beats: 5.5, side: 'own', hold: 0.6 },
      { bones: /^(neck|head)$/, turn: [3, 4, 4], beats: 4.5, side: 'own', from: 0.05, hold: 0.6 },
      leans([1, 0, 1.8], { beats: 6, hold: 0.5 }),
      ...flap(3, 4.5, 0, 1),
      ...rattle(12, 5, 0.05, 1),
    ] }],
    zann_music: [
      { from: 8, to: 46, does: [...sway(0, 9, 1, 0, 1), ...rattle(4, 3, 0.1, 1), leans([0, 0, -4], { beats: 1 })] },
      { from: 45, to: 87, does: [bang(0, 0.5), ...flap(1.6, 2, 0.1, 1), ...sway(3, -4, 1, 0.15, 1)] },
    ],
    zann_frenzy: [{ from: 108, to: 156, does: [...flap(2.2, 2, 0, 1), ...sway(8, 7, 1.5, 0, 1), leans([-3, 0, 2.5], { beats: 1.5 })] }],
    zann_bow: [
      { from: 1, to: 30, does: [leans([0, 9, 0], { hold: 0.2 }), { bones: /^(spine|chest)$/, turn: [0, -9, 3], side: 'own', hold: 0.3 }] }, // the bow: it is drawn back for it, the one side of it
      { from: 22, to: 50, does: [{ bones: /^armR$/, turn: [2, 0, -4], beats: 3, side: 'own' }, { bones: /^(neck|head)$/, turn: [2, 0, 4], beats: 2, side: 'own' }, ...rattle(5, 2.5, 0, 1)] },
      { from: 39, to: 111, does: [bang(0, 0.3), ...flap(1.6, 2.5, 0.1, 1), { bones: CASEMENTS, turn: [0, 9, 0], side: 'pair', from: 0.05, beats: 3 }] },
    ],
  },
  hurt: { // it is the window that takes it: it rocks on its sill the way the blow went and rights itself; whatever was struck of it billows or bangs, and the rest rattles; he is jolted in his chair, his head goes over, and he does not stop playing
    clip: 0.3, guard: 0, give: 0.5, pain: 0, looks: 0, knock: { far: 0.006, hz: 1.6, damp: 0.3, tilt: 13 },
    light: [{ at: /^curtain[LR]$/, share: 0.1 }, { at: /^(casement[LR]|shutter)$/, share: 0.4 }, { at: /^(head|coat|arm[LR]|chair|legs|viol)$/, share: 0.7 }], // (cloth on a rod, leaves on hinges: they go, and the wood hardly feels it; and he is in it on a chair)
    dent: { bones: CURTAINS, push: 0.52, girth: 0.5, reach: 0.14, speed: 2.2, hz: 2.6, damp: 0.24, out: 0.25 },
    own: [
      { at: /^frame$/, over: 1.2, does: [ // the wood itself: it jars from top to bottom, and everything on a hinge claps
        leans([-2, 2.6, 1.6], { along: true, beats: 5, hold: 0 }),
        ...rattle(26, 3, 0, 1),
        ...flap(4, 2, 0.05, 1),
        { bones: /^(neck|head)$/, turn: [9, 0, 6], beats: 1.5, from: 0.05 },
      ] },
      { at: /^casement[LR]$/, over: 1.4, does: [ // it is flung round on its hinges (rig.hinges), and hauls the window after it by that post; the rest of the ironwork rattles to it
        leans([0, 7, 0], { side: 'struck', to: 0.7, hold: 0.15 }),
        { bones: CASEMENTS, turn: [0, 16, 0], side: 'far', from: 0.1, beats: 2, hold: 0.1 },
        { bones: SHUTTER, turn: [0, 12, 0], side: 'own', from: 0.15, beats: 2, hold: 0.1 },
      ] },
      { at: /^shutter$/, over: 1.6, does: [
        bang(0.04, 0.42, 80),
        { bones: /^caseR$/, turn: [0, -22, 0], side: 'own', from: 0.1, beats: 2, hold: 0.1 },
        leans([0, 0, -2.4], { beats: 2, from: 0.14, to: 0.8 }), // (each time it bangs the whole thing feels it)
      ] },
      { at: /^curtain[LR]$/, over: 1.3, does: [ // it is driven in where it is struck, and bellies out into the room over whoever struck it; the other is sucked in with the draught of it
        ...thrown({ bones: CURTAINS, turn: [6, 0, -2], along: true, to: 0.3, hold: 0.3 }),
        { bones: CURTAINS, turn: [-7, 0, 3], along: true, from: 0.2, to: 0.74, hold: 0.25, late: 0.02 },
        { bones: CURTAINS, turn: [4, 0, 0], along: true, from: 0.62, hold: 0.1, late: 0.02 },
        { bones: CURTAINS, turn: [7, 0, 0], along: true, side: 'far', from: 0.16, to: 0.9, hold: 0.25, late: 0.03 },
      ] },
      { at: /^coat$/, over: 1.3, does: [ // he is driven back in his chair, his head thrown ahead of it, and comes down over the viol again
        ...thrown({ bones: /^(spine|chest)$/, turn: [-15, 7, 0], to: 0.52, hold: 0.45 }, { bones: /^(neck|head)$/, turn: [19, -4, 0], from: 0.02, to: 0.56, hold: 0.4 }),
        { bones: /^(spine|chest)$/, turn: [13, -3, 3], from: 0.42, hold: 0.25 },
        { bones: /^(neck|head)$/, turn: [-9, 0, 8], from: 0.48, hold: 0.25 },
      ] },
      { at: /^armR$/, over: 1.3, does: [ // the bow is beaten off the strings, out wide, and comes back on to them with a saw at the air
        ...thrown({ bones: /^armR$/, turn: [-6, -16, -42], side: 'own', to: 0.6, hold: 0.4 }, { bones: /^(spine|chest)$/, turn: [0, -9, -6], side: 'own', to: 0.66, hold: 0.4 }),
        { bones: /^foreR$/, turn: [0, 26, 0], side: 'own', beats: 2.5, from: 0.14, to: 0.9 },
        { bones: /^(neck|head)$/, turn: [4, 12, -6], side: 'own', from: 0.05, to: 0.85, hold: 0.4 },
      ] },
      { at: /^armL$/, over: 1.3, does: [ // the hand is struck down the neck of it, and he goes over after that on the other side
        ...thrown({ bones: /^armL$/, turn: [20, 0, 16], side: 'own', to: 0.66, hold: 0.45 }, { bones: /^(spine|chest)$/, turn: [6, 8, 10], side: 'own', to: 0.7, hold: 0.45 }, { bones: /^(neck|head)$/, turn: [7, 0, 12], side: 'own', from: 0.02, to: 0.76, hold: 0.45 }),
        { bones: /^foreL$/, turn: [-16, 0, 0], side: 'own', beats: 3, from: 0.2, to: 0.9 },
      ] },
      { at: /^head$/, over: 1.9, does: [ // it goes right over on his shoulder, and stays over; then it is rolled up again, a little at a time, by his playing
        ...thrown({ bones: /^(neck|head)$/, turn: [-9, -17, 32], hold: 0.55 }, { bones: /^(spine|chest)$/, turn: [-4, 0, 5], to: 0.5, hold: 0.35 }),
        { bones: /^(neck|head)$/, turn: [5, 0, 4], beats: 4, from: 0.3, to: 0.95 },
      ] },
      { at: /^(chair|legs)$/, over: 1.3, does: [ // the chair is kicked from under him on that side: he goes over with it, hung on his own viol, and is rocked up again
        ...thrown({ bones: /^seat$/, turn: [-3, 7, -15], to: 0.6, hold: 0.4 }, { bones: /^(spine|chest)$/, turn: [0, 0, 11], from: 0.03, to: 0.66, hold: 0.4 }),
        { bones: /^seat$/, turn: [0, 0, 5], beats: 1.5, from: 0.52 },
        { bones: /^(neck|head)$/, turn: [8, 0, -12], from: 0.05, to: 0.8, hold: 0.35 },
      ] },
      { at: /^viol$/, over: 1.3, does: [ // that, he bows himself over, as one does over a child
        ...thrown({ bones: /^(spine|chest)$/, turn: [17, 0, 4], to: 0.84, hold: 0.55 }, { bones: /^(neck|head)$/, turn: [13, 8, 6], to: 0.88, hold: 0.5 }),
        { bones: /^viol$/, turn: [0, 9, 10], beats: 2 },
      ] },
    ],
  },
  habits: [ // His head goes over on the viol; a casement swings; the shutter bangs; the curtains belly into the room.
    { every: [3, 6.5], over: 2.4, does: [{ bones: HEAD, turn: [6, -5, 12], hold: 0.5, late: 0.04 }] },
    { every: [3, 6.5], over: 1.9, does: [{ bones: CASEMENTS, turn: [0, 17, 0], beats: 1 }] },
    { every: [6, 12], over: 0.8, does: [{ bones: SHUTTER, turn: [0, 19, 0], side: 'own', beats: 2 }] },
    { every: [4, 8], over: 2, does: [{ bones: CURTAINS, turn: [-4, 0, 0], side: 'own', hold: 0.2, late: 0.04 }] },
  ],
};
