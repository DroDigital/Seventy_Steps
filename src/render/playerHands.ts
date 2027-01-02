/**
 * The investigator's gloves and sleeves (2026-12-22, the body of public/people/investigator.s7m; render/playerBody.ts): how each hand closes on what it holds, and the bones
 * that carry a sleeve between two joints. The holds themselves are baked (`data/player/playerHands`, tools/player/body/holds.py: every finger curled until it lies on the
 * thing); here one goes into the next a finger at a time, a weapon's grip is closed on however it lies aslant in the fist (weaponHold.ts) and its knob as it comes under the palm, a
 * grip tightens for a blow, an axe's haft is taken hold of as the left palm comes to it, and an empty hand opens, trails and braces with what he does. Additive: the wrists, and
 * all the game reads by them, are the clips'.
 */

import * as THREE from 'three';
import { wrapAngle } from '../core/geom';
import { PLAYER_HANDS } from '../data/player/playerHands';
import { PLAYER_HOLD } from '../data/player/playerIndex';
import { SIM } from '../data/tuning';
import { fingersOf } from './careHand';
import { fingersUp } from './lookUp';
import type { Figure } from './figures';
import type { FigureSkin } from './figureSkin';
import { breathe } from './playerActing';
import { clipOf, clipTime, type Clip } from './playerClips';
import type { PoseInput } from './poses';
import { alongOf, betweenTilts, palmShare, slantOf } from './weaponHold';
import { gunHeld } from './weaponStow';

const { lerp, smoothstep } = THREE.MathUtils;
const JOINTS = 16; // palm, the thumb's root, three for each finger, the thumb's two
const FINGERS = 4;
type Side = 'R' | 'L';

/** A hold as quaternions, one for each joint of a glove. */
const holds = new Map<string, THREE.Quaternion[]>();
function hold(side: Side, name: string): THREE.Quaternion[] {
  const key = side + name;
  let h = holds.get(key);
  if (!h) {
    const v = PLAYER_HANDS[side][name] ?? PLAYER_HANDS[side].rest;
    h = Array.from({ length: JOINTS }, (_, i) => new THREE.Quaternion(v[4 * i], v[4 * i + 1], v[4 * i + 2], v[4 * i + 3]).normalize());
    holds.set(key, h);
  }
  return h;
}

/** Which finger a joint is (0 the index to 3 the little one, 4 the thumb and the palm). */
const FINGER = Array.from({ length: JOINTS }, (_, i) => (i < 2 || i >= 2 + 3 * FINGERS ? 4 : Math.floor((i - 2) / 3)));

const motion = new WeakMap<Figure, PoseInput>();

/** Kept as he is posed: which weapon and prop is shown, and the wrists' last turns, are only known when the skin is drawn. */
export function poseGloves(f: Figure, p: PoseInput): void {
  if (f.character !== 'player' || !f.skin) return;
  if (f.skin.fitted) motion.set(f, p);
}

/** How far a wrist is turned about its forearm. */
const wristTwist = (q: THREE.Quaternion): number => wrapAngle(2 * Math.atan2(q.y, q.w));

/** How open an empty hand is, a finger at a time: 0 at rest, 1 spread, below 0 closing on itself. */
function openness(p: PoseInput | undefined, i: number): number {
  if (!p) return 0;
  const { move, def, frame } = p;
  if (p.drop) return smoothstep(p.drop.t, 0, 0.16);
  if (move && def) {
    // open to balance a cut or a recoil, closed through a tumble; a death lets the tension go once
    const t = frame - 0.35 * i;
    if (def.hold) return 0.8 * smoothstep(t, 6, 42);
    if (def.raps) return -smoothstep(t, 2, 11) * (1 - smoothstep(t, def.raps[def.raps.length - 1] + 5, def.frames - 6)); // a fist to knock with, let go of as he listens
    const cue = def.hit?.window ?? def.parry ?? def.motion?.window;
    const reach = cue ? Math.max(4, cue[0]) : 6;
    const relax = cue?.[1] ?? def.frames * 0.45;
    const weight = smoothstep(t, 0, reach) * (1 - smoothstep(t, relax, def.frames - 2));
    return (move === 'roll' ? -0.75 : 0.85) * weight;
  }
  const pace = smoothstep(p.speed, 0, 5);
  const going = smoothstep(p.speed, 0.2, 1.2);
  const flex = Math.sin(p.stride - 0.3 - 0.28 * i); // (they go after the hand as it does after the arm, the little finger last)
  const drift = Math.sin(breathe(p.time) - 0.21 * i);
  return lerp(lerp(0.05 * drift, -0.4, pace) - 0.13 * going * flex - (p.guard ? 0.18 : 0), 0.8, p.kneel ?? 0);
}

