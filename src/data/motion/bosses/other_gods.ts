/**
 * "To which detestable pounding and piping dance slowly, awkwardly, and absurdly the gigantic ultimate gods, the blind, voiceless,
 * tenebrous, mindless Other Gods" (The Dream-Quest of Unknown Kadath): the weight over one foot, the trunk a beat late, the four arms
 * last of all, and none of them with another. It sees nothing and it minds nothing: whatever is done to it only puts it out of step.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { GIANT } from '../motionKinds';
import { legs } from '../motionRigs';
import type { Motion, MotionStroke } from '../motionTypes';

type Turn = MotionStroke['turn'];

/** The sack of it, that quakes. */
const SACK = /^(belly|rump|flank[LR]|back)$/;
const FEELERS = /^feel\d+_\d$/;

/** The upper of its trunk swung over (`t3` to `t5`), the snout a beat after it. */
const trunk = ([x, y, z]: Turn, more: Partial<MotionStroke> = {}): readonly MotionStroke[] => [
  { ...more, bones: /^t[345]$/, turn: [x / 3, y / 3, z / 3], late: 0.05 },
  { ...more, bones: /^(snout|tip)$/, turn: [x / 4, y / 5, z / 5], from: (more.from ?? 0) + 0.12, late: 0.05 },
];

/** Its head goes round once, a whole ring of it: ahead and back, and a quarter behind that from side to side. */
const round = (deg: number, more: Partial<MotionStroke> = {}): readonly MotionStroke[] => {
  const { from = 0, to = 1 } = more;
  const quarter = 0.2 * (to - from);
  return [
    ...trunk([0, 0.5 * deg, deg], { ...more, beats: 1, to: to - quarter }),
    ...trunk([deg, 0, 0], { ...more, beats: 1, from: from + quarter }),
  ];
};

/** An arm of it, from the shoulder (`up`: so many degrees out and up by its first joints) to the paw, that comes after it. Of the `far` side what is up is less than nought. `which`: `L`, `RR`... */
const arm = (which: string, up: Turn, paw: Turn, more: Partial<MotionStroke> = {}): readonly MotionStroke[] => {
  const { from = 0, to = 1 } = more;
  const some = 0.07 * (to - from);
  return [
    { ...more, bones: new RegExp(`^arm(${which})_[0-2]$`), turn: [up[0] / 3, up[1] / 3, up[2] / 3], late: 0.02 },
    { ...more, bones: new RegExp(`^arm(${which})_[3-5]$`), turn: [paw[0] / 4, paw[1] / 4, paw[2] / 4], late: 0.03, from: from + some, to: to + some },
    { ...more, bones: new RegExp(`^(paw|pad)(${which})$`), turn: [paw[0] / 4, paw[1] / 4, paw[2] / 4], late: 0.03, from: from + 2 * some, to: to + 2 * some },
  ];
};

/** All that quakes of it, once it has been shaken. */
const quakes = (deg: number, more: Partial<MotionStroke> = {}): readonly MotionStroke[] => [
  { bones: /^(belly|rump)$/, turn: [deg, 0, 0], side: 'own', beats: 2.5, ...more },
  { bones: /^flank[LR]$/, turn: [0, 0, deg], side: 'pair', beats: 2.5, ...more, from: (more.from ?? 0) + 0.05 },
  { bones: /^(belly|rump|flank[LR])$/, turn: [0, 0, 0], size: [0.018 * deg, -0.015 * deg, 0.018 * deg], side: 'own', beats: 2.5, ...more }, // (it spreads as it comes down, and is drawn long again)
];

