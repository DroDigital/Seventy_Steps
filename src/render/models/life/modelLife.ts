/**
 * The life of a great adversary over its clips (docs/BOSS_MOTION.md; asked for on 2026-12-27: every boss's motion more real and more
 * natural). Its clips say what it does; what the simulation does with it meanwhile they cannot know: which way it goes, how it is
 * stopped and flung about, where its quarry is. So the pose the player has made of them (modelPlayer.ts) is answered here, last of all:
 * its feet are set down where they stay, whichever way it goes, and its legs brought to them; its weight is left behind and rides on;
 * it looks at who it fights; it breathes, shifts its weight and is never quite still, in a held pose as well; its walk goes through its
 * whole body, its blows begin in its feet, and its loose ends follow. All of it is a picture: the simulation knows nothing of it, what a
 * blow does and where it may be struck are as they were, and through the frames a blow strikes at the clip is drawn as it was made.
 * Every number is its creature's (data/motion). No Three.js, and nothing is allocated a frame but a few small tuples.
 */

import type { Cast } from '../../../data/motion/casts';
import { BLEND, BOUNDS, FEET, GAZE, HOLD, PACE, SLIP, STRIKE, SWUNG } from '../../../data/motion/motionTuning';
import type { Motion, MotionManner } from '../../../data/motion/motionTypes';
import { ANSWER } from '../../../data/motion/woundTuning';
import { clipBase } from '../../../data/modelStages';
import type { CreatureModel, ModelClip } from '../modelFormat';
import { morphNames } from '../modelMorphs';
import type { Pose } from '../modelPose';
import { soleOf } from '../skinSole';
import { createAir, type Airing } from './air';
import { createBelly } from './belly';
import { createBuried } from './buried';
import { boundsFrom, createBound, framesAt, layBound, leapOf, sitsUp, stepBound } from './bound';
import { createCarriage, layCarriage } from './carriage';
import { createCasting, layCast, layCoil } from './cast';
import { besideOf, createPassing, layBeside } from './column';
import { createCreep, pullsOf } from './creep';
import { lateness, sampleCurve } from './curve';
import { createDart, layDart, stepDart } from './dart';
import { createDeathFall } from './deathFall';
import { layDrive } from './drive';
import { near, smooth } from './drift';
import type { Swung } from './course';
import { createFallen } from './fallen';
import { createFeet, type Footing } from './feet';
import { createHands } from './hands';
import { footworkOf } from './footwork';
import { gaitOf } from './gait';
import { createLook, layGaze, type Quarry } from './gaze';
import { addsOf, gestureOf, layAdds, layGesture, movedIn } from './gesture';
import { habitsOf, layHabits, type Habits } from './habit';
import { createHeft, layHeft, stepHeft } from './heft';
import { heldOf, holderOf, layHeld } from './held';
import { hingesOf, swingLeaf } from './hinge';
import { calm, createHurt, eyed, hurtingOf, layAnswer, layDents, layHands, layThrows, stepHurt, wounded, type Hurting, type Taking, type Wound } from './hurt';
import { createLeant } from './leant';
import { createLegs } from './legs';
import { createLimp } from './limp';
import { createRounds, layLoops, type Looping } from './loops';
import { follow, gather, led, madeOf, standApart } from './made';
import { mendClips, mendNext } from './mend';
import { createOffFloor } from './offFloor';
import { createOnLegs } from './onLegs';
import { createPace, stepPace, wrap, type Pace, type Went } from './pace';
import { createPlace, type InPlace } from './place';
import { createPlunge } from './plunge';
import { clearPosture, createPosture, layPosture } from './posture';
import { keepShape, layRiders, ridersOf } from './ride';
import { rigOf, staffsOf, underneath } from './rig';
import { createScuttle } from './scuttle';
import { createSerpent } from './serpent';
import { createStrewn } from './strewn';
import { createSetDown } from './setDown';
import { layFlinch, layShovedLast } from './shove';
import { createSlip, laySlip, laySpring, stepSlip, stillSlip } from './slip';
import { keepSwing, softsOf, swingOn, type Softs } from './soft';
import { carryBone, clearLay, createLay, createStand, layOn, layShapes, placeOn, solveBone, solveStand, type Stand } from './stand';
import { breathe, createLungs, createWeight, layBreath, layHover, layShift, layUnrest } from './still';
import { clearOf, momentsOf, soonOf, strikeAt, strikesOf } from './strike';
import { surgeOf, turnSurge } from './surge';
import { layHeave, laySwells, swellsOf, type Swelling } from './swell';
import { createUpheld } from './upheld';
import { layWaves, wavesOf, type Wave } from './wave';
import { roomOf, wheelAt, wheelsFrom, type Wheel } from './wheel';
import { createWielded } from './wielded';
import { shortOf } from './withdraw';

/** What the player has just made its pose of. */
export interface Playing {
  gait: { clip: ModelClip; phase: number } | null; // the loop its legs walk it by
  turn: { clip: ModelClip; phase: number } | null; // or the one they turn it by where it stands
  loops: readonly Looping[]; // all its loops that are heard in what is drawn, as loud as each is (loops.ts)
  clip: ModelClip | null; // a move's clip...
  frame: number; // ...and how far into it
  strikes: boolean; // that move is a blow
  cast: Cast | null; // and one that strikes at nothing of itself: what it is and when it goes off, in the clip's frames
  slip: number | null; // it steps aside from one, and has no clip for that: how far into it, frames
  whole: boolean; // an act has its whole body
  act: { clip: ModelClip; frame: number } | null; // the act it is about, whole or laid over what it does
  words: { clip: ModelClip; frame: number; loud: number } | null; // and its `speak` loop, as loud as its voice is
  dying: boolean;
  aloft: boolean;
  bowed: number; // how far down it is in its stoop, its head where it can be struck: 0 to 1
}

/** How it has gone since it was last drawn, and what it has to do with. */
export interface Lived {
  time: number;
  dt: number;
  went: Went | null; // null: it was put somewhere else
  quarry: Quarry | null;
  stage: number; // the phase of its fight whose clips it plays, from nought
  placed?: InPlace; // of one that cannot walk: how it stands in its place, where the simulation keeps that
}

