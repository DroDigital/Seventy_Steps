/** The investigator's eyes and breath, laid over his clips (playerPose.ts). Sampled in the move's own time, so that scrubbing, hit stop and different display rates agree. */
import * as THREE from 'three';
import { blinkAt } from './figureBlink';
import { blendAt } from './gait';
import type { PoseInput } from './poses';

const { smoothstep } = THREE.MathUtils;

const glance = (t: number) => Math.sin(t * 0.67) * smoothstep(Math.cos(t * 1.19 + 1.4), 0.51, 0.96);

/** The eyes lead the turn of the head. Pull the gaze down to the book,
 * cylinder or wick during close work. Offsets in bind-space metres. */
export function playerGaze(p: PoseInput, gaze: THREE.Vector2) {
  if (p.move && p.def) {
    const near = p.move === 'chant' || p.move === 'reload' || p.move === 'kindle' || p.move === 'unbar';
    const weight = smoothstep(p.frame, 0, 7) * (1 - smoothstep(p.frame, p.def.frames - 8, p.def.frames - 1));
    return gaze.set(0, near ? -0.003 * weight : 0);
  }
  const still = p.guard ? 0 : 1 - blendAt(p.speed).stride;
  return gaze.set(0.004 * still * glance(p.time + 0.15), -0.003 * (p.kneel ?? 0));
}

export function playerBlink(p: PoseInput): number {
  const { frame, move } = p;
  if (move === 'death') return smoothstep(frame, 13, 26);
  if (!move) return blinkAt(p.time, 17);
  let reflex = 0;
  if (p.def?.shot) reflex = frame - p.def.shot.frame;
  else if (p.def?.use === 'reagent') reflex = frame - (p.def.item ?? 0);
  else if (move === 'stagger' || move === 'parried' || move === 'guardBreak') reflex = frame;
  else if (move === 'roll') reflex = frame - 9;
  else return blinkAt(frame / 60, 17);
  return smoothstep(reflex, 0, 3) * (1 - smoothstep(reflex, 4, 10));
}

/** One phase for breathing in the clip, the collar and the idle hands. */
export function breathe(time: number): number {
  const phase = 1.64 * time + 0.18 * Math.sin(0.63 * time);
  return phase + 0.17 * Math.sin(phase);
}
