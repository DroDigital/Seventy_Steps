/**
 * The black twin: a pod shut like a beetle's back, slung among four tentacles that never leave the ground long. It is all hinges where its
 * twin is all flesh: it hangs and searches, slowly, with two long lashes held out before it; then it is open, or shut, or somewhere else,
 * all at once. The pod rises, sinks and twists on its four and what is under it swings after; the horns of the crown say what it is about.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST } from '../motionKinds';
import { legs } from '../motionRigs';
import type { Motion, MotionStroke } from '../motionTypes';

const POD = /^pod$/;
const CORE = /^core$/;
const CROWN = /^crown$/;
const PLATES = /^plate[LR]$/;
const HOOKS = /^hook[LR]$/;
const CRESTS = /^crest(Tip)?[LR]$/;
const LASHES = /^lash[LR][12]$/;
const ENDS = /^lash[LR][345]$/;
const UNDER = /^(trunk[0-2]|whip\d[01])$/; // the trunk and the whips that hang beneath it

type More = Partial<MotionStroke>;

/** The pod slung elsewhere among its four tentacles, that stay where they stand; and turned as it goes. */
const slung = (move: readonly [number, number, number], turn: readonly [number, number, number] = [0, 0, 0], more: More = {}): MotionStroke => ({ bones: POD, turn, move, side: 'own', ...more });
/** The upper half of it bowed, or thrown back. */
const bowed = (turn: readonly [number, number, number], more: More = {}): MotionStroke => ({ bones: CORE, turn, side: 'own', ...more });
const nods = (turn: readonly [number, number, number], more: More = {}): MotionStroke => ({ bones: CROWN, turn, side: 'own', ...more });
/** The two plates off what is between them (1), or clapped to (less than nought). */
const opens = (much: number, more: More = {}): MotionStroke => ({ bones: PLATES, turn: [0, 15 * much, 11 * much], side: 'pair', ...more });
/** Its horns up. */
const horns = (deg: number, more: More = {}): MotionStroke => ({ bones: CRESTS, turn: [deg, 0, 0], side: 'own', late: 0.05, ...more });
/** The lashes lifted off the ground from their first joints: what comes down on it steep stubs its claw there. What is beyond hangs from them in its bow. */
const lifts = (deg: number, more: More = {}): MotionStroke => ({ bones: LASHES, turn: [-deg, 0, 0], side: 'own', ...more });
/** What hangs beneath it curls up, or is flung. */
const curls = (deg: number, more: More = {}): MotionStroke => ({ bones: UNDER, turn: [deg, 0, 0], side: 'own', late: 0.06, ...more });

/** As it goes, its lashes feel the way before it, each at its own time: one goes out and up as the other comes in. */
const FEELS: readonly MotionStroke[] = [
  { bones: /^lashL[12]$/, turn: [-9, 7, 0], side: 'own', beats: 2, late: 0.05 },
  { bones: /^lashR[12]$/, turn: [9, 7, 0], side: 'own', beats: 2, late: 0.05 },
  { bones: /^lash[LR][345]$/, turn: [6, 0, 0], side: 'own', beats: 2, late: 0.05, from: 0.15 },
];