export interface Life {
  /** The way it goes, as its legs have it. */
  readonly pace: Pace;
  /** How quick it is to its legs, metres a second: to the side and backward it breaks into a run later. */
  quick(went: Went, dt: number): number;
  /** Where its walk's loop is now, in turns of it, `cycle` having been where it was; `most`: the turns a second its maker allows; `springs`: it is out of the way of a blow, not in steps (`slips`) but in one leap. */
  tread(went: Went, dt: number, moving: boolean, walk: ModelClip, run: ModelClip, mix: number, cycle: number, most: number, springs: boolean): number;
  /** The same of its turning loop, as it comes round where it stands; `begins`: it has not been turning till now. */
  wheel(clip: ModelClip, cycle: number, dt: number, begins: boolean): number;
  /** A clip's pose at a frame, as curves, each part in its own time. */
  sample(clip: ModelClip, frame: number, out: Pose): void;
  /** How fast that goes round, turns a second (backward: less than nought). */
  readonly turning: number;
  /** Whether it goes in bounds, and sets its feet down when those have it (bound.ts), not by its loop's own marks. */
  readonly bounds: boolean;
  /** Seconds bone `b` takes over a change of clip, `soon` seconds from a strike (Infinity: none is coming). */
  over(b: number, soon: number): number;
  /** The whole of it laid on the pose about to be drawn. */
  lay(pose: Pose, lived: Lived, now: Playing): void;
  /** A blow has landed: it is thrown by it and answers it, by the part it landed on, from the next picture on (hurt.ts). */
  wound(w: Wound): void;
  /** How much of its own clip of being struck is to play under that, 0 to 1. */
  readonly flinch: number;
  /** Whether its legs are long enough to step aside from a blow (else it springs, in its run). */
  readonly slips: boolean;
  /** Whether it sets a foot down there itself (the name of an anchor): its loops' own steps on the spot are not to be told of. */
  sets(foot: string): boolean;
  /** Whether it is a serpent, whose body goes its own way over the ground. */
  readonly crawls: boolean;
  /** Whether it has feet that it steps with itself: no loop is to shuffle them round as a blow turns it. */
  readonly treads: boolean;
  /** Tells of each foot that has just come down in a step of its own. */
  landed(tell: (foot: string) => void): void;
}

const STAYS = [0, 0] as const;
const IDLE: Went = { left: 0, ahead: 0, yaw: 0 };
const WALKS = new Set(['walk', 'run']); // the loops that carry it over the ground

/** How it holds itself in one phase of its fight. */
interface Manner extends MotionManner {
  stirs: readonly Wave[];
  lobes: readonly Swelling[];
  hurting: Hurting;
  habits: Habits | null;
  plumb: readonly number[]; // what hangs from its head by its own weight: the first bone of each
  softs: Softs;
}

