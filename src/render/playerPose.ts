/**
 * The investigator posed from his clips (playerClips.ts). He stands at his ease, or, while a fight lasts, on guard with the weapon he has; he goes by the gaits made for it, turned
 * to the way he goes (playerGait.ts); a guard, a swallow, a shot of Reagent or a reload is laid over his ribs and arms as his legs walk on; and every other move is a clip of his
 * whole body, for the weapon in his hand where the weapon changes it. All of it is put together as a body in space (playerRig.ts), so his boots stand on the ground as it lies.
 */

import * as THREE from 'three';
import type { MoveDef } from '../data/moves';
import type { Stowed } from '../data/player/playerClips';
import { SIM } from '../data/tuning';
import type { HandOut } from './careActs/hand';
import { handHeld } from './careHand';
import { layLook, type LooksUp } from './lookUp';
import type { Figure } from './figures';
import { blendAt, type Ground } from './gait';
import { breathe } from './playerActing';
import type { PoseInput } from './poses';
import { cadence } from './stridePhase';
import { clipOf, clipTime, newPose, playerClip, roundIn, sampleClip, type Clip } from './playerClips';
import { keepBoots, noteBoots, tread, type Footing } from './playerFooting';
import { going } from './playerGait';
import { bodyOf, copyBody, layBoots, mixArms, mixBody, mixUpper, newBody, setBody, stepInto, turnBody, type BodyPose } from './playerRig';
import { endOf, layWeapon } from './weaponGround';
import { atHolster, gunOut, STOW } from './weaponStow';

const { lerp, smoothstep } = THREE.MathUtils;

/** What the move needs shown in his hands: the sword-cane's blade, what they take up (the groups of his figure: sheath, gun, flask, laudanum, syringe, powder, match, book, round, vial), the cane's sheath put through his belt while that hand is wanted, the weapon laid by while both are, and where he has put it who is to take it up again. */
export interface Held {
  drawn: boolean;
  props: readonly string[];
  tucked?: boolean;
  bare?: boolean;
  stow?: Stowed;
  yet?: string; // what he is about to take up and has not reached
}

const pose = newPose();
const [BODY, STANCE, OVER, REST] = [newBody(), newBody(), newBody(), newBody()];

export interface PlayerInput {
  move: string | null;
  def: MoveDef | undefined;
  frame: number;
  speed: number;
  stride: number; // radians
  guard: boolean;
  time: number;
  weapon: string;
  travelX?: number;
  travelZ?: number;
  rollYaw?: number; // the roll's direction relative to his facing (locked on, he rolls aside or back without turning)
  ground?: Ground;
  snow?: number; // metres of snow over the ground he stands on
  hz?: number; // strides a second (stridePhase.ts `cadence` where it is not said)
  back?: number; // 0 to 1: how far he has gone over to stepping backward
  fight?: number; // 0 at his ease, 1 on guard while a fight lasts
  guarding?: number; // 0 to 1: how far his boots have come to the guard's stance
  draw?: number; // 0 to 1: how far the sword-cane's blade is out of its sheath
  kneel?: number; // 0 to 1: kneeling before an Elder Sign
  footing?: Footing; // where his boots stand in the world (none: where the clip has them)
  turning?: { at: number; sure: number }; // the silver key turned before the Guide (turningHand.ts)
  offered?: { out: number; closed: number }; // his free hand held out for what is given him, and closed on it: 0 to 1
  held?: HandOut; // his free hand held out to somebody in his care, or laid on them (careHand.ts)
  looks?: LooksUp; // his face raised to the point in the night sky, and what the rest of him does with it (lookUp.ts)
}

/** A clip of his at frame `t`, as a body. */
function read(id: string, t: number, out: BodyPose): Clip | undefined {
  const c = playerClip(id);
  if (c) bodyOf(sampleClip(c, t, pose), out);
  return c;
}

/** How much of his fighting stance he keeps as he goes: most of it at a jog, none at a sprint. */
export const KEPT = { stance: 0.85, sink: 0.022, hips: 0.35 } as const;

/** Whether the sword-cane's blade is out: from the first blow of a fight on. */
const isDrawn = (p: PlayerInput): boolean => p.weapon === 'cane' && (p.draw ?? 0) > 0.5;

/** How he holds what he has with a foe before him: the sword-cane, until a blow has drawn it, still whole. */
const onGuard = (p: PlayerInput): string => (p.weapon === 'cane' && !isDrawn(p) ? 'cane.wary' : `${p.weapon}.ready`);

