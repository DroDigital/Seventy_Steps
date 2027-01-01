/**
 * The way a great winged thing takes across the sky (render/skyLife.ts): out of the dark on one side and into it on the other, on a line that
 * wanders. It swings from side to side and rises and sinks as it goes, looks where it is going, and leans into each turn as far as that turn
 * asks of it (2026-12-31: as a picture it slid along a straight line, level). No Three.js, and nothing kept: where it is at any moment is
 * worked out from the moment alone.
 */

import type { V3 } from '../core/geom';
import type { SkyWander } from '../data/fauna';

export interface SkyCourse {
  /** Where it comes from, and the bearing and speed it crosses at. */
  readonly from: V3;
  readonly yaw: number;
  readonly speed: number;
  readonly wander: SkyWander;
  /** Where in its wandering it begins (radians): no two of a flight swing together. */
  readonly phase: number;
}

export interface SkyPose extends V3 {
  yaw: number;
  /** How far its head is up (radians, above the level). */
  climb: number;
  /** How far its right wing is down. */
  bank: number;
}

const GRAVITY = 9.8;
const RISE = 0.73; // how fast it rises and sinks against how fast it swings: the two never fall into step

/** Where one on `c` is, `t` seconds after it set out. */
export function courseAt(c: SkyCourse, t: number, out: SkyPose): SkyPose {
  const w = (Math.PI * 2) / c.wander.every;
  const [a, b] = [w * t + c.phase, w * RISE * t + c.phase * 1.7];
  const side = c.wander.side * (Math.sin(a) - Math.sin(c.phase));
  const slide = c.wander.side * w * Math.cos(a);
  const pull = -c.wander.side * w * w * Math.sin(a);
  const climbing = c.wander.rise * w * RISE * Math.cos(b);
  const [hx, hz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
  const [rx, rz] = [-hz, hx]; // its right
  out.x = c.from.x + hx * c.speed * t + rx * side;
  out.y = c.from.y + c.wander.rise * (Math.sin(b) - Math.sin(c.phase * 1.7));
  out.z = c.from.z + hz * c.speed * t + rz * side;
  out.yaw = Math.atan2(hx * c.speed + rx * slide, hz * c.speed + rz * slide);
  out.climb = Math.atan2(climbing, c.speed);
  out.bank = Math.atan2(pull * c.wander.lean, GRAVITY);
  return out;
}
