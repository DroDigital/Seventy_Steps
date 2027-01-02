/**
 * How the people of a film are posed (2026-12-25), where the game has no pose for it: stood with their weight on one leg, sat with both feet on the floor, laid on a back, asleep over a
 * table. Each is posed afresh every frame from its rest, then bent; a hand is put to a thing after that (filmReach.ts), and what is alive about them is laid over it (filmLife.ts).
 * Render only.
 */

import * as THREE from 'three';
import type { Figure } from '../figures';
import { pose, type PoseInput } from '../poses';
import { cadence } from '../stridePhase';
import type { Actor } from './filmCast';
import { breath } from './filmLife';
import { during } from './filmMotion';
import { hold, plant, spot, standsOff, way } from './filmReach';
import { swaying } from './moves';
import { NECK } from './necks';

const REST: Omit<PoseInput, 'time'> = { move: null, def: undefined, frame: 0, speed: 0, stride: 0, guard: false, flinch: 0, rollYaw: 0 };

/** The game's own rest: where every pose here begins. */
export function rest(a: Actor, time: number, more: Partial<PoseInput> = {}): Figure {
  pose(a.f, { ...REST, time, weapon: 'none', ...more });
  lids(a, 0);
  a.f.skin?.gaze?.set(0, 0);
  a.seat = a.bed = a.couch = a.hangs = a.laps = a.clings = undefined;
  for (const side of ['R', 'L'] as const) {
    a.hands[side].shape('loose');
    if (a.shoulders) armOf(a.f, side)[0].position.copy(a.shoulders[side]);
  }
  return a.f;
}

type Turn = readonly [x: number, y?: number, z?: number];
export const bend = (j: THREE.Object3D | undefined, [x, y = 0, z = 0]: Turn): void => void j?.rotation.set(x, y, z);
const [TO, WAY_THERE] = [new THREE.Quaternion(), new THREE.Euler()];
/** Leans joint `j` from where it is toward `t` by `k`: in one turn, the shortest there is (its three angles taken each by itself, an arm that lay in a hold went round the other way at once). */
export const lean = (j: THREE.Object3D, [x, y = 0, z = 0]: Turn, k: number): void => void j.quaternion.slerp(TO.setFromEuler(WAY_THERE.set(x, y, z, j.rotation.order)), k);

/** The eyes: 0 open, 1 shut. */
export function lids(a: Actor, shut: number): void {
  a.shut = shut;
  if (a.f.skin) a.f.skin.blink = shut; // (the investigator's own)
  if (a.f.loose?.eyes) a.f.loose.eyes.scale.y = 1 - 0.92 * shut; // (everyone else's: figureModels.ts)
}

/** Down on one knee with the head bowed, as before a sign (the investigator's own clip: playerPose.ts); `k`: how far down. */
export const kneel = (a: Actor, time: number, k: number): Figure => rest(a, time, { weapon: 'cane', kneel: k });

/** Straightens what the game's rest bends, so that a pose begins from a body upright and square. */
function squared(f: Figure): void {
  f.root.position.set(0, 0, 0);
  f.root.rotation.set(0, 0, 0);
  f.body.rotation.set(0, 0, 0);
  for (const j of [f.torso, f.chest, f.clavL, f.clavR, f.head, f.toeL, f.toeR]) bend(j, [0]);
}

const SIDES = [['R', -1], ['L', 1]] as const;
type Limb = readonly [THREE.Object3D, THREE.Object3D, THREE.Object3D];
export const armOf = (f: Figure, side: 'R' | 'L'): Limb => (side === 'R' ? [f.armR, f.elbowR, f.handR] : [f.armL, f.elbowL, f.handL]);
export const legOf = (f: Figure, side: 'R' | 'L'): Limb => (side === 'R' ? [f.legR, f.kneeR, f.footR] : [f.legL, f.kneeL, f.footL]);
/** The coat's panels go with the thighs (the investigator's coat hangs by itself: playerBody.ts). */
const skirts = (f: Figure): void => f.skirt.forEach((panel, i) => bend(panel, [Math.max(-1.5, (i % 2 ? f.legL : f.legR).rotation.x * 0.9)]));