const a = new THREE.Quaternion();
const [Y, Z] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];

/** Lays a glove's joints between two holds, `k(finger)` of the way from the one to the other (past either end a little too). */
function lay(joints: readonly THREE.Object3D[], from: readonly THREE.Quaternion[], to: readonly THREE.Quaternion[], k: (finger: number) => number): void {
  for (let i = 0; i < JOINTS; i++) joints[i].quaternion.copy(from[i]).slerp(to[i], k(FINGER[i]));
}

const newHold = (): THREE.Quaternion[] => Array.from({ length: JOINTS }, () => new THREE.Quaternion());
const GRIP = { R: newHold(), L: newHold() };

/** A hand closed on a grip that lies `slant` degrees below square in it, and by the share `leant` over a knob under its palm. */
function closedOn(side: Side, name: string, slant: number, leant = 0, knob = ''): THREE.Quaternion[] {
  const out = GRIP[side];
  const [i, j, k] = betweenTilts(slant);
  const [from, to] = [hold(side, `${name}:${i}`), hold(side, `${name}:${j}`)];
  for (let n = 0; n < JOINTS; n++) out[n].copy(from[n]).slerp(to[n], k);
  if (leant > 0 && PLAYER_HANDS[side][knob]) {
    const over = hold(side, knob);
    for (let n = 0; n < JOINTS; n++) out[n].slerp(over[n], leant);
  }
  return out;
}

/** How far his first finger is on the revolver's trigger: laid along the frame as he draws and as he loads (0), on it as the sights come to the mark (1). */
const onTrigger = (frame: number, shot?: number): number => (shot === undefined ? 0 : smoothstep(frame, shot - 7, shot - 1) * (1 - smoothstep(frame, shot + 10, shot + 16)));

/** His hand on the revolver's stock, its first finger by the share `on` from the frame's side to the trigger. */
function onStock(on: number): THREE.Quaternion[] {
  const [clear, fire] = [hold('L', 'gun:clear'), hold('L', 'gun')];
  GRIP.L.forEach((q, i) => q.copy(clear[i]).slerp(fire[i], on));
  return GRIP.L;
}

/** What each hand closes round at the Alert's wheel, or on a rein: a rim is about as thick as his stick, or a haft. */
const WHEEL = { R: 'cane', L: 'haft' } as const;
const SHEATH = 40; // degrees below square the sheath lies in his left hand (grip.py `OFF`)
const [palm, haft, line] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

/** Struck from his hold, struck down, or thrown forward on it, his fingers open as the hand goes; and the frame from which they may close on it again. */
const SPRUNG: Readonly<Record<string, number>> = { guardBreak: 20, stagger: 20, roll: 12, death: Infinity };

/** How far his left hand has hold of what is in his right, 0 to 1, by how near its palm is to it: he lets go of an axe to fall, to throw, to be struck, and takes it up again. `line` is left as the way it runs. */
function onHaft(f: Figure): number {
  for (const h of [f.hold!, f.handL]) h.updateWorldMatrix(true, false);
  palm.set(-0.029, PLAYER_HOLD.centre[1], 0).applyMatrix4(f.handL.matrixWorld);
  haft.set(...PLAYER_HOLD.seat).applyMatrix4(f.hold!.matrixWorld);
  line.set(0, -1, 0).transformDirection(f.hold!.matrixWorld);
  palm.sub(haft);
  const along = palm.dot(line);
  if (Math.abs(along) > 0.6) return 0;
  return 1 - smoothstep(palm.addScaledVector(line, -along).length(), 0.012, 0.11);
}

const back = new THREE.Matrix4();
/** How far below square what runs along `line` in the world lies in his left hand. */
function slantInLeft(f: Figure): number {
  line.transformDirection(back.copy(f.handL.matrixWorld).invert());
  return slantOf(line.z < 0 ? line.negate() : line);
}

/** A hand with nothing to do, laid on a thigh. */
function layOpen(side: Side, joints: readonly THREE.Object3D[]): void {
  lay(joints, hold(side, 'rest'), hold(side, 'open'), (i) => 0.8 - 0.05 * i);
}

/** Frames: his right hand is off a weapon he puts by from so long before it hangs there to so long after, and round it again so long before he has it; his fingers find a round, and leave the last, in as many. */
const LETS_GO = { before: 1, after: 3, back: 4, round: 3, open: 0.62 } as const;

