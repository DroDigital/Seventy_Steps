/**
 * How a great adversary carries itself, over and above its clips (docs/BOSS_MOTION.md): what each of its bones is to its motion, how it
 * steps, breathes, looks, leans and lets its loose ends follow, and what it holds still on purpose. Data only, read by the life laid over
 * a model's clips (render/models/life). Every angle is in degrees, every length a share of the body's height, every time in seconds; a
 * number given for a body is that body's own, and what it does not say is its kind's (motionKinds.ts).
 */

/** The bones that matter to how a body moves, by name. A side is `L` or `R`, written `*` in a limb's names. */
export interface MotionRig {
  hips?: string; // what the legs and the trunk hang from
  trunk?: readonly string[]; // from the hips up: the last is the chest
  neck?: readonly string[];
  head?: string;
  arms?: readonly ArmRig[]; // those that hang and swing (not those it walks on)
  legs?: readonly LegRig[]; // those that bear its weight
  limbs?: RegExp; // and those that are neither: tentacles, feelers, arms that reach; each is found by its parents
  base?: string; // what one with no legs creeps on: it comes round to the way it goes as feet do (a serpent's coil)
  together?: readonly RegExp[]; // bones that are one thing though they are several (a shape, and the stalk of jelly it stands on), all of a set hanging from the same one: what is done to one is done to all
  rigid?: RegExp; // what is of wood and does not bend: a blow on it is passed on to what bears it
  apart?: RegExp; // and what only stands beside it, though its model hangs it from the same bone (a table by a chair): nothing that is done to the rest of it stirs that
  hinges?: readonly MotionHinge[]; // what turns about one line only
  rides?: RegExp; // what lies in the skin of others than the bone it hangs from (an eye in a mass of jelly): it goes with the skin round it
  sits?: readonly { bones: RegExp; by: readonly [left: number, up: number, ahead: number] }[]; // and where its maker left it standing off that skin, how far it is set down into it (shares of the height), but as a blow of its own strikes with it
}

/** A casement, a shutter, a lid: nothing takes it off its hinge, and a blow on it flings it round on that (render/models/life/hinge.ts). */
export interface MotionHinge {
  bones: RegExp;
  about?: readonly [number, number, number]; // the line it turns about, as what bears it lies at rest (upright)
  within: readonly [least: number, most: number]; // degrees from how it is at rest, between which it is stopped: by its frame, by the wall
  gives: number; // degrees a plain blow at the edge of it would fling it, were nothing in the way
  hz: number; // how quickly the wind has it back where it was
  damp: number;
  bounces: number; // of its speed, what is left it when it bangs against what stops it
  jars?: number; // and what of that goes into what bears it, against a plain blow there (0)
}

export interface ArmRig {
  bones: readonly [shoulder: string | null, upper: string, fore: string, hand: string]; // with `*` for the side
  side: 1 | -1; // 1 its left
  swing?: number; // of a free arm's swing, how much it has (one that carries a thing swings little)
}

/** A limb that bears weight, from the bone it hangs by to the last before what touches the ground: every bone between them is its own. */
export interface LegRig {
  foot: string; // the anchor that touches the ground
  from: string; // the hip or the shoulder
  to: string; // the ankle or the wrist (the same as `from`: a foot with no leg to it, under a hem)
  knee?: string; // where it bends (the next after `from`)
  side: 1 | -1 | 0;
}

/** How it steps. */
export interface MotionSteps {
  /** How far the hips come round toward the way it goes when that is not the way it faces, of the angle between; and the chest, and the feet. */
  turn: { hips: number; chest: number; feet: number };
  /** The longest its stride is drawn out, and the shortest it is taken in, against its clip's. */
  stride: readonly [short: number, long: number];
  lift?: number; // how high a foot is picked up for a step of its own, of the leg's length
  quick?: number; // how long such a step takes, against its size's
  any?: boolean; // it has no front to go by: it goes any way alike, and never backward
}