export interface Stance {
  weight?: number; // which leg bears it: -1 the right, 1 the left
  apart?: number; // metres between the heels
  before?: number; // how far the free foot is before the other
  /** How far his arms stand off from his sides, 1 as they hang by themselves: more where the light is behind him, or they are lost in his coat's outline. */
  clear?: number;
  seed?: number;
}

const [OUTWARD, DOWN, ROUND] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Euler()];
/**
 * An arm that hangs: `out` from the side and `back` behind it, radians, turned in upon itself by `turn` as an arm at rest is (the crook of its elbow looks inward), and `bent` at the elbow, so that the forearm falls
 * back toward the thigh the elbow has gone out from. The hand follows it, its palm to the thigh.
 */
export function hang(a: Actor, side: 'R' | 'L', { out = 0.17, back = 0.03, turn = 0.42, bent = 0.32, hand = 0 }: { out?: number; back?: number; turn?: number; bent?: number; hand?: number } = {}): void {
  const [arm, elbow, wrist] = armOf(a.f, side);
  const s = side === 'R' ? -1 : 1;
  OUTWARD.setFromEuler(ROUND.set(back, 0, s * out));
  arm.quaternion.copy(OUTWARD).multiply(DOWN.setFromEuler(ROUND.set(0, -s * turn, 0)));
  bend(elbow, [-bent]);
  bend(wrist, [0.03 + hand, s * (turn * 0.55 - 0.28), -s * 0.04]);
  (a.hangs ??= {})[side] = true;
  standsOff(a, side);
}

/** Stood at ease: the weight on one leg and the other knee loose, the shoulders level over tilted hips, the arms hanging from them, the feet staying where they are as the body goes a little over them. */
export function stand(a: Actor, time: number, { weight = 1, apart = 0.24, before = 0.07, clear = 1, seed = 0 }: Stance = {}): Figure {
  const f = rest(a, time);
  squared(f);
  const [gone, sunk, ahead] = swaying(time, seed); // (as people were recorded to: moves.ts)
  const { clamp } = THREE.MathUtils;
  const w = weight * 0.85 + clamp(gone / 0.042, -1.1, 1.1);
  f.body.position.set(0.042 * w, f.hip - 0.03 + clamp(sunk, -0.02, 0.004), -0.012 + clamp(ahead, -0.04, 0.04));
  bend(f.body, [0.01, -0.05 * weight, 0.045 * w]);
  bend(f.torso, [0.035, 0.03 * weight, -0.06 * w]);
  bend(f.chest, [-0.03, 0.035 * weight, 0.022 * w]);
  bend(f.head, [0.03, 0.02 * weight, 0.01 * w]);
  for (const [side, s] of SIDES) {
    const free = s * weight < 0;
    plant(a, side, s * apart * 0.5, 0, free ? before : -0.015, free ? 0.34 : 0.14);
    const swing = clamp(ahead, -0.04, 0.04) * 0.9 + 0.012 * s * clamp(gone / 0.042, -1, 1); // (they hang a little behind what carries them)
    hang(a, side, { out: 0.16 * clear - 0.04 * s * w, back: 0.05 + swing + (free ? -0.05 : 0.02), turn: 0.3 + 0.12 * clear, bent: 0.2 + 0.12 * clear + swing * 1.5 + (free ? 0.06 : 0) });
  }
  skirts(f);
  return f;
}

const SWING = { arm: 0.27, ahead: 0.02, elbow: 0.24, more: 0.26, late: 0.42, round: 0.075 }; // radians: an empty arm's at a walk, a little further ahead than back; the elbow's bend, and how much it gains as it comes forward; how long after the arm; how far the shoulders go round against the hips

/**
 * The investigator walking at `pace` metres a second, `gone` metres on his way: his own walk in the world, the one he has with a stick (with nothing in his hand he has none there), but
 * for his arms, which carry nothing here: they hang from his shoulders and swing against his legs.
 */
