/**
 * The investigator struck (docs/IMPACT.md §4): what each blow does to his body, to the picture, and to his clothes, by where it met him. He is a scholar of middle age, so what is here is a
 * man's: a head goes no further round than a neck lets it, an arm that is struck hangs and is then held to him, a leg gives at the knee and is favoured for some steps. Every angle is the
 * peak a middling blow throws that part to, in radians, before the next blow adds to it; `force` makes it less or more by the blow's weight, and `most` and `joints` hold it to what a man can do. Nothing here is read by the fight. Data only.
 */

/** The parts of him that answer, in the order a blow at his middle goes out through them. */
export const STRUCK_PARTS = ['hips', 'pelvis', 'waist', 'ribs', 'head', 'clavR', 'clavL', 'armR', 'armL', 'foreR', 'foreL', 'handR', 'handL'] as const;
export type StruckPart = (typeof STRUCK_PARTS)[number];

/** How each part swings back: how often a second, how soon it is still (1: with no swing past), and the most it is ever thrown, blows piled on blows (radians; the hips, metres). */
export const STRUCK_SPRING: Readonly<Record<StruckPart, { hz: number; damping: number; most: number }>> = {
  hips: { hz: 1.6, damping: 0.62, most: 0.21 },
  pelvis: { hz: 1.9, damping: 0.55, most: 0.3 },
  waist: { hz: 1.7, damping: 0.52, most: 0.62 },
  ribs: { hz: 1.8, damping: 0.46, most: 0.75 },
  head: { hz: 2.3, damping: 0.4, most: 0.85 },
  clavR: { hz: 2.6, damping: 0.55, most: 0.42 },
  clavL: { hz: 2.6, damping: 0.55, most: 0.42 },
  armR: { hz: 1.5, damping: 0.42, most: 1.15 },
  armL: { hz: 1.5, damping: 0.42, most: 1.15 },
  foreR: { hz: 2.0, damping: 0.4, most: 1.1 },
  foreL: { hz: 2.0, damping: 0.4, most: 1.1 },
  handR: { hz: 3.4, damping: 0.42, most: 0.4 },
  handL: { hz: 3.4, damping: 0.42, most: 0.7 },
};

/**
 * What a blow gives one part. `lean`: its top thrown the way the blow went (below 0: against it, as a man folds over a blow at his belly). `twist`: turned about the upright, by how far off his
 * axis the blow met him. `bow`: bent forward (below 0: back), whichever way he was struck. `push`: metres it is carried along the blow; `drop`: metres let down. `at`: seconds after the blow.
 */
export interface StruckGive { part: StruckPart; at: number; lean?: number; twist?: number; bow?: number; push?: number; drop?: number }

/** By zone. (An arm's and a leg's are said for the struck one: `struck` below, and the side they are on is found from the zone.) */
export const STRUCK_GIVES: Readonly<Record<'head' | 'chest' | 'belly' | 'back' | 'arm' | 'leg' | 'guard', readonly StruckGive[]>> = {
  head: [
    { part: 'head', at: 0, lean: 0.62, twist: 0.5 },
    { part: 'ribs', at: 0.035, lean: 0.24, twist: 0.12 },
    { part: 'waist', at: 0.07, lean: 0.13 },
    { part: 'pelvis', at: 0.1, lean: 0.05 },
    { part: 'hips', at: 0.08, push: 0.055, drop: 0.03 },
  ],
  chest: [
    { part: 'ribs', at: 0, lean: 0.3, twist: 0.3 },
    { part: 'head', at: 0.015, bow: 0.2, twist: -0.1 }, // (his ribs are knocked from under it: the chin comes down...)
    { part: 'head', at: 0.13, lean: 0.24 }, // (...and then it goes after them)
    { part: 'waist', at: 0.03, lean: 0.17, twist: 0.12 },
    { part: 'pelvis', at: 0.065, lean: 0.06, twist: 0.05 },
    { part: 'hips', at: 0.045, push: 0.075, drop: 0.025 },
  ],
  belly: [
    { part: 'hips', at: 0, push: 0.12, drop: 0.05 },
    { part: 'pelvis', at: 0.01, lean: -0.1 },
    { part: 'waist', at: 0.015, lean: -0.3, bow: 0.1, twist: 0.1 },
    { part: 'ribs', at: 0.045, lean: -0.26, bow: 0.12, twist: 0.12 },
    { part: 'head', at: 0.09, lean: -0.24, bow: 0.12 },
  ],
  back: [
    { part: 'hips', at: 0, push: 0.1, drop: 0.02 },
    { part: 'waist', at: 0.01, lean: 0.12, bow: -0.06, twist: 0.12 },
    { part: 'ribs', at: 0.02, lean: -0.3, twist: 0.22 }, // (his spine driven in: he arches, his head and his shoulders left behind...)
    { part: 'head', at: 0.03, lean: -0.42 },
    { part: 'waist', at: 0.17, lean: 0.2 }, // (...and he pitches on after it)
    { part: 'ribs', at: 0.21, lean: 0.42 },
    { part: 'head', at: 0.27, lean: 0.4 },
  ],
  arm: [
    { part: 'ribs', at: 0.03, lean: 0.15, twist: 0.32 },
    { part: 'waist', at: 0.06, lean: 0.09, twist: 0.17 },
    { part: 'head', at: 0.08, lean: 0.1, twist: 0.12 },
    { part: 'pelvis', at: 0.09, twist: 0.05 },
    { part: 'hips', at: 0.07, push: 0.035, drop: 0.012 },
  ],
  leg: [
    { part: 'hips', at: 0, push: 0.035, drop: 0.13 },
    { part: 'waist', at: 0.05, lean: -0.1 },
    { part: 'ribs', at: 0.08, lean: -0.1, bow: 0.12 },
    { part: 'head', at: 0.12, bow: 0.1 },
  ],
  guard: [
    { part: 'ribs', at: 0.02, lean: 0.24, twist: 0.2 },
    { part: 'waist', at: 0.05, lean: 0.12 },
    { part: 'head', at: 0.01, bow: 0.16 },
    { part: 'hips', at: 0.05, push: 0.09, drop: 0.055 },
  ],
};

