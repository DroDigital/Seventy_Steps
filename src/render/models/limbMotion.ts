/**
 * A limb of a body followed from picture to picture (docs/FX_FIDELITY.md): how fast its tip and the back of its edge go now, smoothed over
 * the last few pictures. What a horror's hand (render/bodyFx.ts) and an ordinary creature's claw (render/foeBody.ts) draw behind them
 * is told from it. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';

export interface LimbMotion {
  tip: V3; base: V3; // where it is
  goes: V3; baseGoes: V3; // m/s
  speed: number; // the tip's
  time: number; // the second of its picture
  gap: number; // metres its tip was over the surface
}

const HITCH = 0.12; // seconds between two pictures past which a limb is taken up anew
const FRESH = 0.65; // how much of the speed is this picture's: the rest is the last one's

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const speedOf = (a: V3, b: V3, old: V3, dt: number): V3 => ({ x: lerp(old.x, (b.x - a.x) / dt, FRESH), y: lerp(old.y, (b.y - a.y) / dt, FRESH), z: lerp(old.z, (b.z - a.z) / dt, FRESH) });
const still = (): V3 => ({ x: 0, y: 0, z: 0 });

/** The limb now, `dt` seconds after `was` (nought where it is only taken up now, or no time has gone by). */
export function moved(was: LimbMotion | undefined, tip: V3, base: V3, gap: number, time: number): { now: LimbMotion; dt: number } {
  const dt = was ? time - was.time : 0;
  if (!was || dt > HITCH || dt < 0) return { now: { tip, base, goes: still(), baseGoes: still(), speed: 0, time, gap }, dt: 0 };
  if (dt < 1e-4) return { now: was, dt: 0 };
  const goes = speedOf(was.tip, tip, was.goes, dt);
  return { now: { tip, base, goes, baseGoes: speedOf(was.base, base, was.baseGoes, dt), speed: Math.hypot(goes.x, goes.y, goes.z), time, gap }, dt };
}