export function walk(a: Actor, time: number, pace: number, gone: number): Figure {
  const phase = (gone / pace) * cadence(pace) * 2 * Math.PI; // the right heel comes down at 0
  const f = rest(a, time, { weapon: 'cane', speed: pace, stride: phase });
  for (const [side, s] of SIDES) {
    const back = -s * Math.cos(phase); // 1: as far back as it goes, its own leg ahead
    const bent = 0.5 - 0.5 * -s * Math.cos(phase - SWING.late);
    bend(side === 'R' ? f.clavR : f.clavL, [0, -s * 0.05 * back]);
    hang(a, side, { out: 0.15, back: SWING.arm * back - SWING.ahead, turn: 0.38, bent: SWING.elbow + SWING.more * bent, hand: -0.07 * -s * Math.cos(phase - 2 * SWING.late) });
  }
  bend(f.chest, [f.chest?.rotation.x ?? 0, SWING.round * Math.cos(phase - 0.2), 0.02 * Math.sin(phase)]); // (the arm that comes forward brings its shoulder)
  return f;
}

export interface Seat {
  height: number; // of what is sat on, over the floor
  feet?: readonly [right: readonly [x: number, z: number], left: readonly [x: number, z: number]]; // where they are planted, from under the hips
  lean?: number; // of the back, forward
  apart?: number; // the knees
}

const FEET: NonNullable<Seat['feet']> = [[-0.13, 0.47], [0.13, 0.4]];
/** Sat with the feet on the floor, the hips over the figure's own place, the hands lying on the thighs. */
export function sit(a: Actor, time: number, { height, feet = FEET, lean: over = 0.05, apart = a.coat ? 0.12 : 0.3 }: Seat): Figure {
  const f = rest(a, time);
  a.seat = height;
  squared(f);
  f.body.position.set(0, height + 0.1, 0);
  bend(f.body, [-0.06]);
  bend(f.torso, [over + 0.06, 0.015, 0.012]);
  bend(f.chest, [0.02]);
  bend(f.head, [0.02 - over * 0.4]);
  for (const [i, [side]] of SIDES.entries()) plant(a, side, feet[i][0], 0, feet[i][1], 0.16, 0, [apart, 0.7, 1]);
  skirts(f);
  for (const [side] of SIDES) onThigh(a, side);
  return f;
}

const SKIRT = 0.128; // a coat's skirt lies so high over the middle of the thigh under it, metres

/** A hand laid on its own thigh, on the coat that lies over it, `down` of the way to the knee; `turned`: its fingers inward, radians. */
export function onThigh(a: Actor, side: 'R' | 'L', down = 0.62, k = 1, over = SKIRT, turned = 0): void {
  const { f } = a;
  const s = side === 'R' ? -1 : 1;
  const [leg] = legOf(f, side);
  const [arm, elbow, wrist] = armOf(f, side);
  a.hands[side].shape('rests');
  const at = (d: number): THREE.Vector3 => spot(leg, -s * 0.008, -f.thigh * (d + (s > 0 ? 0.07 : 0)), over);
  // no further down than the arm goes: a hand held out for would be drawn through the thigh
  const [from, long] = [spot(arm.parent!, arm.position.x, arm.position.y, arm.position.z), ((elbow.position.length() + wrist.position.length()) * 0.965 + 0.06) * a.place.scale.x];
  let [near, far] = [0, 1.1];
  for (let i = 0; i < 12; i++) {
    const mid = (near + far) / 2;
    if (at(mid).distanceTo(from) < long) near = mid;
    else far = mid;
  }
  const to = -Math.log(Math.exp(-down * 24) + Math.exp(-near * 24)) / 24;
  hold(a, side, { at: at(to), palm: way(leg, -s * 0.04, 0.1, -1), along: way(leg, -s * (0.42 + turned), -1, -0.1), elbow: [-1, -0.35, -0.45] }, k); // (the elbow beside them, and a little behind)
  if (k >= 1) (a.laps ??= {})[side] = [down, over];
}