/** While he has put his weapon by to load the revolver: off its grip, the little finger last, two of them on a round from the loops at his belt to the last chamber, then open to take the grip again. */
function loading(joints: readonly THREE.Object3D[], c: Clip, t: number): void {
  const [open, pinch] = [hold('R', 'open'), hold('R', 'pinch')];
  const { from, to } = c.stow!;
  const [has, home, each] = c.rounds ?? [Infinity, Infinity, 0];
  for (let i = 0; i < JOINTS; i++) {
    const late = FINGER[i] === 4 ? 0 : 0.35 * FINGER[i];
    const off = smoothstep(t - late, from - LETS_GO.before, from + LETS_GO.after) * (1 - smoothstep(t + late, to - LETS_GO.back, to));
    const round = smoothstep(t, has - LETS_GO.round, has) * (1 - smoothstep(t, home + 5 * each, home + 5 * each + LETS_GO.round));
    joints[i].quaternion.slerp(open[i], LETS_GO.open * off).slerp(pinch[i], round);
  }
}

function rightHand(f: Figure, joints: readonly THREE.Object3D[], p: PoseInput | undefined): void {
  if (f.held?.idle?.R) return layOpen('R', joints);
  const weapon = f.held?.bare ? WHEEL.R : f.held?.stow ? p?.weapon : Object.entries(f.arms ?? {}).find(([, m]) => m.visible)?.[0].replace('_drawn', '');
  const cue = p?.def?.hit?.window ?? p?.def?.parry;
  const squeeze = p && cue ? smoothstep(p.frame, 0, cue[0]) * (1 - smoothstep(p.frame, cue[1], p.def!.frames - 1)) : p?.guard ? 0.5 : 0;
  const leant = weapon ? palmShare(alongOf(f.hold!.quaternion, line)) : 0;
  const about = weapon ? closedOn('R', `grip:${weapon}`, slantOf(line), leant, `palm:${weapon}`) : hold('R', 'fist');
  // the grip is eased between blows, the little finger first, and closes from it for the next
  lay(joints, hold('R', 'rest'), about, (i) => 0.965 - 0.012 * (i === 4 ? 1 : i) + (0.035 + 0.012 * (i === 4 ? 1 : i)) * squeeze);
  const clip = p?.move && p.def ? clipOf(p.weapon ?? 'cane', p.move) : undefined;
  if (clip?.stow) loading(joints, clip, clipTime(clip, p!.def!, p!.frame));
}

/** The bow of the key between his thumb and his first finger; as the hand goes back round it for the next turning the fingers are eased, the little one first, and close on it again. */
function keyed(joints: readonly THREE.Object3D[], t: Readonly<{ at: number; sure: number }>): void {
  const on = smoothstep(t.at, 2, 13) * (1 - smoothstep(t.at, 198, 216)) * t.sure;
  const back = 1 - Math.abs(2 * (((t.at - TURNS.first) / TURNS.room) % 1) - 1.2) / 0.8; // (0 while it turns, 1 half way back)
  const loose = t.at < TURNS.first || t.at > TURNS.last ? 0 : TURNS.eased * Math.max(0, back);
  for (let i = 0; i < JOINTS; i++) {
    const late = FINGER[i] === 4 ? 0.5 : 0.7 + 0.1 * FINGER[i];
    joints[i].quaternion.copy(a.copy(hold('L', 'rest')[i]).slerp(hold('L', 'match')[i], on)).slerp(hold('L', 'open')[i], loose * late * on);
  }
}
const TURNS = { first: 6, room: 20, last: 166, eased: 0.42 } as const; // the clip's frames: the first turning, from one to the next, and the last, which is held