/** How a walk is carried, degrees each way at a stride of its clip's own length: only what the clip has less of is added. */
export interface MotionCarriage {
  hips: number; // the pelvis turned with the leading leg
  chest: number; // the chest turned against it
  list: number; // the hip dropped on the side whose foot is in the air
  sway: number; // the weight carried over the standing foot (a share of the height)
  bob: number; // the rise and fall (a share of the height)
  arms: number; // the upper arms' swing
  elbow: number; // and how far the elbow gives in it
  arch?: number; // a beast's back, gathered and thrown out again in each bound of a gallop
}

export interface MotionBreath {
  every: number; // seconds a breath at rest
  chest: number; // how far the chest rises back in it
  shoulders: number; // and the shoulders lift
  belly?: number; // and the trunk under it gives
  winded?: number; // how much deeper and quicker it breathes after exertion (1: as deep again and twice as quick)
}

/** The weight taken from one leg to the other as it stands. */
export interface MotionShift {
  every: readonly [number, number]; // seconds between one and the next
  over: number; // seconds it takes
  far: number; // how far the hips go (a share of the height)
  list: number; // the hip that drops
  turn: number; // and the pelvis turned with it
}

export interface MotionGaze {
  chest: number; // how much of its look the chest goes with (the neck and the head have the whole of it between them)
  yaw: number; // as far as it turns to look
  up: number;
  down: number;
  hz: number; // how quickly it follows
  keep?: number; // of the way its clip holds the head, what is left under it (what the clip moves it by is left it)
  plumb?: RegExp; // what hangs from the head by its own weight, and hangs so still as the head is bowed: a beard of feelers, a rope
}

/** What follows on: bones that are carried late by what moves them, swing past and settle. */
export interface MotionSoft {
  bones: RegExp;
  hz: number; // how quickly it comes back
  damp: number; // 1: without swinging past
  share: number; // how much of what moves its parent it is left behind by
  most: number; // degrees, at the most
}

/** A slow stirring that travels down a chain of bones, or through a mass. */
export interface MotionWave {
  bones: RegExp; // each chain of them is found by its parents
  deg: number; // at each joint
  every: number; // seconds
  late: number; // of a wave, how far each joint is behind the one above it
  deeper?: number; // how much more each joint further down has (1: the same)
  still?: number; // of it, what is left while the body strikes (0)
  axes?: readonly [first: number, other: number]; // how much of it goes from side to side (of what lies level; to and fro of what stands or hangs), and how much the other way (1, 0.55)
}

/** A soft body's slow swelling, that goes through it from bone to bone: what widens grows lower. */
export interface MotionSwell {
  bones: RegExp;
  much: number; // of its girth
  every: number; // seconds
  late: number; // of a wave, how far each bone is behind the one that bears it
  tall?: number; // what its height does as its girth grows by one (-0.7: it keeps its bulk; 1: it swells every way)
  still?: number; // of it, what is left while the body strikes (0.2)
}

/** What hangs in the air is never quite where it was. */
export interface MotionHover {
  far: number; // how far it wanders to each side, and to and fro (a share of the height)
  up: number; // and up and down
  every: number; // seconds, about, from one side to the other and back
}

/** The body behind a blow: gathered before it and carried through after, never in it. */
export interface MotionDrive {
  back: number; // the hips drawn back (a share of the height)...
  down: number; // ...and down
  pitch: number; // the trunk leant back, then over
  twist: number; // and wound away from the arm that strikes, then after it
}

/**
 * What a blow is that strikes at nothing of itself (casts.ts reads it off the simulation's own): a thing thrown or loosed, a ray swept
 * round, something called up or let out, a cry, a stare, a drawing in, a blow on the ground, a stepping through to somewhere else, a storm
 * of things let fly.
 */
export type CastKind = 'throw' | 'ray' | 'call' | 'cry' | 'stare' | 'draw' | 'stamp' | 'pass' | 'storm';

/**
 * One pose of a body in such a blow (castPoses.ts). Degrees, and lengths as shares of the height; the side is that of the arm that
 * casts, or the way a ray goes. What a pose does not say goes on from the last that does to the next; as the blow begins and as it is
 * over, all is nought.
 */