/** Laid on their back, asleep, along the place's -z (the feet at +z, the face up), `on` metres over the floor, the hands folded on the breast or (`straight`) down by the sides. */
export function lie(a: Actor, time: number, on: number, seed = 0, straight = false): Figure {
  const f = rest(a, time);
  squared(f);
  const b = Math.sin(time * 1.15 + seed * 2.3);
  f.root.position.set(0, on + 0.13, f.hip);
  f.root.rotation.set(-Math.PI / 2, 0, 0);
  a.bed = on;
  f.body.position.set(0, f.hip, 0);
  bend(f.torso, [0.015 * b]);
  bend(f.chest, [-0.03 * b]);
  bend(f.head, [0.16, 0.16 * Math.sin(seed * 7.1), 0.05 * Math.sin(seed * 3.3)]);
  for (const [side, s] of SIDES) {
    const [leg, knee, foot] = legOf(f, side);
    const loose = s > 0 ? 1 : 0.4;
    bend(leg, [-0.03 - 0.09 * loose, s * 0.12, s * (0.06 + 0.05 * loose)]);
    bend(knee, [0.05 + 0.2 * loose]);
    bend(foot, [0.42, s * 0.3]);
  }
  for (const panel of f.skirt) bend(panel, [0.02]);
  if (straight) {
    for (const [side, s] of SIDES) {
      const [arm, elbow, hand] = armOf(f, side);
      bend(arm, [0.17, 0, s * 0.03]); // (into the mattress, under the blanket)
      bend(elbow, [-0.04]);
      bend(hand, [0]);
    }
  } else {
    const on_ = f.chest ?? f.torso;
    const low = f.chest ? 0.02 : 0.24;
    a.hands.L.shape('rests');
    a.hands.R.shape('rests', 'flat', 0.3);
    hold(a, 'L', { at: spot(on_, 0.05, low - 0.005, 0.165), palm: way(on_, 0, 0, -1), along: way(on_, -1, 0.1, 0) });
    hold(a, 'R', { at: spot(on_, -0.012, low + 0.03, 0.258), palm: way(on_, 0.1, 0, -1), along: way(on_, 1, 0.2, 0) }); // (over the other's fingers, its cuff short of their ends)
  }
  lids(a, 1);
  return f;
}

/** How somebody lies over a table: the hips and the back forward, turned and leant to their right, radians; the head's nod, its turn to their left and how far it is tilted; where the palms lie, from where they sit; which way the fingers go; and where the elbows are wanted. */
const OVER = {
  body: 0.3, torso: [0.74, 0.3, 0.2], head: [0.42, 0.8, 0.1],
  under: [0.02, 0.655], out: [0.3, 0.9], ways: [[1, 0, -0.22], [-0.5, 0.06, 0.85]], elbows: [[-1, 0.1, 0.5], [-1, 0.1, 0.2]], firm: 3,
  palm: [0.24, -1, 0.06], // (the left lies over toward its little finger, as a hand does that nobody holds up)
  // what a breath does (2027-01-01, asked for: "avoid stiffness in characters"; it was a third of this, and no back was seen to rise): the back comes up, the shoulders with it, and the head, which lies
  // on an arm, goes along a little and turns back to it
  heaves: 0.024, shrugs: 0.05, nods: 0.05, every: 4.7, still: 0.26,
  clings: 0.9, // (his coat does not slide down his back into a heap at his neck)
} as const;
/**
 * Sat at a table `top` metres high, asleep over it (2026-12-27, asked for: "peaslee isn't laying on the desk correctly when he is sleeping"): the breast to its edge, the right arm folded before them and lying
 * flat, the cheek on its sleeve and the face to their left; the other arm lies out where it fell, by what was read last. The table is before them.
 */