export const MOTION: Motion = {
  ...GIANT,
  lies: /^feel\d/,
  rig: { hips: 'hips', trunk: ['t1', 't2', 't3', 't4'], head: 't5', legs: legs('sole*', 'thigh*', 'foot*'), hands: legs('paw*', 'arm*_0', 'paw*', 'arm*_3'), limbs: /^(arm(R|L|RR|LL)_\d|(paw|pad)(R|L|RR|LL))$/ },
  steps: { turn: { hips: 0.45, chest: 0.12, feet: 0.5 }, stride: [0.75, 1.3], lift: 0.09, quick: 1.15 },
  carriage: { hips: 6, chest: 5, list: 4, sway: 0.014, bob: 0.012, arms: 0, elbow: 0 },
  breath: null,
  shift: null,
  gaze: null, // (blind)
  late: null,
  slips: 1.35,
  swells: [{ bones: SACK, much: 0.045, every: 3.6, late: 0.14 }],
  soft: [
    { bones: /^(belly|rump|flank[LR])$/, hz: 2.6, damp: 0.16, share: 0.55, most: 15 }, // (a sack: it comes down after every step, and goes on when that is over)
    { bones: /^t5$/, hz: 1.8, damp: 0.36, share: 0.35, most: 12 },
    { bones: /^arm(R|L|RR|LL)_[2-7]$/, hz: 2, damp: 0.34, share: 0.25, most: 9 },
    { bones: /^(snout|tip|feel\d+_\d)$/, hz: 3, damp: 0.34, share: 0.4, most: 14 },
  ],
  adds: {
    arrive: [
      { from: 96, to: 212, does: [ // on the one foot, and that not long enough: one arm after another goes up to help, and stays there, and not one of them does
        ...arm('L', [0, 0, 74], [0, 0, -50], { side: 'own', to: 0.86, hold: 0.45 }),
        ...arm('LL', [0, 0, 56], [0, 0, 30], { side: 'own', from: 0.2, to: 0.95, hold: 0.4 }),
        ...arm('RR', [0, 0, -52], [0, 0, 30], { side: 'own', from: 0.34, hold: 0.35 }),
        ...trunk([0, 10, 16], { side: 'own', beats: 1.5, from: 0.1 }),
      ] },
      { from: 226, to: 330, does: round(30, { side: 'own' }) }, // the foot is down, late, and the head comes round after it later still
      { from: 326, to: 400, does: quakes(9, { beats: 3 }) },
    ],
    stagger: [{ from: 1, to: 34, does: [...trunk([0, -16, 40], { hold: 0.15, side: 'own' }), ...quakes(12, { beats: 2 })] }],
    phase: [
      { from: 26, to: 104, does: [ // "The dance stops on a lifted foot": the head of it goes round once more when all the rest has stopped, and what shakes shakes itself out
        ...round(26, { side: 'own', to: 0.72 }),
        ...quakes(8, { to: 0.5 }),
        { bones: FEELERS, turn: [-12, 0, 0], side: 'own', beats: 2, late: 0.05, to: 0.8 },
      ] },
      { from: 114, to: 156, does: quakes(10, { beats: 3 }) }, // (they have all stamped)
    ],
    othergods_smite_2: [{ from: 46, to: 82, does: [...quakes(10, { to: 0.8 }), ...trunk([0, 20, 42], { side: 'own', beats: 1, from: 0.1 })] }], // (over the paw it leans on it wags, once, to the one side and the other)
    othergods_fall: [{ from: 152, to: 214, does: [ // sat down on its rump, and up again as if that were a step like another: an arm is still in the air when the rest stands
      ...quakes(13, { to: 0.7, beats: 3 }),
      ...arm('R', [0, 0, -60], [0, 0, 44], { side: 'own', from: 0.12, hold: 0.45 }),
      ...trunk([0, -10, 18], { side: 'own', beats: 1, from: 0.3 }),
    ] }],
    othergods_scream: [{ from: 24, to: 96, loose: true, does: [ // it is not they who scream: the four arms go to and fro over it as weed does, each in its own time, and all through it
      ...arm('R', [0, 0, -14], [-16, 0, -20], { side: 'own', beats: 1.5 }),
      ...arm('L', [0, 0, -16], [-16, 0, -22], { side: 'own', beats: 1.5, from: 0.08 }),
      ...arm('RR', [0, 0, 14], [0, 0, 22], { side: 'own', beats: 1, from: 0.04 }),
      ...arm('LL', [0, 0, 14], [0, 0, 22], { side: 'own', beats: 1, from: 0.12 }),
      { bones: FEELERS, turn: [-10, 0, 6], side: 'own', beats: 3, late: 0.04 },
      { bones: SACK, turn: [0, 0, 0], size: [0.05, -0.03, 0.05], side: 'own', beats: 4, late: 0.02 },
    ] }, { from: 60, to: 104, does: trunk([0, 14, 16], { side: 'own', beats: 1 }) }],
    othergods_eclipse: [{ from: 64, to: 99, does: [...quakes(10), ...arm('R|L', [0, 0, 12], [0, 0, 20], { side: 'pair' }), ...trunk([0, 12, 10], { side: 'own', from: 0.1 })] }],
    othergods_tremor: [{ from: 51, to: 62, does: quakes(9, { beats: 1.5 }) }],
    othergods_tremor_2: [{ from: 44, to: 85, does: [...quakes(9), ...round(16, { side: 'own', from: 0.1 })] }], // (the head goes round once more)
    othergods_spokes: [{ from: 54, to: 90, does: [...quakes(9), ...trunk([-8, 0, 16], { side: 'own' })] }],
    death: [
      { from: 98, to: 138, does: [ // it lies on its back, and has not noticed: the feet go on with the dance over it
        ...quakes(12, { beats: 2.5 }),
        { bones: /^thighL$/, turn: [28, 0, 0], side: 'own', beats: 1.5 },
        { bones: /^thighR$/, turn: [-28, 0, 0], side: 'own', beats: 1.5, from: 0.04 },
        { bones: /^foot[LR]$/, turn: [0, 0, 16], side: 'pair', beats: 1, from: 0.12 },
      ] },
      { from: 116, to: 236, does: [ // and then the sack of it runs over to the one side and takes the rest along, the legs falling after one another
        { bones: /^hips$/, turn: [0, 0, 24], move: [0, -0.1, 0], side: 'own', hold: 0.6 },
        { bones: /^thighL$/, turn: [0, 0, 18], side: 'own', from: 0.04, hold: 0.55 },
        { bones: /^thighR$/, turn: [0, 0, 30], side: 'own', from: 0.1, hold: 0.55 },
        ...trunk([0, 0, 24], { side: 'own', from: 0.08, hold: 0.55 }),
      ] },
    ],
  },
  hurt: { // a blow puts them out of step, and that is all it is to them: the sack of it quakes, the trunk goes the wrong way, the arms do what was done to one of them, and the foot is late
    guard: 0, give: 1.9, back: 0.8, damp: 0.6, pain: 1.4, looks: 0, clip: 0.7, draws: 0.8, knock: { far: 0.05, hz: 0.9, damp: 0.33, tilt: 8 },
    dent: { bones: SACK, push: 0.045, girth: 0.14, reach: 0.25, speed: 1.4, hz: 1.9, damp: 0.18, over: true },
    shy: [{ bones: FEELERS, deg: 16, reach: 0.22 }],
    own: [
      { at: /^body$/, over: 1, does: [ // it is a sack that was struck: it is set back on its rump, and the top of it comes down over the place a beat late, the two arms before it swinging in after that
        { bones: /^hips$/, turn: [-7, 0, 0], side: 'own', along: true, move: [0, -0.02, -0.035], to: 0.7, hold: 0.25 },
        ...trunk([44, 0, 0], { side: 'own', along: true, from: 0.1, hold: 0.25 }),
        ...arm('R|L', [-10, -30, 0], [-14, -24, 0], { side: 'pair', from: 0.16 }),
        ...arm('RR|LL', [0, 0, 30], [0, 0, 22], { side: 'pair', to: 0.8, hold: 0.3 }), // (and the two behind it are thrown out, or it would sit on them)
        ...quakes(13, { from: 0.05 }),
      ] },
      { at: /^chest$/, over: 1, does: [ // it is stood up straight by it: the trunk flies back, the snout up after it, and all four arms go up, their paws hanging
        ...trunk([-44, 0, 6], { along: true, to: 0.6, hold: 0.15 }),
        ...arm('R|L', [0, 0, 62], [0, 0, -30], { side: 'pair', from: 0.03, to: 0.8, hold: 0.2 }),
        ...arm('RR|LL', [0, 0, 44], [0, 0, -10], { side: 'pair', from: 0.1, to: 0.9, hold: 0.2 }),
        ...quakes(9, { from: 0.1 }),
        ...trunk([24, 0, 0], { along: true, from: 0.56, to: 1.05 }), // and nods over again further than it stood
      ] },
      { at: /^trunk$/, not: /^(body|chest)$/, over: 1.25, does: [ // struck in the neck it goes round, all the way
        ...round(44),
        { bones: FEELERS, turn: [-18, 0, 0], side: 'own', beats: 2.5, late: 0.05 },
        ...arm('RR|LL', [0, 16, 14], [0, 0, 20], { side: 'pair', from: 0.2 }),
      ] },
      { at: /^snout$/, over: 1.15, does: [ // "slimy snouts": rolled in under it, to the tip, and let out again little by little, feeling to this side and to that
        { bones: /^(snout|tip)$/, turn: [40, 0, 0], side: 'own', to: 0.72, hold: 0.4, late: 0.04 },
        { bones: /^t[345]$/, turn: [-7, -6, 5], to: 0.75, hold: 0.3 },
        { bones: /^(snout|tip)$/, turn: [-12, 16, 0], beats: 1.5, from: 0.6, to: 1.05 },
        { bones: FEELERS, turn: [-22, 0, 0], side: 'own', to: 0.6, hold: 0.4, late: 0.04 },
      ] },
      { at: /^leg[LR]$/, over: 1.1, does: [ // the weight comes down where it was not to: the trunk falls over on that side, and the arms of the other go up for its balance
        { bones: /^hips$/, turn: [5, 0, -12], move: [0.045, -0.1, 0.01], from: 0.02, to: 0.72, hold: 0.33 }, // (that knee is gone from under it, and the whole sack sits down over it)
        ...trunk([10, 0, -34], { from: 0.03, hold: 0.3 }),
        { bones: /^t[12]$/, turn: [3, 0, -6], hold: 0.3 },
        ...arm('R|L|RR|LL', [0, 0, -74], [0, 0, 34], { side: 'far', from: 0.08, hold: 0.3 }),
        ...quakes(8, { from: 0.1 }),
      ] },
      { at: /^foot[LR]$/, over: 1.2, does: [ // the foot is taken up out of its time, and it leans the other way as long as it is up, all four arms out
        { bones: /^hips$/, turn: [0, 0, 11], move: [-0.075, 0.02, 0], to: 0.85, hold: 0.4 },
        ...trunk([-6, 0, 30], { hold: 0.35 }),
        { bones: /^t[12]$/, turn: [0, 0, 5], hold: 0.35 },
        ...arm('R|L', [0, 0, 48], [0, 0, -52], { side: 'pair', from: 0.05, hold: 0.4 }),
        ...arm('RR|LL', [0, 0, 34], [0, 0, -40], { side: 'pair', from: 0.12, hold: 0.4 }),
      ] },
      { at: /^arm[LR]$/, over: 1.2, does: [ // and one arm that was struck is what all of them do then, the other one of its pair first and the hindmost last
        { bones: /^arm(R|L)_[0-2]$/, turn: [-15, -4, 14], to: 0.75, hold: 0.35, late: 0.02 }, // (the struck one is held up before the belly, and curls in on itself there)
        { bones: /^arm(R|L)_[3-5]$/, turn: [-24, 0, -14], to: 0.75, hold: 0.3, late: 0.03 },
        ...arm('R|L', [0, 0, -66], [0, 0, 20], { side: 'far', from: 0.18, to: 0.78, hold: 0.1 }),
        ...arm('RR|LL', [0, 0, 56], [0, 0, -10], { side: 'struck', from: 0.32, to: 0.92, hold: 0.1 }),
        ...arm('RR|LL', [0, 0, -56], [0, 0, 10], { side: 'far', from: 0.44, to: 1.04, hold: 0.1 }),
        ...trunk([0, -10, 16], { to: 0.8 }),
      ] },
      { at: /^arm(LL|RR)$/, over: 1.1, does: [ // struck in a hind arm it is swung round after that, the trunk over the far shoulder
        { bones: /^t[12]$/, turn: [0, 7, 0], hold: 0.2 },
        ...trunk([0, 34, 26], { from: 0.05, hold: 0.2 }),
        { bones: /^arm(RR|LL)_[3-5]$/, turn: [0, 10, -20], to: 0.7, late: 0.03 },
        ...arm('R|L', [0, 34, 0], [0, 24, 0], { side: 'own', from: 0.12 }),
      ] },
      { at: /^paw(RR|LL)$/, over: 1.35, does: [ // a hind paw goes up behind it and is forgotten there, and the head comes round for it by the other side
        ...arm('RR|LL', [0, 0, 78], [0, 0, -95], { to: 0.95, hold: 0.45 }), // (rolled in from its end, and hanging)
        { bones: /^(arm(RR|LL)_[2-5]|(paw|pad)(RR|LL))$/, turn: [0, 0, 11], beats: 3, from: 0.16, to: 0.9, late: 0.04 },
        { bones: /^t[12]$/, turn: [0, -5, 0], from: 0.08, hold: 0.3 },
        ...trunk([8, -40, -10], { from: 0.1, hold: 0.3 }),
      ] },
      { at: /^paw[LR]$/, over: 0.95, does: [ // a paw is shaken, as if what is done to it were stuck to it
        { bones: /^arm(R|L|RR|LL)_[1-3]$/, turn: [-6, 0, 12], to: 0.95, hold: 0.45 },
        { bones: /^(arm(R|L|RR|LL)_[45]|(paw|pad)(R|L|RR|LL))$/, turn: [0, 14, 20], beats: 3, from: 0.12, late: 0.03 },
        ...trunk([14, 0, -10], { from: 0.1, hold: 0.4 }),
      ] },
    ],
  },
  habits: [ // It never stops dancing, and is no better at it
    { every: [1.4, 3.6], over: 2.6, does: round(27) }, // the head goes round once, to pipes that are not its own
    { every: [1.6, 4], over: 2.7, does: [ // an arm goes up for no reason, stays up too long, and falls; and one behind it after that
      ...arm('R|L', [-10, 0, 76], [-10, 0, -62], { to: 0.8, hold: 0.42 }),
      ...arm('RR|LL', [0, 0, -56], [0, 0, 52], { side: 'far', from: 0.25, hold: 0.35 }),
      ...trunk([0, 0, 12], { from: 0.1 }),
    ] },
    { every: [1.2, 3.6], over: 2.4, does: [ // the weight is put over the one foot, and the two arms before it are swung over to the other
      { bones: /^t[12]$/, turn: [0, 0, 5], move: [-0.022, -0.008, 0], beats: 1 },
      ...trunk([0, 0, -22], { beats: 1, from: 0.05 }),
      { bones: /^arm(R|L)_[0-2]$/, turn: [0, 14, 0], beats: 1, from: 0.12, late: 0.02 },
      { bones: /^(arm(R|L)_[3-5]|(paw|pad)(R|L))$/, turn: [0, 9, 5], beats: 1, from: 0.18, late: 0.03 },
    ] },
    { every: [2.4, 5], over: 1.9, does: [ // "sightless feelers" and "slimy snouts": it puts its snout up and feels about it
      { bones: /^(snout|tip)$/, turn: [-24, 0, 0], side: 'own', hold: 0.5, late: 0.06 },
      { bones: /^(snout|tip)$/, turn: [0, 14, 0], beats: 1.5, late: 0.06 },
      { bones: FEELERS, turn: [-14, 0, 0], side: 'own', beats: 2, late: 0.05 },
    ] },
  ],
};