function leftHand(f: Figure, joints: readonly THREE.Object3D[], p: PoseInput | undefined, armed: boolean): void {
  if (f.held?.idle?.L) return layOpen('L', joints);
  const release = f.skin?.release;
  // What was thrown is hidden on the frame it is let go: the same hold is kept on both sides of it until the last fingertip has left.
  if (p?.offered) { // held out open, cupped a little, and closed on what is laid in it
    const { out, closed } = p.offered;
    const cupped = (i: number): number => 0.22 + 0.05 * i;
    for (let i = 0; i < JOINTS; i++) joints[i].quaternion.copy(hold('L', 'open')[i]).slerp(hold('L', 'fist')[i], lerp(cupped(FINGER[i]), 0.86, smoothstep(closed, 0.04 * FINGER[i], 0.8 + 0.04 * FINGER[i])));
    if (out < 1) for (let i = 0; i < JOINTS; i++) joints[i].quaternion.copy(a.copy(hold('L', 'rest')[i]).slerp(joints[i].quaternion, smoothstep(out, 0, 0.7)));
    return;
  }
  if (p?.held && !p.move) { // held out to somebody, or laid on them: open, and closed on them as far as it is
    const on = smoothstep(p.held.arm, 0.05, 0.6);
    for (let i = 0; i < JOINTS; i++) {
      a.copy(hold('L', 'open')[i]).slerp(hold('L', 'fist')[i], fingersOf(p.held, FINGER[i]));
      joints[i].quaternion.copy(hold('L', 'rest')[i]).slerp(a, on);
    }
    return;
  }
  if (p?.looks && !p.move && p.looks.lifts > 0) { // at his breast, or held out for the first drop of rain (lookUp.ts)
    const on = smoothstep(p.looks.lifts, 0.05, 0.7);
    for (let i = 0; i < JOINTS; i++) {
      a.copy(hold('L', 'open')[i]).slerp(hold('L', 'fist')[i], fingersUp(p.looks, FINGER[i]));
      joints[i].quaternion.copy(hold('L', 'rest')[i]).slerp(a, on);
    }
    return;
  }
  if (p?.turning && p.turning.sure > 0 && !p.move) return keyed(joints, p.turning);
  const prop = release !== undefined && p?.move ? clipOf(p.weapon ?? 'cane', p.move)?.props[0] : f.held?.props[0];
  const visible = f.gun?.visible && f.gun.parent === f.handL ? 'gun' : Object.entries(f.props ?? {}).find(([, m]) => m.visible)?.[0];
  const drawing = !p?.move && (p?.draw ?? 0) > 0 && p?.draw !== 1; // the blade on its way out of the cane, or into it: his hand is on the sheath before they part
  const item = prop ?? visible ?? (f.held?.bare ? WHEEL.L : drawing ? 'sheath' : armed ? undefined : 'fist');
  const rest = hold('L', 'rest');
  const bar = item === 'sheath' ? SHEATH : item === WHEEL.L ? slantOf(alongOf(f.hold!.quaternion, line)) : null; // (both hands lie on a rim or a rein alike)
  if (!item || (bar === null && !PLAYER_HANDS.L[item])) {
    const open = Array.from({ length: 5 }, (_, i) => openness(p, i));
    const two = f.arms?.axe?.visible ? 'haft' : f.arms?.cane?.visible ? 'sheath' : null; // what he takes in both hands: the axe, and the sword-cane while it is whole
    const torn = p?.move && p.frame < (SPRUNG[p.move] ?? 0) ? Math.max(0, 1 - p.frame / 3) : 1;
    const on = two ? onHaft(f) * torn : 0;
    const about = two && on > 0 ? closedOn('L', two, slantInLeft(f)) : rest;
    for (let i = 0; i < JOINTS; i++) {
      const k = open[FINGER[i]];
      joints[i].quaternion.copy(rest[i]).slerp(k < 0 ? hold('L', 'fist')[i] : hold('L', 'open')[i], Math.abs(k));
      if (on > 0) joints[i].quaternion.slerp(about[i], on);
    }
    return;
  }
  const [frame, def] = [p?.frame ?? 0, p?.move ? p.def : undefined];
  const held = item === 'gun' ? onStock(onTrigger(frame, def?.shot?.frame)) : bar === null ? hold('L', item) : closedOn('L', item, bar);
  // taken up over the first frames of a move and let go over its last; the sheath is in his hand from the draw on
  const kept = item === 'sheath';
  const still = item === 'gun' && !!p && gunHeld(f, p.time) > (frame + 1) / SIM.hz; // (it was in his hand before the move began: another shot, or a dodge that cut one short)
  const close = (i: number): number => (kept ? smoothstep(p?.draw ?? 1, 0.2 + 0.02 * i, 0.42 + 0.02 * i) : def && !still ? smoothstep(frame - (i === 4 ? -0.5 : 0.3 * i), 0, 5) : 1);
  const loosen = (i: number): number => (kept || !def || release !== undefined ? 0 : smoothstep(frame - 0.3 * i, def.frames - 7, def.frames - 1));
  lay(joints, rest, held, (i) => close(i) * (1 - loosen(i)));
  if (def?.shot) {
    // the trigger: drawn in through the last frames, and let out again
    const age = frame - def.shot.frame;
    const pull = smoothstep(age, -3, 0) * (1 - smoothstep(age, 2, 8));
    joints[3].quaternion.multiply(a.setFromAxisAngle(Z, 0.11 - 0.11 * pull)); // (the hold has it drawn: it lies off it before and after, by as much as the guard has room for)
    joints[4].quaternion.multiply(a.setFromAxisAngle(Z, 0.03 - 0.03 * pull));
  }
  if (release !== undefined) {
    const open = hold('L', 'open');
    for (let i = 0; i < JOINTS; i++) {
      const t = release - (FINGER[i] === 4 ? -0.5 : 0.3 * FINGER[i]);
      joints[i].quaternion.slerp(open[i], smoothstep(t, -2.35, 2.35)).slerp(rest[i], smoothstep(t, 4, 12));
    }
  }
}

