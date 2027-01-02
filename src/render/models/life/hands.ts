/**
 * A giant's hands that come down on the ground (docs/BOSS_MOTION.md; the author, 2026-12-28: "make sure the bosses feet/grounding never
 * slides even when it turns on the spot"). Cthulhu goes with his knuckles on the floor, and Father Dagon drops onto his hands: and what lay
 * there slid after the body as the feet once did. As long as such a hand lies on the ground it is a foot, and is held, picked up and set
 * down as one (feet.ts, legs.ts). A hand that bears weight is still, too: it stays as it came down, its fingers with it, while the arm goes
 * over it at the wrist, as far as a wrist bends; and from the moment it is taken up it is an arm's again. Pure numbers, no Three.js.
 */

import { FEET, LEANS } from '../../../data/motion/motionTuning';
import type { MotionSteps } from '../../../data/motion/motionTypes';
import type { CreatureModel, ModelClip } from '../modelFormat';
import type { Pose } from '../modelPose';
import { near } from './drift';
import { createFeet, type Footing } from './feet';
import { footworkOf } from './footwork';
import { gaitOf } from './gait';
import { createLegs } from './legs';
import type { Pace, Went } from './pace';
import type { Rig } from './rig';
import { createStand, product, solveBone, type Stand } from './stand';
import { lowestOf } from './tread';

export interface Hands {
  /** Where each lies, as its feet stand (`footing`: theirs), and `pose`, its clip's, with its fingers as they lie; `loop`: the clip that has its arms as it goes or comes round, `does`: what else it is about with them. */
  place(pose: Pose, stand: Stand, footing: Footing, loop: ModelClip | null, does: { clip: ModelClip; frame: number } | null, pace: Pace, went: Went, dt: number): void;
  /** The arms of `pose` (its joints in `stand`) brought to where its hands lie. */
  lay(pose: Pose, stand: Stand, dt: number): void;
  /** Told of what is done with each arm of the body besides (guard.ts): `bears`, how far its hand lies on the ground, into that; `gone`, how far that has gone somewhere else. */
  shares(bears: Float32Array, gone: (arm: number) => number): void;
  /** Nothing is known of where they lay. */
  forget(): void;
}

/** How a hand is turned, in the body's facing, and each of its fingers, from the bone before it. */
interface Held { turn: Float32Array; fingers: Float32Array }

/** How a hand lies on the ground. */
interface Lies extends Held { // as its clip had it when it came down
  from: Held; // as it was drawn then: from there it settles...
  settles: number; // ...and how far it has yet to
  drawn: Held; // as it was last drawn
  now: Float32Array; // what of its fingers is drawn this picture
  much: number; // how far it is held so: wholly while it bears, and less and less once it is taken up
}

/** The turn at `o` of `a` brought `much` of the way to that at `p` of `b`, into `out` at `r`; how far apart the two are, radians. */
function toward(a: ArrayLike<number>, o: number, b: ArrayLike<number>, p: number, much: number, out: Float32Array, r: number): number {
  const dot = a[o] * b[p] + a[o + 1] * b[p + 1] + a[o + 2] * b[p + 2] + a[o + 3] * b[p + 3];
  const same = dot < 0 ? -1 : 1;
  let n = 0;
  for (let c = 0; c < 4; c++) {
    out[r + c] = a[o + c] + (b[p + c] * same - a[o + c]) * much;
    n += out[r + c] ** 2;
  }
  n = 1 / (Math.sqrt(n) || 1);
  for (let c = 0; c < 4; c++) out[r + c] *= n;
  return 2 * Math.acos(Math.min(1, Math.abs(dot)));
}

const Q = new Float32Array(4);