/** Where he stands: at his ease, or on guard as `fight` says, or behind the weapon raised. */
function stand(p: PlayerInput, out: BodyPose): void {
  const t = p.time * 60;
  const fight = p.fight ?? 0;
  read(fight >= 1 ? onGuard(p) : `${p.weapon}.idle`, t, out);
  if (fight > 0 && fight < 1 && read(onGuard(p), t, OVER)) stepInto(out, OVER, fight);
  const guarding = p.guarding ?? (p.guard ? 1 : 0);
  if ((guarding > 0 || p.guard) && read(`${p.weapon}.guard`, t, OVER)) stepInto(out, OVER, guarding, p.guard ? 1 : 0);
}

/** Yaw of a turn from upright. */
const yawOf = (q: THREE.Quaternion): number => 2 * Math.atan2(q.y * Math.sign(q.w || 1), Math.abs(q.w));
const [UP, TURN] = [new THREE.Vector3(0, 1, 0), new THREE.Quaternion()];

/** `out` as he goes, with `over` (a stance) kept above his waist by `k` and a little of it below. */
function keep(out: BodyPose, over: BodyPose, k: number): void {
  if (k <= 0) return;
  out.body.premultiply(TURN.setFromAxisAngle(UP, KEPT.hips * k * yawOf(over.body)));
  out.hips.y -= KEPT.sink * k;
  mixUpper(out, over, k);
}

/** He stands, walks, runs or sprints, his boots where they stand in the world. */
function carried(p: PlayerInput, out: BodyPose): void {
  gait(p, out);
  if (p.footing) tread(out, p.footing, !(p.speed > 0));
}

/** The pose of it. */
function gait(p: PlayerInput, out: BodyPose): void {
  const go = smoothstep(p.speed, 0, 0.35);
  if (go < 1) stand(p, go > 0 ? STANCE : out);
  if (go <= 0) return;
  const w = blendAt(p.speed);
  const [side, ahead] = [p.travelX ?? 0, p.travelZ ?? 1];
  going(p.weapon, { speed: p.speed, phase: p.stride, hz: p.hz ?? cadence(p.speed), side, ahead, back: p.back ?? (ahead < -0.3 ? 1 : 0) }, out);
  const t = p.time * 60;
  const fight = (p.fight ?? 0) * KEPT.stance * (1 - w.sprint);
  if (p.guard) read(`${p.weapon}.guard`, t, OVER) && keep(out, OVER, 1);
  else if (fight > 0) read(onGuard(p), t, OVER) && keep(out, OVER, fight);
  // from a stand the legs are the stride's almost at once, and his arms come to its swing as he gathers pace
  if (go < 1) copyBody(mixBody(STANCE, out, w.stride, go), out);
}

/** The blade going home into its sheath, laid over whatever else he does with his legs. */
function sheathe(p: PlayerInput, out: BodyPose): void {
  const d = p.draw ?? 0;
  if (p.weapon !== 'cane' || d <= 0 || d >= 1) return;
  const c = playerClip('cane.sheathe');
  if (c) mixUpper(out, bodyOf(sampleClip(c, (1 - d) * c.frames, pose), OVER), smoothstep(d, 0, 0.16) * (1 - smoothstep(d, 0.84, 1)));
}

/** His free hand held out before him, his head bent to it (`take`): his left arm, his head and what his ribs turn with them, whatever he stands with in the other. */
function offered(k: number, out: BodyPose): void {
  const c = playerClip('take');
  if (!c || k <= 0) return;
  bodyOf(sampleClip(c, 0, pose), REST, false);
  bodyOf(sampleClip(c, k * c.frames, pose), OVER, false);
  for (const part of ['torso', 'chest', 'head'] as const) out[part].premultiply(TURN.copy(REST[part]).invert().premultiply(OVER[part]));
  mixArms(out, OVER, smoothstep(k, 0, 0.35), 1);
}

/** The nine turnings of the silver key (`turnings`): his left arm the clip's, his ribs and his head turned by as much as the clip turns them from where it begins, whatever he stands with in the other. */
function turned(at: number, sure: number, out: BodyPose): void {
  const c = playerClip('turnings');
  if (!c || sure <= 0) return;
  bodyOf(sampleClip(c, 0, pose), REST, false);
  bodyOf(sampleClip(c, at, pose), OVER, false);
  const k = smoothstep(sure, 0, 1);
  for (const part of ['torso', 'chest', 'head'] as const) out[part].premultiply(TURN.copy(REST[part]).invert().premultiply(OVER[part]).slerp(NONE, 1 - k));
  mixArms(out, OVER, k, 1);
}
const NONE = new THREE.Quaternion();