export interface MotionPose {
  at: number; // when: 0 as it begins, 1 as it goes off, 2 as that is done, 3 as the blow is over
  ahead?: number; // the hips
  up?: number;
  aside?: number; // toward the side that casts
  lean?: number; // the trunk bowed ahead (less than nought: thrown back)
  turn?: number; // that side's shoulder brought forward (less: drawn back)
  tilt?: number; // and the trunk leant that way
  nod?: number; // the head bowed (less: thrown back), of itself: a trunk that leans leaves it level
  cock?: number; // and laid to that side
  raise?: number; // the shoulders
  off?: number; // the arm that has no part in it, lifted out from the body
  reach?: number; // and swung ahead of it (less: behind)
  swell?: number; // the flesh of one that swells (`Motion.swells`), of its girth
  shake?: number; // how hard it trembles with it
}

/** How its body goes with a blow that strikes at nothing. */
export interface MotionCasts {
  much: number; // of its kind's poses (1: a man's)
  step?: number; // how far a foot goes out into a throw, or down in a stamp, against a man's (1; 0: its feet stay)
  poses?: Readonly<Partial<Record<CastKind, readonly MotionPose[] | null>>>; // its own for a kind of them; null: its body has no part in those
  blows?: Readonly<Record<string, readonly MotionPose[] | null>>; // and for one blow of its own, by the clip's name
}

export interface MotionLean {
  start: number; // degrees for each metre a second it gathers in a second, of a man's height
  pace: number; // degrees at its run, the way it goes
  most: number;
}

/**
 * A small movement laid over whatever it does: some of its parts turned from where they are and back again. A habit is made of these
 * (what it does as it stands), and what one creature alone does about a wound.
 */
export interface MotionStroke {
  bones: RegExp;
  turn: readonly [x: number, y: number, z: number]; // degrees at its furthest, about the body's axes: it leans ahead and looks down, turns to its left, leans to its right
  from?: number; // when it begins and is over again, of the whole gesture's time (0, 1)
  to?: number;
  hold?: number; // of that time, how long it stays at its furthest (0.3)
  beats?: number; // it goes to and fro so many times (a shake, a flutter) and not once there and back
  late?: number; // of the gesture's time, how much later each bone is than the one of these that bears it: it runs to the tip
  /**
   * Whose: `struck` (the side it is done on: the wound's, or the one a habit happens to choose; what lies in the middle as well), `far` (the
   * other), `pair` (both, each its own way about: said for the left one), `own` (these very bones on whichever side, turned as it is said).
   */
  side?: 'struck' | 'far' | 'pair' | 'own';
  move?: readonly [aside: number, up: number, ahead: number]; // and moved so far (shares of the height; aside: to its left, or to the side it is done on): for the hips, its feet staying where they stand
  along?: boolean; // of a wound's answer: it is said for a blow from in front, and turned to the way each one came: what leans back from that leans ahead from one from behind, and aside from one on the flank
  toward?: true; // of a wound's answer: it is said for what is struck at the front of it, and turned to where on it each part stands: a round body with limbs all about it sinks over the one that is cut, whichever that is
  /**
   * And its shapes (its model's morphs, by name) drawn so far: 1 all the way from where its clip has it, 0.5 half of what is left; less than
   * nought, so much of what its clip has of it taken away. A mouth gapes or is shut, an eye is screwed up. It has no side.
   */
  morph?: Readonly<Record<string, number>>;
  size?: readonly [x: number, y: number, z: number]; // and its bones' own sizes, about their joints and along how they lie at rest: 0.3 so much larger, -0.8 so much smaller. A burning eye that no lid shuts is pinched to a slit
}

/** Something of its own laid over one of its clips, where that holds a pose too long, or moves one part and leaves out the rest. */
export interface MotionAdd {
  from: number; // the frames of the clip it is laid over: it is nought at both
  to: number;
  does: readonly MotionStroke[]; // the times of each are shares of that
}

/** A thing that its clips key into a hand while its model hangs it from the breast or the ground (a book, a flute): it goes with the hand (render/models/life/held.ts). */
export interface MotionHold {
  thing: string; // its bone
  by: readonly string[]; // the bones that may have hold of it: whichever is at it in the clip carries it
  near?: number; // of the height: how far off a palm's middle it still lies in it (`HELD.near`)
}

