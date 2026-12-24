/**
 * How the investigator goes (2026-12-22). His walk, run and sprint are loops made for the weapon in his hand (tools/player/clips/gaits.py), in which a boot that is down goes back at
 * the ground's own pace. Here they are blended by speed and laid on the way he truly goes: the stride drawn out or in to the ground a cycle covers, so that nothing slides at any
 * speed; the legs turned to the way he goes and his hips part of the way after them, his ribs less and his face not at all; and a retreat is the same stride run backward, met on the
 * ball of the foot and left from the heel. Pure: it reads the clips and writes a body (playerRig.ts).
 */

import * as THREE from 'three';
import { wrapAngle } from '../core/geom';
import { blendAt } from './gait';
import { mixPose, newPose, playerClip, sampleClip, type Clip } from './playerClips';
import { BALL, bodyOf, clearanceOf, LEG_JOINTS, legOf, mixBody, mixLeg, newBody, type BodyPose, type LegPose } from './playerRig';

const { clamp, smoothstep, lerp } = THREE.MathUtils;
const TAU = 2 * Math.PI;

export interface Going {
  speed: number; // m/s over the ground
  phase: number; // radians: the right boot comes down at 0, the left at half a turn
  hz: number; // strides a second
  side: number; // the way he goes, as he faces: toward his left...
  ahead: number; // ...and ahead
  back: number; // 0 to 1: how far he has gone over to stepping backward
}

/** The turns a way of going puts in him, as shares of the angle between where he faces and where he goes, and the most of each, radians. */
export const TURNS = {
  hips: [0.6, 0.96],
  waist: [0.36, 0.55],
  ribs: [0.14, 0.24],
  boots: [0.9, 1.7],
  lean: { side: 0.6, back: 0.4 }, // how much of a run's forward lean is kept, laid toward where he goes: aside, and backward
} as const;

const [P, Q] = [newPose(), newPose()];
const [other, legA] = [newBody(), newBody().legs[0]];
const [twist, swing, turn, qa] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
const [UP, ball] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3()];
const frac = (x: number): number => x - Math.floor(x);

/** `q`, turned from upright, given a yaw more of `yaw` and its tilt laid round by `way`, `lean` of it kept. */
function redirect(q: THREE.Quaternion, yaw: number, way: number, lean: number): void {
  twist.set(0, q.y, 0, q.w).normalize();
  swing.copy(q).multiply(qa.copy(twist).invert());
  turn.setFromAxisAngle(UP, way);
  swing.premultiply(turn).multiply(turn.invert());
  if (lean < 1) swing.slerp(qa.identity(), 1 - lean);
  q.copy(swing).multiply(turn.setFromAxisAngle(UP, yaw)).multiply(twist);
}

/** An angle past `most` folded back toward none as it comes round to behind: one way of going given up for the other never swings his hips about. */
const fold = (x: number, most: number): number => (Math.abs(x) <= most ? x : (Math.sign(x) * (Math.PI - Math.abs(x)) * most) / (Math.PI - most));

const share = (turns: readonly [number, number], way: number): number => clamp(turns[0] * way, -turns[1], turns[1]);

/** One way of going: the gaits at this speed and phase, a cycle covering `ground` metres, the way he goes `way` radians to his left of ahead (`backward`: of behind). */
function pace(clips: readonly Clip[], g: Going, way: number, backward: boolean, out: BodyPose): void {
  const w = blendAt(g.speed);
  const weight = [(1 - w.run) * (1 - w.sprint), w.run * (1 - w.sprint), w.sprint];
  const used = clips.map((c, i) => ({ c, w: weight[i] })).filter((u) => u.w > 0.001);
  const stance = used.reduce((s, u) => s + u.w * u.c.stance, 0);
  const travel = used.reduce((s, u) => s + u.w * u.c.stride * u.c.stance, 0); // the ground a boot goes back over while it is down, as the clips have it
  const phase = frac(g.phase / TAU);
  const u = backward ? frac(stance - phase) : phase; // run backward, a boot comes down where it was left
  used.forEach(({ c, w: k }, i) => {
    sampleClip(c, u * c.n, i ? Q : P);
    if (i) mixPose(P, Q, k / used.slice(0, i + 1).reduce((s, x) => s + x.w, 0));
  });
  const alone = used.length === 1;
  bodyOf(P, out, alone);
  if (!alone) {
    // each gait's boots are down for a share of their own: they are read where each is as far through its own stance or swing
    for (const side of [0, 1] as const) {
      const at = frac(u + 0.5 * side);
      let sum = 0;
      for (const { c, w: k } of used) {
        const own = at < stance ? (at / stance) * c.stance : c.stance + ((at - stance) / (1 - stance)) * (1 - c.stance);
        sampleClip(c, (own - 0.5 * side) * c.n, Q, LEG_JOINTS[side]);
        const l = legOf(Q, side, sum ? legA : out.legs[side]);
        sum += k;
        if (l === legA) mixLeg(out.legs[side], l, k / sum);
      }
    }
  }
  const ground = (g.speed / g.hz) * Math.min(1, Math.hypot(g.side, g.ahead)); // (as he turns about, his steps are short)
  const reach = (ground * stance) / Math.max(travel, 1e-6);
  const lift = smoothstep(ground, 0.05, 0.75);
  const hipsWay = share(TURNS.hips, way);
  const bootWay = share(TURNS.boots, way);
  const lean = (backward ? TURNS.lean.back : 1) * lerp(1, TURNS.lean.side, Math.abs(Math.sin(way)));
  redirect(out.body, hipsWay, way, lean);
  redirect(out.torso, share(TURNS.waist, way), way, lean);
  redirect(out.chest, share(TURNS.ribs, way), way, lean);
  redirect(out.head, 0, way, lean);
  out.hips.x *= Math.min(1, 0.4 + 0.6 * reach);
  const [s, c] = [Math.sin(way), Math.cos(way)];
  [out.hips.x, out.hips.z] = [out.hips.x * c + out.hips.z * s, out.hips.z * c - out.hips.x * s];
  turn.setFromAxisAngle(UP, bootWay);
  for (const l of out.legs) stepOut(l, reach, lift, s, c);
}

/** A boot's stride drawn to `reach` times what it was and laid along the way he goes, about the ball of the foot. */
function stepOut(l: LegPose, reach: number, lift: number, s: number, c: number): void {
  l.ankle.y -= (1 - lift) * Math.max(0, clearanceOf(l));
  ball.copy(BALL).applyQuaternion(l.foot).add(l.ankle);
  const [x, z] = [ball.x, ball.z * reach];
  l.foot.premultiply(turn);
  l.knee.applyQuaternion(turn);
  const y = l.ankle.y;
  l.ankle.copy(BALL).applyQuaternion(l.foot).negate().add(ball.set(x * c + z * s, 0, z * c - x * s));
  l.ankle.y = y;
}

/** His body as he goes, written into `out`; false if the weapon has no gaits. */
export function going(weapon: string, g: Going, out: BodyPose): boolean {
  const clips = [playerClip(`${weapon}.walk`), playerClip(`${weapon}.run`), playerClip(`${weapon}.sprint`)];
  if (clips.some((c) => !c)) return false;
  const way = Math.atan2(g.side, g.ahead);
  if (g.back < 1) pace(clips as Clip[], g, fold(way, 2.05), false, out);
  if (g.back > 0) {
    const to = g.back < 1 ? other : out;
    pace(clips as Clip[], g, fold(wrapAngle(way + Math.PI), 1.6), true, to);
    if (to === other) mixBody(out, other, smoothstep(g.back, 0, 1));
  }
  return true;
}