export const MOTION: Motion = {
  ...BEAST,
  lies: /^lash[LR]\d$/,
  rig: { hips: 'pod', trunk: ['core'], head: 'crown', legs: [...legs('fore*', 'supF*0', 'supF*6', 'supF*3'), ...legs('foot*', 'supB*0', 'supB*6', 'supB*3')], limbs: /^(lash[LR]\d|trunk\d|whip\d\d)$/ },
  steps: { turn: { hips: 0.2, chest: 0.05, feet: 0.4 }, stride: [0.75, 1.3] },
  carriage: { hips: 5, chest: 6, list: 5, sway: 0.028, bob: 0.02, arms: 0, elbow: 0 },
  breath: null,
  shift: { every: [2.6, 5.5], over: 1.5, far: 0.03, list: 3.4, turn: 4 },
  gaze: null,
  adds: {
    idle: [{ from: 0, to: 300, round: true, does: [ // slung, and never quite at rest: up and down on its four, and a little round; and its lashes go over the air before it, not over the floor
      slung([0, 0.012, 0], [0, 0, 0], { beats: 2 }), { bones: POD, turn: [0, 4, 0], side: 'own', beats: 1 },
      lifts(9, { hold: 1 }), { bones: /^lashL[1-4]$/, turn: [2, 4, 0], side: 'own', beats: 2, late: 0.03 }, { bones: /^lashR[1-4]$/, turn: [3, -3, 0], side: 'own', beats: 3, late: 0.03 },
    ] }],
    walk: [{ from: 0, to: 96, round: true, does: FEELS }],
    run: [{ from: 0, to: 60, round: true, does: FEELS }],
    yeb_tendrils: [ // wound up over the far side, for the whole of it to go round; and it reels when that has gone
      { from: 0, to: 26, does: [bowed([6, -12, 9], { hold: 0.4 }), nods([4, -10, 0], { from: 0.1, hold: 0.35 }), horns(14, { hold: 0.4 }), opens(-0.5, { hold: 0.5 })] },
      { from: 58, to: 90, does: [bowed([0, 8, -11], { beats: 1.5 }), nods([7, 0, 9], { beats: 1.5, from: 0.12 }), opens(0.6, { hold: 0.2 }), curls(-13, { beats: 1.5 })] },
    ],
    yeb_grope: [ // it bows after what its lash is feeling for, and clacks when that has found nothing
      { from: 0, to: 24, does: [bowed([-10, 0, -8], { hold: 0.4 }), horns(12, { hold: 0.4 })] },
      { from: 58, to: 88, does: [bowed([13, 0, 5], { hold: 0.3 }), nods([12, 0, -9], { from: 0.1, hold: 0.25 }), { bones: HOOKS, turn: [0, -14, 0], side: 'pair', beats: 3 }] },
    ],
    // It has nothing to throw with but itself, and each time it goes about it otherwise, so that it can be told what is coming.
    yeb_ichor: [ // drawn back and clapped to on what it has; and pitched ahead, wide open, twice
      { from: 0, to: 35, does: [slung([0, 0.02, -0.045], [-10, 0, 0], { hold: 0.42 }), bowed([-15, 0, 0], { from: 0.04, hold: 0.4 }), nods([14, 0, 0], { from: 0.1, hold: 0.4 }), opens(-0.8, { hold: 0.5 }), curls(-13, { hold: 0.4 }), lifts(9, { hold: 0.6 })] },
      { from: 28, to: 60, does: [slung([0, -0.025, 0.05], [11, 0, 0], { hold: 0.3 }), bowed([20, 0, 0], { from: 0.03, hold: 0.3 }), nods([-16, 0, 0], { from: 0.06, hold: 0.35 }), opens(0.6, { hold: 0.4 }), curls(17, { hold: 0.25 }), lifts(16, { hold: 0.4 })] },
      { from: 48, to: 73, does: [bowed([9, 0, 6], { beats: 1.5 }), opens(0.5, { beats: 2 }), lifts(8, { hold: 0.4 })] },
    ],
    yeb_embers: [ // up as high as its four are long, opening as it goes, the horns up; and down over it, shedding them to this side and to that
      { from: 0, to: 48, does: [slung([0, 0.065, -0.015], [-7, 0, 0], { hold: 0.42 }), bowed([-13, 0, 0], { from: 0.08, hold: 0.4 }), nods([-13, 0, 0], { from: 0.16, hold: 0.4 }), opens(0.35, { from: 0.25, hold: 0.45 }), horns(26, { from: 0.1, hold: 0.45 })] },
      { from: 6, to: 66, does: [lifts(17, { hold: 0.6 })] },
      { from: 42, to: 86, does: [slung([0, -0.045, 0.025], [6, 0, 0], { hold: 0.3 }), bowed([17, 0, 0], { hold: 0.3 }), { bones: POD, turn: [0, 15, 0], side: 'own', beats: 2 }, opens(0.6, { hold: 0.4 }), curls(14, { beats: 2 }), lifts(13, { hold: 0.55 })] },
      { from: 78, to: 99, does: [opens(-0.6, { hold: 0.2 }), nods([6, 0, 7], { beats: 1 }), lifts(8, { hold: 0.4 })] },
    ],
    yeb_veil: [ // it shuts itself over its eye, lower and lower, and all it has with it; and is flung open on the dark
      { from: 0, to: 33, does: [slung([0, -0.065, 0], [5, -13, 0], { hold: 0.45 }), bowed([17, 0, 0], { from: 0.04, hold: 0.45 }), nods([17, 0, 0], { from: 0.1, hold: 0.42 }), opens(-1, { hold: 0.55 }), horns(-16, { hold: 0.5 }), lifts(12, { hold: 0.5 })] },
      { from: 26, to: 62, does: [slung([0, 0.085, 0], [-7, 13, 0], { hold: 0.35 }), bowed([-23, 0, 0], { from: 0.03, hold: 0.35 }), nods([-20, 0, 0], { from: 0.08, hold: 0.3 }), opens(2.1, { hold: 0.45 }), horns(40, { hold: 0.45 }), curls(-24, { hold: 0.3 }), lifts(20, { hold: 0.35 })] },
    ],
    yeb_flames: [ // it is let down till what hangs under it is on the ground, and quakes there with the plates off it, as long as the ground burns
      { from: 0, to: 22, does: [slung([0, 0.03, 0], [0, 0, 0], { hold: 0.3 }), bowed([-8, 0, 0], { hold: 0.3 }), opens(-0.7, { hold: 0.4 })] },
      { from: 14, to: 86, does: [
        slung([0, -0.06, 0.01], [0, 0, 0], { hold: 0.55 }), bowed([11, 0, 0], { hold: 0.5 }), bowed([0, 0, 5], { beats: 7, from: 0.35, hold: 0.4 }), nods([-15, 0, 0], { hold: 0.5 }), opens(0.45, { hold: 0.6 }), opens(0.3, { beats: 7, from: 0.35, hold: 0.4 }),
        horns(24, { hold: 0.55 }), lifts(14, { hold: 0.7 }), curls(20, { hold: 0.5 }),
      ] },
      { from: 80, to: 100, does: [opens(-0.6, { hold: 0.2 }), nods([7, 0, 0], {}), lifts(7, { hold: 0.4 })] },
    ],
    yeb_bog: [ // it leans off the lash it has raised, and goes down after it with all its weight, and leans on it
      { from: 0, to: 36, does: [slung([0.03, 0.035, -0.01], [-6, 0, -9], { hold: 0.42 }), bowed([-9, 0, -9], { from: 0.05, hold: 0.4 }), horns(18, { hold: 0.4 }), { bones: /^lashL[12]$/, turn: [-9, 0, 0], side: 'own', hold: 0.6 }] },
      { from: 30, to: 74, does: [slung([-0.03, -0.03, 0.03], [9, 0, 7], { hold: 0.35 }), bowed([15, 0, 7], { from: 0.03, hold: 0.35 }), nods([13, 9, 0], { from: 0.08, hold: 0.3 }), opens(0.7, { hold: 0.4 }), curls(13, { hold: 0.3 }), { bones: /^lashL[12]$/, turn: [-9, 0, 0], side: 'own', hold: 0.5 }] },
      { from: 48, to: 74, does: [{ bones: /^lashR[12]$/, turn: [-13, 0, 0], side: 'own', hold: 0.35 }] }, // (and draws the other out)
    ],
    phase: [ // shut over its eye, and wrung; and everything on it that can open is open at once
      { from: 0, to: 80, does: [slung([0, -0.05, 0], [6, 0, 0], { hold: 0.5 }), { bones: POD, turn: [0, 14, 0], side: 'own', beats: 2 }, bowed([13, 0, 0], { hold: 0.5 }), bowed([0, 0, 7], { beats: 4, from: 0.2 }), nods([12, 0, 0], { from: 0.05, hold: 0.45 }), opens(-0.8, { hold: 0.6 }), horns(-14, { hold: 0.5 }), lifts(12, { hold: 0.6 })] },
      { from: 66, to: 130, does: [slung([0, 0.055, 0], [-7, 0, 0], { hold: 0.4 }), bowed([-15, 0, 0], { from: 0.03, hold: 0.4 }), nods([-13, 0, 0], { from: 0.08, hold: 0.35 }), opens(1.1, { hold: 0.5 }), horns(30, { hold: 0.5 }), curls(-18, { beats: 1.5 }), lifts(12, { hold: 0.6 })] },
    ],
    stagger: [{ from: 0, to: 34, does: [slung([0.02, -0.045, -0.045], [-10, 9, 6], { hold: 0.4 }), bowed([-15, 0, 9], { from: 0.05, hold: 0.35 }), nods([-13, 0, 10], { from: 0.1, hold: 0.3 }), opens(0.5, { hold: 0.4 }), curls(20, { hold: 0.3 }), lifts(12, { hold: 0.5 })] }],
    arrive: [{ from: 268, to: 456, does: [ // up: it tries its hinges, one side and then both, and goes a little up and down on its new ground
      slung([0, 0.02, 0], [0, 0, 0], { beats: 2 }), { bones: POD, turn: [0, 11, 0], side: 'own', beats: 1 }, { bones: /^plateL$/, turn: [0, 15, 11], side: 'own', to: 0.35 }, { bones: /^plateR$/, turn: [0, -15, -11], side: 'own', from: 0.22, to: 0.55 },
      opens(0.9, { from: 0.55, to: 0.9, hold: 0.4 }), horns(20, { from: 0.5, to: 0.95, hold: 0.4 }), nods([9, 0, 10], { beats: 1.5, from: 0.1, to: 0.7 }), lifts(6, { hold: 0.8 }),
    ] }],
    death: [ // what holds it goes, one after another: it is let down askew, the one plate sinks shut and the other falls away from it, and the horns sink
      { from: 24, to: 176, does: [
        bowed([13, 0, -15], { hold: 0.3 }), nods([17, 0, -13], { from: 0.05, hold: 0.3 }), { bones: /^plateL$/, turn: [0, -10, -8], side: 'own', from: 0.08, hold: 0.3 }, { bones: /^plateR$/, turn: [0, -7, -5], side: 'own', from: 0.16, hold: 0.3 },
        horns(-22, { from: 0.1, hold: 0.3 }),
        { bones: LASHES, turn: [13, 0, 0], side: 'own', from: 0.1, late: 0.03, hold: 0.35 }, { bones: ENDS, turn: [-15, 0, 0], side: 'own', from: 0.1, late: 0.03, hold: 0.35 }, // (they fall, and lie along the ground)
      ] },
      { from: 46, to: 150, does: [slung([0, -0.15, 0], [0, 0, 7], { hold: 0.4 })] }, // (its four do not bear it at the last: it is down between them on the ground)
      { from: 20, to: 240, does: [{ bones: /^trunk[0-2]$/, turn: [-26, 0, 0], side: 'own', hold: 0.5 }] }, // (and what hangs under it is laid out along that too, and not let down into it)
    ],
  },
  waves: [
    { bones: /^(core|crown)$/, deg: 2.6, every: 4.4, late: 0.2 },
    { bones: /^lash[LR]\d$/, deg: 7, every: 3.4, late: 0.13, deeper: 1.1 },
    { bones: /^(trunk[01]|whip\d0)$/, deg: 5, every: 3.4, late: 0.18 },
    { bones: /^(crest|crestTip|plate|hook)[LR]$/, deg: 2.6, every: 3.8, late: 0.2 },
  ],
  swells: [{ bones: /^(pod|core|crown|cleft|bulb)$/, much: 0.045, every: 3.8, late: 0.17 }],
  soft: [
    { bones: /^(core|crown)$/, hz: 1.6, damp: 0.34, share: 0.25, most: 8 },
    { bones: /^lash[LR]\d$/, hz: 1.7, damp: 0.6, share: 0.15, most: 3 }, // (a little at each of six joints is much at the end of it)
    { bones: /^(crest|crestTip|plate|hook)[LR]$/, hz: 2.8, damp: 0.34, share: 0.35, most: 12 },
  ],
  hurt: { // it hangs, so a blow swings it; and it shuts on the blade, or comes open, as what was struck of it bids
    guard: 0, give: 1.4, pain: 0.5, clip: 0.25, slow: 0.75, loose: 0.45, draws: 0.35, knock: { far: 0.05, hz: 1.5, damp: 0.5, tilt: 6, drop: 0.012 },
    dent: { bones: /^(pod|core|crown|cleft|bulb)$/, push: 0.018, girth: 0.07, reach: 0.25, speed: 1.6, hz: 1.9, damp: 0.24, over: true },
    shy: [{ bones: /^lash[LR]\d$/, deg: 6, reach: 0.6 }, { bones: /^(trunk\d|whip\d\d)$/, deg: 12, reach: 0.5 }],
    own: [
      { at: /^(mass|core|cleft)$/, over: 0.75, does: [lifts(12, { to: 0.85, hold: 0.55 })] }, // (it bows over them, and the lashes are held off the ground for as long as it does)
      { at: /^mass$/, over: 1.3, does: [ // the whole pod is swung out by it upon its four as a lamp on its chains, and round, and comes back, and past
        { bones: POD, turn: [-16, 0, 0], move: [0, 0.02, -0.06], along: true, to: 0.6, hold: 0.3 }, { bones: POD, turn: [0, 42, 0], beats: 1.5, from: 0.06 }, { bones: POD, turn: [0, 0, 15], beats: 1.5, from: 0.2 }, bowed([0, 0, -12], { beats: 1.5, from: 0.28 }), nods([0, 0, -10], { beats: 1.5, from: 0.34 }), opens(-0.7, { hold: 0.5 }), curls(-24, { beats: 1.5 }),
      ] },
      { at: /^core$/, over: 1, does: [ // it is folded there, with a clap
        { bones: CORE, turn: [-17, 0, 0], along: true, to: 0.5, hold: 0.25 }, bowed([32, 0, 0], { from: 0.2, hold: 0.45 }), nods([26, 0, 0], { from: 0.24, hold: 0.4 }), opens(-1, { from: 0.15, hold: 0.55 }), horns(-24, { from: 0.2, hold: 0.5 }), slung([0, -0.05, 0], [0, 0, 0], { from: 0.2, hold: 0.5 }),
      ] },
      { at: /^crown$/, over: 0.95, does: [ // the horns are up, and it looks for what did that, to this side and to that
        { bones: CROWN, turn: [-20, 0, 0], along: true, to: 0.5, hold: 0.3 }, { bones: CROWN, turn: [0, 20, 9], beats: 2, from: 0.25 }, horns(30, { from: 0.05, hold: 0.55 }), slung([0, -0.055, 0], [0, 0, 0], { hold: 0.5 }),
      ] },
      { at: /^cleft$/, over: 1.15, does: [ // its eye: it is shut as a beetle is, and turned away, and low down
        opens(-1, { hold: 0.65 }), { bones: HOOKS, turn: [0, -17, -7], side: 'pair', hold: 0.6 }, bowed([18, 0, 0], { from: 0.03, hold: 0.6 }), nods([18, 0, 0], { from: 0.06, hold: 0.55 }), { bones: POD, turn: [0, -25, 0], move: [0, -0.075, -0.035], from: 0.03, hold: 0.55 },
      ] },
      { at: /^bulb$/, over: 1, does: [ // it is up on its toes off the place at once and tipped back off it, its lashes out before it to keep you there, and all that hangs there is drawn in
        slung([0, 0.1, -0.05], [-13, 0, 0], { hold: 0.5 }), bowed([-15, 0, 0], { from: 0.04, hold: 0.45 }), nods([-12, 0, 0], { from: 0.08, hold: 0.42 }), horns(26, { from: 0.06, hold: 0.45 }), curls(28, { hold: 0.5 }), { bones: ENDS, turn: [9, 0, 0], side: 'own', from: 0.08, hold: 0.4 },
      ] },
      { at: /^plate[LR]$/, over: 1, does: [ // that wing-case is beaten in, and flung out again, and rattles on its hinge
        { bones: PLATES, turn: [0, -13, -10], to: 0.3, hold: 0.3 }, { bones: PLATES, turn: [0, 34, 24], from: 0.14, to: 0.85, hold: 0.4 }, { bones: PLATES, turn: [0, 9, 5], beats: 5, from: 0.3, to: 0.9 }, { bones: HOOKS, turn: [0, 15, 8], beats: 4, from: 0.25 }, { bones: POD, turn: [0, 22, -15], move: [-0.06, 0, 0], hold: 0.45 }, lifts(6, { hold: 0.55 }), { bones: CORE, turn: [-7, 0, -13], from: 0.06, hold: 0.45 }, { bones: CROWN, turn: [-8, 0, 12], from: 0.12, hold: 0.4 },
      ] },
      { at: /^crest[LR]$/, over: 1, does: [ // it is wrenched over by that horn, and shakes it
        { bones: CROWN, turn: [8, 26, -30], hold: 0.45 }, { bones: CORE, turn: [0, 12, -18], from: 0.05, hold: 0.42 }, { bones: CRESTS, turn: [-26, 0, 0], hold: 0.5 }, { bones: CRESTS, turn: [0, 0, 16], beats: 4, from: 0.35 }, { bones: CROWN, turn: [0, 8, 6], beats: 4, from: 0.35 }, { bones: POD, turn: [0, 0, -9], move: [-0.045, -0.045, 0], hold: 0.45 },
      ] },
      { at: /^supports$/, over: 1.1, does: [ // that leg gives, and it is down on it, and rights itself on the other three
        { bones: POD, turn: [4, 0, -14], move: [0.05, -0.075, 0], hold: 0.45 }, { bones: CORE, turn: [0, 0, 16], from: 0.1, hold: 0.42 }, { bones: CROWN, turn: [10, 13, 0], from: 0.16, hold: 0.4 }, opens(0.3, { hold: 0.35 }), lifts(7, { hold: 0.5 }),
      ] },
      { at: /^lash[LR]$/, over: 1, does: [ // it is snatched up and coils in upon itself, and the pod goes with it, away from the blade
        { bones: LASHES, turn: [-15, 17, 0], side: 'struck', late: 0.05, hold: 0.3 }, { bones: ENDS, turn: [13, 9, 0], side: 'struck', from: 0.06, late: 0.06, hold: 0.35 }, { bones: LASHES, turn: [-4, 0, 0], side: 'far', hold: 0.4 }, { bones: POD, turn: [0, -17, 0], move: [-0.025, 0.015, -0.035], from: 0.04, hold: 0.42 }, bowed([-11, 0, 0], { from: 0.08, hold: 0.4 }), opens(-0.6, { hold: 0.5 }),
      ] },
      { at: /^trunk$/, over: 1, does: [ // what hangs under it is drawn up, and it squats down over that with its plates off it, as a hen over what is hers
        curls(30, { hold: 0.5 }), slung([0, -0.1, 0], [0, 0, 0], { from: 0.03, hold: 0.5 }), opens(1.9, { from: 0.06, hold: 0.5 }), opens(0.3, { beats: 5, from: 0.3, to: 0.85 }), bowed([-8, 0, 0], { from: 0.05, hold: 0.45 }), horns(24, { from: 0.05, hold: 0.45 }), lifts(9, { hold: 0.55 }),
      ] },
      { at: /^skirt$/, over: 0.9, does: [ // the whips about its foot are whirled out, and it is up off them and shakes itself over them as a wet dog does
        { bones: UNDER, turn: [30, 0, 20], side: 'own', beats: 2.5, late: 0.08 }, slung([0, 0.075, 0], [0, 0, 0], { hold: 0.45 }), { bones: POD, turn: [0, 24, 0], beats: 3, from: 0.05 }, bowed([0, -13, 0], { beats: 3, from: 0.12 }), nods([0, -15, 0], { beats: 3, from: 0.18 }), lifts(16, { hold: 0.35 }), { bones: ENDS, turn: [0, 11, 0], side: 'own', beats: 3, from: 0.1, late: 0.04 },
      ] },
    ],
  },
  habits: [ // The plates come open on what is in the pod, and shut; the hooks clack; it is drawn up on its four and turned to listen; a lash goes out to you; and the crown of it goes slowly round.
    { every: [3, 6], over: 1.5, does: [opens(1, { hold: 0.35 }), horns(14, { from: 0.1, hold: 0.3 })] },
    { every: [2.5, 6], over: 0.6, does: [{ bones: HOOKS, turn: [0, -13, 0], side: 'pair', beats: 3 }] },
    { every: [4, 8], over: 1.6, does: [{ bones: POD, turn: [0, 17, 0], move: [0, 0.03, 0], hold: 0.45 }, { bones: CROWN, turn: [0, 9, 10], from: 0.12, hold: 0.4 }] },
    { every: [3, 7], over: 1.7, does: [{ bones: LASHES, turn: [-9, 0, 5], late: 0.05, hold: 0.25 }] },
    { every: [5, 10], over: 2, does: [bowed([9, 0, 9], { hold: 0.2 }), nods([6, 0, -11], { from: 0.1, hold: 0.2 }), slung([0, -0.03, 0], [0, 0, 0], { hold: 0.3 })] },
  ],
};