/** Something it does now and then of its own accord, between its blows: as it stands, and as it goes round its quarry. */
export interface MotionHabit {
  every: readonly [number, number]; // seconds from one time to the next, of those it is about no blow in
  over: number; // seconds it takes
  from?: number; // the phase of its fight it has it from (counted from nought), and until which it has it
  until?: number;
  does: readonly MotionStroke[];
}

/** Flesh with no bone in it, or fat, or cloth: a blow dents it, and the dent goes out through it in a ring. */
export interface MotionDent {
  bones: RegExp;
  push: number; // how far it is driven in where it is struck (a share of the height)
  girth: number; // and how much narrower it is there
  reach: number; // how far from there the ring has died away to a third (a share of the height)
  speed: number; // how quickly it goes, heights a second
  hz: number; // how quickly what it passes quivers
  damp: number;
  size?: number; // how tall what is dented is, against the whole body: it gives and quivers as a thing of that size does (1)
  out?: number; // how much of the push goes out from the place, and the rest the way the blow drove (.4; 1 of what `parts`)
  ball?: number; // each of them is a ball: pressed flat the way the blow went, and wide across it, by so much of its width; then round again (a globe, that cannot be flat: pressed small)
  lies?: RegExp; // and those of them that lie on the ground: they cling to it, and the mass goes over them; a blow shoves them along it, and spreads them there, but a little (2026-12-28)
  parts?: boolean; // no steel finds anything in it: it opens about the blade, and closes again
  over?: boolean; // it lies over bones: what is under it answers as such a body does (no: all of it is flesh, and draws back from the blade)
}

/** Parts that shrink from a wound near them, whatever was struck: feelers, eyes on stalks, pods. Or that go for it: hair that is alive, a spare mouth. */
export interface MotionShy {
  bones: RegExp;
  deg: number; // each joint, at the wound itself
  after?: 'place' | 'foe'; // not away from the wound: to the place itself, or for whoever dealt it
  reach: number; // how near it has to be (a share of the height)
}

/** A struck limb with no bone in it: a feeler, a hand of jelly (render/models/life/withdraw.ts). */
export interface MotionShrinks {
  bones: RegExp;
  by: number; // it is drawn into what bears it, so much shorter, of its length
  starts?: number; // but where its clip has it as a bud, smaller than this against how it was made, it starts out of the body to so much
}

/** What this one alone does about a wound, by the part that was struck. */
export interface MotionWince {
  at?: RegExp; // the struck part's name, as its model has it, or its region (`WoundRegion`); none: wherever it is struck
  not?: RegExp; // but not there
  over: number; // seconds it takes
  does: readonly MotionStroke[];
}

export type WoundRegion = 'head' | 'trunk' | 'arm' | 'leg' | 'limb' | 'tail' | 'wing' | 'mass';

/**
 * How it takes a wound (2026-12-27, the author: "make every boss react physically and anatomically in their own fitting correct best way
 * and on different body parts differently"). What was struck is thrown as its weight and its joints let it be; what bears it answers as
 * such a body does; and this says how far each of these holds of this one.
 */