/** Resting at an Elder Sign: down on his right knee before the stone, his head bowed, what he carries laid by (`<weapon>.kneel`, its first frame his stand and its last his rest). */
function kneeling(p: PlayerInput, k: number, out: BodyPose): void {
  const c = playerClip(`${p.weapon}.kneel`);
  if (!c) return;
  bodyOf(sampleClip(c, k * c.frames, pose), OVER);
  const breath = 0.012 * Math.sin(breathe(p.time)) * smoothstep(k, 0.6, 1);
  for (const q of [OVER.torso, OVER.chest]) q.premultiply(TURN.setFromAxisAngle(X, breath));
  const off = 0.12 + 0.76 * smoothstep(p.speed, 0.3, 2.4); // (from whatever breath or stride he was in; coming off the knee into a walk, the walk has him a little more at each frame of the way up)
  const on = smoothstep(k, 0, off);
  mixBody(out, OVER, on);
}
const X = new THREE.Vector3(1, 0, 0);
const KNELT = 0.8; // how far into that kneel he goes to somebody who sits or lies: down, and his brow not bent to his hands

/** His left arm at his holster for as long as the revolver he is done with wants it there (weaponStow.ts), whatever else he does: but in a move that needs that hand, and with his guard up. */
function putAway(f: Figure, p: PlayerInput, out: BodyPose): void {
  const k = p.guard || (p.move && p.move !== 'backstep') ? 0 : atHolster(f, p.time);
  const c = k > 0 ? clipOf(p.weapon, 'shoot') : undefined;
  if (c) mixArms(out, bodyOf(sampleClip(c, c.marks.props, pose), OVER), k, 1);
}

const END = new THREE.Vector3();

/** The body put on the land: his boots, and the far end of what is in his right hand. */
function lay(b: BodyPose, p: PlayerInput, go: number, bare = false): void {
  const clear = endOf(b, p.weapon, END).y;
  layBoots(b, p.ground, go, p.travelX, p.travelZ);
  if (p.footing?.was === 'carried') keepBoots(b, p.footing, go, !!p.ground);
  if (!bare) layWeapon(b, p.weapon, clear, p.ground, p.snow);
}

/** The figure standing, walking, running or kneeling, the guard's arms up if it is raised. Returns false if there are no clips for the weapon he has. */
export function playerStride(f: Figure, p: PlayerInput): boolean {
  if (!playerClip(`${p.weapon}.idle`)) return false;
  if (f.hold) f.hold.weapon = p.weapon;
  carried(p, BODY);
  const knelt = Math.max(p.kneel ?? 0, KNELT * (p.held?.kneel ?? 0));
  if (knelt) kneeling(p, knelt, BODY);
  else if (!p.guard) sheathe(p, BODY);
  putAway(f, p, BODY);
  if (p.offered) offered(p.offered.out, BODY);
  else if (p.turning) turned(p.turning.at, p.turning.sure, BODY);
  if (p.held) handHeld(BODY, p.held, p.weapon);
  else if (p.looks) layLook(BODY, p.looks, p.time);
  lay(BODY, p, blendAt(p.speed).stride * (1 - knelt));
  setBody(f, BODY);
  const drawn = isDrawn(p) && !p.guard; // (he blocks with the cane whole)
  const busy = drawn && gunOut(f, p.time);
  f.held = { drawn, props: drawn && !busy ? ['sheath'] : [], tucked: busy };
  return true;
}

/** Poses the investigator: what `poses.ts` hands him on to. */
export function posePlayer(f: Figure, p: PoseInput): void {
  const mine: PlayerInput = { ...p, weapon: p.weapon ?? 'cane' };
  if (!p.def || p.move === null || !playerMove(f, mine)) playerStride(f, mine);
}

/** Only change the luminous mesh. Effects and the camera read the original marker. */
export function poseFlash(f: Figure, age: number): void {
  if (!f.flash) return;
  f.flash.visible = age >= 0 && age < 2;
  const light = f.flash.children[0];
  const fade = THREE.MathUtils.clamp(age / 1.65, 0, 1);
  const length = 1 - 0.73 * fade;
  light.scale.set(1 - 0.46 * fade, length, 1 - 0.46 * fade);
  light.rotation.y = 0.58 * fade;
  light.position.y = 0.021 * (1 - length);
}

/** What he does as he walks on (a swallow, a shot of Reagent, a reload) comes over his stride in so many frames, and gives him back to it in so many before its end. */
const WALKING = { on: 5, off: 10 } as const;

/**
 * Such a move laid over his stride: his ribs and waist turned by as much as the clip turns them from where it begins, so his walk goes on under it; his head kept to his ribs as the clip
 * has it, so what is at his lips or his neck is there on any stride; his left arm the clip's, and his right too where it takes both: then he holds his ribs still over his waist, and his hands find what
 * hangs at his belt however he stands.
 */