export function createHands(model: CreatureModel, rig: Rig, steps: MotionSteps, root: number): Hands {
  const own: Rig = { ...rig, legs: rig.hands, hips: -1 }; // (no hand holds the body up, or draws it down: what hangs from its hips is left where it is)
  const idle = model.clips.get('idle')!;
  const feet = createFeet(model, own, steps, gaitOf(model, own, idle, false), root);
  const legs = createLegs(model, own, feet, [idle], root);
  const over = (stand: Stand, i: number): number => lowestOf(model, stand, feet.treads[i]);
  const lain = rig.hands.map(({ below }): Lies => {
    const held = (): Held => ({ turn: new Float32Array([0, 0, 0, 1]), fingers: new Float32Array(below.length * 4) });
    return { ...held(), from: held(), settles: 0, drawn: held(), now: new Float32Array(below.length * 4), much: 0 };
  });
  const bent = createStand(model.bones.length); // the body as its clip has it, but for its hands that lie on the ground
  let about = ''; // what had its arms as they were last placed
  let known = false; // how they were last drawn
  const arms = rig.hands.map((hand) => rig.arms.findIndex((a) => a.hand === hand.bones[hand.bones.length - 1]));

  /** What the body has come round by, `yaw`, and `turn` has not. */
  const stays = (turn: Float32Array, yaw: number): void => product(turn, 0, 0, Math.sin(-yaw / 2), 0, Math.cos(yaw / 2), turn[0], turn[1], turn[2], turn[3]);

  /** Hand `i` as it lies, and its fingers, into `pose` and `bent`; whether its wrist can bend no further. */
  const lies = (pose: Pose, i: number, yaw: number, goes: boolean): boolean => {
    const { bones, below } = rig.hands[i];
    const { turn, fingers, from, settles, now, much } = lain[i];
    const end = bones[bones.length - 1] * 4;
    stays(turn, yaw);
    stays(from.turn, yaw);
    const far = toward(bent.q, end, turn, 0, 0, bent.q, end);
    const full = far > LEANS.wrist;
    if (full && goes) toward(bent.q, end, turn, 0, LEANS.wrist / far, turn, 0); // (as it goes, it goes over its knuckles)
    toward(turn, 0, from.turn, 0, settles, Q, 0);
    toward(bent.q, end, Q, 0, much, bent.q, end);
    below.forEach((b, k) => {
      toward(fingers, k * 4, from.fingers, k * 4, settles, Q, 0);
      toward(pose.rot, b * 4, Q, 0, much, now, k * 4);
      pose.rot.set(now.subarray(k * 4, k * 4 + 4), b * 4);
      solveBone(model, pose, bent, b);
    });
    return full && !goes;
  };

  return {
    place(pose, stand, footing, loop, does, pace, went, dt) {
      const has = does ? does.clip.name : loop ? 'loop' : '';
      bent.q.set(stand.q);
      bent.p.set(stand.p);
      rig.hands.forEach((hand, i) => {
        const l = lain[i];
        if (l.settles === 1) { // (it came down in the last picture, and this is how it was drawn)
          l.from.turn.set(l.drawn.turn);
          l.from.fingers.set(l.drawn.fingers);
        }
        l.settles *= 1 - near(LEANS.settles * root, dt);
        if (l.much > 0 && lies(pose, i, went.yaw, !!loop)) feet.snatch(i, FEET.quick * root, FEET.lift * hand.length);
      });
      if (known) rig.hands.forEach(({ below }, i) => { // (what of one in the air comes to touch the ground is felt with its fingers as they were last drawn: they are stirred by more than its clip)
        const { much, drawn } = lain[i];
        if (much < 1) below.forEach((b, k) => {
          Q.set(pose.rot.subarray(b * 4, b * 4 + 4));
          pose.rot.set(drawn.fingers.subarray(k * 4, k * 4 + 4), b * 4);
          solveBone(model, pose, bent, b);
          pose.rot.set(Q, b * 4);
        });
      });
      feet.place(bent, {
        ...footing, loop: footing.loop && loop && { ...footing.loop, gait: gaitOf(model, own, loop, !footing.loop.wheels), bound: null },
        clip: does && { work: footworkOf(model, own, does.clip, over), frame: does.frame }, skim: null, springs: footing.springs || !!footing.skim, begun: footing.begun || has !== about,
      }, pace, went, dt);
      about = has;
      rig.hands.forEach(({ below }, i) => {
        const l = lain[i];
        const bears = !!feet.down[i] && feet.held[i] > 0.5;
        if (bears && l.much < 1) { // it has come down
          l.turn.set(feet.q.subarray(i * 4, i * 4 + 4));
          below.forEach((b, k) => l.fingers.set(pose.rot.subarray(b * 4, b * 4 + 4), k * 4));
          l.now.set(known ? l.drawn.fingers : l.fingers);
          [l.much, l.settles] = [1, 1];
        } else if (!bears) l.much = Math.max(0, l.much - dt / (LEANS.lets * root));
      });
    },
    lay(pose, stand, dt) {
      rig.hands.forEach(({ below }, i) => {
        const { now, much } = lain[i];
        if (much > 0) below.forEach((b, k) => toward(pose.rot, b * 4, now, k * 4, much, pose.rot, b * 4)); // (nothing that is laid over a clip stirs them there)
      });
      legs.lay(pose, bent, stand, dt, 0, Infinity, null, 0);
      rig.hands.forEach(({ bones, below }, i) => {
        const { turn, fingers } = lain[i].drawn;
        const end = bones[bones.length - 1] * 4;
        turn.set(stand.q.subarray(end, end + 4));
        below.forEach((b, k) => fingers.set(pose.rot.subarray(b * 4, b * 4 + 4), k * 4));
      });
      known = true;
    },
    shares(bears, gone) {
      arms.forEach((arm, i) => {
        if (arm < 0) return;
        bears[arm] = lain[i].much;
        feet.taken[i] = gone(arm) > 0.02 ? 1 : 0;
      });
    },
    forget() {
      feet.forget();
      legs.forget();
      for (const l of lain) l.much = 0;
      known = false;
    },
  };
}