const [swing, along] = [new THREE.Quaternion(), new THREE.Vector3()];
const IDENTITY = new THREE.Quaternion();

/** The bones that carry the cloth between two joints: half of a shoulder's swing at the armhole, all of it (and none of its roll) down the sleeve, half of a wrist's turn in the forearm. */
interface Sleeve {
  arm: THREE.Object3D;
  hand: THREE.Object3D;
  shoulder: THREE.Object3D;
  upper: THREE.Object3D;
  forearm: THREE.Object3D;
  bind: THREE.Quaternion; // the arm's turn from the collarbone in the pose he is bound in
  line: THREE.Vector3; // and the way it points there
}

function sleeve(s: Sleeve, twist: number): void {
  along.set(0, -1, 0).applyQuaternion(s.arm.quaternion);
  swing.setFromUnitVectors(s.line, along);
  s.shoulder.quaternion.copy(IDENTITY).slerp(swing, 0.5).multiply(s.bind);
  s.upper.quaternion.copy(swing).multiply(s.bind);
  s.forearm.quaternion.setFromAxisAngle(Y, 0.5 * twist);
  for (const j of [s.shoulder, s.upper, s.forearm]) j.updateMatrixWorld(true);
}

/** What poses his gloves and sleeves as his skin is drawn: `bone` finds one of the body's by name. */
export function glovesOf(f: Figure, bone: (name: string) => THREE.Object3D, bind: { R: THREE.Quaternion; L: THREE.Quaternion }): NonNullable<FigureSkin['grip']> {
  const glove = (s: Side): THREE.Object3D[] => [
    bone('palm' + s), bone('thumbBase' + s),
    ...['index', 'middle', 'ring', 'little'].flatMap((d) => [0, 1, 2].map((k) => bone(`${d}${s}${k}`))),
    bone(`thumb${s}0`), bone(`thumb${s}1`),
  ];
  const hands = { R: glove('R'), L: glove('L') };
  const arm = (s: Side): Sleeve => ({
    arm: s === 'R' ? f.armR : f.armL, hand: s === 'R' ? f.handR : f.handL, shoulder: bone('shoulder' + s), upper: bone('upper' + s), forearm: bone('forearm' + s),
    bind: bind[s], line: new THREE.Vector3(0, -1, 0).applyQuaternion(bind[s]),
  });
  const sleeves = { R: arm('R'), L: arm('L') };
  return () => {
    if (f.skin?.hands) { // (the tall man's gloves: his act says how far each is open)
      for (const s of ['R', 'L'] as const) {
        const k = f.skin.hands[s].curl;
        const [of, much] = k > -0.5 ? ['fist', (k + 0.5) / 0.8] : ['open', (-0.5 - k) / 1.3];
        lay(hands[s], hold(s, 'rest'), hold(s, of), (i) => much * (1 - (i === 4 ? 0.1 : 0.04 * (3 - i))));
        const { point } = f.skin.hands[s];
        if (point > 0) hands[s].forEach((j, i) => j.quaternion.slerp(hold(s, FINGER[i] === 0 ? 'open' : 'fist')[i], point * (FINGER[i] === 0 ? 1 : 0.72)));
        sleeve(sleeves[s], wristTwist(sleeves[s].hand.quaternion));
        hands[s][0].updateMatrixWorld(true);
      }
      return;
    }
    const p = motion.get(f);
    const armed = Object.values(f.arms ?? {}).some((m) => m.visible);
    rightHand(f, hands.R, p);
    leftHand(f, hands.L, p, armed);
    for (const s of ['R', 'L'] as const) {
      sleeve(sleeves[s], wristTwist(sleeves[s].hand.quaternion));
      hands[s][0].updateMatrixWorld(true);
    }
  };
}
