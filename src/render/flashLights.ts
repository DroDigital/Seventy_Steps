/**
 * Lights that last a moment (round 83; data/fxTuning.ts FLASH_LIGHTS): the flash at the heart of a foe's
 * blow, a foe's bolt in flight (round 87: the investigator's shot and blow lay none; the creature they
 * strike lights up of itself). The world, the creatures and the mist all read the same twelve lamps
 * (shaders/common.ts LAMPS_GLSL, shaders/fog.ts), so a flash takes the slot of one of the farthest of the
 * lamps for its moment: no shader loop gets longer, and the mist lights up with the rest. Whatever the
 * source does is its own: `flashLight` is called by the particle kit and the views, and worldLights.ts
 * lays the lights each frame. Render only; the module holds the few that are alive.
 */

import type * as THREE from 'three';
import type { V3 } from '../core/geom';
import { FLASH_LIGHTS, LAMP_SHADOWS } from '../data/fxTuning';
import { FEEL } from './feel';
import type { Caster } from './lampShadows';
import type { Rgb } from './palette';

interface Flash {
  x: number;
  y: number;
  z: number;
  rgb: Rgb;
  strength: number;
  range: number;
  seconds: number;
  born: number; // the render second it was first laid (NaN until then: the sources do not know the clock)
  key?: number; // a light kept up by its source each frame (a bolt) is one light, moved, not one more
}

const live: Flash[] = [];
const MAX = 24;

/** A light at `at` that comes to `strength` at once and dies away within `seconds`; with a `key`, a light the same source calls again each frame is the one light, moved. */
export function flashLight(at: V3, rgb: Rgb, strength: number, range: number, seconds: number, key?: number): void {
  const kept = key === undefined ? undefined : live.find((f) => f.key === key);
  if (kept) {
    Object.assign(kept, { x: at.x, y: at.y, z: at.z, rgb, strength, range, seconds, born: NaN }); // (called again: it is at its height now, and dies only if the calls stop)
    return;
  }
  if (live.length >= MAX) live.shift();
  live.push({ x: at.x, y: at.y, z: at.z, rgb, strength, range, seconds, born: NaN, key });
}

/** How much of its strength a flash has `age` seconds after it was laid: up to it in `attack`, then down in a curve. */
export function level(age: number, seconds: number, attack = FLASH_LIGHTS.attack): number {
  if (age < 0 || age >= seconds) return 0;
  if (age < attack) return age / attack;
  const k = 1 - (age - attack) / Math.max(1e-3, seconds - attack);
  return k * k;
}

/**
 * A lamp that is carried (a mount's: mountViews.ts), laid again each frame it burns, and out when it is not. No flash: the Flashes setting leaves it be.
 * One that lies where it is (what a foe has left: foeLootViews.ts) gives the half of its flame's breadth, `broad`, and throws shadows with the
 * lamps, in its place among them by how near it is (the windows across the street would take every map before it), so its light stops at a wall.
 * `steps`: in how many dithered steps its light falls off on the ground (0: smoothly).
 */
interface Held { x: number; y: number; z: number; rgb: Rgb; strength: number; range: number; broad?: number; steps: number; fresh: boolean }
const carried = new Map<string, Held>();
/** How the key of a stage's great light begins among the casters (worldLights.ts `layKey`). */
export const KEY_LIGHT = 'key ';
export function carriedLight(key: string, at: V3, rgb: Rgb, strength: number, range: number, broad?: number, steps = 0): void {
  const h = carried.get(key);
  if (h) Object.assign(h, { x: at.x, y: at.y, z: at.z, rgb, strength, range, broad, steps, fresh: true });
  else carried.set(key, { x: at.x, y: at.y, z: at.z, rgb, strength, range, broad, steps, fresh: true });
}

const picked: { f: Flash; v: number }[] = [];

/**
 * Lays the flashes alive at `time` over the farthest slots of the lamps (`lamps`, `colors`, the shader's), choosing the strongest
 * about `at` (the investigator), and takes from `casters` any lamp whose slot it has taken (its shadow map is the lamp's, not the flash's).
 * `steps`, the shader's too: in how many dithered steps each falls off (`carriedLight`).
 * The Flashes setting (round 47, `FEEL.flashes`) governs them as it does the sky's own flash: all of them dimmed by it, none at nought.
 */
export function layFlashes(lamps: readonly THREE.Vector4[], colors: readonly THREE.Vector3[], casters: Caster[], time: number, at: V3, steps?: number[]): number {
  let used = 0; // the slots taken, from the last
  const take = (l: { x: number; y: number; z: number; range: number; rgb: Rgb; steps?: number }, s: number): number => {
    const slot = lamps.length - 1 - used++;
    lamps[slot].set(l.x, l.y, l.z, l.range);
    colors[slot].set(l.rgb[0] * s, l.rgb[1] * s, l.rgb[2] * s);
    if (steps) steps[slot] = l.steps ?? 0;
    for (let c = casters.length - 1; c >= 0; c--) if (casters[c].slot === slot) casters.splice(c, 1);
    return slot;
  };
  for (const [key, h] of carried) {
    if (!h.fresh) carried.delete(key);
    else if (used < lamps.length - FLASH_LIGHTS.slots) {
      const slot = take(h, h.strength);
      h.fresh = false;
      if (h.broad === undefined) continue; // (its slot may have been a caster's, which `take` has struck from the line)
      const d = Math.hypot(h.x - at.x, h.y - at.y, h.z - at.z);
      const next = casters.findIndex((c) => !c.key.startsWith(KEY_LIGHT) && Math.hypot(c.x - at.x, c.y - at.y, c.z - at.z) > d); // (a stage's great lights keep their places before all)
      casters.splice(next < 0 ? casters.length : next, 0, { slot, x: h.x, y: h.y, z: h.z, key, far: h.range + LAMP_SHADOWS.reach, broad: h.broad });
    }
    h.fresh = false;
  }
  picked.length = 0;
  const kind = Math.min(1, FEEL.flashes);
  for (let i = live.length - 1; i >= 0; i--) {
    const f = live[i];
    if (Number.isNaN(f.born)) f.born = f.key === undefined ? time : time - FLASH_LIGHTS.attack;
    const v = level(time - f.born, f.seconds);
    if (time - f.born >= f.seconds) {
      live.splice(i, 1);
      continue;
    }
    const d = Math.hypot(f.x - at.x, f.y - at.y, f.z - at.z);
    if (d > FLASH_LIGHTS.reach || kind <= 0) continue;
    picked.push({ f, v: (v * f.strength) / (1 + (d * d) / (f.range * f.range + 1)) });
  }
  picked.sort((a, b) => b.v - a.v);
  for (const { f } of picked.slice(0, Math.min(FLASH_LIGHTS.slots, lamps.length - used))) take(f, level(time - f.born, f.seconds) * f.strength * kind);
  return used;
}

/** Puts them all out (a new world, the tests). */
export function putOutFlashes(): void {
  live.length = 0;
  carried.clear();
}