export function createLife(model: CreatureModel, motion: Motion, size: number = model.height, seed = 0): Life {
  const n = model.bones.length;
  const spot = new Float32Array(3);
  const root = Math.sqrt(Math.max(PACE.smallest, size) / PACE.man); // the time its size takes, against a man's
  const rig = rigOf(model, motion);
  mendClips(model, rig, motion.trembles, motion.strewn);
  const [idle, walkClip] = [model.clips.get('idle')!, model.clips.get('walk')];
  const stood = gaitOf(model, rig, idle, false);
  const steps = motion.steps ?? null;
  const feet = steps && rig.legs.length ? createFeet(model, rig, steps, stood, root) : null;
  const aloft = (at: Stand, i: number): number => { // how high foot `i` is over where it is on the ground
    placeOn(model, at, rig.legs[i].point.bone, rig.legs[i].point.at, spot, 0);
    return spot[1] - stood.feet[i].floor - FEET.low * rig.legs[i].length;
  };
  const hands = steps && rig.hands.length ? createHands(model, rig, steps, root) : null;
  const bound = feet && steps?.bounds ? createBound(model, rig) : null;
  const long = rig.hips >= 0 && rig.chest >= 0 ? model.bones[rig.chest].at[2] - model.bones[rig.hips].at[2] : 0; // from its hips to its chest
  const legs = feet ? createLegs(model, rig, feet, ['idle', 'walk', 'run'].flatMap((name) => model.clips.get(name) ?? []), root) : null;
  const tall = rig.legs.length ? Math.max(...rig.legs.map((l) => l.length)) : 0; // how long its legs are
  const sheets = new Set(model.drapes.flatMap((d) => d.columns.flat()));
  const hangs = new Set([...model.chains.flatMap((c) => [...c.bones]), ...sheets]); // (what hangs loose has its own way of following: modelPose.ts, modelDrape.ts)
  const named = (...which: readonly (RegExp | undefined)[]): number[] => model.bones.flatMap(({ name }, i) => (which.some((w) => w?.test(name)) ? [i] : []));
  const drags = named(motion.lies, motion.trails?.bones, motion.limp?.of); // (and what the ground has the end of is laid on it last: lying.ts, dragged.ts)
  const softs = softsOf(model, motion.soft ?? [], root, hangs);
  const springs = new Set([softs, ...(motion.later ?? []).flatMap(({ soft }) => (soft ? [softsOf(model, soft, root, hangs)] : []))].flatMap(({ list }) => list.map(({ bone }) => bone))); // (all that ever swings on a spring)
  const surge = motion.surges ? surgeOf(model, idle, motion.surges) : null;
  const plumbOf = (which?: RegExp): number[] => (which ? model.bones.flatMap((b, i) => (which.test(b.name) && !which.test(model.bones[b.parent]?.name ?? '') ? [i] : [])) : []);
  const manners: Manner[] = [];
  const mannerAt = (stage: number): Manner => {
    if (!manners[stage]) {
      const manner: MotionManner = Object.assign({}, motion, ...(motion.later ?? []).filter((l) => l.from <= stage));
      const habits = (motion.habits ?? []).filter(({ from = 0, until = Infinity }) => from <= stage && stage < until);
      manners[stage] = {
        ...manner, softs: manner.soft === motion.soft ? softs : softsOf(model, manner.soft ?? [], root, hangs), stirs: wavesOf(model, manner.waves ?? [], hangs), lobes: swellsOf(model, manner.swells ?? []), hurting: hurtingOf(model, manner.hurt ?? {}, root, sheets),
        habits: habits.length ? habitsOf(model, habits, seed, root) : null, plumb: plumbOf(manner.gaze?.plumb),
      };
    }
    return manners[stage];
  };
  const pace = createPace();
  const heft = createHeft();
  const casting = createCasting();
  const adds = motion.adds ? addsOf(model, motion.adds) : null;
  const besides = motion.aside ? gestureOf(model, motion.aside, SLIP.own / 60) : null; // what is its own in a step aside from a blow...
  let [asideAt, asideTo]: [number, 1 | -1] = [Infinity, 1]; // ...how far into that it is, frames, and the side it goes to
  const words = new Map<ModelClip, ReadonlySet<number>>(); // what it moves as it speaks
  const wordsOf = (clip: ModelClip): ReadonlySet<number> => {
    let moves = words.get(clip);
    if (!moves) words.set(clip, (moves = adds ? movedIn(adds, clip) : new Set()));
    return moves;
  };
  const place = motion.place ? createPlace(model, motion.place, size) : null; // it cannot walk, and what of it is part of the place stays where it is
  const setDown = motion.sets ? createSetDown(model, rig.hips, motion.sets) : null; // what it steps into stands where it was set down
  const rounds = createRounds();
  const things = motion.holds ? heldOf(model, rig, motion.holds) : null;
  const serpent = motion.serpent ? createSerpent(model, motion.serpent, idle, root) : null;
  const look = createLook(seed);
  const lungs = createLungs(seed);
  const weight = createWeight(seed);
  const posture = createPosture(rig.arms.length);
  const carriage = createCarriage(rig.arms.length);
  const [clipStand, stand, lay] = [createStand(n), createStand(n), createLay(n, morphNames(model).length)];
  const made = madeOf(model, motion.rig);
  const hinges = hingesOf(model, motion.rig?.hinges);
  const riders = ridersOf(model, motion.rig, made);
  const hurt = createHurt(model, rig, root, hangs, sheets, (b) => springs.has(b) || hangs.has(b), !!legs, motion, ['idle', 'walk', 'run'].flatMap((name) => model.clips.get(name) ?? []), made, hinges, riders);
  const taking: Taking = { dying: false, blow: false, spent: false, soon: Infinity, reels: false, living: 1, strike: 0, bowed: 0 };
  const share: [answer: number, thrown: number] = [0, 0];
  const scale = size / model.height;
  const foot = motion.sole ? soleOf(model) : null; // what a mass stands on that has no feet
  const strewn = motion.strewn ? createStrewn(model, motion.strewn, root, seed) : null; // the arms it lays on the ground about itself
  const scuttle = motion.scuttles ? createScuttle(model, motion.scuttles, root) : null; // and the small hands that go along under it of themselves
  const staffs = staffsOf(rig).map(({ bones }) => bones[bones.length - 1]); // what it leans on is kept where it stands as a leg is, till it dies...
  const wields = named(motion.wields).filter((b) => !staffs.includes(b)); // ...and what is stiff in its hand
  const wielded = wields.length ? createWielded(model, wields, rig.hips) : null;
  const leant = staffs.length ? createLeant(model, staffs) : null;
  const creep = foot && createCreep(model, foot, motion.sole!, root, seed, pullsOf(motion.sole!, rig, feet?.down));
  const bears = motion.sole?.clears && createOffFloor(model, motion.sole.clears);
  const strides = !!feet && SLIP.far < SLIP.strides * tall * scale; // it can step aside from a blow
  const slip = createSlip(rig);
  const borneOn: Went = { left: 0, ahead: 0, yaw: 0 }; // how what hangs from it feels it go: as it is carried aside that is not at its full pace from the first
  const air = motion.borne ? createAir(model, rig, motion.borne, motion.toes, motion.trails?.bones, root) : null; // what goes in the air, and stands between whiles
  const fallen = motion.falls ? createFallen(model, motion.falls) : null; // what comes off it, and lies where it fell
  const buried = createBuried(model, rig); // what of it lies in the ground cannot turn there
  const upheld = motion.upheld ? createUpheld(model, motion.upheld) : null; // what it holds up off the ground of its own strength
  const deathFall = place ? null : createDeathFall(model, rig, new Set([...hangs, ...drags, ...wields, ...named(motion.falls)]), !serpent, fallen?.off ?? null, root); // it dies, and lies where it comes down
  const belly = motion.belly && rig.hips >= 0 ? createBelly(model, rig.hips, motion.belly, root) : null; // what goes low over the ground, and is lifted off it as it goes
  const limp = motion.limp ? createLimp(model, motion.limp, motion.lies, root) : null; // the rope it has in its teeth
  const onLegs = motion.steps && !motion.serpent && !motion.sole ? createOnLegs(model, rig, motion, idle) : null; // what of it is not to go into the ground (a mass lies on it)
  const plunge = motion.plunges ? createPlunge(model, motion.plunges, root) : null; // where it goes down into the ground
  const airing: Airing = { went: IDLE, time: 0, dt: 0, move: null, moments: null, frame: 0, strike: 0, amount: 1, alive: 1, fresh: true };
  const goesOn = motion.place ? 'place' : motion.borne || (motion.hover && !motion.steps) ? 'air' : 'feet';
  const dart = motion.darts ? createDart() : null; // and what has no legs to spring aside with
  const passing = rig.follows || rig.hung ? createPassing((rig.hung ?? rig.trunk).length, rig.follows * root) : null;
  const beside = motion.rig?.beside && rig.hips >= 0 ? besideOf(model, motion.rig.beside, [rig.hips, ...rig.trunk]) : null;
  let slips = 0; // how far it is about a step aside...
  let leaps = 0; // ...and about one that it has a clip for
  let stageNow = 0;
  let [stepsFree, standing] = [true, true]; // it is about no blow of its own; it does nothing but stand
  const quickest = walkClip ? Math.max(0.5, (model.clips.get('run') ?? walkClip).stride * 60 / (model.clips.get('run') ?? walkClip).frames) : 1;
  let [sought, circles] = [0, 0]; // where its quarry was round it when last drawn, off its facing, and how fast he goes round it, radians a second
  let [minding, mindingV] = [1, 0]; // how much of its hands it has for a wound, and how fast that changes
  let reels = 0; // how far a blow has just put it out: it looks at nobody
  let drawnAt = -Infinity;
  let legsAre = ''; // what its legs were about when last drawn
  let rate = 0; // the turns a second its walk's loop goes round
  let glides = false; // it is carried quicker than its legs can go
  let springing = false; // it is in the one great bound out of the way of a blow
  const wheel: Wheel = { rate: 0, round: 0 }; // and how its turning loop goes round, where it stands
  const strode: { clip: ModelClip | null; phase: number; rate: number } = { clip: null, phase: 0, rate: 0 }; // the loop it walks by, or walked by till now, and the turns a second that goes round
  let [surged, surges] = [0, 0]; // the way a mass surges, off its facing, and how far that is so
  let [alive, held, within, still, eased, walks, runs, busy, acts] = [1, 1, 1, 1, 1, 0, 0, 0, 0]; // how much of the life is on: less as it dies, under an act (of the feet, and of the rest of it); how far it stands, is about no move and no act, walks, runs, is about a move of its own, and about any move or act

  // how late each bone comes in a clip, frames
  const late = new Float32Array(n);
  let latest = 0;
  if (motion.late) {
    const below = (b: number): number[] => (b < 0 ? [] : underneath(model, b));
    const set = (bones: readonly number[], frames: number): void => {
      for (const b of bones) if (b >= 0) latest = Math.max(latest, (late[b] = frames * root));
    };
    set([rig.head], motion.late.head);
    set(below(rig.head), motion.late.head);
    for (const a of rig.arms) {
      if (rig.legs.some((l) => l.bones.includes(a.upper))) continue; // (it leans on a cane: its joints are keyed together, for the tip to stay where it is set down)
      set([a.fore], motion.late.fore);
      set([a.hand], motion.late.hand);
      set(below(a.hand), motion.late.digits);
    }
  }
  // and how long each takes over a change of clip
  const over = new Float32Array(n);
  {
    const base = Math.min(BLEND.within[1], Math.max(BLEND.within[0], BLEND.man * root));
    over.fill(base);
    const set = (bones: readonly number[], by: number): void => {
      for (const b of bones) if (b >= 0) over[b] = Math.min(BLEND.within[1], base * by);
    };
    set(rig.crown, BLEND.head);
    for (const a of rig.arms) {
      set([a.upper, a.fore, a.hand], BLEND.arms);
      set(underneath(model, a.hand), BLEND.ends);
    }
    set(softs.list.filter((s) => /tail|tress|lock/i.test(model.bones[s.bone].name)).map((s) => s.bone), BLEND.ends);
    for (const { bones, falls } of motion.bends ?? []) for (const b of falls ? named(bones) : []) over[b] = Math.min(BLEND.falls, base * falls!); // (from flying out to hanging down takes the time it takes to fall)
  }

  /** How far a beast's hips go aside for its chest to stay where it is as they come round by `turn` and the chest by `chest`. */
  const aside = (turn: number, chest: number): [x: number, z: number] => {
    if (rig.hips < 0 || !rig.trunk.length || Math.abs(turn) < 1e-4) return [0, 0];
    let [x, z] = [0, 0];
    let from = rig.hips;
    rig.trunk.forEach((to, i) => {
      const a = turn + ((chest - turn) * i) / rig.trunk.length;
      const [dx, dz] = [clipStand.p[to * 3] - clipStand.p[from * 3], clipStand.p[to * 3 + 2] - clipStand.p[from * 3 + 2]];
      const [c, s] = [Math.cos(a), Math.sin(a)];
      [x, z] = [x + dx * c + dz * s - dx, z - dx * s + dz * c - dz];
      from = to;
    });
    return [-x, -z];
  };

  /** How far it has still to come round to face `quarry`, radians, + to its left, as far on as he will have gone by the time a foot of its is down; Infinity if it comes round for something else. */
  const yetTo = (quarry: Quarry | null, { yaw }: Went, dt: number): number => {
    const turns = Math.sign(pace.yaw) || 1;
    if (!quarry) return turns * Infinity;
    const at = Math.atan2(quarry.left, quarry.ahead);
    if (dt > 0) circles += (wrap(at - sought + yaw) / dt - circles) * near(0.1, dt);
    sought = at;
    const yet = at + circles * FEET.air * 2 * root;
    return Math.abs(at) > 0.05 && at * turns < 0 ? turns * Infinity : yet;
  };

  const stoodAt = (i: number): readonly [number, number] => stood.feet[i].mid;

  return {
    pace,
    get turning() {
      return pace.back ? -rate : rate;
    },
    quick(went, dt) {
      const [left, ahead] = [went.left / Math.max(dt, 1e-4), went.ahead / Math.max(dt, 1e-4)];
      return Math.hypot(left * PACE.sidelong, ahead < 0 ? ahead * PACE.backing : ahead);
    },
    tread(went, dt, moving, walk, run, mix, cycle, most, springs) {
      const off = moving && pace.going < 0;
      if (springing && !moving) pace.stays = SLIP.spring.stays;
      const stride = walk.stride + (run.stride - walk.stride) * mix || 1;
      const frames = walk.frames + (run.frames - walk.frames) * mix;
      const gait = moving ? gaitOf(model, rig, mix > 0.5 ? run : walk, true) : null;
      let under = Math.hypot(went.left, went.ahead);
      if (gait?.feet.length && under > 0) under = gait.feet.reduce((sum, { mid }) => sum + Math.hypot(went.left + went.yaw * mid[1], went.ahead - went.yaw * mid[0]), 0) / gait.feet.length;
      const over = stepPace(pace, went, under / Math.max(dt, 1e-4), dt, moving, (stride * 60) / frames, root, steps);
      const bounded = !!bound?.on;
      if (bound) stepBound(bound, steps!.bounds!, moving, pace.under);
      if (!gait) {
        springing = false;
        return cycle;
      }
      if (bound?.on) { // (as long as its speed asks, and as many of them as that takes)
        if (springs && under > 0) { // (or a single one, from its hind feet to its hands)
          const [from, to] = leapOf(bound, rig, under);
          const gone = (to - from) / SLIP.carried;
          rate = dt > 0 ? gone / dt : 0;
          glides = false;
          const leapt = springing ? cycle : pace.back ? to : from;
          springing = true;
          return leapt + (pace.back ? -gone : gone);
        }
        springing = false;
        const gone = under / bound.long;
        rate = dt > 0 ? gone / dt : 0;
        glides = false;
        return (off || !bounded ? boundsFrom(bound, rig, pace.back) : cycle) + (pace.back ? -gone : gone);
      }
      const hind = Math.max(0, rig.legs.findIndex((l) => l.side === 1 && !l.fore));
      if (off) cycle = feet ? feet.sets(gait, pace) : 0.06;
      else if (over && gait.feet.length) cycle = 2 * gait.feet[hind].stands - cycle; // (from the way it went to the way it goes: the same foot in the same place, the loop the other way about)
      const wants = under / (stride * pace.stride);
      const gone = Math.min(wants, (springs ? (SLIP.spring.rounds * 60) / SLIP.carried : most) * dt);
      rate = dt > 0 ? gone / dt : 0;
      glides = wants > FEET.glides * gone;
      return cycle + (pace.back ? -gone : gone);
    },
    wheel(clip, cycle, dt, begins) {
      const gait = gaitOf(model, rig, clip, false);
      wheelAt(clip, pace.yaw, bound ? Infinity : roomOf(model, rig, gait), motion.wheels ?? 1, wheel); // (who goes in bounds comes round in them, and sets no paw beside the other)
      const from = begins && feet ? wheelsFrom(gait, rig, Math.sign(wheel.round) || 1) : cycle;
      return from + Math.sign(wheel.round) * wheel.rate * dt;
    },
    get bounds() {
      return !!bound?.on;
    },
    sample(clip, frame, out) {
      const own = bound?.on && WALKS.has(clipBase(clip.name)) ? framesAt(bound, clip, gaitOf(model, rig, clip, true), frame / clip.frames) : null;
      if (!latest) return sampleCurve(clip, frame, out, null, 0, own);
      const much = clip.loop ? 1 : lateness(clearOf(momentsOf(rig, clip), frame, clip.frames), latest);
      sampleCurve(clip, frame, out, late, much, own);
    },
    over: (b, soon) => Math.max(0.05, Math.min(bound?.on ? BOUNDS.flat : Infinity, over[b], soon * BLEND.strike)),
    wound(w) {
      if (drawnAt === -Infinity) return;
      const { hurting } = mannerAt(stageNow);
      const holder = things ? holderOf(things, w.bone) : -1;
      wounded(hurt, hurting, model, rig, stand, holder < 0 ? w : { ...w, bone: holder }, feet, stepsFree, standing, size, root);
      lungs.effort = Math.min(1, lungs.effort + ANSWER.labours * (0.4 + w.weight) * (hurting.spec.pain ?? 1));
    },
    get flinch() {
      return hurt.flinch;
    },
    slips: strides,
    crawls: !!serpent,
    treads: !!feet,
    sets: (foot) => !!feet && rig.legs.some((l) => l.foot === foot),
    landed(tell) {
      place?.knocks.forEach(tell);
      if (feet) for (const i of feet.landed) tell(rig.legs[i].foot);
    },
    lay(pose, { time, dt, went, quarry, stage, placed }, now) {
      mendNext(model);
      const fresh = time - drawnAt > 0.25 || !went;
      const gone = went ?? IDLE;
      const manner = mannerAt(stage);
      [drawnAt, stageNow, stepsFree] = [time, stage, !now.strikes || !now.clip];
      // how much of it all there is to lay
      const cast = now.clip && now.strikes ? now.cast : null;
      const strike = now.clip && now.strikes && (!cast || cast.kind === 'stamp') ? strikeAt(momentsOf(rig, now.clip), now.frame, root) : 0; // (what strikes at nothing of itself has nothing to be true to: its body goes with it all the way)
      if (surge) { // (and as it stops, what its walk has left in it goes out the way it went)
        if (now.gait) surged = fresh || surges < 0.05 ? pace.path : wrap(surged + wrap(pace.path - surged) * near(PACE.come * root, dt));
        surges += ((now.clip ? 0 : 1) - surges) * near((now.clip ? 0.06 : 0.2) * root, dt);
        turnSurge(pose, surge, surged, surges * (1 - strike));
      }
      const strikesAt = now.clip && now.strikes ? now.cast?.from ?? now.clip.markers.hit0?.[0] ?? -1 : -1;
      place?.lay(pose, placed, fresh ? null : gone, now.frame <= strikesAt ? (strikesAt - now.frame) / 60 : Infinity, dt);
      setDown?.lay(pose, now.clip, now.frame, fresh && !now.dying ? null : gone, dt); // (one that dies goes nowhere: a picture that took too long does not put him by another)
      solveStand(model, pose, clipStand);
      buried.see(clipStand);
      fallen?.see(pose, dt);
      if (fresh) {
        [alive, held, within, still, eased, walks, busy, acts] = [now.dying ? 0 : 1, now.whole ? 0 : 1, now.whole ? HOLD.within : 1, now.gait || now.clip ? 0 : 1, now.clip ? 0 : 1, now.gait ? 1 : 0, now.clip ? 1 : 0, now.clip || now.act ? 1 : 0];
        manner.softs.live = false; // (those of a phase it was not in till now begin from rest as well: they have never been kept)
        calm(hurt);
        reels = 0;
        stillSlip(slip);
        slips = leaps = 0;
        Object.assign(heft, createHeft());
        if (dart) Object.assign(dart, createDart());
        if (passing) passing.live = false;
        rounds.live = false;
        casting.coil.left = 0;
        heft.was = [pace.left, pace.ahead];
        carriage.live = false;
        feet?.forget();
        legs?.forget();
        hands?.forget();
      }
      alive += ((now.dying ? 0 : 1) - alive) * near(HOLD.dying * 0.4, dt);
      const under = now.whole ? 0 : now.act ? HOLD.act : 1;
      held += (under - held) * near(under < held ? HOLD.whole * 0.5 : HOLD.back * 0.5, dt);
      within += ((now.whole ? HOLD.within : under) - within) * near(HOLD.whole * 0.5, dt);
      const stands = !now.gait && !now.clip && !now.aloft && now.slip === null ? 1 : 0;
      standing = stands === 1;
      still += (stands - still) * near(stands ? 0.5 * root : 0.12 * root, dt);
      const atEase = !now.clip && !now.aloft && !now.act && now.slip === null ? 1 : 0;
      eased += (atEase - eased) * near(atEase ? 0.3 * root : 0.12 * root, dt);
      walks += ((now.gait ? 1 : 0) - walks) * near((now.gait || now.clip ? 0.1 : SWUNG.stops) * root, dt);
      busy += ((now.clip ? 1 : 0) - busy) * near(0.12 * root, dt);
      acts += ((now.clip || now.act ? 1 : 0) - acts) * near(0.12 * root, dt);
      if (now.gait) {
        runs += ((clipBase(now.gait.clip.name) === 'run' ? 1 : 0) - runs) * (carriage.live ? near(0.16 * root, dt) : 1);
        [strode.clip, strode.phase, strode.rate] = [now.gait.clip, now.gait.phase, pace.back ? -rate : rate];
      } else if (walks < 0.005 || fresh) [strode.clip, carriage.live] = [null, false];
      else strode.phase += strode.rate * dt; // (its arms swing on as it stops, less and less)
      const living = alive * held;
      const clear = (1 - strike) * (1 - now.bowed);
      const free = living * clear;
      const able = alive * within * clear; // what of it asks nothing of its feet
      const statue = 1 - still * (1 - (manner.still?.share ?? 1)); // what is held still on purpose is so as it stands
      const height = model.height;
      const moments = now.clip ? momentsOf(rig, now.clip) : null;
      taking.dying = now.dying;
      taking.blow = !!now.clip && now.strikes;
      const strikes = now.clip && !cast ? strikesOf(rig, now.clip) : null;
      const blows = strikes?.length ? strikes : moments;
      taking.spent = cast ? now.frame > cast.to + STRIKE.after : !!blows?.length && now.frame > blows[blows.length - 1][1] + STRIKE.after * 0.5;
      taking.soon = cast ? Math.max(0, cast.from - now.frame) / 60 : soonOf(blows, now.frame);
      taking.reels = !!now.clip && !now.strikes;
      const put = now.clip && !now.strikes && !now.dying && clipBase(now.clip.name) !== 'evade' ? 1 - smooth((now.frame / now.clip.frames - GAZE.reels[0]) / (GAZE.reels[1] - GAZE.reels[0])) : 0;
      reels = Math.max(put, reels * (1 - near(0.15 * root, dt))); // (at once, and let go of in its own time)
      taking.living = living;
      taking.strike = strike;
      taking.bowed = now.bowed;
      stepHurt(hurt, manner.hurting, taking, dt, root, height, share);
      const [answer, thrown] = share;
      const mind = now.clip ? (now.strikes ? 0 : ANSWER.reeling) : 1;
      if (fresh) [minding, mindingV] = [mind, 0];
      else { // (a blow of its own, or a reel, takes its hand off the place, and after a reel it goes there again: as an arm does that, and not from one picture to the next; and it is where the blow has it before that strikes)
        const w = Math.max((mind < minding && !now.strikes ? ANSWER.minds.reels : ANSWER.minds.leaves) / root, now.strikes ? ANSWER.minds.before / Math.max(0.02, taking.soon) : 0);
        const e = Math.exp(-w * dt);
        const off = minding - mind;
        const k = (mindingV + w * off) * dt;
        [minding, mindingV] = [mind + (off + k) * e, (mindingV - w * k) * e];
      }
      const minds = Math.max(0, minding) * (1 - strike) * answer; // how far its hands go to where it is hurt

      // the sum of what is asked of it
      clearPosture(posture);
      clearLay(lay);
      const leapt = now.clip && clipBase(now.clip.name) === 'evade' ? (now.frame * SLIP.frames) / now.clip.frames : null; // (some have a leap of their own)
      leaps += ((leapt !== null ? 1 : 0) - leaps) * near((leapt !== null ? 0.02 : 0.12) * root, dt);
      const rides = strides || serpent ? now.slip : null;
      const felt = leapt ?? rides ?? (place ? now.slip : null);
      stepHeft(heft, pace, gone.left / Math.max(dt, 1e-4), gone.ahead / Math.max(dt, 1e-4), fresh ? 0 : dt, height, root, manner.lean ?? null, quickest, felt !== null ? 'steps' : now.slip !== null && now.slip < SLIP.carried ? 'springs' : null, !!manner.gaze && rig.head >= 0);
      const steppedAt = strides ? now.slip : null;
      slips += ((now.slip !== null ? 1 : 0) - slips) * near((now.slip !== null ? 0.02 : 0.12) * root, dt);
      layHeft(posture, rig, heft, free, tall, 1 - slips, height, goesOn);
      const began = now.slip ?? leapt;
      if (began !== null) {
        if (began < 3 && Math.abs(gone.left) > 1e-4) asideTo = gone.left < 0 ? -1 : 1;
        asideAt = began;
      } else asideAt = now.clip || now.act ? Infinity : asideAt + dt * 60;
      const lagged = [slip.lag[0], slip.lag[1]];
      stepSlip(slip, rig, felt, rides !== null, gone, pace, stoodAt, fresh ? 0 : dt, root, SLIP.far / scale, manner.slips ?? 1);
      const heeds = slip.draws || !slip.on ? 0 : leapt !== null ? SLIP.heeds : 1;
      [borneOn.left, borneOn.ahead, borneOn.yaw] = heeds ? [(gone.left + slip.lag[0] - lagged[0]) * heeds, (gone.ahead + slip.lag[1] - lagged[1]) * heeds, gone.yaw] : [gone.left, gone.ahead, gone.yaw];
      if (dart) {
        stepDart(dart, now.slip, gone, fresh ? 0 : dt, root);
        layDart(posture, dart, free * (manner.slips ?? 1), height);
      } else if (now.slip !== null && felt === null) laySpring(posture, now.slip, free * (manner.slips ?? 1), tall, scale);
      laySlip(posture, rig, slip, free * (manner.slips ?? 1), height, hurt.level);
      if (steps) {
        posture.hips[1] += pace.hips * living;
        posture.chest[1] += pace.chest * living;
        if (rig.base >= 0 && !serpent) lay.turn[rig.base * 3 + 1] += pace.feet * living;
      }
      const [heldX, heldZ] = steps ? aside(pace.hips * living, pace.chest * living) : [0, 0]; // (what its hips go aside by for its chest to stay where it is...)
      const chests = steps?.about ?? 1; // (...or as much of that as has its middle stay there)
      const swung: Swung = [heldX * chests, heldZ * chests, heldX * (chests - 1), heldZ * (chests - 1)];
      posture.move[0] += swung[0];
      posture.move[2] += swung[1];
      if (serpent) posture.move[1] += serpent.rise * (1 - strike);
      if (manner.carriage && strode.clip) {
        const much = walks * free * Math.min(1.25, pace.stride) * (1 - 0.35 * Math.abs(Math.sin(pace.path))) * (1 - (bound?.much ?? 0));
        layCarriage(posture, rig, manner.carriage, carriage, gaitOf(model, rig, strode.clip, true), strode.phase, much, runs, height, dt, root);
      }
      if (bound && strode.clip) {
        const bounds = !!now.gait && bound.on;
        bound.much += ((bounds ? 1 : 0) - bound.much) * near((bounds ? BOUNDS.comes : BOUNDS.goes) * root, fresh ? Infinity : dt);
        layBound(posture, bound, rig, steps!.bounds!, strode.phase, walks * free, height, long);
      }
      if (manner.breath) {
        const labour = now.clip ? (now.strikes ? 0.9 : 0.8) : now.gait ? Math.min(1, 0.2 + (0.5 * pace.speed) / quickest) : 0;
        breathe(lungs, manner.breath, labour, dt, root);
        layBreath(posture, rig, manner.breath, lungs, able * statue);
      }
      if (manner.shift) layShift(posture, manner.shift, weight, dt, free * still * statue, height, root);
      if (air) {
        [airing.went, airing.time, airing.dt, airing.move, airing.moments, airing.frame, airing.strike, airing.amount, airing.alive, airing.fresh] = [gone, time + seed * 60, dt, now.clip?.name ?? null, now.strikes ? moments : null, now.frame, strike, living, alive, fresh];
        air.bear(posture, airing);
      }
      if (manner.hover) layHover(posture, manner.hover, time + seed * 60, able * statue * (air?.loose ?? 1), living, height, root);
      layUnrest(posture, rig, time / root + seed * 40, able * statue * (0.5 + 0.5 * still));
      const about = now.whole ? 1 : cast && GAZE.aims.includes(cast.kind) ? busy * GAZE.aimed : busy;
      if (manner.gaze) layGaze(posture, rig, manner.gaze, look, clipStand, eyed(hurt, model, clipStand, quarry), pace.yaw, dt, able * (rig.head < 0 ? 1 : buried.out[rig.head]), about, acts, reels, root); // (it finds them as it comes up, and not before)
      let heave = 0;
      if (manner.drive && now.clip && now.strikes && !cast) layDrive(posture, model, rig, manner.drive, now.clip, now.frame, free);
      if (manner.casts && now.clip && cast) heave = layCast(posture, model, rig, manner.casts, casting, { cast, clip: now.clip, frame: now.frame, time, seed, root, feet, work: feet && footworkOf(model, rig, now.clip, aloft) }, free);
      else {
        if (casting.clip) {
          casting.clip = null;
          feet?.recall();
        }
        if (casting.coil.left) heave = layCoil(posture, model, rig, casting, now.clip ? clipBase(now.clip.name) : '', !!moments?.length && now.frame >= moments[0][0], time, dt, root, free);
      }
      layAnswer(hurt, manner.hurting, model, posture, rig, answer, thrown);
      layPosture(posture, rig, lay, manner.plumb, passing, dt);
      buried.holds(lay, posture.move);
      setDown?.clear(lay, posture.move, clipStand, rig);
      layThrows(hurt, manner.hurting, lay, posture.move, dt, answer, thrown, root);
      if (manner.habits) layHabits(manner.habits, lay, posture.move, dt, fresh ? 0 : eased, free * statue, root, now.words && wordsOf(now.words.clip));
      if (besides && asideAt < SLIP.own) layGesture(besides, asideAt / SLIP.own, asideTo, free, lay, posture.move);
      if (adds) {
        const { act, words } = now;
        const always = strikes ? alive * within * (1 - now.bowed) : able;
        const bids = strikes ? always * (1 - strikeAt(strikes, now.frame, root)) : able; // (nothing hushes it but what it strikes at)
        if (now.clip) layAdds(adds, now.clip, now.frame, now.dying ? 1 : bids, lay, posture.move, now.dying ? 1 : always);
        if (act) layAdds(adds, act.clip, act.frame, now.dying ? 0 : 1, lay, posture.move);
        if (words) layAdds(adds, words.clip, words.frame, words.loud * able, lay, posture.move);
        layLoops(rounds, adds, now.loops, dt, able, lay, posture.move, root);
      }
      if (riders) {
        keepShape(riders, pose);
        creep?.clipped(pose, clipStand, riders.scl);
      }
      layShapes(pose, lay);
      if (manner.stirs.length) layWaves(lay, manner.stirs, time + seed * 60, alive * within * statue, strike, root);
      if (manner.lobes.length) laySwells(pose, manner.lobes, time + seed * 60, alive * within * statue, strike, root);
      if (heave) layHeave(pose, manner.lobes, heave);
      layDents(hurt, manner.hurting, model, pose, clipStand, dt, answer, thrown, root);

      // where its feet are, by its clip, by the way it goes and by where they stood
      if (feet) {
        const floats = !!manner.floats && !now.clip; // (falling into the sky, it steps on nothing)
        const wheels = now.turn && wheel.round && !floats ? now.turn : null;
        const legsDo = floats ? 'float' : now.gait ? (bound?.on ? 'bound' : pace.back ? 'back' : 'go') : wheels ? (wheel.round > 0 ? 'left' : 'right') : 'stand';
        const footing: Footing = {
          loop: now.gait && !floats ? { gait: gaitOf(model, rig, now.gait.clip, true), phase: now.gait.phase, rate, wheels: 0, bound: bound?.on ? bound : null } : wheels && { gait: gaitOf(model, rig, wheels.clip, false), phase: wheels.phase, rate: wheel.rate, wheels: wheel.round, bound: null },
          yet: yetTo(quarry, gone, fresh ? 0 : dt), clip: now.clip ? { work: footworkOf(model, rig, now.clip, aloft), frame: now.frame } : null, skim: steppedAt !== null && !floats ? slip.skim : null, springs: now.slip !== null && !strides && now.slip < SLIP.carried, free: floats || now.aloft || now.whole || now.dying || (!!now.gait && glides), whole: now.whole && !floats && !now.aloft && !now.dying, falls: now.dying && !!deathFall, begun: legsDo !== legsAre, swung,
        };
        legsAre = legsDo;
        feet.place(clipStand, footing, pace, gone, dt);
        const { guard } = hurt;
        if (guard) hands?.shares(guard.bears, (arm) => guard.hands[arm].on * minds);
        hands?.place(pose, clipStand, { ...footing, free: now.aloft || now.dying }, now.act ? null : (now.gait?.clip ?? wheels?.clip ?? null), now.act ?? (now.clip ? { clip: now.clip, frame: now.frame } : null), pace, gone, dt); // (an act laid over its walk has its arms)
      }

      // and the whole laid, from its root down
      place?.rock(lay, posture.move, clipStand);
      place?.haul(lay, now.dying, !!now.clip);
      const swing = (alive * within + (1 - alive) * HOLD.limp) * (1 - strike * (1 - STRIKE.soft)) * (1 - leaps * (1 - SLIP.heeds)); // (what hangs from one that falls dead still follows it down)
      gather(made, lay);
      for (let i = 0; i < n; i++) {
        if (i === rig.hips) carryBone(model, pose, stand, i, posture.move[0], posture.move[1], posture.move[2]);
        if (slip.draws && model.bones[i].parent < 0) carryBone(model, pose, stand, i, slip.lag[0], 0, slip.lag[1]); // (all of it, and what it wears and drags with it)
        solveBone(model, pose, stand, i);
        if (made.apart[i]) standApart(model, pose, clipStand, stand, i);
        if (made.first[i] >= 0) {
          follow(made, model, pose, stand, i);
          continue;
        }
        swingOn(manner.softs, stand, i, lay, borneOn, dt, swing * buried.out[i], height / PACE.man);
        if (hinges) swingLeaf(hinges, model, pose, stand, i, lay, dt, swing, root);
        const was = made.leads[i] ? ([stand.q[i * 4], stand.q[i * 4 + 1], stand.q[i * 4 + 2], stand.q[i * 4 + 3]] as const) : null;
        layOn(model, pose, stand, i, lay);
        if (was) led(made, stand, i, was);
      }
      pose.strikes = !!now.clip && now.strikes;
      if (serpent) {
        serpent.lay(pose, stand, gone, dt, { fresh, slips: now.slip !== null, goes: !!now.gait, clip: now.clip, strike, soon: now.strikes ? soonOf(moments, now.frame) : Infinity, whole: now.whole, dying: now.dying });
      }
      if (beside) layBeside(beside, model, pose, clipStand, stand);
      air?.lay(pose, clipStand, stand, airing);
      belly?.lay(pose, clipStand, stand, gone, dt, now.clip ? { clip: now.clip, frame: now.frame } : null, alive, fresh);
      plunge?.lay(pose, stand, gone, dt, alive * (1 - strike), fresh);
      if (bound) sitsUp(bound, model, rig, stand);
      const room = Math.min(onLegs?.(pose, clipStand, stand, alive) ?? Infinity, belly?.room ?? Infinity);
      legs?.lay(pose, clipStand, stand, dt, living, room, hurt.live ? hurt.knees : null, thrown);
      hands?.lay(pose, stand, dt);
      place?.hold(pose, stand, hurt.live ? clipStand : null, reels >= 1);
      if (creep) {
        const aside = now.slip ?? (now.clip && clipBase(now.clip.name) === 'evade' ? now.frame : SLIP.carried);
        const [past, left] = [aside, SLIP.carried - aside].map((f) => ((f / SLIP.carried) * SLIP.far) / scale);
        creep.lay(pose, stand, { went: gone, dt, fresh, moves: !!now.clip || !!now.act || now.whole || now.dying, dies: now.dying, free: now.aloft, pours: left > 0 ? { past, left, soon: (SLIP.carried - aside) / 60 } : null });
        if (hurt.live) layFlinch(hurt.shoves, model, pose, stand, thrown);
      }
      if (strewn) {
        const goes = now.gait ? { ...now.gait, rate: pace.back ? -rate : rate } : now.turn && wheel.round ? { ...now.turn, rate: Math.sign(wheel.round) * wheel.rate } : null;
        const does = now.clip ? { clip: now.clip, frame: now.frame } : now.act;
        strewn.lay(pose, clipStand, stand, { went: gone, dt, loop: goes, act: does, soon: now.strikes && (!cast || cast.kind === 'stamp') ? soonOf(moments, now.frame) : Infinity, rests: !goes && !does && !now.whole && !now.dying, amount: now.aloft ? 0 : 1, fresh });
      }
      scuttle?.lay(pose, clipStand, stand, { went: gone, dt, fresh, dies: now.dying, amount: now.aloft ? 0 : 1 });
      if (riders) layRiders(riders, model, pose, clipStand, stand, lay, (b) => shortOf(hurt.drawn, b), answer, 1 - strike); // (in the skin as it lies now, its foot and all)
      bears?.(pose, stand);
      keepSwing(manner.softs, stand);
      upheld?.lay(pose, clipStand, stand, alive); // (its springs know nothing of that: they would throw it on up over its eyes)
      layHands(hurt, model, rig, pose, stand, dt, minds);
      // (its hands are where they are to be from here on, in death as well: and now what they hold)
      if (now.dying) deathFall?.lay(pose, stand, 1 - alive, dt, fresh);
      else deathFall?.forget();
      if (things) layHeld(things, model, pose, clipStand, stand);
      fallen?.lay(pose, clipStand, stand, deathFall?.moved ?? STAYS);
      wielded?.(pose, stand);
      if (now.dying || hurt.live) leant?.lay(pose, stand, now.dying);
      else leant?.forget();
      limp?.lay(pose, stand, now.clip, strike, dt, fresh);
      if (hurt.live) layShovedLast(hurt.shoves, model, pose, stand, thrown); // (last of all: its legs are where they stand)
    },
  };
}