export const STRUCK = {
  /** How hard the slightest blow is and one of full weight, against the angles above. */
  force: [0.34, 1.65],
  falls: 22, // m/s²: how fast his hips gather the speed a blow gives them downward (his weight and as much again of the blow)
  /** Of the blows he feels and nothing marks: a parry's jar in his arms, a blow from a thing that is not there. */
  jolt: { parried: 0.35, unreal: 0.4 },
  step: 1 / 240, // seconds: the longest step of the springs
  still: 2e-4, // radians, and radians a second over 20: under this all of him is at rest, exactly
  /** How a limb hangs from what carries it as that is thrown: what share of its turn it goes after. */
  follow: { arm: 0.8, fore: 1, hand: 0.9 },
  /** How far the neck and each length of the back may be turned from the one below, and how far an elbow bends, radians. */
  joints: { neck: 0.78, ribs: 0.5, waist: 0.55, elbow: 2.35 },
  /** An arm struck: `fling` how far it is thrown at the shoulder, `out` what its fellow goes out by to steady him; in the first `hang` seconds (light, heavy) it hangs, and is then held to him for `hold`; `armed`: how much of that a hand does that has something in it (a cane let hang goes through his coat). */
  /** ...`high`: how much less it is flung whose hand is up by his shoulder (an axe carried there), or it would go through his face. */
  arm: { high: 0.6, fling: 1.0, across: 0.7, bend: 0.5, clav: 0.24, out: 0.2, hang: [0.16, 0.5], hold: [0.55, 2.3], armed: 0.28 },
  /** Both arms as his body is thrown from under them, by the zone: out from his sides, and back behind him, radians. */
  spread: { head: { out: 0.4, back: -0.12 }, chest: { out: 0.1, back: -0.3 }, back: { out: 0.4, back: 0.5 }, leg: { out: 0.42, back: 0.05 }, belly: { out: -0.05, back: -0.3 } } as Partial<Record<string, { out: number; back: number }>>,
  /** His shoulders: come forward over a blow on the chest, drawn back by one behind him, radians. */
  shoulders: { chest: 0.32, belly: 0.16, back: -0.3 } as Partial<Record<string, number>>,
  /** A hand goes to his belly: when it sets out, and how long it stays, seconds (light, heavy). A blow under `from` in weight does not bring it. */
  clutch: { at: 0.06, hold: [0.35, 1.35], from: 0.12 },
  /** He stays folded over it, without breath, for so long (light, heavy)...: how far, and how much of the spring is out of his back meanwhile (`stay`). And then takes one: his ribs up and his shoulders. */
  fold: { hold: [0.15, 0.9], waist: 0.3, ribs: 0.32, head: -0.2, drop: 0.07, back: 0.07, stay: 0.5 },
  wind: { hold: [0.1, 0.5], ribs: 0.12, head: 0.06, shoulders: 0.16 },
  breath: { rise: 0.075, shoulders: 0.1, seconds: 1.1 },
  /** His head hangs a while after a heavy one, and he sways under it. */
  daze: { from: 0.35, hold: 1.5, droop: 0.2, sway: 0.035, hz: 0.75 },
  /** A leg struck: it gives at the knee; then he favours it. `steps`: how much of it is left after each that he takes on it. The rest: what it does while he goes and as he stands (metres, radians). */
  leg: {
    tilt: 0.15, onto: 0.05, heel: 0.42,
    limp: { from: 0.08, light: 0.42, steps: 0.8, gone: 0.09, fade: 0.55, stand: 0.16 },
    going: { dip: 0.055, off: 0.028, lean: 0.085, bow: 0.07, nod: 0.05, arm: 0.2 },
    standing: { off: 0.045, tilt: 0.045, heel: 0.3, lean: 0.04 },
  },
  /** Taken on his guard: how far both arms are driven in upon him. */
  guard: { arm: 0.46, bend: 0.6, clav: 0.17 },
  /** How much of it is laid on him by what he is doing: above his waist, below it, on the arms he is using, and whether he may put a hand to it or limp. `ails`: and of how he carries himself under what ails him (ails/carriage.ts). */
  shares: {
    carried: { up: 1, low: 1, arms: 1, acts: 1, ails: 1 }, // standing or going
    guard: { up: 0.75, low: 1, arms: 0.8, acts: 0, ails: 0.5 },
    walkOn: { up: 0.7, low: 1, arms: 0.3, acts: 0.4, ails: 0.7 }, // drinking or loading as he walks
    reeling: { up: 0.75, low: 0.45, arms: 0.8, acts: 1, ails: 0.4 }, // his own clip has him thrown already
    busy: { up: 0.45, low: 0.5, arms: 0.25, acts: 0, ails: 0 }, // in a blow of his, a shot, a parry
    tumbling: { up: 0.25, low: 0, arms: 0.3, acts: 0, ails: 0 }, // a roll or a spring back
    kneeling: { up: 0.6, low: 0, arms: 0.6, acts: 0, ails: 0.8 },
    seated: { up: 0.8, low: 0, arms: 0.35, acts: 0, ails: 0.6 },
    fallen: { up: 0.5, low: 0, arms: 0.4, acts: 0, ails: 0 },
  },
  share: 16, // a second: how soon one share gives way to another
} as const;

