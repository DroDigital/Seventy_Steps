/**
 * Which of a creature model's clips play, and how one becomes the next (docs/CREATURE_MODELS.md §8). Carried, it idles, walks and
 * runs by the ground it covers and shuffles round by the angle it turns; a move of the simulation plays its clip through the
 * move's own frames, a blow's clip retimed through its strike markers as the investigator's are (render/playerClips.ts), so what
 * the clip draws at a marker is what the game does then; a wound lays a flinch from its side over whatever plays. A change of clip
 * is taken up by inertialization (render/inertia.ts: each bone's difference and its speed decayed over at most 0.15 s), the game's
 * own blending; a model's own `settle` (meta) lets each bone take longer over a start or a stop: Yig's coil unwinds as he sets off. A horror's acts are laid over whatever plays (2026-12-04): a clip once through as its phase changes or its arrival
 * bids (`act`), and its `speak` loop by its voice's loudness (`voice`, render/bossPresence.ts). A model with clips for a later phase of
 * its fight plays them from that phase on (data/modelStages.ts), the change laid on by the phase's act at its `swap` marker: before it
 * the act adds what it does from its first frame, after it what it has yet to do to its last, and what the old clips and the new stand
 * apart by beyond that is taken up as any change of clip is. Pure but for its buffers: no Three.js, and the simulation is read by the
 * caller (modelViews.ts).
 */

import { clipBase, staged } from '../../data/modelStages';
import type { Cast } from '../../data/motion/casts';
import { WHEEL } from '../../data/motion/motionTuning';
import { decayAt, decayOf, NO_DECAY, type Decay } from '../inertia';
import { createBlend } from './life/blend';
import type { Wound } from './life/hurt';
import { createLoops, sayLoop } from './life/loops';
import type { Life, Playing } from './life/modelLife';
import type { InPlace } from './life/place';
import { createAdrift } from './modelAdrift';
import type { CreatureModel, ModelClip } from './modelFormat';
import { MORPHS_MOST } from './modelMorphs';
import { copyPose, createPose, layPose, mixPose, sampleClip, type Pose } from './modelPose';
import type { Beside } from './modelStruck';
import { createTracker } from './modelTrack';

export const MODEL_PLAY = {
  blend: 0.15, // seconds a change of clip takes at most (render/poseBlend.ts)
  stale: 0.25, // seconds undrawn after which the last pose is no measure of the next
  walk: [0.25, 0.12] as const, // metres a second at which it sets off, and under which it has stopped
  run: [1.6, 3.0] as const, // metres a second over which the walk becomes the run
  ease: 12, // how fast the walk becomes the run as the speed changes under way, 1/s
  first: 0.06, // where in its stride it sets off from standing: a hand and the far hoof just planted, pushing
  turn: 0.6, // radians a second of turning on the spot at which the turn's shuffle is whole
  flinch: 0.42, // seconds a wound's flinch lasts
  waning: 0.14, // and those one takes to go, of a body with a life of its own, that is struck again in the midst of it
  idleRate: 1, // the idle's pace
  act: [0.12, 0.3] as const, // seconds an act takes to be laid on, and to be taken off at its end
  speak: 1.4, // how much of its `speak` loop a voice at its loudest lays (more than whole at a stressed word: it opens as wide as it is keyed)
  held: { pace: 1.7, breath: 1.4, deeper: 0.22 }, // (2026-12-25) a blow held back (systems/heldBlows.ts): the pace of the breathing laid over it, how much of its idle's breath that is, and how much further its gather goes meanwhile
  stoop: [0.3, 0.55] as const, // seconds a colossus takes to come down into its `stoop` loop, and to rise out of it (systems/hurt.ts says when), where the loop does not say (`stoopSeconds`)
};

export const OWN_STEP = 'step'; // the clip a foot is said to be of that comes down in a step no clip takes (life/feet.ts)
const TURNS = 2.7; // how many times quicker than a change of clip a body with a life takes up its turning loop where it stands, so that it is as good as whole in that time and a half
const KEEPS = { near: 0.03, pull: 6 }; // (2026-12-31) how far off the stride the simulation has (in turns of it) the one that is drawn may be, and how fast it is brought back within that, 1/s
const WHOLE = '+act'; // marks the carried state in which an act has the whole body

export type MoveKind = 'carried' | 'attack' | 'reaction' | 'death' | 'evade';
export type HurtSide = 'front' | 'back' | 'left' | 'right';

