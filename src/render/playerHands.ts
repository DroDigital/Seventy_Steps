/**
 * The investigator's gloves and sleeves (2026-12-22, the body of public/people/investigator.s7m; render/playerBody.ts): how each hand closes on what it holds, and the bones
 * that carry a sleeve between two joints. The holds themselves are baked (`data/player/playerHands`, tools/player/body/holds.py: every finger curled until it lies on the
 * thing); here one goes into the next a finger at a time, a grip tightens for a blow, an axe's haft is taken hold of as the left palm comes to it, and an empty hand opens,
 * trails and braces with what he does. Additive: the wrists, and all the game reads by them, are the clips'.
 */

import * as THREE from 'three';
import { wrapAngle } from '../core/geom';
import { PLAYER_HANDS } from '../data/player/playerHands';
import { PLAYER_GRIP_ALONG, PLAYER_GRIP_CENTRE } from '../data/player/playerIndex';
import type { Figure } from './figures';
import type { FigureSkin } from './figureSkin';
import { breathe } from './playerActing';
import { clipOf } from './playerClips';
import type { PoseInput } from './poses';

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
    const cue = def.hit?.window ?? def.parry ?? def.motion?.window;
    const reach = cue ? Math.max(4, cue[0]) : 6;
    const relax = cue?.[1] ?? def.frames * 0.45;
    const weight = smoothstep(t, 0, reach) * (1 - smoothstep(t, relax, def.frames - 2));
    return (move === 'roll' ? -0.75 : 0.85) * weight;
  }
  const pace = smoothstep(p.speed, 0, 5);
  const flex = Math.sin(p.stride - 0.3 - 0.15 * i);
  const drift = Math.sin(breathe(p.time) - 0.21 * i);
  return lerp(lerp(0.05 * drift, -0.42 - 0.1 * flex, pace) - (p.guard ? 0.18 : 0), 0.8, p.kneel ?? 0);
}

const a = new THREE.Quaternion();
const [Y, Z] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];

/** Lays a glove's joints between two holds, `k(finger)` of the way from the one to the other (past either end a little too). */
function lay(joints: readonly THREE.Object3D[], from: readonly THREE.Quaternion[], to: readonly THREE.Quaternion[], k: (finger: number) => number): void {
  for (let i = 0; i < JOINTS; i++) joints[i].quaternion.copy(from[i]).slerp(to[i], k(FINGER[i]));
}

/** What each hand closes round at the Alert's wheel: its rim is about as thick as a haft. */
const WHEEL = { R: 'axe', L: 'haft' } as const;
const [palm, haft, line] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

/** Struck from his hold, struck down, or thrown forward on it, his fingers open as the hand goes; and the frame from which they may close on it again. */
const SPRUNG: Readonly<Record<string, number>> = { guardBreak: 20, stagger: 20, roll: 12, death: Infinity };

/** How far his left hand has hold of what is in his right, 0 to 1, by how near its palm is to it: he lets go of an axe to fall, to throw, to be struck, and takes it up again. */
function onHaft(f: Figure, weapon: 'axe' | 'cane'): number {
  for (const h of [f.handR, f.handL]) h.updateWorldMatrix(true, false);
  const [x, y, z] = PLAYER_GRIP_CENTRE;
  palm.set(-0.029, y, 0).applyMatrix4(f.handL.matrixWorld);
  haft.set(x, y, z).applyMatrix4(f.handR.matrixWorld);
  line.set(...PLAYER_GRIP_ALONG[weapon]).transformDirection(f.handR.matrixWorld);
  palm.sub(haft);
  const along = palm.dot(line);
  if (Math.abs(along) > 0.6) return 0;
  return 1 - smoothstep(palm.addScaledVector(line, -along).length(), 0.012, 0.11);
}