/** One zone's part in what the lens does as he is struck, at a full weight: metres and radians a second it is thrown with (a quarter of a second takes it back). */
export interface ViewKick {
  along: number; // the way the blow goes, level
  down: number;
  roll: number; // over to the side the blow goes to
  pitch: number; // down at the ground before him (below 0: up)
}

/**
 * The picture as he is struck (docs/IMPACT.md §4; render/struckView.ts): one push of the lens the way he is thrown, on a spring that brings it back, never a shake; after it what the place of the blow
 * leaves: a head that swims, a breath that will not come. The Screen shake setting scales what moves the lens, FX intensity what swims.
 */
export const STRUCK_VIEW = {
  light: 0.3, // of a full one, the least a blow does
  hz: 2.3,
  damping: 0.62,
  most: { move: 0.2, turn: 0.042 }, // metres, radians: nothing takes the lens further, blows upon blows
  kicks: {
    head: { along: 1.1, down: 0, roll: 0.55, pitch: -0.22 },
    chest: { along: 2, down: 0.3, roll: 0.16, pitch: 0.12 },
    belly: { along: 1.3, down: 1.4, roll: 0.08, pitch: 0.3 },
    back: { along: 2.4, down: 0.6, roll: 0.1, pitch: 0.26 },
    arm: { along: 1.6, down: 0.1, roll: 0.4, pitch: 0 },
    leg: { along: 1.1, down: 1.7, roll: 0.42, pitch: 0.05 },
  } as const satisfies Record<string, ViewKick>,
  guarded: 0.45,
  jitter: 0.25, // of what the lens shook with whatever struck him: the bite of it, under the push
  /** Struck on the head: from what weight the picture swims, for how long (light, heavy), and how much of it at the most: a second picture beside the first, the edges flowing, the edges soft. */
  daze: { from: 0.12, seconds: [0.7, 2.6], rise: 0.07, ghost: 0.5, ripple: 0.0035, chroma: 0.0022, blur: 1.1, sway: 0.011, hz: 0.42 },
  /** Struck in the belly: his breath is out of him, then comes back, the lens rising and sinking with it a few times: metres, breaths a second. */
  breath: { from: 0.15, after: [0.25, 0.8], heave: 0.028, hz: 0.72, seconds: 3.2, nod: 0.0035 },
} as const;
