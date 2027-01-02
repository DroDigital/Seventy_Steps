/**
 * Something misshapen, thrown down a well and never fed: it cannot climb, it turns what face it has up to the light and works its limbs.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import type { Motion, MotionStroke } from '../motionTypes';

/** Its jaw, that only hangs as it waits, goes down as far as it was made to. */
const HOWLS = (when: Partial<MotionStroke> = {}): MotionStroke => ({ bones: /^maw$/, turn: [27, 0, 0], side: 'own', hold: 0.5, ...when });

export const MOTION: Motion = {
  rig: { hips: 'hulk', trunk: [], head: 'crown', limbs: /^(long[A-E]|hand[ABC]|stump)$/ },
  steps: null,
  place: { // it was thrown down a well: the brick round the mouth of that is not its own, and it comes round in it by its arms
    lies: /^root$/,
    grips: { hauls: 'hulk', knock: 'snd_hand', hands: [{ limb: ['handA', 'handB', 'handC'], gives: [38, 2] }, { limb: ['longA', 'longB', 'longC'], gives: [38, 4] }] },
  },
  gaze: { chest: 0, yaw: 52, up: 46, down: 14, hz: 0.8 },
  drive: { back: 0.02, down: 0.05, pitch: 6, twist: 0 },
  waves: [
    { bones: /^hulk$/, deg: 1.7, every: 5, late: 0 },
    { bones: /^(long[ABC]|hand[ABC]|stump)$/, deg: 3.4, every: 3.8, late: 0.2 },
    { bones: /^maw$/, deg: 3, every: 3.2, late: 0 },
  ],
  swells: [{ bones: /^(pith|hulk|crown)$/, much: 0.045, every: 3.4, late: 0.16 }],
  soft: [
    { bones: /^crown$/, hz: 1.9, damp: 0.42, share: 0.3, most: 10 },
    { bones: /^(long[BC]|hand[ABC])$/, hz: 2.6, damp: 0.36, share: 0.4, most: 14 },
  ],
  bends: [{ bones: /^long[DE]$/, most: 32 }], // (the end of the long arm hangs loose, but it is an arm, and no whip)
  aside: [ // it cannot go aside from anything. It is down in its hole at the sight of the blade, and then all of it is thrown up at the brick, both arms with it, and it falls back
    { bones: /^hulk$/, side: 'own', turn: [7, 0, 0], move: [0, -0.1, 0], to: 0.4, hold: 0.25 },
    { bones: /^crown$/, side: 'own', turn: [12, 0, 0], to: 0.42, hold: 0.3 },
    { bones: /^hulk$/, side: 'struck', turn: [-6, 0, -7], move: [0.05, 0.13, 0], from: 0.34, to: 0.8, hold: 0.12 },
    { bones: /^crown$/, side: 'struck', turn: [-16, 0, -8], from: 0.38, to: 0.86, hold: 0.2 },
    { bones: /^(longA|handA)$/, side: 'pair', turn: [-34, 0, 20], from: 0.32, to: 0.84, hold: 0.15 },
    { bones: /^hulk$/, side: 'own', turn: [5, 0, 0], move: [0, -0.045, 0], from: 0.76, hold: 0.2 },
  ],
  adds: {
    // Its jaw hangs, and it chews on nothing and slavers, as what was never fed does: so there is something for a howl and a bite to open.
    ...Object.fromEntries([['idle', 480], ['turn', 80]].map(([loop, round]) => [loop, [{ from: 0, to: round as number, round: true, does: [
      { bones: /^maw$/, side: 'own' as const, turn: [-22, 0, 0] as const },
      { bones: /^maw$/, side: 'own' as const, turn: [6, 0, 0] as const, beats: round === 480 ? 7 : 1 },
      { bones: /^maw$/, side: 'own' as const, turn: [0, 4, 0] as const, beats: round === 480 ? 5 : 1, from: 0.1, to: 1.1 },
    ] }]])),
    // Crouched, it shudders and turns its head about after what it has heard, and its fingers go along the brick.
    arrive: [
      { from: 10, to: 66, does: [
        { bones: /^hulk$/, side: 'own', turn: [2, 1.6, 2.4], beats: 9, hold: 0.5 },
        { bones: /^crown$/, side: 'own', turn: [0, 17, 6], beats: 1, hold: 0.3 },
        { bones: /^long[AB]$/, side: 'own', turn: [-7, 10, 0], beats: 2, late: 0.06, hold: 0.4 },
        { bones: /^(handA|stump)$/, side: 'own', turn: [-9, -7, 0], beats: 1.5, from: 0.15 },
      ] },
      { from: 2, to: 74, does: [{ bones: /^crown$/, side: 'own', turn: [34, 0, 0], hold: 0.6 }, { bones: /^hulk$/, side: 'own', turn: [5, 0, 0], move: [0, -0.07, 0], hold: 0.6 }] }, // (its face is down in the dark till then: it has not yet been looked for)
    ],
    // It knows that it is dying, and throws itself at the light, and the arms with it each time.
    phase: [30, 58, 112].map((from, k) => ({ from, to: from + 24, does: [
      { bones: /^(longA|handA)$/, side: k % 2 ? 'pair' : 'own', turn: [-38, 0, 16], hold: 0.2 },
      { bones: /^(longB|handB)$/, side: 'pair', turn: [16, 0, 8], from: 0.12, hold: 0.1 },
      { bones: /^hulk$/, side: 'own', turn: [0, 0, k % 2 ? 7 : -7], hold: 0.2 },
    ] })),
    // It was thrown down a well, and there it goes: an arm flung up at the light, and then the strength goes out of both, and it slides back down the shaft till its chin has hold of the brick, a hand still hooked over that on either side.
    death: [
      { from: 0, to: 30, does: [
        { bones: /^(longA|handA)$/, side: 'pair', turn: [-46, 0, 18], hold: 0.25 },
        { bones: /^longB$/, side: 'own', turn: [14, 0, 0], from: 0.1, hold: 0.2 },
      ] },
      { from: 22, to: 320, does: [
        { bones: /^hulk$/, side: 'own', turn: [9, 0, 7], move: [0.03, -0.3, 0.05], hold: 0.72 },
        { bones: /^crown$/, side: 'own', turn: [-14, 9, 20], from: 0.05, hold: 0.7 },
        { bones: /^maw$/, side: 'own', turn: [-9, 0, 0], from: 0.06, hold: 0.7 },
      ] },
      { from: 40, to: 80, does: [{ bones: /^(hulk|crown)$/, side: 'own', turn: [2.4, 0, 1.6], beats: 1.5, hold: 0.1, to: 0.8 }] },
    ],
    // The arm coiled back, it strains and quakes on the other one; when it has reached, and fallen short, it sags and pants.
    pit_reach: [
      { from: 6, to: 34, does: [
        { bones: /^hulk$/, side: 'own', turn: [1.5, 2, 3], beats: 4, hold: 0.4 },
        { bones: /^crown$/, side: 'own', turn: [-6, 8, 6], from: 0.1, hold: 0.3 },
        { bones: /^long[BC]$/, side: 'own', turn: [-6, 8, 0], beats: 1.5, late: 0.06 },
        { bones: /^handA$/, side: 'own', turn: [7, 0, 6], hold: 0.4 },
        { bones: /^longC$/, side: 'own', turn: [0, -70, 0], to: 0.92, hold: 0.45 },
      ] },
      { from: 44, to: 82, does: [
        { bones: /^hulk$/, side: 'own', turn: [4, 0, 3], move: [0, -0.02, 0], hold: 0.2 },
        { bones: /^crown$/, side: 'own', turn: [7, -8, -6], beats: 1.5, from: 0.1 },
        { bones: /^maw$/, side: 'own', turn: [11, 0, 0], beats: 2.5, from: 0.15 },
        { bones: /^long[AB]$/, side: 'own', turn: [-7, -6, 0], beats: 1.5, from: 0.2, late: 0.08 },
      ] },
    ],
    // Its arms thrown out for nothing, it drags the long one home over the brick.
    pit_thrash: [
      { from: 44, to: 70, does: [
        { bones: /^hulk$/, side: 'own', turn: [3, 5, 4], hold: 0.2 },
        { bones: /^crown$/, side: 'own', turn: [6, 10, -5], beats: 1.5, from: 0.05 },
        { bones: /^maw$/, side: 'own', turn: [11, 0, 0], beats: 2, from: 0.15 },
        { bones: /^hand[AB]$/, side: 'own', turn: [-8, 5, 0], beats: 1.5, from: 0.1, late: 0.08 },
      ] },
    ],
    // It leaps, feebly, at the light as it whines, and falls back.
    speak: [
      { from: 0, to: 72, does: [HOWLS({ hold: 0.75 })] },
      { from: 2, to: 40, does: [
        { bones: /^hulk$/, side: 'own', turn: [-4, 0, 0], move: [0, 0.055, 0.01], hold: 0.1 },
        { bones: /^crown$/, side: 'own', turn: [-9, 0, 4], from: 0.08, hold: 0.25 },
        { bones: /^(longA|handA)$/, side: 'pair', turn: [-10, 0, 8], from: 0.1, hold: 0.2 },
      ] },
      { from: 34, to: 72, does: [
        { bones: /^hulk$/, side: 'own', turn: [5, 0, 2], move: [0, -0.035, 0], hold: 0.15 },
        { bones: /^crown$/, side: 'own', turn: [4, 6, -4], beats: 2, hold: 0.3 },
      ] },
    ],
  },
  hurt: { // never fed, and it knows nothing but to cringe: all of it sinks down on itself, what was hurt is snatched in, and what face it has goes to the place, and up to you, and opens
    guard: 0, give: 1.7, pain: 1.25, looks: 0.6, draws: 0.15, knock: { far: 0.034, hz: 1.5, damp: 0.5, tilt: 4, drop: 0.055 },
    dent: { bones: /^(pith|hulk|crown)$/, push: 0.024, girth: 0.1, reach: 0.3, speed: 1.8, hz: 2, damp: 0.2, over: true },
    shy: [{ bones: /^(long[A-C]|hand[ABC]|stump)$/, deg: 12, reach: 0.6 }],
    own: [
      { at: /^trunk$/, over: 1.2, does: [ // all of it is down in its hole round the place, both arms snatched in over that
        { bones: /^hulk$/, turn: [9, 0, 0], side: 'own', along: true, move: [0, -0.11, 0], to: 0.8, hold: 0.35 },
        { bones: /^(longA|handA)$/, turn: [-34, 0, 14], side: 'pair', to: 0.7, hold: 0.25 },
        { bones: /^(longB|handB)$/, turn: [-16, -26, 0], side: 'pair', from: 0.05, to: 0.8, hold: 0.25 },
        { bones: /^crown$/, turn: [14, 0, 0], side: 'own', to: 0.55, hold: 0.35 },
        { bones: /^crown$/, turn: [-16, 0, 0], side: 'own', from: 0.5 },
        HOWLS({ from: 0.06, to: 0.95 }),
      ] },
      { at: /^teeth$/, over: 1.2, does: [ // its mouth is shut on it; both arms come up before it; and then it is opened at you as far as it goes
        { bones: /^(longA|handA)$/, turn: [-40, -8, 10], side: 'pair', from: 0.02, to: 0.9, hold: 0.4 },
        { bones: /^(longB|handB)$/, turn: [-16, -30, 0], side: 'pair', from: 0.05, to: 0.95, hold: 0.4 },
        { bones: /^crown$/, turn: [-15, 12, 10], along: true, to: 0.5, hold: 0.35 },
        { bones: /^hulk$/, turn: [-6, 0, 0], side: 'own', along: true, to: 0.6, hold: 0.35 },
        { bones: /^maw$/, turn: [-9, 0, 0], side: 'own', to: 0.42, hold: 0.5 },
        HOWLS({ from: 0.4, to: 1 }),
      ] },
      { at: /^limbLong$/, over: 1.3, does: [ // the long arm is flung up off the brick and hangs there shaking from the elbow, and it lies over away from that against its wall
        { bones: /^longA$/, turn: [-44, 0, 20], side: 'own', to: 0.8, hold: 0.4 },
        { bones: /^longB$/, turn: [-12, -26, 0], side: 'own', from: 0.02, to: 0.84, hold: 0.4 },
        { bones: /^longC$/, turn: [20, 0, 24], side: 'own', beats: 3, from: 0.12, to: 0.86 },
        { bones: /^hulk$/, turn: [2, 8, 11], side: 'own', move: [-0.05, -0.02, 0], to: 0.85, hold: 0.4 },
        { bones: /^crown$/, turn: [4, 24, -10], side: 'own', from: 0.04, to: 0.7, hold: 0.45 },
        { bones: /^crown$/, turn: [-13, 0, 0], side: 'own', from: 0.6 },
        HOWLS({ from: 0.05, to: 0.9 }),
      ] },
      { at: /^limbHand$/, over: 1.2, does: [ // that one it takes up to its mouth, and mumbles at it
        { bones: /^handA$/, turn: [-40, 30, -16], side: 'own', to: 0.88, hold: 0.45 },
        { bones: /^hand[BC]$/, turn: [-18, 44, 0], side: 'own', from: 0.02, to: 0.92, hold: 0.45, late: 0.03 },
        { bones: /^hulk$/, turn: [6, -8, 7], side: 'own', to: 0.85, hold: 0.4 },
        { bones: /^crown$/, turn: [16, -22, 8], side: 'own', from: 0.05, to: 0.8, hold: 0.45 },
        { bones: /^crown$/, turn: [-13, 0, 0], side: 'own', from: 0.7 },
        { bones: /^maw$/, turn: [10, 0, 0], side: 'own', beats: 4, from: 0.15, to: 0.8 },
      ] },
      { at: /^limbStump$/, over: 1.2, does: [ // what there is of it goes down and in, and all of it after that: it is gone into the pit to the eyes, and the long arm comes round over the hole to cover it
        { bones: /^stump$/, turn: [34, 0, 14], side: 'own', to: 0.8, hold: 0.4 },
        { bones: /^stump$/, turn: [0, 0, 16], side: 'own', beats: 4, from: 0.3 },
        { bones: /^hulk$/, turn: [15, 0, 4], side: 'own', move: [0, -0.2, -0.02], to: 0.9, hold: 0.42 },
        { bones: /^longA$/, turn: [-30, -30, 6], side: 'own', from: 0.04, hold: 0.42 },
        { bones: /^long[BC]$/, turn: [-6, -36, 0], side: 'own', from: 0.06, hold: 0.42, late: 0.03 },
        { bones: /^crown$/, turn: [20, 0, 6], side: 'own', from: 0.03, to: 0.7, hold: 0.45 },
        { bones: /^crown$/, turn: [-16, 0, 0], side: 'own', from: 0.62 },
        HOWLS({ from: 0.5, to: 1 }),
      ] },
    ],
  },
  habits: [ // It turns its mouth up to the light and claws at the wall; it shudders; it drags itself round where it lies; it leaps, clumsily, up and down in its shaft.
    { every: [2.5, 5.5], over: 1.8, does: [{ bones: /^crown$/, turn: [-13, 0, 0], hold: 0.4 }, HOWLS({ from: 0.1, to: 0.9, hold: 0.2 }), { bones: /^long[AB]$/, turn: [-13, 0, 0], side: 'own', beats: 1, late: 0.08 }, { bones: /^hand[AB]$/, turn: [-17, 0, 0], side: 'own', beats: 1.5, late: 0.08 }] },
    { every: [4, 8], over: 0.9, does: [{ bones: /^(hulk|crown)$/, turn: [0, 3, 4], beats: 5 }] },
    { every: [6, 11], over: 2.4, does: [{ bones: /^hulk$/, turn: [3, 10, 6], beats: 1 }, { bones: /^stump$/, turn: [-14, 0, 0], beats: 2 }] },
    { every: [6, 11], over: 1.9, does: [
      { bones: /^hulk$/, side: 'own', turn: [-3, 0, 3], move: [0, 0.05, 0], to: 0.4, hold: 0.05 },
      { bones: /^hulk$/, side: 'own', turn: [-4, 0, -4], move: [0, 0.065, 0], from: 0.36, to: 0.76, hold: 0.05 },
      { bones: /^hulk$/, side: 'own', turn: [5, 0, 0], move: [0, -0.025, 0], from: 0.7, hold: 0.2 },
      { bones: /^crown$/, side: 'own', turn: [-9, 0, 0], from: 0.04, to: 0.8, hold: 0.4 },
      { bones: /^(longA|handA)$/, side: 'pair', turn: [-9, 0, 8], from: 0.05, to: 0.42, hold: 0.1 },
      { bones: /^(longA|handA)$/, side: 'pair', turn: [-11, 0, 10], from: 0.41, to: 0.8, hold: 0.1 },
    ] },
  ],
};