export interface PlayInput {
  time: number; // seconds
  dt: number; // seconds since it was last drawn
  kind: MoveKind;
  move: string | null; // the simulation's move
  frame: number; // how far into the move, in its frames (between ticks too)
  frames: number; // the move's length
  window?: readonly [number, number]; // a blow's hit window, in the move's frames
  cast?: Cast | null; // (2026-12-28) of a blow that strikes at nothing of itself: what it is, and the frames of the move it goes off over (data/motion/casts.ts)
  held?: { share: number; from: number; until: number }; // the blow is held back: how far through its hold it is, 0 to 1, and the frames of the move that are drawn out
  travelled: number; // metres of ground covered since it was last drawn
  stride?: number; // (2026-12-31) where in its stride the simulation has it, of a body whose every part is in the investigator's way (systems/solidPose.ts `strideOf`): it sets off there, and is held to it
  moved?: { left: number; ahead: number } | null; // (2026-12-27) the same by the way it faces now, to its left and ahead, in the model's own size: which way it goes (null: it was put somewhere else); without it, it goes ahead
  quarry?: { left: number; up: number; ahead: number } | null; // and where who it fights is, from its feet: what it looks at (life/gaze.ts)
  turned: number; // radians turned since then, signed
  seed: number; // 0..1, its own place in its cycles
  voice?: number; // 0..1, how loud its voice is sounding now: its `speak` loop is laid over by it
  aloft?: boolean; // (2026-12-11) a body that flies where it is (systems/components.ts `hoverOf`, the Mi-Go on Yuggoth): a model with a `fly` loop plays it in place of standing, walking and running
  stoop?: boolean; // a colossus stooped, its head within a blade's reach (systems/hurt.ts): a model with a `stoop` loop comes down into it, whatever plays
  look?: number; // (2026-12-14) a body held at its post (`posted`): how far the way it faces is off the yaw it is drawn at, radians; its track comes round by it (modelTrack.ts)
  placed?: InPlace; // (2026-12-28) a body that cannot walk: how the simulation has it stand in its place (life/place.ts); without it, it keeps that itself
  stage?: number; // (2026-12-12) its fight's phase, from nought (systems/bossFight.ts): a model with clips for a later phase (`idle@1`, data/modelStages.ts) plays them from it on
}

export interface ModelPlayer {
  /** The pose to draw now. `marker`, if given, hears each marker a clip passes (a foot's contact, a strike, a cry), and which clip that is; `rest`, it is one of the loop it stands in, come round again and again. */
  update(input: PlayInput, marker?: (name: string, clip: string, rest?: boolean) => void): Pose;
  /** A wound from `side`: its flinch begins; `beside` a blow that is laid through it (modelStruck.ts), only so much of it. */
  hurt(side: HurtSide, time: number, beside?: Beside): void;
  /** Where that wound is, and the way it was driven: one with a life of its own is thrown by it and answers it by the part that was struck (life/hurt.ts; the others have no such thing). */
  readonly wound?: (w: Wound) => void;
  /** An act of its own (`phase`, `howl`): its clip once through, laid over whatever plays; nothing if it has no such clip. `stage`: the phase
   * whose clip it is (as a rule the one it plays now): a change of phase is the act of the phase it opens, before its clips are gone over to. */
  act(name: string, time: number, stage?: number): void;
  /** What is playing, for the debug read-out. */
  readonly state: { clip: string; frame: number; walk: number; run: number; turn: number; act: { clip: string; frame: number } | null };
}

/** Seconds what plays takes to give way to an act of the whole body, and to be taken up again after it: its `whole` marker (so many frames); nought
 * for an act laid over what plays. */
export const wholeSeconds = ({ markers }: ModelClip): number => (markers.whole?.[0] ?? 0) / 60;

/** Seconds a body takes to come down into its stoop, and to rise out of it: its loop's own `down` and `up` markers (so many frames), where its weight needs longer than most (docs/BOSS_WEIGHT.md). */
export const stoopSeconds = ({ markers }: ModelClip): readonly [down: number, up: number] => [
  markers.down ? markers.down[0] / 60 : MODEL_PLAY.stoop[0],
  markers.up ? markers.up[0] / 60 : MODEL_PLAY.stoop[1],
];

/** Whether what it plays brings the body up out of the ground of itself (an arrival marked `rises`): the picture's own rising and coming into view (render/bossArrival.ts) are then not laid over it. */
const comesUp = (clip: ModelClip): boolean => clip.markers.rises !== undefined;
export const risesOnItsOwn = (model: CreatureModel, act: ModelPlayer['state']['act']): boolean =>
  act?.clip === 'arrive' && model.clips.get('arrive')?.markers.rises !== undefined;

/** A cast's frames as those of the clip that is played for it, `rate` of them to one of the move's. */
const castIn = (cast: Cast, rate: number): Cast => (rate === 1 ? cast : { ...cast, from: cast.from * rate, to: cast.to * rate });

/** A move's frame as its clip's: straight through the strike markers where the clip and the move both have them. */
export function clipFrame(clip: ModelClip, frame: number, frames: number, window?: readonly [number, number]): number {
  const [h0, h1] = [clip.markers.hit0?.[0], clip.markers.hit1?.[0]];
  if (window && h0 !== undefined && h1 !== undefined && window[0] > 0 && window[1] > window[0] && frames > window[1]) {
    if (frame <= window[0]) return (frame / window[0]) * h0;
    if (frame <= window[1]) return h0 + ((frame - window[0]) / (window[1] - window[0])) * (h1 - h0);
    return h1 + ((frame - window[1]) / (frames - window[1])) * (clip.frames - h1);
  }
  return (frame / Math.max(1, frames)) * clip.frames;
}

