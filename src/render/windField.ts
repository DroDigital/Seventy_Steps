/**
 * Round 125, the wind's gusts on the CPU: the very field shaders/wind.ts bends the trees and the grass by (data/windTuning.ts), so a
 * leaf let go lifts as the boughs bow (render/ambientAir.ts) and a coat's tails blow when the grass about it does (render/personLife.ts).
 * Its bearing is the realm's own wind (data/fogs.ts), turned to slowly as the investigator crosses into a realm, and kept in the
 * world's uniforms for the shader. Render only.
 */

import { FOGS } from '../data/fogs';
import { WIND } from '../data/windTuning';

/** Where the wind blows to now, along the ground (a unit vector). Shared with the world shader's uWindDir. */
export const windDir = { x: 0.89, z: 0.45 };

/** The gust (0..1) at a point of the land at a time: fronts rolling down the wind, bent across it, with smaller gusts in them. */
export function gustAt(time: number, x: number, z: number): number {
  const { front, ripple, swell, mix } = WIND;
  const along = x * windDir.x + z * windDir.z;
  const across = -x * windDir.z + z * windDir.x;
  const f = Math.sin(along * front.k - time * front.speed + Math.sin(across * front.bend + time * front.bendSpeed) * front.wander);
  const r = Math.sin(along * ripple.k - time * ripple.speed + across * ripple.across);
  const s = 0.5 + 0.5 * Math.sin(time * swell.speed + along * swell.k);
  return Math.min(1, Math.max(0, 0.5 + mix.front * f + mix.ripple * r)) * (0.55 + 0.45 * s);
}

/** A point that the wind has hold of, as the shader has it: how far it leans at a gust's height (metres), its plant's phase, its bough's reach and that bough's own phase (render/windKit.ts); and, for the end of a spray, how much of a leaf's shiver it has, and the way it faces. */
export interface Blown { sway: number; plant: number; reach: number; bough: number; flutter?: number; nx?: number; ny?: number; nz?: number }

/** Where a wind of `strength` (the world's uWind) has such a point that stands at (x, y, z), into `out`: shaders/wind.ts `windMove`, term for term. */
export function blown(time: number, x: number, y: number, z: number, b: Blown, strength: number, out: { x: number; y: number; z: number }): void {
  const { ring, across, branch } = WIND;
  const TURN = 6.2832;
  const gust = gustAt(time, x, z);
  const swing = Math.sin(time * ring.speed[0] + b.plant * TURN) * 0.6 + Math.sin(time * ring.speed[1] + b.plant * 11) * 0.4;
  const lean = b.sway * strength * (WIND.calm + WIND.push * gust + ring.share * swing);
  const sideways = b.sway * strength * across.share * Math.sin(time * across.speed + b.plant * 9);
  const reach = b.reach * branch.reach * strength * (branch.calm + branch.push * gust);
  const ph = time * (branch.speed + branch.spread * b.bough) + b.bough * TURN + b.plant * 3.7;
  const bob = Math.sin(ph) * 0.65 + Math.sin(ph * 2.13 + 1.3) * 0.35;
  const [down, aside] = [lean + (0.5 + 0.5 * gust) * reach, sideways + 0.35 * bob * reach];
  out.x = x + windDir.x * down - windDir.z * aside;
  out.y = y - lean * lean * WIND.bow + branch.lift * bob * reach;
  out.z = z + windDir.z * down + windDir.x * aside;
  if (!b.flutter) return;
  const { flutter } = WIND;
  const quick = time * flutter.speed * (0.8 + 0.4 * b.bough) + b.bough * 23 + x * 1.7 + z * 2.3;
  const shiver = b.flutter * flutter.reach * strength * (flutter.calm + gust) * (Math.sin(quick) * 0.7 + Math.sin(quick * 1.73 + 0.5) * 0.3);
  out.x += ((b.nx ?? 0) * 0.7 + windDir.x * 0.3) * shiver;
  out.y += ((b.ny ?? 0) * 0.7 + 0.075) * shiver;
  out.z += ((b.nz ?? 0) * 0.7 + windDir.z * 0.3) * shiver;
}

/** The bearing a realm's wind blows to (its mist's drift; a still realm keeps the last). */
export function bearingOf(region: string | undefined): [number, number] | null {
  const w = FOGS[region ?? '']?.wind ?? FOGS.hub!.wind;
  const len = Math.hypot(w[0], w[1]);
  return len > 1e-3 ? [w[0] / len, w[1] / len] : null;
}

/** Turns the wind toward the realm's bearing by `dt` seconds' worth, into `out` (the world uniform) as well. */
export function turnWind(region: string | undefined, dt: number, out?: { set(x: number, y: number): unknown }): void {
  const to = bearingOf(region);
  if (to) {
    const k = Math.min(1, Math.max(0, dt * WIND.ease));
    const [x, z] = [windDir.x + (to[0] - windDir.x) * k, windDir.z + (to[1] - windDir.z) * k];
    const len = Math.hypot(x, z) || 1;
    [windDir.x, windDir.z] = [x / len, z / len];
  }
  out?.set(windDir.x, windDir.z);
}