export function slump(a: Actor, time: number, seat: Seat, top: number): Figure {
  const f = sit(a, time, seat);
  a.clings = OVER.clings;
  const b = breath(time, 5, OVER.every, OVER.still);
  bend(f.body, [OVER.body]);
  for (const [i, [side]] of SIDES.entries()) plant(a, side, (seat.feet ?? FEET)[i][0], 0, (seat.feet ?? FEET)[i][1], 0.16, 0, [0.3, 0.7, 1]);
  skirts(f);
  bend(f.torso, [OVER.torso[0] - OVER.heaves * b, OVER.torso[1], OVER.torso[2]]);
  bend(f.head, [OVER.head[0] + (OVER.heaves + OVER.nods) * b, OVER.head[1], OVER.head[2]]);
  a.hands.R.shape('loose', 'shut', 0.3);
  a.hands.L.shape('flat', 'rests', 0.7);
  const on = (x: number, z: number): THREE.Vector3 => spot(a.place, x, top + 0.02, z);
  hold(a, 'R', { at: on(OVER.under[0], OVER.under[1]), palm: [0, -1, 0], along: way(a.place, ...OVER.ways[0]), elbow: OVER.elbows[0], firm: OVER.firm, on: top + 0.001, shrug: OVER.shrugs * b });
  hold(a, 'L', { at: on(OVER.out[0], OVER.out[1]), palm: way(a.place, ...OVER.palm), along: way(a.place, ...OVER.ways[1]), elbow: OVER.elbows[1], firm: OVER.firm, on: top + 0.001, shrug: OVER.shrugs * b });
  lids(a, 1);
  return f;
}

const [W0, L0] = [new THREE.Vector3(), new THREE.Vector3()];
/** `x`, and no more than `most` either way: it slows down before it is there, and does not run into it. */
const upTo = (x: number, most: number): number => {
  const [far, free] = [Math.abs(x), 0.7 * most];
  return far <= free ? x : Math.sign(x) * (free + (most - free) * (1 - Math.exp((free - far) / (most - free))));
};
/** A thing looked at from one second to another: where it is in the world. */
export type Look = readonly [from: number, to: number, x: number, y: number, z: number];
/**
 * Where someone looks at `t` who looks at one thing after another and stands with their eyes `at`: between two of them the eyes go by the angle (a point that went through the air from before them to
 * behind them would throw their head round as it passed).
 */
export function gaze(looks: readonly Look[], t: number, at: readonly [number, number, number]): readonly [number, number, number] {
  let [yaw, up, far, was, till] = [0, 0, 1, 0, 0];
  for (const [i, [from, to, ...place]] of looks.entries()) {
    const k = i ? during(t, till, from) : 1;
    if (k <= 0) break;
    const [x, y, z] = place.map((v, c) => v - at[c]);
    const turn = Math.atan2(x, z);
    was = turn + 2 * Math.PI * Math.round((was - turn) / (2 * Math.PI)); // (the short way round from the last)
    yaw += (was - yaw) * k;
    up += (Math.atan2(y, Math.hypot(x, z)) - up) * k;
    far += (Math.hypot(x, y, z) - far) * k;
    till = to;
  }
  return [at[0] + far * Math.cos(up) * Math.sin(yaw), at[1] + far * Math.sin(up), at[2] + far * Math.cos(up) * Math.cos(yaw)];
}

/** Turns someone to look at a point of the world, by `k`: the back and the ribs take their share of what is to a side, and the head the rest, no further than a neck goes (necks.ts). `slow`: where
 *  the back still looks, that comes after the eyes. */
export function lookAt(a: Actor, x: number, y: number, z: number, k = 1, slow: readonly number[] = [x, y, z]): void {
  const { head, chest, torso } = a.f;
  const seen = (to: readonly number[] = slow): [yaw: number, pitch: number] => {
    head.parent!.updateWorldMatrix(true, false);
    L0.set(to[0], to[1], to[2]);
    head.parent!.worldToLocal(L0).sub(W0.copy(head.position)).y -= 0.14;
    return [Math.atan2(L0.x, L0.z), -Math.atan2(L0.y, Math.hypot(L0.x, L0.z))];
  };
  torso.rotation.y += upTo(seen()[0] * 0.16, 0.24) * k;
  if (chest) chest.rotation.y += upTo(seen()[0] * 0.3, 0.32) * k;
  const [yaw, pitch] = seen([x, y, z]);
  const turn = upTo(yaw, NECK.turn);
  lean(head, [upTo(pitch, NECK.nod), turn, -0.06 * turn], k);
}