/** `life`, if given, is laid over all that its clips do: its feet set down where they stay, its weight, its look, its breath (life/modelLife.ts; docs/BOSS_MOTION.md: the great adversaries have one). Without it a pose is its clips' alone. */
/** How much is laid on `cycle` for it to keep to the stride `to`: all of it as it sets off, and a little at a time after. */
function strideTo(cycle: number, to: number, setsOff: boolean, dt: number): number {
  const off = to - cycle - Math.round(to - cycle);
  if (setsOff) return off;
  return Math.sign(off) * Math.max(0, Math.abs(off) - KEEPS.near) * (1 - Math.exp(-KEEPS.pull * dt));
}

export function createModelPlayer(model: CreatureModel, life?: Life): ModelPlayer {
  const n = model.bones.length;
  const [target, mixed, layer, from, out] = Array.from({ length: 5 }, () => createPose(n));
  // The two poses last played, under all that is laid over them (a stoop, a flinch, an act, its words), and the two last drawn, with it. A blend takes
  // up the first: from the second, an act was in the blend and laid over it too, twice as far at every start and stop (2026-12-22, Ghatanothoa's change).
  const [last, before, drawn, drawnBefore] = Array.from({ length: 4 }, () => createPose(n));
  let shown = 0; // the phase whose clips it plays (data/modelStages.ts): its fight's, but held until a phase's act lays the change on (its `swap` marker)
  const own = (name: string): ModelClip | undefined => model.clips.get(name);
  const clip = (name: string): ModelClip | undefined => staged(own, name, shown);
  /** The loops it is carried in, for the phase it plays. */
  const loops = (): { idle: ModelClip; walk: ModelClip; run: ModelClip; turn?: ModelClip; fly?: ModelClip; speak?: ModelClip; stoop?: ModelClip } => {
    const idle = clip('idle')!;
    const walk = clip('walk') ?? idle;
    return { idle, walk, run: clip('run') ?? walk, turn: clip('turn'), fly: clip('fly'), speak: clip('speak'), stoop: clip('stoop') };
  };
  let { idle, walk, run, turn, fly, speak, stoop } = loops();
  const steps = Array.isArray(model.meta.steps) ? Uint8Array.from(model.bones, (_, b) => ((model.meta.steps as number[]).includes(b) ? 1 : 0)) : null; // (2026-12-13) the bones that shuffle round as its turn loop's while a blow turns it (its maker's `TURN_STEPS`)
  const adrift = createAdrift(model); // (2026-12-23) what goes its own way about it, on a clock of its own
  const tracker = createTracker(model); // (2026-12-14) a body held at its post: what comes round to its facing
  const runAt = (model.meta.run as readonly [number, number] | undefined) ?? MODEL_PLAY.run; // a small body breaks into its run sooner (its maker's `run`)
  const cadence = typeof model.meta.cadence === 'number' ? model.meta.cadence : Infinity; // the most gait cycles a second its maker allows: a small body's short legs cannot plant at the swarm's speed, and past it they glide
  const settle = Array.isArray(model.meta.settle) ? (model.meta.settle as number[]) : null; // seconds each bone takes over a start or a stop, if longer than a blend: a coil unwinding as it sets off (tools/creatures/build.py SETTLE)
  const of = (move: string | null): ModelClip | undefined => (move ? clip(move) ?? clip(model.borrows[move] ?? '') : undefined); // its own clip, or the one its maker says it borrows
  let key = '';
  let lastFrame = 0;
  let drawnAt = -Infinity;
  let rested: { clip: ModelClip; frame: number } | null = null; // the loop it stood or flew in when last drawn, and how far it was: its sounds are heard from there on (2026-12-25)
  let cycle = 0; // the gaits' phase, in cycles of ground covered
  let turnCycle = 0;
  let wheels = false; // it steps round where it stands
  let vTurn = 0; // and how fast its turning loop is being taken up, of a body with a life
  let wStep = 0; // how much of the turn's shuffle a blow's legs take as the move's track turns it
  let [wWalk, wRun, wTurn] = [0, 0, 0]; // (a start and a stop are whole at once and taken up by the blend below: a gait eased in over its first third of a second slid)
  let flinch: { clip: ModelClip; at: number; heard: number; beside?: Beside } | null = null; // (`heard`: the frame its markers are heard to)
  let waning: { clip: ModelClip; at: number; since: number; share: number } | null = null; // one cut short by the next, of a body with a life: it goes out under that, and does not vanish
  let acting: { clip: ModelClip; at: number; swapped: boolean; heard: number } | null = null; // (`swapped`: the phase's clips changed under it at its `swap` marker; `heard`: the frame its markers are heard to)
  let leaves = 0; // seconds the last act takes to have the whole body, and to give it back (`wholeSeconds`)
  // (`stoop`, a colossus's: the pose its head zone comes down to, docs/CREATURE_MODELS.md §8; by data, any model that has the loop)
  let bowed = 0; // how far down into it, 0..1
  let breathing = 0; // seconds of breath laid over a blow held back
  let stooping = -1; // the frames since it began to come down: its stoop's sounds are counted from there, once, whatever its loop's clock says (2026-12-25)
  let said = 0; // the speak loop's own clock, run only while it is heard
  // the transition under way: each bone's difference off the new pose, about an axis, decaying
  const axes = new Float32Array(n * 3);
  const decays: Decay[] = Array.from({ length: n }, () => NO_DECAY);
  const slide = new Float32Array(n * 6 + MORPHS_MOST); // and its offset's, its swell's and its morphs' (a soft body's)
  let slideDecay: Decay = NO_DECAY;
  let blendAt = -Infinity;
  let blendFor = MODEL_PLAY.blend; // how long the transition under way lasts: its slowest bone's
  let playing: { clip: ModelClip; frame: number } | null = null; // the clip a move plays, and its frame (none while it is carried)
  const state: ModelPlayer['state'] = { clip: 'idle', frame: 0, walk: 0, run: 0, turn: 0, act: null };
  const play = life ? life.sample : sampleClip; // (its clips as curves, each part of it in its own time: life/curve.ts)
  const blend = life ? createBlend(n) : null; // (and one gone over to from another with the speed of both: life/blend.ts)
  const heard = createLoops(); // the loops in what is drawn, and how loud each is (life/loops.ts)
  const doing: Playing = { gait: null, turn: null, loops: heard, clip: null, frame: 0, strikes: false, cast: null, slip: null, whole: false, act: null, words: null, dying: false, aloft: false, bowed: 0 }; // what `life` is told of what plays

  const passed = (c: ModelClip, a: number, b: number, hear: (name: string, clip: string) => void): void => {
    for (const name in c.markers) for (const f of c.markers[name]) if ((a < b && f > a && f <= b) || (a > b && (f > a || f <= b))) hear(name, c.name); // (a loop that wrapped passes what lies beyond its end and before its start)
  };
  /** The same of a loop gone round by its own turns, `from` and `to` in turns of it: the way it goes, or back (a body that turns to its right, or walks backward). */
  const round = (c: ModelClip, from: number, to: number, hear: (name: string, clip: string) => void): void => {
    const at = (x: number): number => (((x % 1) + 1) % 1) * c.frames;
    passed(c, at(Math.min(from, to)), at(Math.max(from, to)), hear);
  };

  /** A turn's marks but for its feet, where `life` sets those down itself (and tells of them as it does). */
  const aside = (hear: (name: string, clip: string) => void) => (name: string, clip: string): void => {
    if (!life?.sets(name)) hear(name, clip);
  };

  /** The gait it goes in at `at`, in turns of its loop: its walk, its run mixed in as far as it runs. */
  const gaitAt = (at: number, into: Pose): void => {
    const phase = ((at % 1) + 1) % 1;
    play(walk, phase * walk.frames, into);
    if (wRun <= 0.01) return;
    play(run, phase * run.frames, layer);
    mixPose(into, layer, wRun, into);
  };

  /** Lays the struck pose, `age` seconds into its clip, over what is drawn, `much` of it, and says the frame it is at (null: it is over). */
  const flinching = (c: ModelClip, age: number, much: number, beside?: Beside): number | null => {
    const lasts = life ? Math.max(MODEL_PLAY.flinch, c.frames / 60) : MODEL_PLAY.flinch; // (a great body takes its own time about it)
    if (age >= lasts) return null;
    const f = (age / lasts) * c.frames;
    play(c, 0, from);
    play(c, f, layer);
    layPose(out, from, layer, much * (beside?.share ?? 1));
    if (beside) layPose(out, from, layer, much * (1 - beside.share), beside.whole); // (a blow laid through it: modelStruck.ts)
    return f;
  };

  /** How long bone `b` takes over a transition: a blend, or its settle over a start or a stop if that is longer. */
  const overOf = (b: number, gait: boolean, soon: number): number => {
    const blend = life ? life.over(b, soon) : MODEL_PLAY.blend;
    return gait && settle && !life?.crawls ? Math.max(blend, settle[b] ?? 0) : blend; // (one that crawls lays its coil out and round itself: life/serpent.ts)
  };

  /** Starts taking away what `last` is off `target`, with the speed it had over the frame before; `gait`, a start or a stop (each bone over
   * its own settle, if the model has one); `least`, the seconds it takes at the least (into an act of the whole body, and out of it);
   * `whole`, off the pose drawn, with all that lay over it (a death lets go of that at once); `soon`, how many seconds off what it begins strikes;
   * `next`, the new pose a picture on, where it moves as it begins. */
  const take = (time: number, dt: number, gait: boolean, least = 0, whole = false, soon = Infinity, next: Pose | null = null): void => {
    const [was, wasBefore] = whole ? [drawn, drawnBefore] : [last, before];
    if (life && blend) return blend.take(was, wasBefore, target, next, dt, (b) => Math.max(overOf(b, gait, soon), least), Math.max(life.over(0, soon), least));
    blendFor = Math.max(MODEL_PLAY.blend, least);
    for (let b = 0; b < n; b++) {
      const o = b * 4;
      const [tx, ty, tz, tw] = [target.rot[o], target.rot[o + 1], target.rot[o + 2], target.rot[o + 3]];
      const off = (p: Pose): [number, number, number, number] => { // p * conj(target)
        const [x, y, z, w] = [p.rot[o], p.rot[o + 1], p.rot[o + 2], p.rot[o + 3]];
        const q: [number, number, number, number] = [-w * tx + x * tw - y * tz + z * ty, -w * ty + x * tz + y * tw - z * tx, -w * tz - x * ty + y * tx + z * tw, w * tw + x * tx + y * ty + z * tz];
        return q[3] < 0 ? [-q[0], -q[1], -q[2], -q[3]] : q;
      };
      const d1 = off(was);
      const sin = Math.hypot(d1[0], d1[1], d1[2]);
      if (sin < 1e-5) { decays[b] = NO_DECAY; continue; }
      const [ax, ay, az] = [d1[0] / sin, d1[1] / sin, d1[2] / sin];
      const x1 = 2 * Math.atan2(sin, d1[3]);
      const d0 = off(wasBefore);
      const x0 = 2 * Math.atan2(d0[0] * ax + d0[1] * ay + d0[2] * az, d0[3]);
      axes[b * 3] = ax; axes[b * 3 + 1] = ay; axes[b * 3 + 2] = az;
      const over = Math.max(overOf(b, gait, soon), least);
      blendFor = Math.max(blendFor, over);
      decays[b] = decayOf(x1, dt > 0 ? (x1 - x0) / dt : 0, over);
    }
    let far = 0;
    for (let i = 0; i < n * 3; i++) { slide[i] = was.pos[i] - target.pos[i]; far = Math.max(far, Math.abs(slide[i])); }
    for (let i = 0; i < n * 3; i++) { slide[n * 3 + i] = was.scl[i] - target.scl[i]; far = Math.max(far, Math.abs(slide[n * 3 + i])); }
    for (let i = 0; i < MORPHS_MOST; i++) { slide[n * 6 + i] = was.morph[i] - target.morph[i]; far = Math.max(far, Math.abs(slide[n * 6 + i])); }
    slideDecay = far > 1e-5 ? decayOf(1, 0, Math.max(MODEL_PLAY.blend, least)) : NO_DECAY;
    blendAt = time;
  };

  return {
    state,
    hurt(side, time, beside) {
      const c = clip(`hurt_${side}`);
      if (life && c && flinch) waning = { clip: flinch.clip, at: flinch.at, since: time, share: life.flinch };
      if (c) flinch = { clip: c, at: time, heard: -1, beside };
    },
    wound: life && ((w) => life.wound(w)),
    act(name, time, stage = shown) {
      const c = staged(own, name, stage);
      if (c) [acting, leaves] = [{ clip: c, at: time, swapped: false, heard: -1 }, wholeSeconds(c)];
    },
    update(input, marker) {
      const { time, dt } = input;
      if (dt <= 0 && key) return life ? out : drawn; // the clock stands (a pause, a held frame): what was drawn stands too, and nothing is read as a stop
      const went = life ? (input.moved === null ? null : { left: input.moved?.left ?? 0, ahead: input.moved?.ahead ?? input.travelled, yaw: input.turned }) : null; // how it has gone, as `life` has it
      const wanted = input.stage ?? 0;
      let quiet = false; // a change of phase laid on by the act over it, not taken up by a blend
      if (wanted !== shown) { // its fight's phase changed: its clips change with it, at once, or where the phase's act says (`swap`), so the act lays the change on
        const swap = acting && clipBase(acting.clip.name) === 'phase' ? acting.clip.markers.swap?.[0] : undefined;
        if (swap === undefined || (time - acting!.at) * 60 >= swap) {
          if (acting && swap !== undefined) [quiet, acting.swapped] = [true, true];
          shown = wanted;
          ({ idle, walk, run, turn, fly, speak, stoop } = loops());
        }
      }
      // (2026-12-23, Cthulhu) one that comes up out of the ground is its clip's own pose to its last frame, not laid over another: laid over the pose it begins in, sunk, he went under at its end and shot up
      // again. A blow or anything else begun before it is over (its scene skipped) takes up from where it has got to.
      const cut = acting && comesUp(acting.clip) && input.kind !== 'carried' ? leaves : 0;
      if (cut) acting = null;
      const under = acting && wholeSeconds(acting.clip) > 0 && time >= acting.at && (time - acting.at) * 60 < acting.clip.frames ? acting : null; // an act of the whole body, under way
      let now: string;
      let frame = 0;
      playing = null;
      if (input.kind === 'carried' || (input.kind === 'evade' && !clip('evade'))) { // (a model with an evade of its own plays it through the move, as a blow: 2026-12-12)
        const speed = dt > 0 ? input.travelled / dt : 0;
        const slips = !!life?.slips && input.kind === 'evade'; // (2026-12-28: a step aside is stepped, from how it stands: life/slip.ts. Without `life` it is its run, going round where it is)
        const moving = !slips && (speed > MODEL_PLAY.walk[wWalk > 0 ? 1 : 0] || (input.kind === 'evade' && !life)) ? 1 : 0;
        const quick = life && went ? life.quick(went, dt) * (input.travelled / Math.max(1e-6, Math.hypot(went.left, went.ahead))) : speed; // (the world's metres, as the thresholds are)
        const fast = input.kind === 'evade' ? 1 : Math.min(1, Math.max(0, (quick - runAt[0]) / (runAt[1] - runAt[0])));
        if (moving && !wWalk) [wRun, cycle] = [fast, MODEL_PLAY.first]; // setting off: the gait of its speed from its first frame, at a push
        else wRun += (fast * moving - wRun) * Math.min(1, MODEL_PLAY.ease * dt);
        wWalk = moving;
        const turning = turn && !moving ? Math.min(1, Math.abs(input.turned) / Math.max(dt, 1e-4) / MODEL_PLAY.turn) : 0;
        if (life) { // (taken up from rest and let go to rest, in a time that fits its size: the loop is somewhere else in itself than it stands)
          const pulls = TURNS / life.over(0, Infinity);
          const off = wTurn - turning;
          const k = (vTurn + pulls * off) * dt;
          const e = Math.exp(-pulls * dt);
          wTurn = Math.min(1, Math.max(0, turning + (off + k) * e));
          vTurn = (vTurn - pulls * k) * e;
        } else wTurn += (turning - wTurn) * Math.min(1, 10 * dt);
        const stride = walk.stride + (run.stride - walk.stride) * wRun || 1;
        let was = cycle;
        if (!life) cycle += input.kind === 'evade' ? dt * 2.2 : Math.min(input.travelled / stride, cadence * dt);
        else {
          cycle = life.tread(went ?? { left: 0, ahead: 0, yaw: 0 }, dt, moving > 0, walk, run, wRun, cycle, cadence, input.kind === 'evade');
          if (input.stride !== undefined && moving) cycle += strideTo(cycle, input.stride, Math.abs(cycle - was) > 0.25 || !key.startsWith('carried:'), dt);
          if (Math.abs(cycle - was) > 0.25) was = cycle; // (it has set off, or gone over to walking backward: no foot has come down in between)
        }
        const lands = !!life && input.kind === 'evade' && !slips && !moving; // (one that has leapt out of the way comes down on all it stands on, whatever it was about as it stood: it is as it stands at rest till it is done)
        now = `${moving ? (life?.pace.back ? 'carried:back' : 'carried:go') : slips ? 'carried:slip' : lands ? 'carried:lands' : 'carried'}@${shown}${under ? WHOLE : ''}`;
        const flying = input.aloft && fly;
        const risen = under && comesUp(under.clip);
        if (risen) play(under.clip, (time - under.at) * 60, target);
        else if (under && !flying) play(under.clip, under.swapped ? under.clip.frames : 0, target); // (2026-12-22, Ghatanothoa's change) it stands in the pose the act goes from, so that no limb idly curling is curled twice; a step and a turn go on under it
        else play(flying || idle, lands && !flying ? 0 : (time * MODEL_PLAY.idleRate + input.seed * 2.5) * 60, target);
        if (flying || risen) [wWalk, wRun, wTurn] = [0, 0, 0]; // (its wings carry it: no gait is laid over the beat; nor over what is still half under the ground)
        const treads = !!life && !flying && !risen && turning > (wheels ? WHEEL.ends : WHEEL.begins); // it comes round fast enough to step round by its turning loop
        const begins = treads && !wheels;
        wheels = treads;
        if (turn && !flying && (wTurn > 0.01 || wheels)) {
          const wasTurned = turnCycle;
          turnCycle = life ? life.wheel(turn, turnCycle, dt, begins) : turnCycle + input.turned / (turn.stride || 1);
          play(turn, (((turnCycle % 1) + 1) % 1) * turn.frames, mixed);
          mixPose(target, mixed, wTurn, target);
          if (marker && wTurn > 0.5) round(turn, begins ? turnCycle : wasTurned, turnCycle, aside(marker));
        }
        if (wWalk > 0.01) {
          gaitAt(cycle, mixed);
          mixPose(target, mixed, wWalk, target);
          if (marker && cycle !== was) round(wRun > 0.5 ? run : walk, was, cycle, life?.bounds ? aside(marker) : marker);
        }
        // What it does of itself where it stands or hangs in the air: heard while that is what is seen of it, and not a stride, a turn, a stoop or an act of all of it.
        const loop = flying || idle;
        const stands = !under && wWalk <= 0.5 && (flying || wTurn <= 0.5) && bowed <= 0.5;
        const standsAt = ((time * MODEL_PLAY.idleRate + input.seed * 2.5) * 60) % loop.frames;
        if (marker && stands && rested?.clip === loop && time - drawnAt <= MODEL_PLAY.stale) passed(loop, rested.frame, standsAt, flying ? marker : (name, clip) => marker(name, clip, true));
        rested = stands ? { clip: loop, frame: standsAt } : null;
        state.clip = flying ? 'fly' : wWalk > 0.5 ? (wRun > 0.5 ? 'run' : 'walk') : wTurn > 0.5 ? 'turn' : 'idle';
        frame = cycle;
      } else {
        [rested, wheels, vTurn] = [null, false, 0];
        const c = (input.kind === 'death' ? clip('death') : of(input.move) ?? (input.kind === 'reaction' ? clip('stagger') : undefined)) ?? idle;
        now = `${input.kind}:${input.move}@${shown}`;
        frame = input.kind === 'attack' ? clipFrame(c, input.frame, input.frames, input.window) : (input.frame / Math.max(1, input.frames)) * c.frames;
        play(c, frame, target);
        const held = input.kind === 'attack' ? input.held : undefined;
        breathing = held ? breathing + dt * MODEL_PLAY.held.pace : 0;
        if (held) { // held back, it is not held still: it breathes and strains, and draws back a little further than it would, all of it gone again as the sign comes
          const swell = Math.sin(Math.PI * held.share) ** 2;
          play(idle, 0, from);
          play(idle, (breathing * 60) % idle.frames, layer);
          layPose(target, from, layer, swell * MODEL_PLAY.held.breath);
          play(c, clipFrame(c, held.from, input.frames, input.window), from);
          play(c, clipFrame(c, held.until, input.frames, input.window), layer);
          layPose(target, from, layer, swell * MODEL_PLAY.held.deeper);
        }
        if (steps && turn && input.kind === 'attack' && !life?.treads) { // (2026-12-13) a blow's track turns it as its feet stand planted (systems/movement.ts): its legs shuffle round as the
          // turn loop's, matched to the turn as a carried turn is, laid over the blow from its standing pose (so a crouch keeps its height)
          const turning = Math.min(1, Math.abs(input.turned) / Math.max(dt, 1e-4) / MODEL_PLAY.turn);
          wStep += (turning - wStep) * Math.min(1, 10 * dt);
          if (wStep > 0.01) {
            const wasTurned = turnCycle;
            turnCycle += input.turned / (turn.stride || 1);
            if (marker && wStep > 0.5) round(turn, wasTurned, turnCycle, aside(marker));
            play(idle, 0, from);
            play(turn, (((turnCycle % 1) + 1) % 1) * turn.frames, layer);
            layPose(target, from, layer, wStep, steps);
          }
        } else wStep = 0;
        if (marker && key === now && frame > lastFrame) passed(c, lastFrame, frame, marker);
        state.clip = c.name;
        playing = { clip: c, frame };
        [wWalk, wRun, wTurn] = [0, 0, 0];
      }
      state.frame = frame; state.walk = wWalk; state.run = wRun; state.turn = wTurn;
      const fresh = time - drawnAt > MODEL_PLAY.stale;
      if (quiet) { // (the act carries the pose across: a blend from the pose last drawn would lay the change on twice. What is left is how far the old clips had strayed from the pose the act began in: a hand held half a metre out jumped home in a frame, 2026-12-22, Hypnos)
        if (!fresh) {
          play(acting!.clip, 0, from);
          play(acting!.clip, acting!.clip.frames, layer);
          layPose(last, from, layer, 1); // the pose last played, as it would be with all of the act done: in the new clips' own terms
          copyPose(last, before);
          take(time, dt, false);
        }
        key = now;
      }
      const slow = now.startsWith('carried') && now.endsWith(WHOLE) !== key.endsWith(WHOLE) ? leaves : cut; // into an act of the whole body from wherever it stood, or out of it
      const soon = input.kind === 'attack' && input.window ? Math.max(0, input.window[0] - input.frame) / 60 : Infinity;
      if (!fresh && (now !== key || (!now.startsWith('carried') && frame < lastFrame - 1))) { // a new move, or the same begun again
        let next: Pose | null = null;
        if (life && (wWalk > 0.5 || playing)) { // (its speed as it is gone over to is taken up too: nothing starts at a jerk)
          if (wWalk > 0.5) gaitAt(cycle + life.turning * dt, from);
          else play(playing!.clip, input.kind === 'attack' ? clipFrame(playing!.clip, input.frame + dt * 60, input.frames, input.window) : playing!.frame + (dt * 60 * playing!.clip.frames) / Math.max(1, input.frames), from);
          next = from;
        }
        take(time, dt, !slow && now.startsWith('carried') && key.startsWith('carried'), slow, input.kind === 'death', soon, next); // (an act of the whole body is neither a start nor a stop: no bone settles longer into it, 2026-12-23, Yig's coil)
      } else if (fresh) {
        blendAt = -Infinity;
        blend?.stop();
      }
      key = now;
      lastFrame = frame;
      copyPose(target, out);
      blend?.lay(out, dt);
      const t = time - blendAt;
      if (!blend && t < blendFor) {
        for (let b = 0; b < n; b++) {
          const angle = decayAt(decays[b], t);
          if (angle <= 1e-6) continue;
          const [s, c, o] = [Math.sin(angle / 2), Math.cos(angle / 2), b * 4];
          const [dx, dy, dz] = [axes[b * 3] * s, axes[b * 3 + 1] * s, axes[b * 3 + 2] * s];
          const [x, y, z, w] = [out.rot[o], out.rot[o + 1], out.rot[o + 2], out.rot[o + 3]];
          out.rot[o] = c * x + dx * w + dy * z - dz * y;
          out.rot[o + 1] = c * y - dx * z + dy * w + dz * x;
          out.rot[o + 2] = c * z + dx * y - dy * x + dz * w;
          out.rot[o + 3] = c * w - dx * x - dy * y - dz * z;
        }
        const left = decayAt(slideDecay, t);
        if (left > 0) {
          for (let i = 0; i < n * 3; i++) out.pos[i] += slide[i] * left;
          for (let i = 0; i < n * 3; i++) out.scl[i] += slide[n * 3 + i] * left;
          for (let i = 0; i < MORPHS_MOST; i++) out.morph[i] += slide[n * 6 + i] * left;
        }
      }
      copyPose(fresh ? out : last, before); // (drawn for the first time, it was on its way from nowhere: a blow begun in the next picture flung its limbs through the floor, 2026-12-28)
      copyPose(out, last);
      if (stoop) { // stooped: down into its stoop's loop over whatever plays, and up out of it again when the simulation lets it rise
        const [down, up] = stoopSeconds(stoop);
        bowed = input.kind === 'death' ? 0 : Math.min(1, Math.max(0, bowed + (input.stoop ? dt / down : -dt / up)));
        if (bowed > 0) {
          play(stoop, (time * 60) % stoop.frames, layer);
          mixPose(out, layer, bowed * bowed * (3 - 2 * bowed), out);
          if (marker) passed(stoop, stooping, stooping + dt * 60, marker);
          stooping += dt * 60;
        } else stooping = -1;
      }
      const reels = input.kind === 'reaction' ? 0.4 : 1;
      if (waning && input.kind !== 'death') {
        const left = 1 - (time - waning.since) / MODEL_PLAY.waning;
        if (left <= 0 || flinching(waning.clip, time - waning.at, reels * waning.share * left * left * (3 - 2 * left)) === null) waning = null;
      }
      if (flinch && input.kind !== 'death') { // a wound's flinch from its side, over whatever plays
        const f = flinching(flinch.clip, time - flinch.at, life ? reels * life.flinch : reels, flinch.beside);
        if (f === null) flinch = null;
        else {
          if (marker && f > flinch.heard) passed(flinch.clip, flinch.heard, f, marker);
          flinch.heard = f;
        }
      }
      state.act = null;
      if (acting) { // an act of its own, laid over whatever plays: on and off quickly, its frames at the game's sixty a second
        const age = time - acting.at;
        const f = age * 60;
        if (f >= acting.clip.frames || input.kind === 'death') acting = null;
        else if (f >= 0) { // (told before its time, it waits for it)
          state.act = { clip: acting.clip.name, frame: f };
          if (marker && f > acting.heard) passed(acting.clip, acting.heard, f, marker); // (2026-12-19: its sounds and its blood, on its own frames: modelMarks.ts)
          acting.heard = f;
          if (!comesUp(acting.clip)) {
            play(acting.clip, acting.swapped ? acting.clip.frames : 0, from); // (laid over the new phase's clips, what it adds is what it has yet to do)
            play(acting.clip, f, layer);
            layPose(out, from, layer, Math.min(1, age / MODEL_PLAY.act[0], (acting.clip.frames - f) / 60 / MODEL_PLAY.act[1]));
          }
        }
      }
      const voice = speak && input.kind !== 'death' ? input.voice ?? 0 : 0;
      if (speak && voice > 0.01) { // its words: the jaw and what goes with them, as loud as the voice is
        said += dt;
        play(speak, 0, from);
        play(speak, (said * 60) % speak.frames, layer);
        layPose(out, from, layer, Math.min(1, voice * MODEL_PLAY.speak));
      }
      adrift?.lay(out, acting && state.act ? { clip: acting.clip, frame: state.act.frame } : null, playing, dt);
      copyPose(fresh ? out : drawn, drawnBefore);
      copyPose(out, drawn);
      tracker?.lay(out, input.look ?? 0, clipBase(state.clip), input.kind === 'death', dt); // (after `drawn`: a change of clip blends the clips' poses, not the turn)
      if (life) { // (last of all, and after `drawn` too: what it lays goes on by itself from picture to picture, through a change of clip as through anything)
        doing.gait = wWalk > 0.5 ? { clip: wRun > 0.5 ? run : walk, phase: cycle } : null;
        doing.turn = turn && wheels ? { clip: turn, phase: turnCycle } : null;
        const carried = playing ? 0 : 1;
        const flies = input.aloft ? fly : undefined;
        const strode = ((cycle % 1) + 1) % 1;
        const turns = turn ? wTurn : 0;
        sayLoop(heard, 0, flies ?? idle, (time * MODEL_PLAY.idleRate + input.seed * 2.5) * 60, under && !flies ? 0 : carried * (1 - turns) * (1 - wWalk));
        sayLoop(heard, 1, turn, (((turnCycle % 1) + 1) % 1) * (turn?.frames ?? 1), carried * turns * (1 - wWalk));
        sayLoop(heard, 2, walk, strode * walk.frames, carried * wWalk * (1 - wRun));
        sayLoop(heard, 3, run, strode * run.frames, carried * wWalk * wRun);
        doing.clip = playing?.clip ?? null;
        doing.frame = playing?.frame ?? 0;
        doing.strikes = input.kind === 'attack';
        doing.cast = playing && input.cast ? castIn(input.cast, playing.clip.frames / Math.max(1, input.frames)) : null;
        doing.slip = input.kind === 'evade' && !playing ? input.frame : null;
        doing.whole = !!under;
        doing.act = acting && state.act ? { clip: acting.clip, frame: state.act.frame } : null;
        doing.words = speak && voice > 0.01 ? { clip: speak, frame: (said * 60) % speak.frames, loud: Math.min(1, voice * MODEL_PLAY.speak) } : null;
        doing.dying = input.kind === 'death';
        doing.aloft = !!input.aloft;
        doing.bowed = bowed;
        life.lay(out, { time, dt, went, quarry: input.quarry ?? null, stage: shown, placed: input.placed }, doing);
        if (marker) life.landed((foot) => marker(foot, OWN_STEP));
      }
      drawnAt = time;
      return out;
    },
  };
}
