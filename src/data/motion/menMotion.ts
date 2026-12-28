/**
 * How the men and women among the great adversaries carry themselves, and all that are made like them (docs/BOSS_MOTION.md): the wizards
 * and the witch, the dead who walk, the giants on two legs. Data only, by the name of their model. What the tales say of how each one
 * stands and goes is kept (their sheets, docs/creature_models/), stillness and want of breath above all: those are on purpose here, and
 * say why.
 */

import type { Motion } from './motionTypes';
import { cries, FINGERS, GIANT, MAN, MAN_SOFT } from './motionKinds';
import { arms, legs, man } from './motionRigs';

export const MEN_MOTION: Readonly<Record<string, Motion>> = {
  // Bent and heavy, a slow deep breath heaving in his chest; he rolls over each foot with the shoulders after it. The book is in his left hand, and then under that arm.
  wilbur_whateley: {
    ...MAN,
    rig: { ...man([0.2, 0.75]), limbs: /^(feeler|lesser|trunk)\d/ },
    carriage: { hips: 7, chest: 8.5, list: 6, sway: 0.021, bob: 0.014, arms: 15, elbow: 10 },
    breath: { every: 4, chest: 4.2, shoulders: 4.2, belly: 1.4, winded: 1.1 },
    shift: { every: [3, 6], over: 1.5, far: 0.03, list: 4.6, turn: 3.8 },
    gaze: { chest: 0.2, yaw: 50, up: 26, down: 42, hz: 1.3 },
    lean: { start: 0.4, pace: 4.5, most: 10 },
    trembles: /^(feeler|lesser)/, // (the score of long tentacles that "protruded limply" from him writhe slowly: they do not shiver)
    hurt: { // heavy of bone, he gives little and slowly; he bellows, shakes his head as a bull does, and the book comes down over his belly, where what hangs there shrinks
      give: 0.95, pain: 1.2, slow: 1.2, looks: 0.6, draws: 0.8,
      shy: [{ bones: /^(feeler|lesser|trunk)\d/, deg: 9, reach: 0.22 }],
      own: [
        cries(16, 0.9),
        { at: /^head$/, over: 1.1, does: [{ bones: /^(neck|head)$/, turn: [0, 13, 5], beats: 1.5, from: 0.2, late: 0.06 }] },
        { at: /^(hips|feelers|trunk)$/, not: /^chest$/, over: 1, does: [{ bones: /^foreL$/, turn: [-16, -14, 0], side: 'own' }] },
      ],
    },
  },
  // Bent double, a shallow old breath, claws that never rest; short steps under a trunk that rocks over them. She looks up at you from under her brows.
  keziah_mason: {
    ...MAN,
    rig: man([0.3, 0.2]),
    steps: { turn: { hips: 0.5, chest: 0.16, feet: 0.6 }, stride: [0.72, 1.3], lift: 0.055, quick: 0.85 },
    carriage: { hips: 6, chest: 6, list: 5.5, sway: 0.018, bob: 0.011, arms: 10, elbow: 6 },
    breath: { every: 3.2, chest: 2.6, shoulders: 4, winded: 1 },
    shift: { every: [2.6, 5.5], over: 1.1, far: 0.027, list: 4, turn: 3.6 },
    gaze: { chest: 0.14, yaw: 56, up: 44, down: 18, hz: 1.7 },
    hurt: { // old and light: a blow goes far with her. She curls up over it screeching, the bowl hugged to her and the knife flung up between you
      give: 1.15, back: 1.1, looks: 0.5, knock: { far: 0.045, hz: 2, damp: 0.9 },
      own: [
        cries(17, 0.8),
        { not: /^arm$/, over: 0.95, does: [{ bones: /^armR$/, turn: [-26, 0, 0], side: 'own' }, { bones: /^foreR$/, turn: [-30, 0, 0], side: 'own', from: 0.05 }] },
        { at: /^(trunk|head)$/, over: 1, does: [{ bones: /^armL$/, turn: [-6, -12, -5], side: 'own' }, { bones: /^foreL$/, turn: [-16, -16, 0], side: 'own' }] },
      ],
    },
  },
  // "Still as no living man is": nothing moves in him but the regard he turns on you, and that slowly.
  black_man: {
    ...MAN,
    rig: man([0.5, 0.5]),
    carriage: { hips: 5, chest: 4, list: 2.6, sway: 0.01, bob: 0.009, arms: 12, elbow: 6 },
    breath: null,
    shift: null,
    gaze: { chest: 0.06, yaw: 62, up: 40, down: 34, hz: 0.5, keep: 0 },
    lean: { start: 0.24, pace: 2.4, most: 6 },
    still: { share: 0, why: 'he stands as no living man does: only the regard he turns on you moves' },
    hurt: { // the flesh of him gives to a blade and he does not: no cry, no hand to the place. His face comes round to where he was struck, in his own time, and then back to you
      give: 1.15, back: 0.5, damp: 1.6, pain: 0, looks: 1, dwells: 1.1, slow: 1.3, clip: 0.55, knock: { far: 0.03, hz: 0.8, damp: 1, tilt: 2 },
      own: [
        { at: /^head$/, over: 1.7, does: [{ bones: /^(neck|head)$/, turn: [3, -15, 5], hold: 0.45 }] },
        { at: /^(arm|leg)$/, over: 1.4, does: [{ bones: /^(spine|chest)$/, turn: [0, 5, 2.5], hold: 0.35 }] },
      ],
    },
  },
  // Spare, with a slight stoop; an unhurried gentleman's walk.
  joseph_curwen: {
    ...MAN,
    rig: man([0.85, 0.85]),
    breath: { every: 4.4, chest: 2.6, shoulders: 3, belly: 0.5, winded: 1 },
    shift: { every: [3.5, 7.5], over: 1.5, far: 0.027, list: 3.6, turn: 3.4 },
    gaze: { chest: 0.16, yaw: 56, up: 36, down: 34, hz: 1.4 },
    hurt: { // a gentleman run through: he doubles over it, and his chin is up again before his hand is off the place
      looks: 0.5,
      own: [
        cries(9, 0.6),
        { not: /^head$/, over: 1.3, does: [{ bones: /^(neck|head)$/, turn: [-7, 6, 0], from: 0.42, hold: 0.2 }] },
      ],
    },
  },
  // Upright and spare, a fencer: his smallsword low in his right hand, which he does not swing. He gives little away.
  simon_orne: {
    ...MAN,
    rig: man([0.8, 0.15]),
    steps: { turn: { hips: 0.6, chest: 0.2, feet: 0.62 }, stride: [0.72, 1.32], quick: 0.85 },
    breath: { every: 4.4, chest: 2.5, shoulders: 2.8, belly: 0.4, winded: 1 },
    shift: { every: [3, 7], over: 1.1, far: 0.027, list: 3.4, turn: 4 },
    gaze: { chest: 0.1, yaw: 60, up: 38, down: 34, hz: 2.2 },
    hurt: { // a fencer hit: he gives ground, and that is all he gives. The sword stays between you; beaten aside, it comes back to its line
      give: 0.9, back: 1.25, pain: 0.85, looks: 0.35, slow: 0.85, knock: { far: 0.045, hz: 1.7, damp: 1 },
      own: [
        cries(8, 0.5),
        { not: /^(armR|foreR|handR|sword)$/, over: 0.85, does: [{ bones: /^armR$/, turn: [-13, 0, 0], side: 'own' }, { bones: /^foreR$/, turn: [-9, 0, 0], side: 'own' }] },
        { at: /^(armR|foreR|handR|sword)$/, over: 0.75, does: [{ bones: /^armR$/, turn: [4, -12, -18], side: 'own', hold: 0.1 }, { bones: /^foreR$/, turn: [0, -16, 0], side: 'own', hold: 0.1 }] },
      ],
    },
  },
  // Tall and very still, a hooded head turned slowly, his hands held before him: only the fingers move.
  edward_hutchinson: {
    ...MAN,
    rig: man([0.06, 0.06]),
    carriage: { hips: 5, chest: 3.5, list: 3, sway: 0.012, bob: 0.008, arms: 10, elbow: 0 },
    breath: { every: 5.4, chest: 1.7, shoulders: 1.8, winded: 0.9 },
    shift: { every: [7, 13], over: 2, far: 0.016, list: 2, turn: 1.8 },
    gaze: { chest: 0.08, yaw: 60, up: 38, down: 34, hz: 0.75 },
    still: { share: 0.7, why: 'he stands tall and very still, and only his hooded head turns' },
    hurt: { // he rocks as a board does, all of him at once, his hands in his sleeves: only the hood is shaken, and the sleeves swing
      give: 0.7, back: 0.9, pain: 0.5, guard: 0, looks: 0.45, slow: 1.3, clip: 0.6, knock: { far: 0.048, hz: 0.95, damp: 0.42, tilt: 7 },
      own: [
        { over: 0.9, does: [{ bones: /^hood$/, turn: [-6, 0, 0], beats: 1, hold: 0.1 }, { bones: /^sleeve[LR]$/, turn: [9, 0, 0], beats: 1.5, side: 'own' }] },
        { at: /^head$/, over: 1.5, does: [{ bones: /^hood$/, turn: [-5, -9, 4], hold: 0.45 }] },
      ],
    },
  },
  // An old man's will in a young woman's body: she stands still, the stare held, the right hand working; short firm steps.
  ephraim_waite: {
    ...MAN,
    rig: man([0.8, 0.7]),
    carriage: { hips: 8, chest: 6, list: 4.5, sway: 0.013, bob: 0.01, arms: 16, elbow: 14 },
    breath: { every: 4.6, chest: 2.1, shoulders: 2.4, winded: 1.1 },
    shift: { every: [4, 8.5], over: 1.4, far: 0.024, list: 3.8, turn: 3.2 },
    gaze: { chest: 0.1, yaw: 60, up: 38, down: 34, hz: 1.1, keep: 0.15 },
    hurt: { // an old man's temper in a young woman's body: she wrenches away from it and is back at once, the right hand clawed
      give: 1.05, back: 1.2, pain: 0.9, looks: 0.6, slow: 0.85,
      own: [
        cries(12, 0.5),
        { at: /^(trunk|arm)$/, over: 0.75, does: [{ bones: /^(spine|chest)$/, turn: [-2, 8, 0], hold: 0.15 }] },
        { over: 1.2, does: [{ bones: /^foreR$/, turn: [-24, 0, 0], side: 'own', from: 0.15 }, { bones: /^handR$/, turn: [16, 0, 0], side: 'own', from: 0.2 }] },
      ],
    },
  },
  // Crouched, arms hung forward, the head craned; an insolent stride, hips rolled and the shoulders thrown back against them. Later she has her wings.
  lilith: {
    ...MAN,
    carriage: { hips: 11, chest: 9.5, list: 7, sway: 0.019, bob: 0.012, arms: 20, elbow: 15 },
    breath: { every: 3.3, chest: 3.2, shoulders: 3.4, belly: 0.7, winded: 1.2 },
    shift: { every: [2.4, 5], over: 1.1, far: 0.034, list: 5.8, turn: 5 },
    gaze: { chest: 0.2, yaw: 62, up: 40, down: 36, hz: 2.3 },
    waves: [{ bones: /^wing(fore|tip)?[LR]$/, deg: 3, every: 3.8, late: 0.16, deeper: 1.25 }],
    soft: [...MAN_SOFT, { bones: /^wing(fore|tip)[LR]$/, hz: 2, damp: 0.34, share: 0.35, most: 14 }],
    hurt: { // a cat's answer: she bends round it and spits, and the claws of the other hand are up before she has straightened. Once she has wings, both start open
      back: 1.15, looks: 0.45, slow: 0.85,
      own: [
        cries(20, 0.7),
        { over: 0.9, does: [{ bones: /^arm[LR]$/, turn: [-20, 0, -12], side: 'far' }, { bones: /^fore[LR]$/, turn: [-36, 0, 0], side: 'far', from: 0.04 }] },
        { over: 0.95, does: [{ bones: /^wing[LR]$/, turn: [0, -10, 16], side: 'pair', hold: 0.1 }, { bones: /^wing(fore|tip)[LR]$/, turn: [0, 8, 10], side: 'pair', hold: 0.1, late: 0.08 }] },
      ],
    },
  },
  // "I could not even perceive that he breathed": nothing in his chest moves. He walks measured and upright, the left arm held clear of what cools him.
  dr_munoz: {
    ...MAN,
    rig: man([0.12, 0.85]),
    carriage: { hips: 5.5, chest: 4.5, list: 3, sway: 0.011, bob: 0.009, arms: 15, elbow: 11 },
    breath: null,
    shift: { every: [6, 12], over: 1.8, far: 0.014, list: 1.8, turn: 1.4 },
    gaze: { chest: 0.1, yaw: 58, up: 36, down: 34, hz: 0.9 },
    lean: { start: 0.3, pace: 2.4, most: 7 },
    still: { share: 0.7, why: 'he has been dead for eighteen years: he does not breathe, and what else he does he does with care' },
    hurt: { // dead flesh, kept cold: the blow jerks it, and he sets it back with care. He does not cry out; a spasm goes through his arms
      give: 1, back: 0.55, damp: 1.5, pain: 0.85, looks: 0.6, slow: 1.25, clip: 0.6,
      own: [{ over: 1.1, does: [{ bones: /^fore[LR]$/, turn: [-6, 0, 4], beats: 5, side: 'pair' }, { bones: /^head$/, turn: [2, 0, 2.5], beats: 4 }] }],
    },
  },
  // A withered man in a dead man's robe, long fingers crooking; a shallow breath, the head forward.
  charles_le_sorcier: {
    ...MAN,
    rig: man([0.5, 0.5]),
    carriage: { hips: 6, chest: 5.5, list: 4, sway: 0.014, bob: 0.01, arms: 14, elbow: 10 },
    breath: { every: 3.7, chest: 2.6, shoulders: 3.6, winded: 1 },
    gaze: { chest: 0.16, yaw: 56, up: 38, down: 30, hz: 1.2 },
    hurt: { // withered, and quick to spare himself: he doubles over it; struck high, both long hands are up before his face
      give: 1.1, pain: 1.1, looks: 0.4,
      own: [
        cries(14, 0.7),
        { at: /^(head|chest)$/, over: 1, does: [{ bones: /^arm[LR]$/, turn: [-24, 0, -6], side: 'pair' }, { bones: /^fore[LR]$/, turn: [-38, 0, 0], side: 'pair', from: 0.05 }] },
      ],
    },
  },
  // "Graceful as a tigress": upright and still as a portrait, the weight eased from foot to foot; a slow gliding walk, hips rolling under a head that goes level.
  medusa_gorgon: {
    ...MAN,
    rig: man([0.8, 0.8]),
    steps: { turn: { hips: 0.6, chest: 0.2, feet: 0.66 }, stride: [0.72, 1.36], quick: 1.1 },
    carriage: { hips: 12, chest: 7.5, list: 7.5, sway: 0.02, bob: 0.006, arms: 15, elbow: 12 },
    breath: { every: 5.2, chest: 2.4, shoulders: 2.4, belly: 0.5, winded: 0.9 },
    shift: { every: [3.8, 8], over: 1.9, far: 0.034, list: 6.4, turn: 4.6 },
    gaze: { chest: 0.2, yaw: 60, up: 38, down: 34, hz: 1.05 },
    hurt: { // she does not stoop to it: she is drawn up, her head goes back and a hand is laid on the place. It is her hair that goes for you
      pain: 0.85, looks: 0.35, slow: 1.1, loose: 0.8,
      shy: [{ bones: /^(braid[LR]|tress\d)/, deg: 7, after: 'foe', reach: 1.1 }],
      own: [
        cries(8, 0.6),
        { not: /^head$/, over: 1.2, does: [{ bones: /^(neck|head)$/, turn: [-9, 5, 0], from: 0.28 }, { bones: /^chest$/, turn: [-6, 0, 0], from: 0.28 }] },
      ],
    },
  },
  // Asleep first, swaying as weed does in deep water, and he looks at nothing; then he wakes.
  hypnos: {
    ...MAN,
    rig: man([0.8, 0.8]),
    carriage: { hips: 6, chest: 5, list: 4, sway: 0.015, bob: 0.008, arms: 15, elbow: 12 },
    breath: { every: 6.4, chest: 2, shoulders: 1.4, belly: 0.6, winded: 0.5 },
    shift: { every: [7, 13], over: 3, far: 0.02, list: 2.4, turn: 2 },
    gaze: null,
    waves: [{ bones: /^(hips|spine|chest|neck)$/, deg: 1.7, every: 8.5, late: 0.14 }],
    hurt: { // asleep, he goes with a blow as weed goes with the water, and does not wake
      give: 1.4, back: 0.5, damp: 1.1, pain: 0.3, guard: 0, looks: 0, slow: 1.8, clip: 0.6, knock: { far: 0.055, hz: 0.5, damp: 0.75, tilt: 4 },
      own: [
        { at: /^leg$/, over: 2.6, does: [{ bones: /^(spine|chest)$/, turn: [3, 4, 5], hold: 0.3 }, { bones: /^(neck|head)$/, turn: [4, 0, 6], hold: 0.35, late: 0.08 }] }, // (all of him lies over to that side)
        { at: /^head$/, over: 2.6, does: [{ bones: /^(neck|head)$/, turn: [5, -5, 11], hold: 0.45, late: 0.06 }] }, // (and his head rolls as a sleeper's does)
      ],
    },
    later: [{
      from: 1,
      breath: MAN.breath,
      shift: { every: [4, 8], over: 1.4, far: 0.022, list: 3, turn: 2.6 },
      gaze: { chest: 0.18, yaw: 58, up: 38, down: 34, hz: 1.6 },
      waves: [],
      hurt: { // awake, he starts at it
        looks: 0.6,
        own: [cries(12, 0.7), { over: 0.7, does: [{ bones: /^(neck|head)$/, turn: [-8, 0, 0], hold: 0.1 }, { bones: /^arm[LR]$/, turn: [-6, 0, 15], side: 'pair', hold: 0.1 }] }],
      },
    }],
  },
  // "A hideous hollow breathing", slow and deep; a heavy stagger, the trunk rolled over each foot, the arms loose from the shoulders.
  the_outsider: {
    ...MAN,
    steps: { turn: { hips: 0.5, chest: 0.14, feet: 0.56 }, stride: [0.72, 1.3], lift: 0.05, quick: 1.15 },
    carriage: { hips: 7, chest: 5, list: 8, sway: 0.027, bob: 0.017, arms: 16, elbow: 5 },
    breath: { every: 4.6, chest: 4.8, shoulders: 5, belly: 1.2, winded: 0.9 },
    shift: { every: [2.4, 5.5], over: 1.5, far: 0.037, list: 5.4, turn: 4 },
    gaze: { chest: 0.2, yaw: 54, up: 34, down: 34, hz: 1.1 },
    lean: { start: 0.5, pace: 5.5, most: 12 },
    soft: [
      { bones: /^head$/, hz: 1.9, damp: 0.45, share: 0.32, most: 13 },
      { bones: /^hand[LR]$/, hz: 2.8, damp: 0.36, share: 0.5, most: 22 },
      { bones: FINGERS, hz: 4, damp: 0.34, share: 0.5, most: 20 },
    ],
    hurt: { // rotten in every joint: what is struck flies loose and swings on, and he nearly goes over with it before he has hauled himself upright
      give: 1.4, back: 0.75, damp: 0.5, pain: 0.7, looks: 0.25, slow: 1.3, knock: { far: 0.05, hz: 1.1, damp: 0.5, tilt: 4 },
      own: [
        { at: /^head$/, over: 1.6, does: [{ bones: /^(neck|head)$/, turn: [7, 0, 13], hold: 0.45 }] },
        { not: /^(head|arm)$/, over: 1.3, does: [{ bones: /^arm[LR]$/, turn: [-10, 0, 17], side: 'pair', hold: 0.1 }] },
      ],
    },
  },
  // Stooped, a thin breath, his weight on a cane that stays where he plants it; and then tall.
  terrible_old_man: {
    ...MAN,
    rig: { ...man([0.55, 0]), legs: [...legs('foot*', 'thigh*', 'foot*'), { foot: 'caneTip', from: 'armR', to: 'cane', knee: 'foreR', side: 0 }] },
    steps: { turn: { hips: 0.5, chest: 0.16, feet: 0.6 }, stride: [0.72, 1.28], lift: 0.05, quick: 0.95 },
    carriage: { hips: 5, chest: 5, list: 5, sway: 0.016, bob: 0.01, arms: 11, elbow: 8 },
    breath: { every: 3.4, chest: 2.6, shoulders: 3.6, winded: 1.1 },
    shift: { every: [3.2, 7], over: 1.5, far: 0.025, list: 3.8, turn: 3.2 },
    gaze: { chest: 0.14, yaw: 54, up: 40, down: 28, hz: 0.9 },
    hurt: { // it goes through him into the cane: he hangs on that, bent over it and shaking, until he has his breath
      give: 1.05, looks: 0.5, slow: 1.15,
      own: [
        cries(10, 0.7),
        { over: 1.3, does: [{ bones: /^(spine|chest)$/, turn: [5, -4, 4], side: 'own', hold: 0.4 }, { bones: /^head$/, turn: [2.5, 2, 0], beats: 5, side: 'own' }] },
      ],
    },
    later: [{
      from: 1,
      breath: { every: 5, chest: 2.8, shoulders: 2.8, winded: 0.9 },
      shift: { every: [5, 10], over: 1.4, far: 0.023, list: 3, turn: 3.2 },
      gaze: { chest: 0.12, yaw: 60, up: 36, down: 36, hz: 1.6 },
      hurt: { // tall, he is what he was at sea: it only straightens him, and he looks at the place, and then at you
        give: 0.85, back: 1.1, damp: 1.2, pain: 0.3, guard: 0, looks: 0.9, dwells: 0.8, clip: 0.6, knock: { far: 0.024, hz: 1.4, damp: 1 },
        own: [{ not: /^(head|leg)$/, over: 1.5, does: [{ bones: /^(spine|chest)$/, turn: [-4, 0, 0], hold: 0.4 }, { bones: /^clav[LR]$/, turn: [0, 9, 0], side: 'pair', hold: 0.4 }] }],
      },
    }],
  },
  // In the costume he walks as something told how men walk; the wax face looks where he looked a moment ago.
  zkauba: {
    ...MAN,
    rig: man([0.5, 0.3]),
    carriage: { hips: 5, chest: 4, list: 5, sway: 0.016, bob: 0.012, arms: 11, elbow: 4 },
    breath: { every: 3.1, chest: 1.7, shoulders: 2.8, winded: 0.8 },
    gaze: { chest: 0.05, yaw: 52, up: 30, down: 30, hz: 0.5, keep: 0.5 },
    hurt: { // the wax face is knocked askew and a mitten puts it straight; and what wears the coat starts inside it, a moment after the coat was struck
      give: 1.25, pain: 0.85, looks: 0.2, clip: 0.75,
      own: [
        { at: /^head$/, over: 1.6, does: [{ bones: /^mask$/, turn: [0, -14, 9], hold: 0.5 }, { bones: /^hat$/, turn: [-5, 0, 13], hold: 0.5 }] },
        { not: /^head$/, over: 1.1, does: [{ bones: /^(spine|chest)$/, turn: [0, 5, 3], beats: 2, from: 0.3 }, { bones: /^rib[LR]$/, turn: [0, 0, 7], beats: 2.5, from: 0.25, side: 'pair' }, { bones: /^hat$/, turn: [-6, 0, 4], hold: 0.2 }] },
        { at: /^arm$/, over: 0.8, does: [{ bones: /^wrist[LR]$/, turn: [-24, 0, 0], beats: 1.5 }] },
      ],
    },
  },
  // Out of it, an insect: low and quick, the body level, the feet picked up high and set down on their points; he stops dead between steps, all but the snout.
  zkauba_eldritch: {
    ...MAN,
    rig: {
      hips: 'hips', trunk: ['spine', 'waist', 'chest'], neck: ['neck'], head: 'head',
      arms: [...arms('clav*', 'arm*', 'fore*', 'hand*', [0.3, 0.2]), ...arms('clavL*', 'armL*', 'foreL*', 'handL*', [0, 0])], legs: legs('foot*', 'thigh*', 'foot*'),
    },
    steps: { turn: { hips: 0.5, chest: 0.12, feet: 0.55 }, stride: [0.7, 1.3], lift: 0.12, quick: 0.65 },
    carriage: { hips: 5, chest: 4, list: 2.5, sway: 0.008, bob: 0.004, arms: 8, elbow: 4 },
    breath: { every: 1.7, chest: 0.9, shoulders: 0.8, belly: 0.8, winded: 1 },
    shift: null,
    gaze: { chest: 0.05, yaw: 66, up: 42, down: 42, hz: 3.4 },
    lean: { start: 0.22, pace: 3, most: 7 },
    waves: [{ bones: /^snout[0-2]$/, deg: 5, every: 1.9, late: 0.2, still: 0.3 }],
    soft: [
      { bones: /^head$/, hz: 4, damp: 0.6, share: 0.16, most: 6 },
      { bones: /^hand(L|R|LL|LR)$/, hz: 4.6, damp: 0.45, share: 0.35, most: 14 },
      { bones: /^(th|f1|f2)(L|R|LL|LR)2?$/, hz: 6, damp: 0.4, share: 0.4, most: 16 },
    ],
    still: { share: 0.5, why: 'he stops dead between his steps, as insects do' },
    hurt: { // an insect's answer: four claws snatched in to it and the snout curled under; and then for a moment nothing of it moves at all
      give: 1.25, back: 1.4, damp: 1.2, pain: 1.25, guard: 0, looks: 0.8, slow: 0.7, knock: { far: 0.06, hz: 2.4, damp: 1 },
      shy: [{ bones: /^snout\d$/, deg: 11, reach: 0.6 }],
      own: [
        { over: 1.3, does: [{ bones: /^arm(L|R|LL|LR)$/, turn: [15, 0, 0], side: 'own', hold: 0.5 }, { bones: /^fore(L|R|LL|LR)$/, turn: [-34, 0, 0], side: 'own', hold: 0.5 }] },
        { at: /^head$/, over: 1.3, does: [{ bones: /^(neck|head)$/, turn: [15, -8, 0], hold: 0.45 }, { bones: /^snout[12]$/, turn: [22, 0, 0], hold: 0.45, late: 0.03 }] },
        { at: /^arm$/, over: 1.1, does: [{ bones: /^(spine|chest)$/, turn: [0, 9, -6], hold: 0.3 }] },
      ],
    },
  },
  // Four men high, the weight on one leg, swaying to a measure it alone hears.
  great_ones: {
    ...GIANT,
    rig: man([0.4, 0.8]),
    carriage: { hips: 9, chest: 7, list: 6, sway: 0.017, bob: 0.01, arms: 14, elbow: 12 },
    shift: { every: [4, 8], over: 2, far: 0.022, list: 4, turn: 3 },
    gaze: { chest: 0.18, yaw: 50, up: 20, down: 46, hz: 0.95 },
    waves: [{ bones: /^(spine|chest|neck)$/, deg: 1.5, every: 5.6, late: 0.16 }],
    hurt: { // mild gods, dancing: a blow in the leg it stands on all but topples it, its arms go out for its balance, and the measure takes it up again
      pain: 0.75, looks: 0.5, slow: 1.1, knock: { far: 0.035, hz: 0.9, damp: 0.45, tilt: 3.5 },
      own: [
        { at: /^leg$/, over: 1.6, does: [{ bones: /^arm[LR]$/, turn: [0, 0, 32], side: 'pair', hold: 0.35 }, { bones: /^(spine|chest)$/, turn: [0, 0, 7], beats: 1, hold: 0.2 }] },
        { not: /^leg$/, over: 1.4, does: [{ bones: /^arm[LR]$/, turn: [-14, 0, -20], side: 'far' }, { bones: /^(neck|head)$/, turn: [-6, 0, 4] }] },
      ],
    },
  },
  // "His stillness is quite complete", and no breath moves the robe.
  nyarlathotep: {
    ...MAN,
    rig: man([0.4, 0.2]),
    carriage: { hips: 6, chest: 4.5, list: 3.4, sway: 0.012, bob: 0.008, arms: 12, elbow: 8 },
    breath: null,
    shift: null,
    gaze: { chest: 0.08, yaw: 60, up: 36, down: 38, hz: 0.6, keep: 0.1 },
    lean: { start: 0.24, pace: 2.6, most: 6 },
    still: { share: 0, why: 'his stillness is quite complete, and no breath moves the robe' },
    hurt: { // the robe takes it. He inclines his head to you, and the empty hand turns out from him, palm up: pray go on
      give: 1, back: 0.6, damp: 1.6, pain: 0.1, guard: 0, looks: 0, slow: 1.3, clip: 0.7, knock: { far: 0.026, hz: 0.9, damp: 1, tilt: 2 },
      own: [
        { over: 2, does: [{ bones: /^neck$/, turn: [6, 0, 0], from: 0.12, hold: 0.35 }, { bones: /^head$/, turn: [11, 0, 5], from: 0.12, hold: 0.35 }] },
        { not: /^(arm|head)$/, over: 2.2, does: [{ bones: /^armL$/, turn: [-6, 0, 13], from: 0.2, hold: 0.35, side: 'own' }, { bones: /^foreL$/, turn: [-20, 22, 0], from: 0.2, hold: 0.35, side: 'own' }] },
      ],
    },
  },
  // The hips go over the foot that carries him and the shoulders roll against them; the trunk twists into every blow and through it, and the tail comes last.
  father_dagon: {
    ...GIANT,
    gaze: { chest: 0.16, yaw: 46, up: 22, down: 48, hz: 1.5, keep: 0.8 },
    carriage: { hips: 9, chest: 9, list: 6, sway: 0.021, bob: 0.014, arms: 18, elbow: 13 },
    waves: [{ bones: /^tail[12]$/, deg: 3.2, every: 4.6, late: 0.2 }],
    soft: [...MAN_SOFT, { bones: /^tail[12]$/, hz: 1.7, damp: 0.36, share: 0.32, most: 12 }],
    hurt: { // a man's blade is a thorn to him: the place twitches, a foot comes up off it, the tail lashes, and he looks a long way down to see what did that
      give: 1.3, looks: 0.7, dwells: 0.7, slow: 1.05,
      own: [
        { not: /^tail$/, over: 1, does: [{ bones: /^tail[12]$/, turn: [0, 15, 0], beats: 1, late: 0.12 }] },
        { at: /^(leg|tail)$/, over: 1.2, does: [{ bones: /^arm[LR]$/, turn: [-12, 0, 14], side: 'pair', hold: 0.2 }, { bones: /^fore[LR]$/, turn: [-18, 0, 0], side: 'pair', hold: 0.2 }] },
      ],
    },
  },
  // A mountain that walked: a breath from the belly to the mantle and a wave down the feelers; he lumbers, and looks a long way down.
  cthulhu: {
    ...GIANT,
    rig: { hips: 'hips', trunk: ['spine1', 'spine2', 'chest'], neck: ['neck'], head: 'head', arms: arms('clav*', 'arm*', 'fore*', 'hand*', [0.6, 0.6]), legs: legs('ball*', 'thigh*', 'foot*') },
    steps: { turn: { hips: 0.5, chest: 0.2, feet: 0.55 }, stride: [0.75, 1.25] },
    carriage: { hips: 7, chest: 7, list: 5, sway: 0.018, bob: 0.01, arms: 13, elbow: 8 },
    breath: { every: 4.4, chest: 1.7, shoulders: 1.5, belly: 1, winded: 0.6 },
    gaze: { chest: 0.16, yaw: 40, up: 8, down: 21, hz: 1.2, plumb: /^(feeler|petal)/ }, // (seen from under him: bowed further his brow hides his eyes; the feelers of his face hang by their own weight)
    swells: [{ bones: /^(belly|flank[LR]|sag|rump|mantle[12])$/, much: 0.035, every: 4.4, late: 0.12 }],
    waves: [
      { bones: /^feeler[LR]\d_\d$/, deg: 2.6, every: 2.6, late: 0.09, deeper: 1.06, still: 0.4 },
      { bones: /^wing[LR](H|\d[abc])$/, deg: 1.5, every: 4.2, late: 0.14 },
      { bones: /^weed[LR]/, deg: 3, every: 3, late: 0.2 },
    ],
    soft: [
      { bones: /^head$/, hz: 2.2, damp: 0.6, share: 0.18, most: 6 },
      { bones: /^hand[LR]$/, hz: 3, damp: 0.45, share: 0.3, most: 12 },
      { bones: /^(dig|tip)\d[LR]$/, hz: 3.6, damp: 0.4, share: 0.35, most: 13 },
      { bones: /^feeler[LR]\d_[1-9]$/, hz: 2.6, damp: 0.32, share: 0.3, most: 10 },
      { bones: /^wing[LR](H|\d[abc])$/, hz: 1.7, damp: 0.36, share: 0.3, most: 10 },
      { bones: /^weed[LR]/, hz: 2.2, damp: 0.3, share: 0.5, most: 20 },
    ],
    hurt: { // nothing a man does moves the mountain of him: the flesh creeps at the place, the toes are drawn from it, the feelers of his face writhe and the wings lift a little
      give: 1.6, looks: 0.6, dwells: 0.6, slow: 1,
      shy: [{ bones: /^feeler[LR]\d_\d$/, deg: 5, reach: 0.2 }, { bones: /^(toe|dig|tip)\d[LR]$/, deg: 17, reach: 0.12 }],
      own: [
        { over: 1.2, does: [{ bones: /^feeler[LR]\d_\d$/, turn: [-3, 0, 2.4], side: 'pair', beats: 1, late: 0.03 }, { bones: /^wing[LR]A$/, turn: [0, 0, 5], side: 'pair', hold: 0.15 }] },
        { at: /^head$/, over: 1.1, does: [{ bones: /^petal\da$/, turn: [0, 0, 12], side: 'pair', beats: 1.5 }] },
      ],
    },
  },
};
