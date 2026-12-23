/**
 * The fire of a blow (2026-12-22): what a horror whose matter is flame lets loose (render/fxKit.ts `Element.burns`). It was a glowing disc, a star and specks
 * of light; it is the book's fire now (render/looseFires.ts), flung out of a burst, standing up out of a mark, splashed where a bolt lands, streaming off what
 * flies burning. In the hue its caster's colours lie nearest to: an alchemist's is orange, a ghost's may be blue. The embers, the smoke and the light it throws
 * are the element's still. Render only.
 */

import type { V3 } from '../core/geom';
import { BLOW_FIRE } from '../data/fxTuning';
import type { FlameHue } from './flameRamp';
import { standFire, throwFire } from './looseFires';
import type { Rgb } from './palette';

const rand = (a: number, b: number): number => a + (b - a) * Math.random();
const tau = Math.PI * 2;

/** The flame a colour is nearest to: by its place on the wheel, warm where it has none. */
export function hueOf([r, g, b]: Rgb): FlameHue {
  const [most, least] = [Math.max(r, g, b), Math.min(r, g, b)];
  if (most - least < 0.08 * most) return 'warm';
  const turn = ((most === r ? (g - b) / (most - least) : most === g ? 2 + (b - r) / (most - least) : 4 + (r - g) / (most - least)) * 60 + 360) % 360;
  return turn < 75 || turn >= 335 ? 'warm' : turn < 165 ? 'sickly' : turn < 250 ? 'cold' : 'violet';
}

/** Fire flung out of `at`: a body of it in the midst, and lesser ones about it that run out along the ground. */
export function blaze(at: V3, radius: number, tone: Rgb, strength = 1): void {
  const [f, hue] = [BLOW_FIRE.burst, hueOf(tone)];
  const tall = Math.min(f.most, Math.max(f.least, radius * f.tall));
  throwFire(at.x, at.y - 0.05, at.z, tall, { hue, gain: 1.15, vy: 0.4 });
  const n = Math.round((f.skirts + radius * f.perM) * Math.min(1.4, strength));
  for (let i = 0; i < n; i++) {
    const a = ((i + Math.random() * 0.7) / n) * tau;
    const [d, s] = [radius * rand(0.1, 0.35), radius * f.fling * rand(0.7, 1.3)];
    throwFire(at.x + Math.sin(a) * d, at.y - 0.05, at.z + Math.cos(a) * d, tall * rand(...f.skirt), { hue, vx: Math.sin(a) * s, vz: Math.cos(a) * s, drag: 3, delay: rand(0, 0.12), pace: rand(0.95, 1.35) });
  }
}

/** Fire standing up out of the ground about `at`, `height` metres tall: tallest in the middle, each flame a breath after another. */
export function pillar(at: V3, radius: number, height: number, tone: Rgb, density = 1): void {
  const [f, hue] = [BLOW_FIRE.pillar, hueOf(tone)];
  const n = Math.max(2, Math.round((2 + radius * f.perM) * density));
  for (let i = 0; i < n; i++) {
    const [a, d] = [i * 2.39996 + Math.random(), i ? Math.sqrt((i + 0.4) / n) * radius : 0];
    throwFire(at.x + Math.sin(a) * d, at.y - 0.05, at.z + Math.cos(a) * d, Math.min(f.most, height * (1 - 0.45 * (radius ? d / radius : 0)) * rand(0.85, 1.1)), { hue, gain: 1.1, vy: 0.6, delay: i ? rand(0, f.within) : 0, pace: rand(0.85, 1.15) });
  }
}

/** Where a burning bolt lands, travelling `dir` (a unit vector over the ground): a splash of fire, thrown back the way it came. */
export function splash(at: V3, dir: { x: number; z: number }, size: number, tone: Rgb): void {
  const [f, hue] = [BLOW_FIRE.splash, hueOf(tone)];
  const tall = Math.min(f.most, f.least + size * f.tall);
  throwFire(at.x - dir.x * 0.1, at.y - tall * 0.2, at.z - dir.z * 0.1, tall, { hue, gain: 1.15 });
  for (let i = 0; i < f.about; i++) {
    const a = Math.atan2(-dir.x, -dir.z) + rand(-1.2, 1.2);
    const s = rand(1, 2.6);
    throwFire(at.x, at.y - tall * 0.15, at.z, tall * rand(0.4, 0.7), { hue, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: 0.3, drag: 3.5, delay: rand(0, 0.06), pace: rand(1.1, 1.5) });
  }
}

/** The flame that streams off a burning thing at `at` flying at `vel` (m/s), `height` metres long, `own` a number of its own (0..1): in the next picture. */
export function stream(at: V3, vel: V3, height: number, tone: Rgb, own: number): void {
  const speed = Math.hypot(vel.x, vel.y, vel.z);
  const k = speed > 0.05 ? Math.min(1, speed / 4) / speed : 0; // (hanging still it burns straight up)
  const [x, y, z] = [-vel.x * k, 0.5 - vel.y * k, -vel.z * k];
  const len = Math.hypot(x, y, z) || 1;
  standFire(at.x, at.y, at.z, height, { hue: hueOf(tone), own, gain: 1.1, axis: [x / len, y / len, z / len] });
}