function walkOn(p: PlayerInput, clip: Clip, t: number, out: BodyPose): void {
  carried({ ...p, guard: false }, out);
  bodyOf(sampleClip(clip, 0, pose), STANCE);
  bodyOf(sampleClip(clip, t, pose), OVER);
  const k = smoothstep(t, 0, WALKING.on) * (1 - smoothstep(t, Math.max(clip.frames - WALKING.off, clip.marks.props ?? 0), clip.frames - 1)); // (not before what he had is back in its place)
  for (const j of ['torso', 'chest'] as const) out[j].premultiply(TURN.copy(OVER[j]).multiply(STANCE[j].invert()));
  if (clip.both) out.chest.slerp(TURN.copy(out.torso).multiply(STANCE.torso.copy(OVER.torso).invert()).multiply(OVER.chest), k);
  out.head.slerp(TURN.copy(out.chest).multiply(OVER.chest.invert()).multiply(OVER.head), k);
  mixArms(out, OVER, k, 1);
  if (clip.both) mixArms(out, OVER, k, 0);
}

/** His clips end on guard. Where he will not stand so after it, at his ease or with the sword-cane whole, the last frames of a move, from just before he may walk out of it, bring him to how he will: his
 * hands before his boots, in the first six tenths of them or as `hands` has it: a stick that is to be set down waits for him to be up, and an axe goes no quicker to his shoulder. His left hand first puts
 * back what it took, and sees it home. */
const LEAVE: { frames: number; early: number; hands: Partial<Record<string, number>>; turn: number } = { frames: 18, early: 2, hands: { cane: 1, axe: 0.75 }, turn: 2 };

/** The figure in the middle of a move, from its clip. Returns false if there is none. */
export function playerMove(f: Figure, p: PlayerInput): boolean {
  if (!p.move || !p.def) return false;
  const clip = clipOf(p.weapon, p.move);
  if (!clip) return false;
  if (f.hold) f.hold.weapon = p.weapon;
  const t = clipTime(clip, p.def, p.frame);
  if (p.def.walk) walkOn(p, clip, t, BODY);
  else {
    bodyOf(sampleClip(clip, t, pose), BODY);
    const end = clip.frames - 1;
    const free = Math.max(clip.frames - LEAVE.frames, (p.def.release ?? 0) - LEAVE.early);
    if (p.rollYaw && p.def.motion?.dir === 'input') turnBody(BODY, p.rollYaw * (1 - smoothstep(t, free - LEAVE.turn, end))); // (coming up out of it he turns to what he faces)
    const from = lerp(free, end, clip.id === p.move || onGuard(p) === 'cane.wary' ? 0 : p.fight ?? 0);
    const k = p.def.hold || from >= end ? 0 : smoothstep(t, from, end);
    const back = clip.marks.took === undefined ? 0 : clip.marks.props + STOW.home * SIM.hz;
    if (k > 0) (stand({ ...p, guard: false, guarding: 0 }, STANCE), stepInto(BODY, STANCE, k, smoothstep(t, from, lerp(from, end, LEAVE.hands[p.weapon ?? 'cane'] ?? 0.6)), back > from ? smoothstep(t, back, end) : undefined));
  }
  putAway(f, p, BODY);
  if (p.footing && !p.def.walk) noteBoots(BODY, p.footing);
  const stow = clip.stow && t >= clip.stow.from && t < clip.stow.to ? clip.stow : undefined;
  lay(BODY, p, p.def.walk ? blendAt(p.speed).stride : 0, clip.bare || !!stow);
  setBody(f, BODY);
  const [took, until] = [clip.marks.took ?? 0, p.move === 'unbar' ? -Infinity : clip.marks.props ?? Infinity]; // what the hand takes up is in it from the one frame, and goes at the other (a flask thrown, the revolver home in its leather); no match for a door's bar
  const drawn = !clip.bare && (clip.drawn || isDrawn(p));
  const own = clip.props.length > 0 || (drawn && gunOut(f, p.time));
  f.held = { drawn, stow, yet: own && t < took ? clip.props[0] : undefined, props: own ? (t >= took && t < until ? (roundIn(clip, t) ? [...clip.props, 'round'] : clip.props) : []) : drawn ? ['sheath'] : [], tucked: (drawn && own && !clip.props.includes('sheath')) || (clip.bare && isDrawn(p)), bare: clip.bare };
  if (f.skin?.fitted && Number.isFinite(until)) f.skin.release = t - until;
  if (p.def.shot) poseFlash(f, p.frame - p.def.shot.frame);
  return true;
}