export interface MotionHurt {
  give?: number; // how far a blow throws what it meets, against a man's flesh (1)
  back?: number; // how quickly that comes back, against what its weight would have (1)
  damp?: number; // how soon it is still again (1; less: it swings on, as a rotten joint does)
  knock?: { far: number; hz: number; damp: number; tilt?: number; drop?: number; spin?: number }; // how far the whole of it is driven (a share of the height), how quickly it is back, by how many degrees it goes over with it, and how far what hangs in the air sinks; `spin`: and by how many degrees such a one is turned about its own middle by a blow off that: struck high it tips back, struck low its foot is swept from under it, struck on one side it comes round
  pain?: number; // how much it answers as a living body does: folds over the place, draws the limb in, favours the leg (1; 0: it shows none)
  guard?: number; // of that, how far its arms come to the place (1)
  looks?: number; // how far its look goes to where it was struck, before it comes back to who struck it (0 to 1)
  dwells?: number; // and how long it stays there, seconds (`ANSWER.looks.stays`)
  slow?: number; // how many times longer it is about all this than its size would have it (1)
  clip?: number; // how much of its own clip of being struck plays under it (1)
  loose?: number; // how much of an answer a blow calls for into what hangs loose from it (`ANSWER.loose`; 1: that is flesh of its own)
  light?: readonly { at: RegExp; share: number }[]; // parts (a part's name, or its region) by which a blow drives the body little, however far it throws them: cloth, a leaf on a hinge
  draws?: number; // how far a struck limb of `MotionRig.limbs`, or a tail, is drawn back from the blow (1)
  shrinks?: readonly MotionShrinks[]; // a limb with no bone in it that is drawn in as it is struck, or starts out
  dent?: MotionDent | null;
  shy?: readonly MotionShy[];
  own?: readonly MotionWince[];
}

/**
 * Skin that hangs mostly on the bones `of` is let go by the bones `not`, the further it is from them. `folds`: the two were made as one
 * where they lay against each other, and so many faces about that seam give as a fold of loose skin does (else the raised limb draws a sheet
 * after it). `lone`: they are single points, and hang as those about them do on the bones `of`.
 */
export interface SkinStray { of: RegExp; not: RegExp; folds?: number; lone?: true }

export interface Motion {
  rig?: MotionRig;
  steps?: MotionSteps | null; // null: it has no feet, or none that show
  carriage?: MotionCarriage | null;
  breath?: MotionBreath | null;
  shift?: MotionShift | null;
  gaze?: MotionGaze | null;
  lean?: MotionLean | null;
  drive?: MotionDrive | null;
  casts?: MotionCasts | null; // null: its body has no part in any blow that strikes at nothing
  adds?: Readonly<Record<string, readonly MotionAdd[]>>; // by the clip's name (`speak`; `speak@1`: that phase's own)
  hover?: MotionHover | null;
  slips?: number; // how much of itself it throws into a step aside from a blow (1; less: it is simply somewhere else)
  soft?: readonly MotionSoft[];
  waves?: readonly MotionWave[];
  swells?: readonly MotionSwell[];
  habits?: readonly MotionHabit[];
  holds?: readonly MotionHold[];
  hurt?: MotionHurt | null;
  /** Frames each part is behind the trunk in every clip, at a man's size: the head, the forearm, the hand, the digits. */
  late?: { head: number; fore: number; hand: number; digits: number } | null;
  /** Bones whose gait is turned toward the way it goes: a mass that surges whichever way it means to (`steps.any`). */
  surges?: RegExp;
  /** Bones whose keys in its loops tremble (each kept off its neighbours key by key as it was made): drawn through the middle of it (render/models/life/mend.ts). */
  trembles?: RegExp;
  /** What of it lies on the ground where it comes down to it, and goes not through (a tail, a rope, a tendril's end): each such limb from the bone that bears it (render/models/lying.ts). */
  lies?: RegExp;
  /** How far a link of what hangs in a chain may stand bent against the one before it, degrees, off how its clip has it: softly, so that no stop is seen (render/models/modelPose.ts). */
  bends?: readonly { bones: RegExp; most: number }[];
  /** Where its model's skin hangs in part on bones it has nothing to do with, and is let go by them (render/models/skinStray.ts). */
  skin?: readonly SkinStray[];
  /** Held still on purpose, and why: how much of what is laid on it as it stands is left (0: none). */
  still?: { share: number; why: string } | null;
  /** What is otherwise from a later phase of its fight on (counted from nought): one that has woken, one that has stopped. */
  later?: readonly MotionLater[];
}

/** What may change with its fight's phase: how it holds itself, not what it is built of. */
export type MotionManner = Pick<Motion, 'breath' | 'shift' | 'gaze' | 'lean' | 'carriage' | 'drive' | 'casts' | 'hover' | 'slips' | 'waves' | 'swells' | 'still' | 'hurt'>;
export interface MotionLater extends MotionManner {
  from: number; // the phase
}