function rightHand(f: Figure, joints: readonly THREE.Object3D[], p: PoseInput | undefined): void {
  const weapon = f.held?.bare ? WHEEL.R : Object.entries(f.arms ?? {}).find(([, m]) => m.visible)?.[0].replace('_drawn', '');
  const cue = p?.def?.hit?.window ?? p?.def?.parry;
  const squeeze = p && cue ? smoothstep(p.frame, 0, cue[0]) * (1 - smoothstep(p.frame, cue[1], p.def!.frames - 1)) : p?.guard ? 0.5 : 0;
  // the grip is eased between blows, the little finger first, and closes from it for the next
  lay(joints, hold('R', 'rest'), hold('R', weapon ? `grip:${weapon}` : 'fist'), (i) => 0.965 - 0.012 * (i === 4 ? 1 : i) + (0.035 + 0.012 * (i === 4 ? 1 : i)) * squeeze);
}

function leftHand(f: Figure, joints: readonly THREE.Object3D[], p: PoseInput | undefined, armed: boolean): void {
  const release = f.skin?.release;
  // What was thrown is hidden on the frame it is let go: the same hold is kept on both sides of it until the last fingertip has left.
  const prop = release !== undefined && p?.move ? clipOf(p.weapon ?? 'cane', p.move)?.props[0] : f.held?.props[0];
  const visible = f.gun?.visible ? 'gun' : Object.entries(f.props ?? {}).find(([, m]) => m.visible)?.[0];
  const drawing = !p?.move && (p?.draw ?? 0) > 0 && p?.draw !== 1; // the blade on its way out of the cane, or into it: his hand is on the sheath before they part
  const item = prop ?? visible ?? (f.held?.bare ? WHEEL.L : drawing ? 'sheath' : armed ? undefined : 'fist');
  const rest = hold('L', 'rest');
  if (!item || !PLAYER_HANDS.L[item]) {
    const open = Array.from({ length: 5 }, (_, i) => openness(p, i));
    const two = f.arms?.axe?.visible ? 'axe' : f.arms?.cane?.visible ? 'cane' : null; // what he takes in both hands: the axe, and the sword-cane while it is whole
    const torn = p?.move && p.frame < (SPRUNG[p.move] ?? 0) ? Math.max(0, 1 - p.frame / 3) : 1;
    const on = two ? onHaft(f, two) * torn : 0;
    const about = hold('L', two === 'cane' ? 'sheath' : 'haft');
    for (let i = 0; i < JOINTS; i++) {
      const k = open[FINGER[i]];
      joints[i].quaternion.copy(rest[i]).slerp(k < 0 ? hold('L', 'fist')[i] : hold('L', 'open')[i], Math.abs(k));
      if (on > 0) joints[i].quaternion.slerp(about[i], on);
    }
    return;
  }
  const held = hold('L', item);
  const [frame, def] = [p?.frame ?? 0, p?.move ? p.def : undefined];
  // taken up over the first frames of a move and let go over its last; the sheath is in his hand from the draw on
  const kept = item === 'sheath';
  const close = (i: number): number => (kept ? smoothstep(p?.draw ?? 1, 0.2 + 0.02 * i, 0.42 + 0.02 * i) : def ? smoothstep(frame - (i === 4 ? -0.5 : 0.3 * i), 0, 5) : 1);
  const loosen = (i: number): number => (kept || !def || release !== undefined ? 0 : smoothstep(frame - 0.3 * i, def.frames - 7, def.frames - 1));
  lay(joints, rest, held, (i) => close(i) * (1 - loosen(i)));
  if (def?.shot) {
    // the trigger: drawn in through the last frames, and let out again
    const age = frame - def.shot.frame;
    const pull = smoothstep(age, -4, 0) * (1 - smoothstep(age, 2, 8));
    joints[3].quaternion.multiply(a.setFromAxisAngle(Z, 0.16 - 0.16 * pull)); // (the hold has it drawn: it lies off it before and after)
    joints[4].quaternion.multiply(a.setFromAxisAngle(Z, 0.2 - 0.2 * pull));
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
